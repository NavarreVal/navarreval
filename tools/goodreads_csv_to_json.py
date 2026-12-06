#!/usr/bin/env python3
"""Convert a Goodreads library export CSV into passion/books.json.

Usage:
    python3 tools/goodreads_csv_to_json.py LIBRARY.csv -o passion/books.json

The reading page loads /passion/books.json when that file is present.
currently-reading and read come from the Exclusive Shelf column. favorites
are rows whose Bookshelves list includes the favorites shelf. read is
ordered by Date Read, newest first. The generated field is the UTC date of
the run.

Covers come from covers.openlibrary.org, or from self-hosted files listed in
the overrides, picked in this order:
  1. tools/cover_overrides.json (Goodreads Book Id -> cover URL), checked in.
     An empty string there means "no cover" (keep the cloth cover). A
     /images/passion/reading/covers/<slug>.jpg path is a self-hosted cover.
  2. The Open Library ISBN cover, when it exists.
  3. An Open Library title search, kept only when the normalized author last
     name and the cleaned title both match.
  4. No image (the page shows its cloth cover).
Lookups are sequential, carry a User-Agent, pause between requests, and are
cached (default ~/.cache/navarreval/openlibrary-covers.json). Any network
failure falls back to the plain ISBN cover URL, as before. Pass --offline to
skip every lookup.

Only title, author, image, link, and rating are written. Review text and
private notes are never copied. Do not commit the JSON until it is ready
to publish.
"""

from __future__ import annotations

import argparse
import csv
import json
import os
import re
import sys
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

REQUIRED_COLUMNS = (
    "Book Id",
    "Title",
    "Author",
    "ISBN",
    "ISBN13",
    "My Rating",
    "Date Read",
    "Bookshelves",
    "Exclusive Shelf",
)

_ISBN13 = re.compile(r"^[0-9]{13}$")
_ISBN10 = re.compile(r"^[0-9]{9}[0-9X]$")


def unwrap_isbn(value: str) -> str:
    """Strip the ="..." wrapping Goodreads uses so spreadsheets keep the ISBN."""
    text = (value or "").strip()
    if text.startswith('="') and text.endswith('"') and len(text) >= 2:
        text = text[2:-1]
    elif text.startswith("="):
        text = text[1:].strip().strip('"')
    text = re.sub(r"[\s-]", "", text).upper()
    if _ISBN13.fullmatch(text) or _ISBN10.fullmatch(text):
        return text
    return ""


def cover_url(isbn13: str, isbn: str) -> str:
    chosen = unwrap_isbn(isbn13) or unwrap_isbn(isbn)
    if not chosen:
        return ""
    return "https://covers.openlibrary.org/b/isbn/" + chosen + "-M.jpg?default=false"


COVER_HOST = "https://covers.openlibrary.org/"
SEARCH_URL = "https://openlibrary.org/search.json"
USER_AGENT = "NavarreVal.com reading-page cover lookup (+https://navarreval.com)"
# Covers CAPT supplied are self-hosted here and referenced site-relative.
LOCAL_COVER = re.compile(r"^/images/passion/reading/covers/[a-z0-9][a-z0-9-]*\.(?:jpg|png|webp)$")
DEFAULT_OVERRIDES = Path(__file__).resolve().parent / "cover_overrides.json"
DEFAULT_CACHE = Path(os.path.expanduser("~/.cache/navarreval/openlibrary-covers.json"))
POSITIVE_TTL_DAYS = 90
NEGATIVE_TTL_DAYS = 14
MIN_IMAGE_BYTES = 1000
_SUFFIXES = {"jr", "sr", "ii", "iii", "iv", "phd", "md"}
_TITLE_ARTICLES = {"the", "a", "an"}


class LookupFailed(Exception):
    """The network or Open Library had a problem; keep the old behavior."""


def id_cover_url(cover_id: int) -> str:
    return COVER_HOST + "b/id/" + str(int(cover_id)) + "-M.jpg?default=false"


def normalize(text: str) -> str:
    text = unicodedata.normalize("NFKD", text or "")
    text = "".join(ch for ch in text if not unicodedata.combining(ch))
    text = text.casefold().replace("&", " and ")
    text = re.sub(r"(?<=[0-9]),(?=[0-9])", "", text)
    return " ".join(re.sub(r"[^0-9a-z]+", " ", text).split())


