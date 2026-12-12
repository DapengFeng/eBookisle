"""Generate a static search index from Project Gutenberg's public catalogue.

Run python tools/build_catalog.py to fetch only the compressed CSV feed, or
python tools/build_catalog.py /path/to/pg_catalog.csv.gz to use a local copy.
The CSV describes catalogue entries. It does not contain per-edition rights.
"""

import argparse
from collections import Counter
import csv
from datetime import date
import gzip
import io
import json
from pathlib import Path
import re
from urllib.request import urlopen


FEED = "https://www.gutenberg.org/cache/epub/feeds/pg_catalog.csv.gz"
OUTPUT = Path(__file__).resolve().parents[1] / "data" / "catalog.js"

# Pick one browse category per work. The original shelves often overlap.
# Give specific genres priority over broad historical or national shelves.
SHELVES = {
    "Children": ("Children & Young Adult Reading",),
    "Drama": ("Plays/Films/Dramas",),
    "Poetry": ("Poetry",),
    "Fiction": ("Novels", "Historical Novels", "Short Stories",
                "Science-Fiction & Fantasy", "Romance", "Crime, Thrillers and Mystery"),
    "Biography": ("Biographies",),
    "Travel": ("Travel Writing",),
    "Art": ("Art", "Architecture", "Music", "Fashion"),
    "Science": ("Engineering & Technology", "Mathematics", "Health & Medicine",
                "Nature/Gardening/Animals", "Environmental Issues", "Nutrition",
                "Psychiatry/Psychology", "Drugs/Alcohol/Pharmacology",
                "Research Methods/Statistics/Information Sys"),
    "Philosophy": ("Philosophy & Ethics",),
    "Religion": ("Religion/Spirituality",),
    "Society": ("Economics", "Sociology", "Politics", "Law & Criminology",
                "Business/Management", "Parenthood & Family Relations",
                "Teaching & Education", "Gender & Sexuality Studies",
                "Old Age & the Elderly", "Archaeology & Anthropology"),
    "Literature": ("Mythology, Legends & Folklore", "Humour", "Literature - Other",
                   "Essays, Letters & Speeches", "Classics of Literature"),
}
BY_SHELF = {name: group for group, names in SHELVES.items() for name in names}
PRIORITY = tuple(SHELVES)
SUBJECTS = (
    ("Children", re.compile(r"\b(juvenile|children's stories)\b")),
    ("Drama", re.compile(r"\bdrama\b")),
    ("Poetry", re.compile(r"\b(poetry|poems)\b")),
    ("Fiction", re.compile(r"\b(fiction|short stories|detective stories)\b")),
    ("Biography", re.compile(r"\bbiography\b")),
)


def category(record):
    shelves = {s[10:] for s in record["Bookshelves"].split("; ") if s.startswith("Category: ")}
    groups = {BY_SHELF[s] for s in shelves if s in BY_SHELF}
    if any(s.startswith("Science - ") for s in shelves):
        groups.add("Science")
    if groups:
        return next(group for group in PRIORITY if group in groups)

    subject = record["Subjects"].lower()
    for group, pattern in SUBJECTS:
        if pattern.search(subject):
            return group
    if any(s.startswith("History - ") for s in shelves):
        return "History"
    if any(s.endswith(" Literature") for s in shelves):
        return "Literature"

    # Library of Congress class as a fallback when genre labels are missing.
    loc = record["LoCC"].split(";")[0]
    for prefix, group in (("PZ", "Children"), (("BL", "BM", "BP", "BQ", "BR", "BS", "BT",
                                               "BV", "BX"), "Religion"),
                          ("B", "Philosophy"), (("C", "D", "E", "F", "U", "V"), "History"),
                          (("Q", "R", "S", "T"), "Science"), (("H", "J", "K", "L"), "Society"),
                          (("M", "N"), "Art"), ("P", "Literature")):
        if loc.startswith(prefix):
            return group
    return "Other"


def build_index(stream):
    records = csv.DictReader(stream)
    books, ids = [], set()
    for row in records:
        if row["Type"] != "Text":
            continue
        number = int(row["Text#"])
        title = " ".join(row["Title"].split())
        authors = " ".join(row["Authors"].split())
        languages = ",".join(code.strip() for code in row["Language"].split(";"))
        released = date.fromisoformat(row["Issued"]).isoformat()
        if number <= 0 or number in ids or not title or not languages:
            raise ValueError(f"Invalid or duplicate text record {number}")
        ids.add(number)
        books.append([number, title, authors, languages, category(row), released])
    if not books:
        raise ValueError("No text records found")
    return {"date": max(book[5] for book in books), "books": books}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("csv", type=Path, nargs="?", help="Local pg_catalog.csv or pg_catalog.csv.gz")
    args = parser.parse_args()
    if args.csv:
        raw = args.csv.read_bytes()
    else:
        with urlopen(FEED, timeout=90) as response:
            raw = response.read()
    if raw.startswith(b"\x1f\x8b"):
        raw = gzip.decompress(raw)
    result = build_index(io.StringIO(raw.decode("utf-8-sig"), newline=""))

    # An external classic script also works when index.html is opened via file://.
    payload = json.dumps(result, ensure_ascii=False, separators=(",", ":"))
    payload = payload.replace("<", r"\u003c").replace("\u2028", r"\u2028").replace("\u2029", r"\u2029")
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    tmp = OUTPUT.with_suffix(".tmp")
    tmp.write_bytes(("window.PG_CATALOG=" + payload + ";\n").encode("utf-8"))
    tmp.replace(OUTPUT)

    books = result["books"]
    languages = Counter(code for book in books for code in book[3].split(","))
    print(f"{len(books):,} texts, {len(languages)} languages, latest release {result['date']}")
    print(languages.most_common(12))
    print(Counter(book[4] for book in books))
    print(f"{OUTPUT.name} ({OUTPUT.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
