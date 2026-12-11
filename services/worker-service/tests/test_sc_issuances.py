"""Tests for the Supreme Court issuances fetcher (sc.judiciary.gov.ph).

The post fixtures are real WordPress REST responses captured 2026-12-11,
with Elementor attributes stripped (text and links kept).
"""

from __future__ import annotations

import json
import ssl
from pathlib import Path
from typing import Any
from unittest.mock import MagicMock, patch

import httpx
import pytest

from src.fetchers import sc_issuances
from src.fetchers.base import FetchedContent, StructuralChangeError
from src.fetchers.registry import get_fetcher
from src.fetchers.sc_issuances import (
    SCIssuancesFetcher,
    extract_docket,
    extract_issuance_date,
    parse_post,
)
from src.parsers.paged_text import build_paged_sections

from .conftest import make_uuid

FIXTURE = Path(__file__).parent / "fixtures" / "sc_issuances" / "posts.json"
ENDPOINT = "https://sc.judiciary.gov.ph/wp-json/wp/v2/posts?categories=57,56,58,55,59,1319,53"


@pytest.fixture()
def posts() -> list[dict[str, Any]]:
    data: list[dict[str, Any]] = json.loads(FIXTURE.read_text(encoding="utf-8"))
    return data


def _post(posts: list[dict[str, Any]], post_id: int) -> dict[str, Any]:
    return next(p for p in posts if p["id"] == post_id)


@pytest.fixture(autouse=True)
def _no_rate_limit() -> Any:
    with patch.object(SCIssuancesFetcher, "_rate_limit", lambda self: None):
        yield


def _fetcher_with(handler: Any) -> SCIssuancesFetcher:
    fetcher = SCIssuancesFetcher()
    fetcher._get_client = lambda: httpx.Client(  # type: ignore[method-assign]
        transport=httpx.MockTransport(handler), follow_redirects=True,
    )
    return fetcher


# ─── Post parsing ────────────────────────────────────────────────────────