def author_last_name(author: str) -> str:
    tokens = [t for t in normalize(author).split() if t not in _SUFFIXES]
    return tokens[-1] if tokens else ""


def clean_title(title: str, author: str = "") -> str:
    """Drop series parens, subtitles, and a trailing 'by Author'."""
    text = re.sub(r"\([^)]*\)|\[[^\]]*\]", " ", title or "")
    text = re.split(r"[:|~]", text, maxsplit=1)[0]
    if author:
        text = re.sub(r"\s+by\s+" + re.escape(author.strip()) + r"\s*$", "", text, flags=re.I)
    return " ".join(text.split())


_NUMBER_WORDS = {
    "one": 1, "two": 2, "three": 3, "four": 4, "five": 5,
    "six": 6, "seven": 7, "eight": 8, "nine": 9, "ten": 10,
    "i": 1, "ii": 2, "iii": 3, "iv": 4, "v": 5,
    "vi": 6, "vii": 7, "viii": 8, "ix": 9, "x": 10,
}
_VOLUME = re.compile(r"\b(?:vol|volume|book|part)\s+([0-9]+|[a-z]+)\b")


def volume_number(title: str):
    """The volume, book, or part number a title names, or None."""
    for match in _VOLUME.finditer(normalize(title)):
        word = match.group(1)
        if word.isdigit():
            return int(word)
        if word in _NUMBER_WORDS:
            return _NUMBER_WORDS[word]
    return None


def title_key(title: str) -> str:
    tokens = normalize(title).split()
    while tokens and tokens[0] in _TITLE_ARTICLES:
        tokens = tokens[1:]
    return " ".join(tokens)


def author_matches(author: str, names) -> bool:
    last = author_last_name(author)
    if not last:
        return False
    for name in names or []:
        if last in normalize(name).split():
            return True
    return False


def looks_like_image(body: bytes) -> bool:
    if len(body) < MIN_IMAGE_BYTES:
        return False
    return (
        body[:3] == b"\xff\xd8\xff"
        or body[:8] == b"\x89PNG\r\n\x1a\n"
        or body[:6] in (b"GIF87a", b"GIF89a")
        or (body[:4] == b"RIFF" and body[8:12] == b"WEBP")
    )


def http_fetch(url: str, timeout: float = 20.0):
    """Return (status, body). HTTP errors are answers; transport errors raise."""
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            return response.status, response.read()
    except urllib.error.HTTPError as error:
        return error.code, b""
    except (urllib.error.URLError, OSError, ValueError) as error:
        raise LookupFailed(str(error)) from error


def load_overrides(path: Path | None) -> dict:
    if path is None or not Path(path).is_file():
        return {}
    data = json.loads(Path(path).read_text(encoding="utf-8"))
    overrides = {}
    for key, value in data.items():
        if key.startswith("_"):
            continue
        # An empty string means "no cover": the page shows its cloth cover and
        # no ISBN or search cover is ever used for that book.
        # A site-relative /images/passion/reading/covers/ path is a self-hosted cover.
        ok = isinstance(value, str) and (
            value == "" or value.startswith(COVER_HOST) or LOCAL_COVER.fullmatch(value)
        )
        if not key.isdigit() or not ok:
            raise SystemExit(
                "Bad cover override for " + key + ": use a " + COVER_HOST
                + ' URL, a /images/passion/reading/covers/ path, or ""'
            )
        overrides[key] = value
    return overrides


