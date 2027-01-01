"""Validate FileSure's CSV and build an offline search index."""
import csv
import json
import sys
from datetime import date
from pathlib import Path


def load_companies(source):
    items = []
    with source.open(encoding="utf-8-sig", newline="") as stream:
        for row in csv.DictReader(stream):
            old = row["old_name"].strip()
            item = {
                "name": row["name"].strip(),
                "code": row["company_number"].strip(),
                "state": row["state"].strip(),
                "status": row["status"].strip(),
                "incorporated": date.fromisoformat(row["incorporated"]).isoformat(),
                "capital": int(row["paid_up_capital_inr"]),
                "old": [old] if old else [],
            }
            if any(value == "" for value in item.values()):
                raise ValueError(f"Missing field in record {len(items) + 1}")
            items.append(item)
    if len(items) != 600 or len({item["code"] for item in items}) != 600:
        raise ValueError("Expected 600 records with distinct company numbers")
    return items


if __name__ == "__main__":
    source = Path(sys.argv[1])
    records = load_companies(source)
    data = json.dumps(records, ensure_ascii=False, indent=2)
    Path("companies.csv").write_bytes(source.read_bytes())
    Path("data.js").write_text(
        f"const registry = {data};\n"
        'if (typeof module !== "undefined") module.exports = registry;\n',
        encoding="utf-8",
    )
