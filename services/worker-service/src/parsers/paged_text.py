"""LIBERTASIAN Worker Service — sections for page-structured sources (PDFs).

Joins per-page text into one document, splits it with the usual section
strategies, then gives every section the ``page_start`` / ``page_end`` it
spans (CLAUDE.md: segmentation must preserve original page boundaries).
"""

from __future__ import annotations

from bisect import bisect_right
from typing import Any

from .html_parser import _clean_text, extract_sections

PAGE_SEPARATOR = "\n\n"


def join_pages(pages: list[str]) -> tuple[str, list[int], list[int]]:
    """Join non-empty pages.

    Returns ``(text, starts, page_numbers)``: ``starts[i]`` is the offset in
    ``text`` where 1-based page ``page_numbers[i]`` begins. Blank pages are
    dropped but keep their numbering, so later pages stay correctly numbered.
    """
    parts: list[str] = []
    starts: list[int] = []
    numbers: list[int] = []
    offset = 0
    for number, raw in enumerate(pages, start=1):
        cleaned = _clean_text(raw)
        if not cleaned:
            continue
        if parts:
            offset += len(PAGE_SEPARATOR)
        starts.append(offset)
        numbers.append(number)
        parts.append(cleaned)
        offset += len(cleaned)
    return PAGE_SEPARATOR.join(parts), starts, numbers


def _page_at(offset: int, starts: list[int], numbers: list[int]) -> int:
    index = max(bisect_right(starts, offset) - 1, 0)
    return numbers[index]


def build_paged_sections(
    pages: list[str],
    document_type: str,
    style: str | None = None,
) -> tuple[str, list[dict[str, Any]]]:
    """Return ``(plain_text, sections)`` with page ranges on every section.

    A section whose text cannot be located (the splitter rewrote it) keeps
    ``page_start`` / ``page_end`` of None rather than a guessed range.
    """
    text, starts, numbers = join_pages(pages)
    if not text:
        return "", []

    sections = extract_sections(text, document_type, style=style)
    cursor = 0
    for section in sections:
        body = str(section.get("plain_text") or "")
        if not body:
            continue
        found = text.find(body, cursor)
        if found < 0:
            continue
        end = found + len(body) - 1
        section["page_start"] = _page_at(found, starts, numbers)
        section["page_end"] = _page_at(end, starts, numbers)
        cursor = found
    return text, sections