class TestParsePost:
    @pytest.mark.parametrize(
        ("post_id", "document_type", "docket", "date"),
        [
            # Header docket wins over the title's (08-8-8-SC); the PDF is 08-8-7-SC.
            (177312, "administrative_matter", "A.M. No. 08-08-7-SC", "November 4, 2026"),
            (177079, "administrative_case", "A.M. No. P-26-466", "October 14, 2026"),
            (174148, "memorandum_order", "Memorandum Order No. 94-2026", "September 30, 2026"),
            # The title's own date range must not be taken for the issuance date.
            (167612, "oca_circular", "OCA Circular No. 102-2026", "June 2, 2026"),
            (161689, "administrative_circular", "Memorandum Circular No. 02-2026", "March 8, 2026"),
            (105518, "sc_administrative_order", "Administrative Order No. 150-2023", None),
            (41093, "bar_matter", "B.M. No. 3860", "April 12, 2022"),
        ],
    )
    def test_ingestible_posts(
        self,
        posts: list[dict[str, Any]],
        post_id: int,
        document_type: str,
        docket: str,
        date: str | None,
    ) -> None:
        candidate, reason = parse_post(_post(posts, post_id))
        assert reason is None
        assert candidate is not None
        assert candidate.document_type == document_type
        assert candidate.metadata["docket_no"] == docket
        assert candidate.decision_date == date
        assert candidate.court == "Supreme Court"
        assert candidate.url.startswith("https://sc.judiciary.gov.ph/")
        assert candidate.metadata["pdf_url"].startswith(
            "https://sc.judiciary.gov.ph/wp-content/uploads/",
        )
        assert candidate.metadata["wp_post_id"] == post_id
        # Docket numbers (A.M./B.M./A.C.) double as gr_no for cross-source
        # dedup; circular and order numbers do not.
        assert candidate.gr_no == (docket if docket.startswith(("A.M.", "B.M.")) else None)
        assert candidate.metadata["citation_text"] == (f"{docket}, {date}" if date else docket)
        assert "ponente" in candidate.metadata["authoritative_fields"]
        assert "decision_date" not in candidate.metadata["authoritative_fields"]

    @pytest.mark.parametrize(
        ("post_id", "reason"),
        [
            (176541, "multiple_pdfs"),  # 2027 Shari'ah Bar bulletin hub
            (173085, "multiple_pdfs"),  # BAR 2027 hub
            (134184, "unmapped_category"),  # CA work-suspension memo
            (35137, "unmapped_category"),  # COVID-19 issuance only
        ],
    )
    def test_skipped_posts(
        self, posts: list[dict[str, Any]], post_id: int, reason: str,
    ) -> None:
        assert parse_post(_post(posts, post_id)) == (None, reason)

    def _synthetic(self, categories: list[int], title: str, header: str) -> dict[str, Any]:
        return {
            "id": 1,
            "link": "https://sc.judiciary.gov.ph/some-post/",
            "categories": categories,
            "title": {"rendered": title},
            "content": {
                "rendered": (
                    f"<p>{header} [Date Uploaded: 01/02/2026]</p>"
                    '<a href="https://sc.judiciary.gov.ph/wp-content/uploads/2026/01/x.pdf">'
                    "DOWNLOAD PDF FILE HERE</a>"
                ),
            },
        }

    def test_gr_decisions_in_resolutions_category_are_skipped(self) -> None:
        post = self._synthetic(
            [53], "278747 Dissent: Justice X", "Dissent: Justice X G.R. No. 278747. May 20, 2026",
        )
        assert parse_post(post) == (None, "gr_decision")
        post = self._synthetic([53], "210334 A v. B", "A v. B G.R No. 210334. August 01, 2023")
        assert parse_post(post) == (None, "gr_decision")

    def test_am_rule_in_resolutions_category_is_an_administrative_matter(self) -> None:
        post = self._synthetic(
            [53], "24-02-06-SC The Rule on Family Mediation",
            "The Rule on Family Mediation A.M No. 24-02-06-SC. November 05, 2024",
        )
        candidate, _ = parse_post(post)
        assert candidate is not None
        assert candidate.document_type == "administrative_matter"
        assert candidate.metadata["docket_no"] == "A.M. No. 24-02-06-SC"
        assert candidate.decision_date == "November 5, 2024"

    def test_bar_category_without_a_bar_matter_number_is_a_notice(self) -> None:
        post = self._synthetic(
            [1319], "LIST OF SUCCESSFUL EXAMINEES 2023", "LIST OF SUCCESSFUL EXAMINEES",
        )
        assert parse_post(post) == (None, "bar_notice")

    def test_pdf_on_another_host_is_ignored(self) -> None:
        post = self._synthetic([55], "Memorandum Order No. 1-2026", "Memorandum Order No. 1-2026")
        post["content"]["rendered"] = (
            '<a href="https://evil.example/wp-content/uploads/x.pdf">x</a>'
        )
        assert parse_post(post) == (None, "no_pdf")


class TestHeaderExtraction:
    def test_date_is_case_insensitive_and_normalised(self) -> None:
        assert extract_issuance_date("G.R. No. 222448. MArch 03, 2025") == "March 3, 2025"

    def test_day_month_year(self) -> None:
        assert extract_issuance_date("Court Operations 15 March 2022") == "March 15, 2022"

    def test_last_date_wins(self) -> None:
        header = "from May 28, 2026 to May 27, 2027 OCA Circular No. 102-2026. June 2, 2026"
        assert extract_issuance_date(header) == "June 2, 2026"

    def test_no_date(self) -> None:
        assert extract_issuance_date("Administrative Order No. 150-2023 150-2023") is None

    def test_uppercase_docket_label_is_canonicalised(self) -> None:
        assert (
            extract_docket("SUPPLEMENTAL MEMORANDUM ORDER NO. 10-2022-B", "", "memorandum_order")
            == "Memorandum Order No. 10-2022-B"
        )
        assert (
            extract_docket("OCA Circular NO. 180-2022.", "", "oca_circular")
            == "OCA Circular No. 180-2022"
        )

    def test_bar_matter_number_from_title(self) -> None:
        assert extract_docket("Re: Grading", "3860 Re: Grading", "bar_matter") == "B.M. No. 3860"


# ─── Discovery ───────────────────────────────────────────────────────────