class CoverResolver:
    """Pick a covers.openlibrary.org image for one book, politely and with a cache."""

    def __init__(self, fetch=http_fetch, cache_path: Path | None = None,
                 overrides: dict | None = None, delay: float = 0.5, today: date | None = None):
        self.fetch = fetch
        self.cache_path = Path(cache_path) if cache_path else None
        self.overrides = dict(overrides or {})
        self.delay = delay
        self.today = today or datetime.now(timezone.utc).date()
        self.cache = {}
        self._last_request = 0.0
        if self.cache_path and self.cache_path.is_file():
            try:
                self.cache = json.loads(self.cache_path.read_text(encoding="utf-8"))
            except (OSError, ValueError):
                self.cache = {}

    def save(self) -> None:
        if not self.cache_path:
            return
        try:
            self.cache_path.parent.mkdir(parents=True, exist_ok=True)
            self.cache_path.write_text(json.dumps(self.cache, indent=1, sort_keys=True), encoding="utf-8")
        except OSError:
            pass

    def _cached(self, key: str):
        entry = self.cache.get(key)
        if not isinstance(entry, dict) or "value" not in entry:
            return False, None
        try:
            checked = date.fromisoformat(entry.get("checked", ""))
        except ValueError:
            return False, None
        ttl = POSITIVE_TTL_DAYS if entry["value"] else NEGATIVE_TTL_DAYS
        if self.today - checked > timedelta(days=ttl):
            return False, None
        return True, entry["value"]

    def _store(self, key: str, value) -> None:
        self.cache[key] = {"value": value, "checked": self.today.isoformat()}

    def _get(self, url: str):
        wait = self.delay - (time.monotonic() - self._last_request)
        if wait > 0:
            time.sleep(wait)
        try:
            return self.fetch(url)
        finally:
            self._last_request = time.monotonic()

    def cover_ok(self, url: str) -> bool:
        """True for a real image, False for a missing one. Raises LookupFailed."""
        hit, value = self._cached("img:" + url)
        if hit:
            return bool(value)
        status, body = self._get(url)
        if status == 200:
            ok = looks_like_image(body)
        elif status in (404, 410):
            ok = False
        else:
            raise LookupFailed("HTTP " + str(status))
        self._store("img:" + url, ok)
        return ok

    def search(self, title: str, author: str):
        """Open Library cover id for this title and author, or None."""
        wanted = clean_title(title, author)
        # A volume named only in the subtitle ("Creation Myths, Volume 3") must
        # also appear in the match, or every volume gets the same cover.
        volume = None
        unseries = re.sub(r"\([^)]*\)|\[[^\]]*\]", " ", title or "")
        if volume_number(wanted) is None:
            volume = volume_number(unseries)
        key = "search:" + title_key(wanted) + "|" + author_last_name(author)
        if volume is not None:
            key += "|v" + str(volume)
        if not title_key(wanted) or not author_last_name(author):
            return None
        hit, value = self._cached(key)
        if hit:
            return value
        found = None
        query_title = re.sub(r"(?<=[0-9]),(?=[0-9])", "", wanted)
        query_author = " ".join(author.split())
        queries = [{"title": query_title, "author": query_author}, {"title": query_title}]
        for params in queries:
            params = dict(params, fields="title,subtitle,author_name,cover_i", limit="10")
            status, body = self._get(SEARCH_URL + "?" + urllib.parse.urlencode(params))
            if status != 200:
                raise LookupFailed("search HTTP " + str(status))
            try:
                docs = json.loads(body.decode("utf-8")).get("docs") or []
            except ValueError as error:
                raise LookupFailed("bad search JSON") from error
            for doc in docs:
                if not doc.get("cover_i") or int(doc["cover_i"]) <= 0:
                    continue
                if title_key(clean_title(doc.get("title") or "")) != title_key(wanted):
                    continue
                if not author_matches(author, doc.get("author_name")):
                    continue
                if volume is not None and volume_number(
                    (doc.get("title") or "") + " " + (doc.get("subtitle") or "")
                ) != volume:
                    continue
                found = int(doc["cover_i"])
                break
            if found:
                break
        self._store(key, found)
        return found

    def resolve(self, book_id: str, title: str, author: str, isbn_url: str) -> str:
        if book_id in self.overrides:
            return self.overrides[book_id]
        try:
            if isbn_url and self.cover_ok(isbn_url):
                return isbn_url
            cover_id = self.search(title, author)
            if cover_id:
                url = id_cover_url(cover_id)
                if self.cover_ok(url):
                    return url
        except LookupFailed:
            return isbn_url
        return ""


def rating_value(value: str) -> int:
    text = (value or "").strip()
    if not text:
        return 0
    try:
        number = float(text)
    except ValueError:
        return 0
    if number < 0:
        return 0
    # Goodreads writes whole stars as "4" or "4.0". 0 means unrated.
    return int(number)


