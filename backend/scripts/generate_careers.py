#!/usr/bin/env python3
"""Régénère careers.csv à partir des infobox de Wikipédia en français.

Pour chaque joueur de players.csv, lit la rubrique « parcours senior » (ou « parcours pro »)
de son article : clubs, années et prêts, dans l'ordre chronologique. Les clubs sont rattachés
à leur identifiant Wikidata. Un joueur dont l'infobox n'est pas exploitable garde ses lignes
actuelles, et il est signalé en fin d'exécution.

Usage : python3 backend/scripts/generate_careers.py   (Python 3.9+, sans dépendance)
"""
import csv
import json
import re
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

RESOURCES = Path(__file__).resolve().parent.parent / "src/main/resources"
ENTITY = "http://www.wikidata.org/entity/"
HEADERS = {"User-Agent": "foot-guessr-data/1.0", "Accept": "application/json"}
WIKIPEDIA = "https://fr.wikipedia.org/w/api.php"
SPARQL = "https://query.wikidata.org/sparql"
COLUMNS = ["player", "playerLabel", "club", "clubLabel", "startYear", "endYear", "loan"]

LOAN = "\x01"
YEAR = r"(?:18|19|20)\d\d"
# La cellule entière doit être une période : « 1899 Hoffenheim » est un nom de club
PERIOD = re.compile(rf"\W*(?:(depuis)\s*)?({YEAR})\s*(?:([-–—/])\s*({YEAR}|\d\d)?)?\W*", re.I)

# Articles qui désignent le club omnisports au lieu de sa section football
CLUB_ALIASES = {"Q3091261": "Q7156"}  # FC Barcelone


# --- Accès réseau ---

def post(url, params):
    data = urllib.parse.urlencode(params).encode()
    for _ in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, data, HEADERS), timeout=60) as response:
                return json.load(response)
        except urllib.error.HTTPError as error:
            if error.code != 429:
                raise
            time.sleep(int(error.headers.get("Retry-After") or 10))
    raise RuntimeError(f"Trop de requêtes vers {url}, réessayer plus tard.")


def sparql(query):
    bindings = post(SPARQL, {"query": query})["results"]["bindings"]
    return [{key: cell["value"] for key, cell in row.items()} for row in bindings]


def values(ids):
    return " ".join(f"wd:{qid}" for qid in ids)


def query_pages(titles, **params):
    """Interroge les articles par lots de 50 ; associe chaque titre demandé à sa page finale."""
    pages = {}
    for i in range(0, len(titles), 50):
        batch = titles[i:i + 50]
        query = post(WIKIPEDIA, {"action": "query", "format": "json", "formatversion": 2, "redirects": 1,
                                 "titles": "|".join(batch), **params})["query"]
        renamed = {r["from"]: r["to"] for key in ("normalized", "redirects") for r in query.get(key, [])}
        by_title = {page["title"]: page for page in query["pages"]}
        for title in batch:
            final = title
            for _ in range(3):
                final = renamed.get(final, final)
            pages[title] = by_title.get(final, {})
        time.sleep(1)
    return pages


# --- Lecture de l'infobox ---

def split_cells(text):
    """Découpe sur les « | » de premier niveau, hors liens et modèles."""
    cells, depth, current = [], 0, ""
    for token in re.findall(r"\[\[|\]\]|\{\{|\}\}|.", text, re.S):
        if token in ("[[", "{{"):
            depth += 1
        elif token in ("]]", "}}"):
            if depth == 0:
                break  # fin de l'infobox
            depth -= 1
        if token == "|" and depth == 0:
            cells.append(current)
            current = ""
        else:
            current += token
    return cells + [current]


def simplify(text):
    """Retire notes et modèles de mise en forme, et remplace {{Prêt}} par un marqueur."""
    text = re.sub(r"<!--.*?-->|<ref[^>/]*/>|<ref.*?</ref>", "", text, flags=re.S)
    text = re.sub(r"\{\{\s*prêt\s*(\|[^{}]*)?\}\}|→|\(\s*(?:en )?prêt\s*\)", LOAN, text, flags=re.I)
    text = re.sub(r"&nbsp;|&#160;", " ", text)
    text = re.sub(r"&ndash;|&mdash;", "-", text)
    previous = None
    while previous != text:
        previous = text
        text = re.sub(r"\{\{\s*(?:nobr|nowrap|small|smaller|petit|unité)\s*\|([^{}]*)\}\}", r"\1", text, flags=re.I)
        text = re.sub(r"\{\{(?!\s*(?:trois|deux|quatre|parcours|nobr|nowrap|small|petit|unité))[^{}]*\}\}", "", text, flags=re.I)
    return text


