"""LIBERTASIAN Worker Service — Supreme Court issuances fetcher.

Source: the Supreme Court's own site, sc.judiciary.gov.ph. Its issuances
(A.M. rules, administrative circulars and orders, memorandum orders, OCA
circulars, bar matters, administrative-case resolutions) are WordPress
posts. They are NOT in the E-Library, whose "Executive Issuances" are
Malacanang's.

Discovery reads the WordPress REST API, which is stable and paginated:
``GET /wp-json/wp/v2/posts?categories=<ids>`` (newest first; the
``X-WP-TotalPages`` header bounds the loop). Each post body is a short HTML
summary whose header line carries the docket and the issuance date, e.g.
``Re: ... A.M. No. 08-08-7-SC. November 4, 2026 [Date Uploaded: 11/27/2026]``.
The full text is the one PDF the post links to; ``fetch_content`` sends it to
the OCR service, which reads the text layer and OCRs only image-only pages,
and returns the text page by page.

TLS: the server sends its leaf certificate twice and omits the intermediate,
so default verification fails. We trust the missing intermediate explicitly
(``certs/``) on top of certifi rather than turning verification off.
"""

from __future__ import annotations

import html as html_lib
import logging
import re
import ssl
from datetime import UTC, datetime
from functools import lru_cache
from pathlib import Path
from typing import Any
from urllib.parse import parse_qs, urlencode, urlparse, urlunparse

import certifi
import httpx
from bs4 import BeautifulSoup

from ..clients import ocr_client
from ..config import settings
from .base import (
    DEFAULT_HEADERS,
    BaseFetcher,
    CandidateDoc,
    FetchedContent,
    StructuralChangeError,
)

logger = logging.getLogger(__name__)

PARSER_TYPE = "sc_issuances"
SC_HOST = "sc.judiciary.gov.ph"
POSTS_API = f"https://{SC_HOST}/wp-json/wp/v2/posts"
UPLOADS_PREFIX = "/wp-content/uploads/"
COURT = "Supreme Court"

# Parent category id -> document_type. Posts carry their parent category as
# well as year/month children. Deliberately absent: 1320 covid-19-issuances
# (obsolete operational notices; a post also filed under another category is
# still picked up through that one) and 1441/1444/1445, the OCA/CA/CTA
# work-suspension memoranda.
CATEGORY_DOCUMENT_TYPES: dict[int, str] = {
    57: "administrative_matter",
    1319: "bar_matter",
    53: "administrative_case",
    58: "sc_administrative_order",
    56: "administrative_circular",
    55: "memorandum_order",
    59: "oca_circular",
}
# When a post sits in several mapped categories, the first one here wins.
CATEGORY_PRECEDENCE: tuple[int, ...] = tuple(CATEGORY_DOCUMENT_TYPES)

# Rules and circulars are organised in SECTION / ARTICLE units. The
# administrative-case resolutions are decisions and keep that layout.
STATUTE_STYLE_TYPES: frozenset[str] = frozenset({
    "administrative_matter",
    "bar_matter",
    "sc_administrative_order",
    "administrative_circular",
    "memorandum_order",
    "oca_circular",
})

DOCKET_GR_PREFIXES: tuple[str, ...] = ("A.M.", "B.M.", "A.C.")
# Listing metadata the text extractor must not override, even with a value
# where the listing had none: decision-oriented heuristics read an issuance's
# text badly (ponente "dated", gr_no "A.M. No. 08-8-7-" on A.M. 08-8-7-SC).
# decision_date is left out on purpose so the PDF can supply a date the
# summary header lacks.
AUTHORITATIVE_FIELDS: tuple[str, ...] = (
    "title", "gr_no", "ponente", "court", "document_type", "citation_text",
)

POSTS_PER_PAGE = 100
# 411 posts in all categories when surveyed (2026-12-11), so 5 pages; the cap
# only stops a runaway loop if the API ever misreports its page count.
MAX_LISTING_PAGES = 30
MAX_PDF_BYTES = 50 * 1024 * 1024  # CLAUDE.md: PDFs 50MB
MIN_EXTRACTED_WORDS = 30
LIST_FIELDS = "id,date,modified,slug,link,title,content,categories"

CERT_PATH = Path(__file__).parent / "certs" / "globalsign-gcc-r3-ev-tls-ca-2025.crt"

