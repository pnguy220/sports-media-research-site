"""Generate site aggregates from the coded workbook and reviewed corrections."""

import argparse
from collections import Counter
from decimal import Decimal
import json
from pathlib import Path
import posixpath
import re
import unicodedata
from urllib.parse import urlsplit
import xml.etree.ElementTree as ET
from zipfile import ZipFile


ROOT = Path(__file__).resolve().parents[1]
SHEET_NAME = "nikebball_all_posts"
FIELDS = {
    "visual": "Visual Gender",
    "promotional": "Promotional Gender",
    "content": "Content Focus",
}
GENDER_CODES = {"Female", "Male", "Mixed", "None", "Unknown"}
REVIEWED_LEADERS = {
    "basketball": ("Caitlin Clark", "Ja Morant", "Sabrina Ionescu", "A'ja Wilson", "Devin Booker"),
    "soccer": ("Cristiano Ronaldo", "Kylian Mbappé", "Erling Braut Haaland", "Lauren James", "Vinícius Jr."),
}
ADDITIONAL_QUIZ_NAMES = {
    "basketball": (
        "AJ Dybantsa", "Diana Taurasi", "Jalen Brunson", "JuJu Watkins",
        "Kevin Durant", "Kobe Bryant", "Victor Wembanyama",
    ),
    "soccer": (
        "Alexia Putellas", "Alyssa Thompson", "Désiré Doué", "Naomi Girma",
        "Patri Guijarro", "Salma Paralluelo", "Sophia Wilson",
    ),
}


def text_runs(element):
    return "".join(run.text or "" for run in element.findall(".//{*}t"))


def workbook_rows(path):
    """Read named columns from the research workbook without modifying it."""
    with ZipFile(path) as workbook:
        def xml(member):
            return ET.fromstring(workbook.read(member))

        sheets = xml("xl/workbook.xml").find("{*}sheets")
        sheet = next(element for element in sheets if element.get("name") == SHEET_NAME)
        sheet_id = sheet.get("{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id")
        target = next(
            rel.get("Target") for rel in xml("xl/_rels/workbook.xml.rels")
            if rel.get("Id") == sheet_id
        )
        member = target.lstrip("/") if target.startswith("/") else posixpath.join("xl", target)
        strings = (
            [text_runs(item) for item in xml("xl/sharedStrings.xml")]
            if "xl/sharedStrings.xml" in workbook.namelist() else []
        )
        header = {}
        for row in xml(member).findall(".//{*}row"):
            values = {}
            for cell in row.findall("{*}c"):
                column = cell.get("r").rstrip("0123456789")
                value = cell.findtext("{*}v", "")
                if cell.get("t") == "s":
                    value = strings[int(value)]
                elif cell.get("t") == "inlineStr":
                    value = text_runs(cell)
                values[column] = value.strip()
            if row.get("r") == "1":
                header = values
                required = {"post_url", "username", "Athlete Name", "likes", "post_type", *FIELDS.values()}
                if not required.issubset(header.values()):
                    raise ValueError("The coded worksheet is missing required columns.")
            else:
                yield {name: values.get(column, "") for column, name in header.items()}


def post_location(url):
    parts = urlsplit(url)
    match = re.fullmatch(r"/(p|reel)/([A-Za-z0-9_-]+)/?", parts.path)
    if parts.scheme != "https" or parts.hostname not in {"instagram.com", "www.instagram.com"} or not match:
        raise ValueError(f"Unexpected Instagram post URL: {url}")
    return match.groups()


def corrected_posts(workbook_path, overrides):
    """Apply reviewed changes by shortcode before any aggregation."""
    seen = set()
    for post in workbook_rows(workbook_path):
        if not post["post_url"]:
            continue
        _, shortcode = post_location(post["post_url"])
        if shortcode in seen:
            raise ValueError(f"Duplicate post: {shortcode}")
        seen.add(shortcode)

        username = post["username"].lower()
        if username == "nikebasketball":
            account = "basketball"
        elif username in {"", "nikefootball", "nikesoccer"}:
            # Soccer usernames are blank in the supplied combined workbook.
            account = "soccer"
        else:
            raise ValueError(f"Unexpected username for {shortcode}: {username}")

        for field, (before, after) in overrides.get(shortcode, {}).get("codes", {}).items():
            if post.get(field) not in {before, after}:
                raise ValueError(f"{shortcode}: unexpected source value for {field}")
            post[field] = after
        yield account, post

    missing = overrides.keys() - seen
    if missing:
        raise ValueError(f"Reviewed posts missing from workbook: {sorted(missing)}")


