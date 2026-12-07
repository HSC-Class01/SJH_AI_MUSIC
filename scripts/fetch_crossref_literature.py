#!/usr/bin/env python3
"""Refresh scholarly metadata on AI-generated music from Crossref's public REST API.

This script collects bibliographic metadata and abstracts only. It does not infer or
invent study findings, participant counts, or preference statistics.
"""
import json
import re
import time
from datetime import datetime, timezone
from html import unescape
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "public" / "data" / "literature.json"
QUERIES = [
    "AI generated music listener preference",
    "AI music disclosure label listener perception",
    "artificial intelligence music authenticity emotion",
    "AI generated music attitudes audience",
]
AI_TERMS = (
    "ai-generated", "ai generated", "artificial intelligence",
    "generative ai", "machine-generated", "machine generated",
    "algorithmic composition", "computer-generated",
)
USER_AGENT = "SONAR-AI-Music-Research/1.0 (public scholarly metadata collector)"


def clean_text(value: str) -> str:
    value = re.sub(r"<[^>]+>", " ", value or "")
    value = unescape(value)
    return re.sub(r"\s+", " ", value).strip()


def first_string(value):
    if isinstance(value, list):
        return clean_text(value[0]) if value else ""
    return clean_text(value) if isinstance(value, str) else ""


def year_from(item):
    for key in ("published-print", "published-online", "published", "created"):
        parts = item.get(key, {}).get("date-parts", [])
        if parts and parts[0] and isinstance(parts[0][0], int):
            return str(parts[0][0])
    return "연도 미확인"


def get_crossref(query):
    params = urlencode({
        "query.bibliographic": query,
        "rows": 20,
        "select": "DOI,title,author,published,published-print,published-online,created,container-title,URL,abstract,publisher,type",
    })
    url = "https://api.crossref.org/works?" + params
    request = Request(url, headers={"User-Agent": USER_AGENT, "Accept": "application/json"})
    with urlopen(request, timeout=30) as response:
        payload = json.loads(response.read().decode("utf-8"))
    return payload.get("message", {}).get("items", [])


def convert(item):
    title = first_string(item.get("title"))
    if not title or "music" not in title.lower():
        return None
    lower = title.lower()
    if not any(term in lower for term in AI_TERMS):
        return None
    if any(term in lower for term in ("music education", "emotion recognition", "royalties", "dna sequences", "hauntology", "deep learning")):
        return None
    if not any(term in lower for term in ("listener", "audience", "preference", "perception", "attitude", "label", "disclosure", "attribution", "consumption intention", "response", "authenticity", "enjoyment", "willingness", "evaluation", "acceptance", "devalue", "fairness")):
        return None
    doi = clean_text(item.get("DOI", ""))
    abstract = clean_text(item.get("abstract", ""))[:600]
    authors = item.get("author", [])
    author_names = []
    for author in authors[:5]:
        name = " ".join(part for part in (author.get("given", ""), author.get("family", "")) if part).strip()
        if name:
            author_names.append(name)
    if len(authors) > 5:
        author_names.append("외")
    author_line = ", ".join(author_names) if author_names else "저자 정보 미확인"
    venue = first_string(item.get("container-title")) or first_string(item.get("publisher")) or "출판처 미확인"
    url = clean_text(item.get("URL", "")) or (f"https://doi.org/{doi}" if doi else "")
    if not url:
        return None
    return {
        "title": title,
        "type": "연구논문",
        "year": year_from(item),
        "publisher": f"{venue} · Crossref",
        "tags": "자동수집,공개 문헌,AI 음악",
        "summary": f"Crossref 공개 서지 메타데이터. 저자: {author_line}. 초록은 공개된 경우에만 표시합니다.",
        "finding": ("공개 초록(연구 결과의 독립 검증이나 수치 추출 아님): " + abstract)
            if abstract else "초록이 공개 메타데이터에 포함되지 않았습니다. 연구 결과·표본·통계는 원문 확인이 필요합니다.",
        "url": url,
        "sample": "Crossref 서지 메타데이터 자동수집; 표본 수는 원문 확인 전 미기재",
        "doi": doi,
    }


def main():
    by_doi = {}
    for query in QUERIES:
        try:
            items = get_crossref(query)
        except Exception as exc:
            print(f"Crossref query skipped ({query!r}): {exc}")
            continue
        for item in items:
            record = convert(item)
            if not record:
                continue
            key = record["doi"].lower() if record["doi"] else record["title"].lower()
            if key not in by_doi:
                by_doi[key] = record
        time.sleep(1.2)

    records = sorted(by_doi.values(), key=lambda row: (row["year"], row["title"]), reverse=True)[:15]
    result = {
        "updatedAt": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "source": "Crossref REST API",
        "records": records,
    }
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {len(records)} public metadata records to {OUTPUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