_MONTHS = (
    "January|February|March|April|May|June|July|August|September|"
    "October|November|December"
)
_DATE_RE = re.compile(
    rf"\b(?:(?P<m1>{_MONTHS})\s+(?P<d1>\d{{1,2}}),?\s+(?P<y1>\d{{4}})"
    rf"|(?P<d2>\d{{1,2}})\s+(?P<m2>{_MONTHS}),?\s+(?P<y2>\d{{4}}))\b",
    re.IGNORECASE,  # the site has "MArch 03, 2025"
)
# The header ends where the summary's boilerplate begins.
_HEADER_END_RE = re.compile(r"\[Date Uploaded|DOWNLOAD PDF", re.IGNORECASE)
_DOCKET_RE = re.compile(
    r"\b(A\.\s?M\.?|B\.\s?M\.?|A\.\s?C\.?|OCA Circular|Administrative Order|"
    r"Administrative Circular|Memorandum Order|Memorandum Circular|Bar Matter)"
    r"\s+No[s]?\.?\s*([A-Z0-9][A-Z0-9\-–/.]*[A-Z0-9])",
    re.IGNORECASE,  # "OCA Circular NO. 180-2022", "A.M No. 24-02-06-SC"
)
_DOCKET_LABELS: dict[str, str] = {
    "a.m": "A.M.",
    "b.m": "B.M.",
    "a.c": "A.C.",
    "oca circular": "OCA Circular",
    "administrative order": "Administrative Order",
    "administrative circular": "Administrative Circular",
    "memorandum order": "Memorandum Order",
    "memorandum circular": "Memorandum Circular",
    "bar matter": "Bar Matter",
}
_LEADING_NUMBER_RE = re.compile(r"^\s*(\d{3,5})\b")
_GR_RE = re.compile(r"\bG\.\s?R\.?\s+No", re.IGNORECASE)
# An A.M. rule number (A.M. No. 24-04-09-SC), as opposed to an administrative
# case against a judge or employee (A.M. No. P-26-466, RTJ-07-2063).
_AM_RULE_RE = re.compile(
    r"\bA\.\s?M\.?\s+No\.?\s*\d{2}-\d{1,2}-\d{1,2}-[A-Z]{2,3}\b", re.IGNORECASE,
)


@lru_cache(maxsize=1)
def _ssl_context() -> ssl.SSLContext:
    """certifi's roots plus the intermediate the server fails to send."""
    ctx = ssl.create_default_context(cafile=certifi.where())
    ctx.load_verify_locations(cafile=str(CERT_PATH))
    return ctx


def _clean_text(value: str) -> str:
    text = html_lib.unescape(value).replace("​", " ").replace("\xa0", " ")
    return re.sub(r"\s+", " ", text).strip()


def _summary_text(content_html: str) -> str:
    soup = BeautifulSoup(content_html, "lxml")
    for tag in soup(["script", "style"]):
        tag.decompose()
    return _clean_text(soup.get_text(" ", strip=True))


def extract_header(summary: str) -> str:
    """The part of the summary before its upload stamp / download button."""
    match = _HEADER_END_RE.search(summary)
    return summary[: match.start()].strip() if match else summary[:600].strip()


def extract_issuance_date(header: str) -> str | None:
    """Return the issuance date as ``Month D, YYYY``, or None.

    The LAST date in the header is the issuance date: titles can contain
    dates of their own ("from May 28, 2026 to May 27, 2027 OCA Circular No.
    102-2026. June 2, 2026").
    """
    matches = list(_DATE_RE.finditer(header))
    if not matches:
        return None
    m = matches[-1]
    month = m.group("m1") or m.group("m2")
    day = int(m.group("d1") or m.group("d2"))
    year = m.group("y1") or m.group("y2")
    try:
        parsed = datetime.strptime(f"{month.capitalize()} {day} {year}", "%B %d %Y")
    except ValueError:
        return None
    return f"{parsed:%B} {parsed.day}, {parsed.year}"


def _canonical_docket_label(raw: str) -> str:
    key = re.sub(r"\s+", " ", raw.replace(". ", ".")).strip().rstrip(".").lower()
    return _DOCKET_LABELS.get(key, raw)


def extract_docket(header: str, title: str, document_type: str) -> str | None:
    """Docket / issuance number, e.g. ``A.M. No. 08-08-7-SC``.

    The summary header is preferred over the post title: on A.M. posts the
    title has been seen to carry a different number from the header and the
    PDF (title 08-8-8-SC, header and file 08-8-7-SC).
    """
    for text in (header, title):
        match = _DOCKET_RE.search(text)
        if match:
            label = _canonical_docket_label(match.group(1))
            return f"{label} No. {match.group(2).rstrip('.')}"
    if document_type == "bar_matter":
        lead = _LEADING_NUMBER_RE.match(title)
        if lead:
            return f"B.M. No. {lead.group(1)}"
    return None


def pdf_links(content_html: str) -> list[str]:
    """Distinct PDF links that point at the SC site's own uploads."""
    soup = BeautifulSoup(content_html, "lxml")
    links: list[str] = []
    for anchor in soup.find_all("a", href=True):
        href = str(anchor["href"]).strip()
        parsed = urlparse(href)
        if (
            parsed.scheme == "https"
            and parsed.hostname == SC_HOST
            and parsed.path.startswith(UPLOADS_PREFIX)
            and parsed.path.lower().endswith(".pdf")
            and href not in links
        ):
            links.append(href)
    return links