def parse_read_date(value: str):
    text = (value or "").strip()
    if not text:
        return None
    for fmt in ("%Y/%m/%d", "%Y-%m-%d"):
        try:
            return datetime.strptime(text, fmt).date()
        except ValueError:
            continue
    return None


def shelf_tokens(value: str) -> list[str]:
    return [part.strip().casefold() for part in (value or "").split(",") if part.strip()]


def book_from_row(row: dict, resolver: CoverResolver | None = None) -> dict | None:
    title = (row.get("Title") or "").strip()
    author = (row.get("Author") or "").strip()
    book_id = (row.get("Book Id") or "").strip()
    if not title and not book_id:
        return None
    link = ""
    if book_id.isdigit():
        link = "https://www.goodreads.com/book/show/" + book_id
    image = cover_url(row.get("ISBN13") or "", row.get("ISBN") or "")
    if resolver is not None:
        image = resolver.resolve(book_id, title, author, image)
    return {
        "title": title,
        "author": author,
        "image": image,
        "link": link,
        "rating": rating_value(row.get("My Rating") or ""),
    }


def convert_rows(rows: list[dict], generated: str, resolver: CoverResolver | None = None) -> dict:
    currently = []
    read_items = []
    favorites = []
    for index, row in enumerate(rows):
        book = book_from_row(row, resolver)
        if book is None:
            continue
        exclusive = (row.get("Exclusive Shelf") or "").strip().casefold()
        if exclusive == "currently-reading":
            currently.append(dict(book))
        elif exclusive == "read":
            read_items.append((parse_read_date(row.get("Date Read") or ""), index, dict(book)))
        if "favorites" in shelf_tokens(row.get("Bookshelves") or ""):
            favorites.append(dict(book))
    read_items.sort(
        key=lambda item: (item[0] is not None, item[0] or date.min, -item[1]),
        reverse=True,
    )
    return {
        "generated": generated,
        "shelves": {
            "currently-reading": currently,
            "read": [item[2] for item in read_items],
            "favorites": favorites,
        },
    }


def load_csv(path: Path) -> list[dict]:
    with path.open(newline="", encoding="utf-8-sig") as handle:
        reader = csv.DictReader(handle)
        if reader.fieldnames:
            reader.fieldnames = [name.strip() for name in reader.fieldnames]
        names = reader.fieldnames or []
        missing = [name for name in REQUIRED_COLUMNS if name not in names]
        if missing:
            raise SystemExit("Missing CSV columns: " + ", ".join(missing))
        return list(reader)


def dumps(payload: dict) -> str:
    return json.dumps(payload, indent=2, ensure_ascii=False) + "\n"


def _offline_fetch(url: str):
    raise LookupFailed("offline")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Convert a Goodreads library export CSV into passion/books.json."
    )
    parser.add_argument("csv", help="Path to the Goodreads library export CSV")
    parser.add_argument(
        "-o",
        "--output",
        help="Output path. Prints to stdout when omitted.",
    )
    parser.add_argument(
        "--offline",
        action="store_true",
        help="Skip Open Library lookups and use plain ISBN cover URLs.",
    )
    parser.add_argument(
        "--overrides",
        default=str(DEFAULT_OVERRIDES),
        help="Cover overrides JSON (Goodreads Book Id -> covers.openlibrary.org URL).",
    )
    parser.add_argument(
        "--cache",
        default=str(DEFAULT_CACHE),
        help="Lookup cache path.",
    )
    args = parser.parse_args(argv)
    generated = datetime.now(timezone.utc).date().isoformat()
    rows = load_csv(Path(args.csv))
    overrides = load_overrides(Path(args.overrides) if args.overrides else None)
    if args.offline:
        resolver = CoverResolver(fetch=_offline_fetch, overrides=overrides, delay=0)
    else:
        resolver = CoverResolver(cache_path=Path(args.cache), overrides=overrides)
    payload = convert_rows(rows, generated, resolver)
    resolver.save()
    text = dumps(payload)
    if args.output:
        Path(args.output).write_text(text, encoding="utf-8")
    else:
        sys.stdout.write(text)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
