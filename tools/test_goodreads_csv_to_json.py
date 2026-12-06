import csv
import json
import re
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import goodreads_csv_to_json as conv

ROOT = Path(__file__).resolve().parents[1]

HEADER = [
    "Book Id",
    "Title",
    "Author",
    "ISBN",
    "ISBN13",
    "My Rating",
    "Date Read",
    "Bookshelves",
    "Exclusive Shelf",
    "My Review",
    "Private Notes",
]


def row(**fields):
    base = {name: "" for name in HEADER}
    base.update(fields)
    return base


class ConvertTests(unittest.TestCase):
    def test_shelves_order_isbn_and_private_fields(self):
        rows = [
            row(**{
                "Book Id": "1",
                "Title": "Older",
                "Author": "Ann",
                "ISBN": '="0553380168"',
                "ISBN13": '="9780553380163"',
                "My Rating": "4",
                "Date Read": "2023/06/01",
                "Bookshelves": "owned, favorites",
                "Exclusive Shelf": "read",
                "My Review": "REVIEW_SENTINEL_do_not_copy",
                "Private Notes": "PRIVATE_NOTE_SENTINEL",
            }),
            row(**{
                "Book Id": "2",
                "Title": "Newest, with a comma",
                "Author": "Bea",
                "ISBN": '="080533029X"',
                "ISBN13": '=""',
                "My Rating": "0",
                "Date Read": "2024/12/15",
                "Bookshelves": "favorites",
                "Exclusive Shelf": "read",
            }),
            row(**{
                "Book Id": "3",
                "Title": "Same day, later row",
                "Author": "Cy",
                "ISBN": "",
                "ISBN13": "9780451524935",
                "My Rating": "5",
                "Date Read": "2024/12/15",
                "Bookshelves": "sci-fi",
                "Exclusive Shelf": "read",
            }),
            row(**{
                "Book Id": "4",
                "Title": "Undated",
                "Author": "Dee",
                "My Rating": "",
                "Date Read": "",
                "Bookshelves": "my-favorites, owned",
                "Exclusive Shelf": "read",
            }),
            row(**{
                "Book Id": "5",
                "Title": "Now",
                "Author": "Eve",
                "My Rating": "2",
                "Bookshelves": "currently-reading, favorites",
                "Exclusive Shelf": "currently-reading",
            }),
            row(**{
                "Book Id": "6",
                "Title": "Queued favorite",
                "Author": "Fay",
                "My Rating": "0",
                "Bookshelves": "to-read, Favorites",
                "Exclusive Shelf": "to-read",
            }),
            row(**{
                "Book Id": "7",
                "Title": "Not a favorite shelf",
                "Author": "Gus",
                "Bookshelves": "favorite-books",
                "Exclusive Shelf": "to-read",
            }),
            row(),
        ]
        payload = conv.convert_rows(rows, "2026-11-01")
        self.assertEqual(payload["generated"], "2026-11-01")
        shelves = payload["shelves"]
        self.assertEqual(
            [book["title"] for book in shelves["currently-reading"]],
            ["Now"],
        )
        self.assertEqual(
            [book["title"] for book in shelves["read"]],
            ["Newest, with a comma", "Same day, later row", "Older", "Undated"],
        )
        self.assertEqual(
            [book["title"] for book in shelves["favorites"]],
            ["Older", "Newest, with a comma", "Now", "Queued favorite"],
        )
        older = shelves["read"][2]
        self.assertEqual(list(older.keys()), ["title", "author", "image", "link", "rating"])
        self.assertEqual(
            older["image"],
            "https://covers.openlibrary.org/b/isbn/9780553380163-M.jpg?default=false",
        )
        self.assertEqual(older["link"], "https://www.goodreads.com/book/show/1")
        self.assertEqual(older["rating"], 4)
        newest = shelves["read"][0]
        self.assertEqual(
            newest["image"],
            "https://covers.openlibrary.org/b/isbn/080533029X-M.jpg?default=false",
        )
        self.assertEqual(newest["rating"], 0)
        plain = shelves["read"][1]
        self.assertEqual(
            plain["image"],
            "https://covers.openlibrary.org/b/isbn/9780451524935-M.jpg?default=false",
        )
        self.assertEqual(shelves["read"][3]["image"], "")
        self.assertEqual(shelves["read"][3]["rating"], 0)
        encoded = json.dumps(payload)
        self.assertNotIn("REVIEW_SENTINEL_do_not_copy", encoded)
        self.assertNotIn("PRIVATE_NOTE_SENTINEL", encoded)
        self.assertNotIn("My Review", encoded)
        self.assertNotIn("Private Notes", encoded)

    def test_decimal_rating_is_a_whole_star(self):
        payload = conv.convert_rows([
            row(**{
                "Book Id": "9",
                "Title": "Decimal",
                "Author": "Ann",
                "My Rating": "4.0",
                "Date Read": "2024/01/01",
                "Exclusive Shelf": "read",
            }),
            row(**{
                "Book Id": "10",
                "Title": "Unrated",
                "Author": "Bea",
                "My Rating": "0",
                "Exclusive Shelf": "currently-reading",
            }),
        ], "2026-11-01")
        self.assertEqual(payload["shelves"]["read"][0]["rating"], 4)
        self.assertIsInstance(payload["shelves"]["read"][0]["rating"], int)
        self.assertEqual(payload["shelves"]["currently-reading"][0]["rating"], 0)

    def test_cli_round_trip_strips_excel_isbn_and_rejects_a_short_header(self):
        with tempfile.TemporaryDirectory() as tmp:
            folder = Path(tmp)
            source = folder / "library.csv"
            with source.open("w", encoding="utf-8-sig", newline="") as handle:
                writer = csv.DictWriter(handle, fieldnames=HEADER)
                writer.writeheader()
                writer.writerow(row(**{
                    "Book Id": "42",
                    "Title": "Exported",
                    "Author": "Jo",
                    "ISBN": '="014143984X"',
                    "ISBN13": '=""',
                    "My Rating": "3",
                    "Date Read": "2024-01-02",
                    "Bookshelves": "favorites",
                    "Exclusive Shelf": "read",
                    "My Review": "do not keep this review",
                    "Private Notes": "do not keep this note",
                }))
            out = folder / "books.json"
            self.assertEqual(
                conv.main([str(source), "-o", str(out), "--offline", "--overrides", ""]),
                0,
            )
            payload = json.loads(out.read_text(encoding="utf-8"))
            self.assertRegex(payload["generated"], r"^\d{4}-\d{2}-\d{2}$")
            book = payload["shelves"]["read"][0]
            self.assertEqual(book["title"], "Exported")
            self.assertEqual(
                book["image"],
                "https://covers.openlibrary.org/b/isbn/014143984X-M.jpg?default=false",
            )
            self.assertEqual(book["rating"], 3)
            self.assertNotIn("do not keep this review", out.read_text(encoding="utf-8"))
            self.assertNotIn("do not keep this note", out.read_text(encoding="utf-8"))

            short = folder / "short.csv"
            short.write_text("Title,Author\nHi,Jo\n", encoding="utf-8")
            with self.assertRaises(SystemExit):
                conv.load_csv(short)

    def test_published_books_json_shape(self):
        path = Path(__file__).resolve().parents[1] / "passion" / "books.json"
        raw = path.read_text(encoding="utf-8")
        payload = json.loads(raw)
        self.assertEqual(set(payload), {"generated", "shelves"})
        self.assertRegex(payload["generated"], r"^\d{4}-\d{2}-\d{2}$")
        shelves = payload["shelves"]
        self.assertEqual(list(shelves), ["currently-reading", "read", "favorites"])
        self.assertIsInstance(shelves["currently-reading"], list)
        self.assertIsInstance(shelves["read"], list)
        self.assertGreater(len(shelves["read"]), 0)
        self.assertIsInstance(shelves["favorites"], list)
        self.assertGreater(len(shelves["favorites"]), 0)
        for needle in ("My Review", "Private Notes", "Bookshelves", "Date Read", "Exclusive Shelf", "Date Added"):
            self.assertNotIn(needle, raw)
        for books in shelves.values():
            for book in books:
                self.assertEqual(list(book), ["title", "author", "image", "link", "rating"])
                self.assertIsInstance(book["rating"], int)
                self.assertGreaterEqual(book["rating"], 0)
                self.assertLessEqual(book["rating"], 5)
                self.assertRegex(book["link"], r"^https://www\.goodreads\.com/book/show/[0-9]+$")
                self.assertTrue(
                    book["image"] == ""
                    or re.fullmatch(
                        r"https://covers\.openlibrary\.org/b/(isbn/[0-9X]{10,13}|id/[0-9]+)-M\.jpg\?default=false"
                        r"|/images/passion/reading/covers/[a-z0-9-]+\.jpg",
                        book["image"],
                    )
                )
                if book["image"].startswith("/"):
                    self.assertTrue((ROOT / book["image"].lstrip("/")).is_file(), book["image"])
        # Most books should carry a real cover; the cloth cover is the exception.
        every = [book for books in shelves.values() for book in books]
        with_cover = [book for book in every if book["image"]]
        self.assertGreater(len(with_cover), len(every) // 2)

    def test_checked_in_overrides_are_open_library_covers(self):
        overrides = conv.load_overrides(conv.DEFAULT_OVERRIDES)
        self.assertGreater(len(overrides), 0)
        for book_id, url in overrides.items():
            self.assertTrue(book_id.isdigit())
            if url.startswith("/"):
                self.assertRegex(url, r"^/images/passion/reading/covers/[a-z0-9-]+\.jpg$")
                self.assertTrue((ROOT / url.lstrip("/")).is_file(), url)
            elif url:
                self.assertRegex(url, r"^https://covers\.openlibrary\.org/b/id/[0-9]+-M\.jpg\?default=false$")


JPEG = b"\xff\xd8\xff\xe0" + b"\0" * 4000


class FakeOpenLibrary:
    """Answers cover and search URLs from tables; records every request."""

    def __init__(self, images=None, searches=None, fail=False):
        self.images = images or {}
        self.searches = searches or {}
        self.fail = fail
        self.calls = []

    def __call__(self, url):
        self.calls.append(url)
        if self.fail:
            raise conv.LookupFailed("network down")
        if url.startswith(conv.SEARCH_URL):
            query = dict(conv.urllib.parse.parse_qsl(conv.urllib.parse.urlsplit(url).query))
            docs = self.searches.get((query.get("title"), query.get("author")), [])
            return 200, json.dumps({"docs": docs}).encode("utf-8")
        if url in self.images:
            return self.images[url]
        return 404, b""


ISBN_URL = "https://covers.openlibrary.org/b/isbn/9780451524935-M.jpg?default=false"


class CoverFallbackTests(unittest.TestCase):
    def resolver(self, fake, **kwargs):
        return conv.CoverResolver(fetch=fake, delay=0, **kwargs)

    def test_isbn_cover_is_kept_when_it_exists(self):
        fake = FakeOpenLibrary(images={ISBN_URL: (200, JPEG)})
        url = self.resolver(fake).resolve("1", "Nineteen Eighty-Four", "George Orwell", ISBN_URL)
        self.assertEqual(url, ISBN_URL)
        self.assertEqual(fake.calls, [ISBN_URL])

    def test_missing_isbn_cover_falls_back_to_title_search(self):
        found = conv.id_cover_url(123)
        fake = FakeOpenLibrary(
            images={found: (200, JPEG)},
            searches={("The First 2000 Years", "W. Cleon Skousen"): [
                {"title": "The first 2000 years", "author_name": ["W. Cleon Skousen"], "cover_i": 123},
            ]},
        )
        url = self.resolver(fake).resolve(
            "2", "The First 2,000 Years: From Adam to Abraham (Book 1)", "W. Cleon Skousen", ISBN_URL
        )
        self.assertEqual(url, found)

    def test_no_isbn_uses_search_and_strips_by_author(self):
        found = conv.id_cover_url(77)
        fake = FakeOpenLibrary(
            images={found: (200, JPEG)},
            searches={("A Christmas Carol", None): [
                {"title": "A Christmas Carol", "author_name": ["Charles Dickens"], "cover_i": 77},
            ]},
        )
        url = self.resolver(fake).resolve("3", "A Christmas Carol by Charles Dickens", "Charles Dickens", "")
        self.assertEqual(url, found)

    def test_search_rejects_other_authors_and_other_titles(self):
        fake = FakeOpenLibrary(
            images={conv.id_cover_url(5): (200, JPEG), conv.id_cover_url(6): (200, JPEG)},
            searches={("Tactical Barbell 2", None): [
                {"title": "Tactical Barbell 2", "author_name": ["Someone Else"], "cover_i": 5},
                {"title": "Tactical Barbell", "author_name": ["K. Black"], "cover_i": 6},
                {"title": "Tactical Barbell 2", "author_name": ["K. Black"]},
            ]},
        )
        url = self.resolver(fake).resolve("4", "Tactical Barbell 2: Conditioning", "K. Black", "")
        self.assertEqual(url, "")

    def test_volume_in_the_subtitle_must_match(self):
        three = conv.id_cover_url(33)
        fake = FakeOpenLibrary(
            images={conv.id_cover_url(22): (200, JPEG), three: (200, JPEG)},
            searches={("Jim Henson's The Dark Crystal", "Brian Froud"): [
                {"title": "Jim Henson's The Dark Crystal", "subtitle": "Creation Myths Vol. 2",
                 "author_name": ["Brian Froud"], "cover_i": 22},
                {"title": "Jim Henson's The Dark Crystal", "author_name": ["Brian Froud"], "cover_i": 44},
                {"title": "Jim Henson's The Dark Crystal", "subtitle": "Creation Myths Vol. III",
                 "author_name": ["Brian Froud"], "cover_i": 33},
            ]},
        )
        url = self.resolver(fake).resolve(
            "11", "Jim Henson's The Dark Crystal: Creation Myths, Volume 3", "Brian Froud", ""
        )
        self.assertEqual(url, three)
        self.assertEqual(conv.volume_number("Shogun: Part Two"), 2)
        self.assertIsNone(conv.volume_number("The Hobbit"))

    def test_placeholder_or_tiny_image_is_not_a_cover(self):
        found = conv.id_cover_url(9)
        fake = FakeOpenLibrary(
            images={ISBN_URL: (200, b"GIF89a" + b"\0" * 20), found: (200, b"<html>not an image</html>" * 100)},
            searches={("Book", "Ann Author"): [
                {"title": "Book", "author_name": ["Ann Author"], "cover_i": 9},
            ]},
        )
        self.assertEqual(self.resolver(fake).resolve("5", "Book", "Ann Author", ISBN_URL), "")

    def test_override_wins_without_any_request(self):
        chosen = conv.id_cover_url(42)
        fake = FakeOpenLibrary(images={ISBN_URL: (200, JPEG)})
        resolver = self.resolver(fake, overrides={"6": chosen})
        self.assertEqual(resolver.resolve("6", "Any", "Writer", ISBN_URL), chosen)
        self.assertEqual(fake.calls, [])

    def test_empty_override_means_no_cover(self):
        found = conv.id_cover_url(12)
        fake = FakeOpenLibrary(
            images={ISBN_URL: (200, JPEG), found: (200, JPEG)},
            searches={("Book", "Ann Author"): [{"title": "Book", "author_name": ["Ann Author"], "cover_i": 12}]},
        )
        resolver = self.resolver(fake, overrides={"13": ""})
        self.assertEqual(resolver.resolve("13", "Book", "Ann Author", ISBN_URL), "")
        self.assertEqual(fake.calls, [])
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "overrides.json"
            path.write_text(json.dumps({"13": ""}), encoding="utf-8")
            self.assertEqual(conv.load_overrides(path), {"13": ""})

    def test_network_failure_keeps_the_old_isbn_behavior(self):
        fake = FakeOpenLibrary(fail=True)
        resolver = self.resolver(fake)
        self.assertEqual(resolver.resolve("7", "Book", "Ann Author", ISBN_URL), ISBN_URL)
        self.assertEqual(resolver.resolve("8", "Book", "Ann Author", ""), "")
        self.assertEqual(resolver.cache, {})

    def test_server_error_is_treated_like_a_network_failure(self):
        fake = FakeOpenLibrary(images={ISBN_URL: (503, b"")})
        self.assertEqual(self.resolver(fake).resolve("9", "Book", "Ann", ISBN_URL), ISBN_URL)

    def test_cache_skips_repeat_requests_and_expires(self):
        found = conv.id_cover_url(11)
        searches = {("Book", "Ann Author"): [{"title": "Book", "author_name": ["Ann Author"], "cover_i": 11}]}
        with tempfile.TemporaryDirectory() as tmp:
            cache = Path(tmp) / "cache.json"
            first = FakeOpenLibrary(images={found: (200, JPEG)}, searches=searches)
            resolver = self.resolver(first, cache_path=cache, today=conv.date(2026, 12, 6))
            self.assertEqual(resolver.resolve("10", "Book", "Ann Author", ISBN_URL), found)
            resolver.save()
            self.assertGreater(len(first.calls), 0)

            second = FakeOpenLibrary(fail=True)
            again = self.resolver(second, cache_path=cache, today=conv.date(2026, 12, 13))
            self.assertEqual(again.resolve("10", "Book", "Ann Author", ISBN_URL), found)
            self.assertEqual(second.calls, [])

            later = FakeOpenLibrary(fail=True)
            stale = self.resolver(later, cache_path=cache, today=conv.date(2027, 6, 1))
            self.assertEqual(stale.resolve("10", "Book", "Ann Author", ISBN_URL), ISBN_URL)
            self.assertGreater(len(later.calls), 0)

    def test_convert_rows_uses_the_resolver_and_overrides_file(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "overrides.json"
            path.write_text(json.dumps({
                "_comment": "ignored",
                "21": "https://covers.openlibrary.org/b/id/321-M.jpg?default=false",
            }), encoding="utf-8")
            overrides = conv.load_overrides(path)
            bad = Path(tmp) / "bad.json"
            bad.write_text(json.dumps({"22": "https://example.com/x.jpg"}), encoding="utf-8")
            with self.assertRaises(SystemExit):
                conv.load_overrides(bad)
            for wrong in ("/elsewhere/x.jpg", "/images/passion/reading/covers/../x.jpg", "covers/x.jpg"):
                bad.write_text(json.dumps({"22": wrong}), encoding="utf-8")
                with self.assertRaises(SystemExit):
                    conv.load_overrides(bad)
            local = Path(tmp) / "local.json"
            local.write_text(json.dumps({"24": "/images/passion/reading/covers/a-book.jpg"}), encoding="utf-8")
            self.assertEqual(conv.load_overrides(local), {"24": "/images/passion/reading/covers/a-book.jpg"})
        fake = FakeOpenLibrary()
        payload = conv.convert_rows([
            row(**{"Book Id": "21", "Title": "Picked", "Author": "Ann", "Exclusive Shelf": "read"}),
            row(**{"Book Id": "23", "Title": "Nothing", "Author": "Bea", "Exclusive Shelf": "read",
                   "ISBN13": "9780451524935"}),
        ], "2026-12-06", conv.CoverResolver(fetch=fake, overrides=overrides, delay=0))
        images = {book["title"]: book["image"] for book in payload["shelves"]["read"]}
        self.assertEqual(images["Picked"], "https://covers.openlibrary.org/b/id/321-M.jpg?default=false")
        self.assertEqual(images["Nothing"], "")

    def test_names_and_titles_normalize(self):
        self.assertEqual(conv.author_last_name("Henrik  Sorensen"), "sorensen")
        self.assertEqual(conv.author_last_name("Martin Luther King Jr."), "king")
        self.assertEqual(conv.author_last_name("José Saramago"), "saramago")
        self.assertEqual(conv.clean_title("Lonesome Dove (Lonesome Dove, #1)"), "Lonesome Dove")
        self.assertEqual(conv.title_key("The First 2,000 Years"), "first 2000 years")
        self.assertTrue(conv.author_matches("C.S. Lewis", ["C. S. Lewis"]))
        self.assertFalse(conv.author_matches("", ["Anyone"]))


if __name__ == "__main__":
    unittest.main()