def document_type_for(categories: list[int]) -> str | None:
    for category in CATEGORY_PRECEDENCE:
        if category in categories:
            return CATEGORY_DOCUMENT_TYPES[category]
    return None


def parse_post(post: dict[str, Any]) -> tuple[CandidateDoc | None, str | None]:
    """Turn one WordPress post into a candidate, or explain why not.

    Returns ``(candidate, None)`` or ``(None, skip_reason)``.
    """
    document_type = document_type_for(list(post.get("categories") or []))
    if document_type is None:
        return None, "unmapped_category"

    link = str(post.get("link") or "")
    if urlparse(link).hostname != SC_HOST:
        return None, "foreign_link"

    content_html = str((post.get("content") or {}).get("rendered") or "")
    pdfs = pdf_links(content_html)
    if not pdfs:
        return None, "no_pdf"
    if len(pdfs) > 1:
        # Bulletin hubs ("2027 Shari'ah Bar") link several unrelated PDFs.
        return None, "multiple_pdfs"

    title = _clean_text(str((post.get("title") or {}).get("rendered") or ""))
    header = extract_header(_summary_text(content_html))

    if document_type == "administrative_case":
        # The "resolutions" category also carries G.R. decisions and the
        # justices' separate opinions; decisions come from the E-Library and
        # Lawphil, and an opinion would dedup against its decision's G.R. No.
        if _GR_RE.search(header) or _GR_RE.search(title):
            return None, "gr_decision"
        if _AM_RULE_RE.search(header):
            document_type = "administrative_matter"

    issuance_date = extract_issuance_date(header)
    docket = extract_docket(header, title, document_type)
    if document_type == "bar_matter" and docket is None:
        # Passers' lists, rankings and notices share the bar category.
        return None, "bar_notice"

    # gr_no holds court docket numbers corpus-wide (extract_metadata puts
    # "A.M. No. ..." there too), which lets cross-source dedup match the same
    # A.M./B.M./A.C. matter from the E-Library. Circular and order numbers are
    # not dockets and stay out of it.
    gr_no = docket if docket and docket.startswith(DOCKET_GR_PREFIXES) else None
    citation = ", ".join(x for x in (docket, issuance_date) if x) or None

    candidate = CandidateDoc(
        url=link,
        title=title or docket,
        gr_no=gr_no,
        document_type=document_type,
        decision_date=issuance_date,
        court=COURT,
        metadata={
            "wp_post_id": post.get("id"),
            "pdf_url": pdfs[0],
            "docket_no": docket,
            "citation_text": citation,
            "posted_at": post.get("date"),
            "header": header,
            "authoritative_fields": list(AUTHORITATIVE_FIELDS),
        },
    )
    return candidate, None


def render_html(title: str, header: str, pages: list[str]) -> str:
    """A reader-friendly HTML rendering of the extracted PDF text."""
    parts = [f"<article><h1>{html_lib.escape(title)}</h1>"]
    if header:
        parts.append(f"<p class=\"issuance-header\">{html_lib.escape(header)}</p>")
    for number, text in enumerate(pages, start=1):
        paragraphs = "".join(
            f"<p>{html_lib.escape(block)}</p>"
            for block in re.split(r"\n\s*\n", text)
            if block.strip()
        )
        parts.append(f"<section data-page=\"{number}\">{paragraphs}</section>")
    parts.append("</article>")
    return "".join(parts)


