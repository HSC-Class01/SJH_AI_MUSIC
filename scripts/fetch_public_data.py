#!/usr/bin/env python3
"""Collect public music-industry records from data.go.kr into a static dashboard snapshot."""
from __future__ import annotations

import json
import os
import sys
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import requests

API_URL = "https://apis.data.go.kr/1741000/online_music_services/info"
OUTPUT = Path("public/data/public-data.json")
DATASET_NAME = "행정안전부_문화_온라인음악서비스제공업 조회서비스"
SOURCE_URL = "https://www.data.go.kr/data/15154879/openapi.do"


def find_records(value: Any) -> list[dict[str, Any]]:
    if isinstance(value, list):
        rows = [item for item in value if isinstance(item, dict)]
        if rows:
            return rows
        for item in value:
            found = find_records(item)
            if found:
                return found
    elif isinstance(value, dict):
        # Common shapes used by data.go.kr APIs.
        for key in ("items", "item", "data", "list", "row", "records"):
            if key in value:
                found = find_records(value[key])
                if found:
                    return found
        for child in value.values():
            found = find_records(child)
            if found:
                return found
    return []


def find_total(value: Any) -> int | None:
    if isinstance(value, dict):
        for key in ("totalCount", "total_count", "total"):
            raw = value.get(key)
            if raw is not None:
                try:
                    return int(raw)
                except (TypeError, ValueError):
                    pass
        for child in value.values():
            found = find_total(child)
            if found is not None:
                return found
    elif isinstance(value, list):
        for child in value:
            found = find_total(child)
            if found is not None:
                return found
    return None


def main() -> int:
    key = os.getenv("DATA_GO_KR_SERVICE_KEY", "").strip()
    if not key:
        print("DATA_GO_KR_SERVICE_KEY is not configured; keeping the dashboard in preparation state.")
        return 0

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    all_records: list[dict[str, Any]] = []
    total_count: int | None = None
    page = 1
    page_size = 100

    while page <= 100:
        response = requests.get(
            API_URL,
            params={
                "serviceKey": key,
                "pageNo": page,
                "numOfRows": page_size,
                "returnType": "json",
            },
            timeout=30,
        )
        response.raise_for_status()
        try:
            payload = response.json()
        except ValueError as exc:
            raise RuntimeError("API did not return JSON. Check the service key and API response format.") from exc

        result_code = None
        result_message = None
        if isinstance(payload, dict):
            header = payload.get("header") or payload.get("response", {}).get("header", {})
            if isinstance(header, dict):
                result_code = header.get("resultCode") or header.get("result_code")
                result_message = header.get("resultMsg") or header.get("resultMessage")
        if result_code not in (None, "00", "0", 0):
            raise RuntimeError(f"data.go.kr API error {result_code}: {result_message or 'Unknown API error'}")

        records = find_records(payload)
        if total_count is None:
            total_count = find_total(payload)
        if not records:
            if page == 1:
                raise RuntimeError("API returned no recognizable records. Inspect the API response schema.")
            break
        all_records.extend(records)
        if len(records) < page_size or (total_count is not None and len(all_records) >= total_count):
            break
        page += 1
        time.sleep(0.2)

    snapshot = {
        "status": "ready",
        "source": "data.go.kr",
        "sourceUrl": SOURCE_URL,
        "datasetName": DATASET_NAME,
        "fetchedAt": datetime.now(timezone.utc).isoformat(),
        "totalCount": total_count if total_count is not None else len(all_records),
        "records": all_records,
        "message": "공공데이터포털 API에서 수집한 원자료입니다.",
    }
    OUTPUT.write_text(json.dumps(snapshot, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Saved {len(all_records)} records to {OUTPUT}")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as error:
        print(f"Collection failed: {error}", file=sys.stderr)
        raise SystemExit(1)