class TestDiscover:
    def test_paginates_and_keeps_only_ingestible_posts(
        self, posts: list[dict[str, Any]],
    ) -> None:
        requests: list[httpx.Request] = []
        pages = {1: posts[:5], 2: posts[5:]}

        def handler(request: httpx.Request) -> httpx.Response:
            requests.append(request)
            page = int(request.url.params["page"])
            return httpx.Response(
                200, json=pages[page], headers={"X-WP-TotalPages": "2"},
            )

        candidates = _fetcher_with(handler).discover(ENDPOINT)

        assert len(requests) == 2
        params = requests[0].url.params
        assert params["categories"] == "57,56,58,55,59,1319,53"
        assert params["per_page"] == "100"
        assert params["orderby"] == "date"
        assert {c.metadata["wp_post_id"] for c in candidates} == {
            177312, 177079, 174148, 167612, 161689, 105518, 41093,
        }

    def test_posts_but_nothing_parseable_is_a_structural_change(
        self, posts: list[dict[str, Any]],
    ) -> None:
        hubs = [_post(posts, 176541), _post(posts, 173085)]

        def handler(request: httpx.Request) -> httpx.Response:
            return httpx.Response(200, json=hubs, headers={"X-WP-TotalPages": "1"})

        with pytest.raises(StructuralChangeError):
            _fetcher_with(handler).discover(ENDPOINT)

    def test_http_error_raises(self) -> None:
        def handler(request: httpx.Request) -> httpx.Response:
            return httpx.Response(403, text="Forbidden")

        with pytest.raises(httpx.HTTPStatusError):
            _fetcher_with(handler).discover(ENDPOINT)

    def test_endpoint_off_the_allowlist_is_refused(self) -> None:
        with pytest.raises(ValueError):
            SCIssuancesFetcher().discover("https://evil.example/wp-json/wp/v2/posts")


# ─── Content ─────────────────────────────────────────────────────────────


PDF_BYTES = b"%PDF-1.7 fake body"
PAGE_1 = "REPUBLIC OF THE PHILIPPINES SUPREME COURT Manila\n\n" + "whereas clause " * 20
PAGE_2 = "Section 1. Scope. These rules apply.\n\nSection 2. Effectivity. Upon publication."


class TestFetchContent:
    URL = "https://sc.judiciary.gov.ph/08-8-8-sc-re-amendments-to-the-rules-on-expedited-procedures-in-the-first-level-courts/"

    def _handler(
        self, post: dict[str, Any], pdf: bytes = PDF_BYTES,
    ) -> Any:
        def handler(request: httpx.Request) -> httpx.Response:
            if request.url.path.endswith("/wp-json/wp/v2/posts"):
                assert request.url.params["slug"] == (
                    "08-8-8-sc-re-amendments-to-the-rules-on-expedited-procedures-in-the-first-level-courts"
                )
                return httpx.Response(200, json=[post])
            if request.url.path.endswith(".pdf"):
                return httpx.Response(200, content=pdf)
            return httpx.Response(404)

        return handler

    def _extraction(self, ocr_pages: tuple[int, ...] = ()) -> dict[str, Any]:
        return {
            "pages": [
                {"page_number": 2, "text": PAGE_2, "word_count": 12, "is_ocr": 2 in ocr_pages},
                {"page_number": 1, "text": PAGE_1, "word_count": 47, "is_ocr": 1 in ocr_pages},
            ],
            "total_pages": 2,
            "confidence": 0.62 if ocr_pages else 1.0,
            "has_text_layer": not ocr_pages,
        }

    def test_returns_pdf_pages_and_statute_style(self, posts: list[dict[str, Any]]) -> None:
        fetcher = _fetcher_with(self._handler(_post(posts, 177312)))
        with patch.object(
            sc_issuances.ocr_client, "extract_pdf", return_value=self._extraction(),
        ) as ocr:
            content = fetcher.fetch_content(self.URL)

        ocr.assert_called_once()
        assert content.raw_bytes == PDF_BYTES
        assert content.raw_extension == "pdf"
        assert content.content_type == "application/pdf"
        assert content.pages == [PAGE_1, PAGE_2]  # ordered by page_number
        assert content.section_style == "statute"
        assert content.ocr_confidence is None  # nothing was OCR'd
        assert content.extraction["pdf_url"].endswith("/08-8-7-SC.pdf")
        assert 'data-page="2"' in content.html

    def test_ocr_confidence_is_reported_when_pages_were_ocrd(
        self, posts: list[dict[str, Any]],
    ) -> None:
        fetcher = _fetcher_with(self._handler(_post(posts, 177312)))
        with patch.object(
            sc_issuances.ocr_client, "extract_pdf", return_value=self._extraction(ocr_pages=(1,)),
        ):
            content = fetcher.fetch_content(self.URL)
        assert content.ocr_confidence == pytest.approx(0.62)
        assert content.extraction["ocr_pages"] == [1]

    def test_administrative_case_uses_decision_layout(self, posts: list[dict[str, Any]]) -> None:
        post = dict(_post(posts, 177079))
        fetcher = _fetcher_with(
            lambda request: (
                httpx.Response(200, json=[post])
                if request.url.path.endswith("/posts")
                else httpx.Response(200, content=PDF_BYTES)
            ),
        )
        with patch.object(sc_issuances.ocr_client, "extract_pdf", return_value=self._extraction()):
            content = fetcher.fetch_content(post["link"])
        assert content.section_style == "decision"

    def test_non_pdf_body_is_rejected(self, posts: list[dict[str, Any]]) -> None:
        fetcher = _fetcher_with(self._handler(_post(posts, 177312), pdf=b"<html>login</html>"))
        with patch.object(sc_issuances.ocr_client, "extract_pdf") as ocr, \
             pytest.raises(ValueError, match="magic"):
            fetcher.fetch_content(self.URL)
        ocr.assert_not_called()

    def test_empty_extraction_is_rejected(self, posts: list[dict[str, Any]]) -> None:
        fetcher = _fetcher_with(self._handler(_post(posts, 177312)))
        empty = {"pages": [{"page_number": 1, "text": " ", "is_ocr": True}], "confidence": 0.0}
        with patch.object(sc_issuances.ocr_client, "extract_pdf", return_value=empty), \
             pytest.raises(ValueError, match="words"):
            fetcher.fetch_content(self.URL)