class SCIssuancesFetcher(BaseFetcher):
    """Fetcher for Supreme Court issuances posted on sc.judiciary.gov.ph."""

    def _get_client(self) -> httpx.Client:
        return httpx.Client(
            timeout=settings.ingestion_fetch_timeout,
            # No "br": the server Brotli-encodes PDFs when offered, and httpx
            # cannot decode Brotli without the optional brotli package, so the
            # body arrived compressed and failed the %PDF magic check.
            headers={**DEFAULT_HEADERS, "Accept-Encoding": "gzip, deflate"},
            follow_redirects=True,
            verify=_ssl_context(),
        )

    def _listing_url(self, endpoint_url: str, page: int) -> str:
        parsed = urlparse(endpoint_url)
        query = {k: v[-1] for k, v in parse_qs(parsed.query).items()}
        query.update({
            "per_page": str(POSTS_PER_PAGE),
            "page": str(page),
            "orderby": "date",
            "order": "desc",
            "_fields": LIST_FIELDS,
        })
        return urlunparse(parsed._replace(query=urlencode(query)))

    def discover(
        self,
        endpoint_url: str,
        last_fetched_at: str | None = None,  # noqa: ARG002 — full listing is ~5 requests
    ) -> list[CandidateDoc]:
        """List every issuance post in the endpoint's categories, newest first.

        The whole listing is read on every run (about five requests):
        candidate dedup drops what is already known, and a full read cannot
        miss a post the way a ``modified_after`` window could after a failed
        run.
        """
        self._validate_url(endpoint_url)
        candidates: list[CandidateDoc] = []
        skipped: dict[str, int] = {}
        posts_seen = 0

        with self._get_client() as client:
            page = 1
            total_pages = 1
            while page <= min(total_pages, MAX_LISTING_PAGES):
                url = self._listing_url(endpoint_url, page)
                response = self._fetch_with_retry(client, url)
                if response.status_code != 200:
                    raise httpx.HTTPStatusError(
                        f"SC issuances listing returned HTTP {response.status_code}",
                        request=response.request,
                        response=response,
                    )
                posts = response.json()
                if not isinstance(posts, list):
                    raise StructuralChangeError(
                        endpoint_url, PARSER_TYPE, "posts endpoint did not return a list",
                    )
                total_pages = int(response.headers.get("X-WP-TotalPages", "1") or 1)
                posts_seen += len(posts)
                for post in posts:
                    candidate, reason = parse_post(post)
                    if candidate is not None:
                        candidates.append(candidate)
                    elif reason:
                        skipped[reason] = skipped.get(reason, 0) + 1
                page += 1

        if posts_seen and not candidates:
            raise StructuralChangeError(
                endpoint_url,
                PARSER_TYPE,
                f"{posts_seen} posts but none parsed (skipped: {skipped})",
            )

        logger.info(
            "SC issuances: %d candidates from %d posts (skipped: %s)",
            len(candidates),
            posts_seen,
            skipped,
        )
        return candidates

    def _post_for_url(self, client: httpx.Client, url: str) -> dict[str, Any]:
        slug = urlparse(url).path.rstrip("/").rsplit("/", 1)[-1]
        if not slug:
            raise ValueError(f"No post slug in {url}")
        api_url = f"{POSTS_API}?{urlencode({'slug': slug, '_fields': LIST_FIELDS})}"
        response = self._fetch_with_retry(client, api_url)
        response.raise_for_status()
        posts = response.json()
        if not isinstance(posts, list) or not posts:
            raise ValueError(f"SC issuance post not found for slug {slug!r}")
        post: dict[str, Any] = posts[0]
        return post

    def fetch_content(self, url: str) -> FetchedContent:
        """Download the post's PDF and extract its text page by page."""
        self._validate_url(url)
        with self._get_client() as client:
            post = self._post_for_url(client, url)
            candidate, reason = parse_post(post)
            if candidate is None:
                raise ValueError(f"SC issuance at {url} is not ingestible: {reason}")
            pdf_url = str(candidate.metadata["pdf_url"])
            self._validate_url(pdf_url)
            response = self._fetch_with_retry(client, pdf_url)
            response.raise_for_status()
            pdf_bytes = response.content

        if len(pdf_bytes) > MAX_PDF_BYTES:
            raise ValueError(f"PDF too large ({len(pdf_bytes)} bytes): {pdf_url}")
        if not pdf_bytes.startswith(b"%PDF"):
            raise ValueError(f"Not a PDF (magic bytes mismatch): {pdf_url}")

        extraction = ocr_client.extract_pdf(pdf_bytes, filename="issuance.pdf")
        page_rows = sorted(extraction.get("pages") or [], key=lambda p: p["page_number"])
        pages = [str(row.get("text") or "") for row in page_rows]
        total_words = sum(len(p.split()) for p in pages)
        if total_words < MIN_EXTRACTED_WORDS:
            raise ValueError(
                f"PDF text extraction produced {total_words} words: {pdf_url}",
            )

        ocr_pages = [row["page_number"] for row in page_rows if row.get("is_ocr")]
        confidence = float(extraction.get("confidence") or 0.0)
        document_type = candidate.document_type or ""
        header = str(candidate.metadata.get("header") or "")

        return FetchedContent(
            url=url,
            html=render_html(candidate.title or "", header, pages),
            content_type="application/pdf",
            fetched_at=datetime.now(UTC).isoformat(),
            raw_bytes=pdf_bytes,
            raw_extension="pdf",
            pages=pages,
            section_style="statute" if document_type in STATUTE_STYLE_TYPES else "decision",
            ocr_confidence=confidence if ocr_pages else None,
            extraction={
                "pdf_url": pdf_url,
                "total_pages": extraction.get("total_pages", len(pages)),
                "total_word_count": total_words,
                "has_text_layer": extraction.get("has_text_layer"),
                "ocr_pages": ocr_pages,
                "confidence": confidence,
            },
        )