def name_key(name):
    """Treat accents, case, and a trailing period as spelling variants."""
    letters = unicodedata.normalize("NFKD", name.strip().rstrip(".").casefold())
    return "".join(letter for letter in letters if not unicodedata.combining(letter))


def athlete_quiz(account, posts):
    names_per_post = [
        {name_key(name) for name in post["Athlete Name"].split(",")} - {"", "none", "unknown"}
        for post in posts
    ]
    counts = Counter(name for names in names_per_post for name in names)
    leaders = sorted(
        ((name, counts[name_key(name)]) for name in REVIEWED_LEADERS[account]),
        key=lambda item: (-item[1], item[0]),
    )
    reviewed = {name_key(name) for name, _ in leaders}
    if leaders[-1][1] < 1 or any(
        count >= leaders[-1][1] for name, count in counts.items() if name not in reviewed
    ):
        raise ValueError(f"Review the {account} athlete list against the new name counts.")

    highest_likes = -1
    highest_names = []
    for post in posts:
        if not post["likes"]:
            continue
        likes = Decimal(post["likes"])
        if not likes.is_finite() or likes < 0 or likes != int(likes):
            raise ValueError(f"Invalid like count in {account}: {likes}")
        if likes > highest_likes:
            highest_likes = int(likes)
            highest_names = [post["Athlete Name"]]
        elif likes == highest_likes:
            highest_names.append(post["Athlete Name"])
    if len(highest_names) != 1 or name_key(highest_names[0]) in {"", "none", "unknown"}:
        raise ValueError(f"Review the {account} most-liked post before publishing the quiz.")

    choices = {
        name_key(name): name for name in (*REVIEWED_LEADERS[account], *ADDITIONAL_QUIZ_NAMES[account])
    }
    if choices.keys() - counts.keys():
        raise ValueError(f"A {account} quiz option is absent from the coded sample.")
    winner = choices.setdefault(name_key(highest_names[0]), highest_names[0])
    return {
        "leaders": leaders,
        "choices": sorted(choices.values(), key=name_key),
        "most_liked": {"name": winner, "likes": highest_likes},
    }


def build_study(workbook_path, overrides):
    study = {
        account: {"total": 0, **{key: Counter() for key in FIELDS}}
        for account in ("basketball", "soccer")
    }
    accounts = {account: [] for account in study}
    for account, post in corrected_posts(workbook_path, overrides):
        stats = study[account]
        accounts[account].append(post)
        stats["total"] += 1
        for key, field in FIELDS.items():
            code = post.get(field, "")
            if not code or (key in {"visual", "promotional"} and code not in GENDER_CODES):
                raise ValueError(f"Invalid {field} code in {post['post_url']}: {code!r}")
            stats[key][code] += 1
    for account, posts in accounts.items():
        study[account]["athlete_quiz"] = athlete_quiz(account, posts)
    return study


def build_explorer(workbook_path, overrides, study):
    """Export the fields used by the local explorer."""
    posts = []
    for account, post in corrected_posts(workbook_path, overrides):
        path, shortcode = post_location(post["post_url"])
        labels = {name_key(name): name for name in study[account]["athlete_quiz"]["choices"]}
        names = [name.strip() for name in post["Athlete Name"].split(",") if name.strip()]
        posts.append({
            "id": shortcode,
            "url": f"https://www.instagram.com/{path}/{shortcode}/",
            "sport": account.title(),
            "names": ", ".join(dict.fromkeys(labels.get(name_key(name), name) for name in names)),
            "format": post["post_type"],
            **{key: post[field] for key, field in FIELDS.items()},
        })
    return posts


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("workbook", type=Path)
    args = parser.parse_args()
    overrides = json.loads((ROOT / "data/coding-overrides.json").read_text(encoding="utf-8"))
    study = build_study(args.workbook, overrides)
    explorer = build_explorer(args.workbook, overrides, study)
    (ROOT / "src/study.json").write_text(json.dumps(study, indent=2) + "\n", encoding="utf-8")
    (ROOT / "src/posts.json").write_text(json.dumps(explorer, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