class TestTlsAndRegistry:
    def test_bundled_intermediate_loads(self) -> None:
        sc_issuances._ssl_context.cache_clear()
        ctx = sc_issuances._ssl_context()
        assert isinstance(ctx, ssl.SSLContext)
        subjects = [
            dict(item[0] for item in cert["subject"]).get("commonName")
            for cert in ctx.get_ca_certs()
        ]
        assert "GlobalSign GCC R3 EV TLS CA 2025" in subjects
        assert ctx.verify_mode == ssl.CERT_REQUIRED

    def test_registered(self) -> None:
        assert isinstance(get_fetcher("sc_issuances"), SCIssuancesFetcher)


# ─── Paged sections ──────────────────────────────────────────────────────


class TestPagedSections:
    def test_sections_carry_their_pages(self) -> None:
        pages = [
            "Title of the Rule\n\nPreamble text that is long enough to count as one.",
            "",  # blank scan page keeps its number
            "Section 1. Scope.\nApplies to all courts.\n\nSection 2. Definitions.\nTerms",
            "continue here.\n\nSection 3. Effectivity.\nUpon publication.",
        ]
        text, sections = build_paged_sections(pages, "administrative_matter", style="statute")

        assert "Preamble" in text
        by_label = {s["section_label"]: s for s in sections}
        assert by_label["Title/Preamble"]["page_start"] == 1
        assert by_label["Section 1."]["page_start"] == 3
        assert by_label["Section 1."]["page_end"] == 3
        assert (by_label["Section 2."]["page_start"], by_label["Section 2."]["page_end"]) == (3, 4)
        assert by_label["Section 3."]["page_start"] == 4

    def test_no_text(self) -> None:
        assert build_paged_sections(["", "  "], "administrative_matter") == ("", [])


# ─── Ingestion of a file-backed document ─────────────────────────────────