def plain(text):
    text = re.sub(r"\[\[(?:[^\[\]|]*\|)?([^\[\]|]*)\]\]", r"\1", text)
    return re.sub(r"<[^>]*>|'{2,}|" + LOAN, "", text).strip()


def career_of(wikitext):
    """Renvoie [(titre du club ou None, nom affiché, début, fin, prêt)] dans l'ordre de l'infobox."""
    field = re.search(r"\|\s*parcours (?:senior|pro)\s*=\s*\{\{\s*(?:\w+ colonnes|parcours (?:senior|pro))",
                      wikitext, re.I)
    if not field:
        return []
    cells = split_cells(simplify(wikitext[field.end():]))

    steps = []
    for period_cell, club_cell in zip(cells, cells[1:]):
        period = PERIOD.fullmatch(plain(period_cell))
        name = plain(club_cell)
        if not period or PERIOD.fullmatch(name) or not re.search(r"[^\W\d]", name) or name.lower().startswith("total"):
            continue
        since, start, dash, end = period.groups()
        start = int(start)
        if end:
            end = int(end) if len(end) == 4 else start // 100 * 100 + int(end)
            if end < start:
                end += 100
        elif not dash and not since:
            end = start
        link = re.search(r"\[\[([^\[\]|#]+)", club_cell)
        steps.append((link and link.group(1).strip(), name, start, end, LOAN in period_cell + club_cell))
    return steps


# --- Génération ---

def main():
    lines = (RESOURCES / "players.csv").read_text(encoding="utf-8-sig").splitlines()[1:]
    players = [(line.split(";")[0].rsplit("/", 1)[-1], line.split(";")[1]) for line in lines]

    current, labels, club_names = {}, {}, {}
    with open(RESOURCES / "careers.csv", encoding="utf-8-sig", newline="") as file:
        for row in csv.DictReader(file):
            qid = row["player"].rsplit("/", 1)[-1]
            row["loan"] = row.get("loan") or "0"
            current.setdefault(qid, []).append(row)
            labels[qid] = row["playerLabel"]
            club_names[row["club"].rsplit("/", 1)[-1]] = row["clubLabel"]

    titles = {row["p"].rsplit("/", 1)[-1]: row["t"] for row in sparql(
        "SELECT ?p ?t WHERE { VALUES ?p { %s } ?a schema:about ?p; "
        "schema:isPartOf <https://fr.wikipedia.org/>; schema:name ?t }" % values(q for q, _ in players))}
    articles = query_pages(list(titles.values()), prop="revisions", rvprop="content", rvslots="main")
    careers = {}
    for qid, _ in players:
        revisions = articles.get(titles.get(qid), {}).get("revisions")
        careers[qid] = career_of(revisions[0]["slots"]["main"]["content"]) if revisions else []

    club_titles = sorted({step[0] for steps in careers.values() for step in steps if step[0]})
    club_pages = query_pages(club_titles, prop="pageprops", ppprop="wikibase_item")
    club_ids = {title: page.get("pageprops", {}).get("wikibase_item") for title, page in club_pages.items()}

    unknown = sorted({qid for qid in club_ids.values() if qid and qid not in club_names})
    for i in range(0, len(unknown), 300):
        for row in sparql('SELECT ?c ?l WHERE { VALUES ?c { %s } ?c rdfs:label ?l FILTER(lang(?l) = "fr") }'
                          % values(unknown[i:i + 300])):
            club_names[row["c"].rsplit("/", 1)[-1]] = row["l"]

    rows, kept, unlinked = [], [], []
    for qid, name in players:
        if not careers[qid]:
            kept.append(name)
            rows += sorted(current.get(qid, []), key=lambda r: (r["startYear"], r["endYear"] or "9999"))
            continue
        for title, shown, start, end, loan in careers[qid]:
            club = club_ids.get(title)
            club = CLUB_ALIASES.get(club, club)
            if not club:
                # Club sans article : identifiant stable dérivé de son nom
                unlinked.append(f"{name} : {shown}")
                club = "local-" + re.sub(r"\W+", "-", shown.lower()).strip("-")
            rows.append({"player": ENTITY + qid, "playerLabel": labels.get(qid, name), "club": ENTITY + club,
                         "clubLabel": club_names.setdefault(club, shown).replace(",", " "),
                         "startYear": start, "endYear": end or "", "loan": int(loan)})

    with open(RESOURCES / "careers.csv", "w", encoding="utf-8", newline="") as file:
        writer = csv.DictWriter(file, COLUMNS, lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)

    print(f"{len(rows)} lignes, dont {sum(int(r['loan']) for r in rows)} prêts.")
    print(f"Lignes actuelles conservées ({len(kept)}) : {', '.join(kept)}")
    print(f"Clubs sans article ({len(unlinked)}) : {', '.join(unlinked)}")


if __name__ == "__main__":
    main()