class TestIngestPdfCandidate:
    def test_stores_pdf_and_page_ranges(
        self,
        mock_ingestion_db: MagicMock,
        mock_s3_client: MagicMock,
        candidate_id: str,
        source_id: str,
    ) -> None:
        from src.tasks.ingestion_tasks import process_ingestion_candidate

        content = FetchedContent(
            url="https://sc.judiciary.gov.ph/x/",
            html="<article>rendered</article>",
            content_type="application/pdf",
            raw_bytes=PDF_BYTES,
            raw_extension="pdf",
            pages=[PAGE_1, PAGE_2],
            section_style="statute",
            ocr_confidence=0.62,
            extraction={"pdf_url": "https://sc.judiciary.gov.ph/wp-content/uploads/x.pdf"},
        )
        mock_ingestion_db.create_legal_document.return_value = make_uuid()
        mock_ingestion_db.find_documents_by_title_similarity.return_value = []
        mock_ingestion_db.find_documents_by_gr_no_cross_source.return_value = []

        with patch("src.tasks.ingestion_tasks.get_fetcher") as get_fetcher_mock, \
             patch("src.tasks.ingestion_tasks.chain_post_ingestion"):
            get_fetcher_mock.return_value.fetch_content.return_value = content
            result = process_ingestion_candidate(
                candidate_id=candidate_id,
                source_id=source_id,
                url="https://sc.judiciary.gov.ph/x/",
                parser_type="sc_issuances",
                candidate_metadata={
                    "title": "Re: Rules",
                    "gr_no": "A.M. No. 08-08-7-SC",
                    "document_type": "administrative_matter",
                    "decision_date": "November 4, 2026",
                    "court": "Supreme Court",
                    "docket_no": "A.M. No. 08-08-7-SC",
                    "citation_text": "A.M. No. 08-08-7-SC, November 4, 2026",
                    "authoritative_fields": list(sc_issuances.AUTHORITATIVE_FIELDS),
                },
            )

        assert result["status"] == "accepted"
        raw_upload = mock_s3_client.upload_file.call_args_list[0].kwargs
        assert raw_upload["object_key"].endswith("/raw.pdf")
        assert raw_upload["data"] == PDF_BYTES
        assert raw_upload["content_type"] == "application/pdf"

        version = mock_ingestion_db.create_legal_document_version.call_args.kwargs
        assert version["html_object_key"] is None
        assert version["extracted_json"]["ocr_confidence"] == pytest.approx(0.62)
        assert version["extracted_json"]["extraction"]["pdf_url"].endswith("x.pdf")

        doc = mock_ingestion_db.create_legal_document.call_args.kwargs
        assert doc["docket_no"] == "A.M. No. 08-08-7-SC"
        assert doc["court"] == "Supreme Court"
        assert doc["decision_date"] == "2026-11-04"
        assert doc["gr_no"] == "A.M. No. 08-08-7-SC"
        assert doc["citation_text"] == "A.M. No. 08-08-7-SC, November 4, 2026"
        assert doc["ponente"] is None

        sections = mock_ingestion_db.create_legal_document_sections.call_args.args[1]
        assert {s["page_start"] for s in sections} <= {1, 2}
        assert any(
            s.get("section_label") == "Section 2." and s["page_start"] == 2 for s in sections
        )


class TestPublishGateReadsOcrConfidence:
    def test_low_ocr_confidence_blocks_auto_publish(
        self,
        mock_ingestion_db: MagicMock,
        mock_nestjs_client: MagicMock,
        document_id: str,
        source_id: str,
    ) -> None:
        from src.tasks.ingestion_tasks import validate_and_publish

        mock_ingestion_db.get_document_for_validation.return_value = {
            "id": document_id,
            "source_id": source_id,
            "title": "Re: Rules",
            "document_type": "administrative_matter",
            "court": "Supreme Court",
            "decision_date": "2026-11-04",
            "gr_no": None,
            "status": "draft",
            "truthfulness_status": "needs_review",
            "is_published": False,
            "ocr_confidence": 0.62,
        }
        mock_ingestion_db.get_source_for_validation.return_value = {"trust_level": "high"}
        mock_ingestion_db.get_document_sections_for_validation.return_value = [{"id": make_uuid()}]
        mock_ingestion_db.get_editorial_flags_for_document.return_value = []
        mock_ingestion_db.get_citation_counts.return_value = {"total": 0, "resolved": 0}

        result = validate_and_publish(document_id=document_id)

        assert result["status"] != "publish"
        mock_ingestion_db.publish_document.assert_not_called()


class TestMergeMetadata:
    def test_authoritative_fields_block_extracted_guesses(self) -> None:
        from src.tasks.ingestion_tasks import _merge_metadata

        merged = _merge_metadata(
            {
                "title": "Re: Rules",
                "gr_no": None,
                "decision_date": None,
                "authoritative_fields": ["title", "gr_no", "ponente"],
            },
            {
                "title": "garbled heading",
                "gr_no": "A.M. No. 08-8-7-",
                "ponente": "dated",
                "decision_date": "NOVEMBER 4, 2026",
            },
        )
        assert merged["title"] == "Re: Rules"
        assert merged["gr_no"] is None
        assert merged["ponente"] is None  # named but absent from the candidate
        assert merged["decision_date"] == "NOVEMBER 4, 2026"  # not authoritative
        assert "authoritative_fields" not in merged

    def test_without_authoritative_fields_behaviour_is_unchanged(self) -> None:
        from src.tasks.ingestion_tasks import _merge_metadata

        merged = _merge_metadata({"title": "", "gr_no": None}, {"title": "T", "gr_no": "G"})
        assert merged == {"title": "T", "gr_no": "G"}
