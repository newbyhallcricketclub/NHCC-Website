#!/usr/bin/env python3
"""Write data/matches.json for the website from the Play-Cricket API.

Run by .github/workflows/matches.yml every Sunday afternoon (in October to
March only the first Sunday of the month calls Play-Cricket). Needs the repository secret
PLAY_CRICKET_API_TOKEN (the same key the socials automation uses).

Only senior teams are included; junior teams are never shown on the site.
Uses the standard library only, so the workflow needs no pip install.

Test without the API:  python scripts/update_matches.py --sample path/to/sample_data
"""
from __future__ import annotations

import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request
from datetime import date, datetime, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

SITE_ID = "4561"            # Play-Cricket site ID
CLUB_ID = SITE_ID           # Play-Cricket club ID (same as the site ID for us)
TEAMS = {"1st XI", "2nd XI"}  # team names as they appear on Play-Cricket
KEEP = 6                    # entries kept of each kind (the page shows four)
SCORECARD = "https://newbyhall.play-cricket.com/website/results/{id}"
API = "https://play-cricket.com/api/v2"
OUT = Path(__file__).resolve().parent.parent / "data" / "matches.json"
KEEPALIVE_DAYS = 25         # rewrite at least this often, so GitHub keeps the schedule running
OFF_SEASON = {10, 11, 12, 1, 2, 3}  # months when scheduled runs only check on the first Sunday

OUTCOME = {"draw": "Draw", "tie": "Tie", "abandoned": "Abandoned",
           "cancelled": "Cancelled", "conceded": "Conceded", "win": "Won", "loss": "Lost"}


def api_get(path: str, **params) -> dict:
    token = os.environ.get("PLAY_CRICKET_API_TOKEN", "").strip()
    if not token:
        sys.exit("PLAY_CRICKET_API_TOKEN is not set. Add it as a repository secret (see README).")
    params["api_token"] = token
    req = urllib.request.Request(f"{API}/{path}?{urllib.parse.urlencode(params)}",
                                 headers={"User-Agent": "newbyhallcricketclub.com website"})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:      # never print the URL: it contains the key
        sys.exit(f"Play-Cricket {path} failed: HTTP {e.code}")
    except Exception as e:
        sys.exit(f"Play-Cricket {path} failed: {type(e).__name__}")


def load_sample(folder: Path, name: str) -> dict:
    return json.loads((folder / name).read_text())


def row_date(row: dict) -> date | None:
    try:
        return datetime.strptime(str(row.get("match_date")), "%d/%m/%Y").date()
    except ValueError:
        return None


def ours(row: dict) -> tuple[str, str, bool] | None:
    """(our team name, our team id, home?) if the row is one of our included teams."""
    for side, home in (("home", True), ("away", False)):
        if str(row.get(f"{side}_club_id")) == CLUB_ID:
            name = str(row.get(f"{side}_team_name", "")).strip()
            return (name, str(row.get(f"{side}_team_id", "")), home) if name in TEAMS else None
    return None


def opponent(row: dict, home: bool) -> str:
    side = "away" if home else "home"
    club = str(row.get(f"{side}_club_name", "")).strip()
    team = str(row.get(f"{side}_team_name", "")).strip()
    return club if team in ("", "1st XI") else f"{club} {team}"


def live(row: dict) -> bool:
    return str(row.get("status", "")).lower() != "deleted" and str(row.get("published", "Yes")).lower() == "yes"


def outcome(row: dict, team_id: str) -> str:
    """Same rule as the socials automation: W/L apply to the team in result_applied_to."""
    code = str(row.get("result", "")).upper()
    applied = str(row.get("result_applied_to", ""))
    if code == "W":
        return "win" if applied == team_id else "loss"
    if code == "L":
        return "loss" if applied == team_id else "win"
    return {"D": "draw", "T": "tie", "A": "abandoned", "N": "abandoned",
            "C": "cancelled", "CON": "conceded"}.get(code, "")


def build(matches: list[dict], results: list[dict], today: date) -> dict:
    fixtures = []
    for r in matches:
        o, d = ours(r), row_date(r)
        if not o or not d or d < today or not live(r):
            continue
        team, _, home = o
        fixtures.append({"date": d.isoformat(), "time": str(r.get("match_time") or "").strip(),
                         "team": team, "opponent": opponent(r, home), "home": home,
                         "competition": str(r.get("competition_name") or "").strip()})
    fixtures.sort(key=lambda f: (f["date"], f["time"]))

    done = []
    for r in results:
        o, d = ours(r), row_date(r)
        if not o or not d or not live(r):
            continue
        team, team_id, home = o
        result = outcome(r, team_id)
        if not result:
            continue                         # not entered yet
        done.append({"date": d.isoformat(), "team": team, "opponent": opponent(r, home),
                     "summary": OUTCOME[result], "url": SCORECARD.format(id=r.get("id"))})
    done.sort(key=lambda x: x["date"], reverse=True)
    return {"fixtures": fixtures[:KEEP], "results": done[:KEEP]}


def main() -> None:
    today = datetime.now(ZoneInfo("Europe/London")).date()
    season = today.year
    if len(sys.argv) == 3 and sys.argv[1] == "--sample":
        folder = Path(sys.argv[2])
        matches = load_sample(folder, "matches.json").get("matches") or []
        results = load_sample(folder, "result_summary.json").get("result_summary") or []
        global CLUB_ID
        CLUB_ID = str(load_sample(folder, "club.json").get("club_id", CLUB_ID))
        today = date(season, 1, 1)
    else:
        # Play-Cricket asks for minimal use: two calls a week in season, two a month otherwise.
        if os.environ.get("EVENT") == "schedule" and today.month in OFF_SEASON and today.day > 7:
            print("Off-season: Play-Cricket is only checked on the first Sunday of the month")
            return
        matches = api_get("matches.json", site_id=SITE_ID, season=season).get("matches") or []
        results = api_get("result_summary.json", site_id=SITE_ID, season=season).get("result_summary") or []

    new = build(matches, results, today)
    try:
        old = json.loads(OUT.read_text())
    except (OSError, ValueError):
        old = {}

    now = datetime.now(timezone.utc).replace(microsecond=0)
    checked = old.get("checked")
    stale = not checked or (now.date() - date.fromisoformat(checked)).days >= KEEPALIVE_DAYS
    changed = {k: old.get(k) for k in ("fixtures", "results")} != new
    if not changed and not stale:
        print(f"No change ({len(new['fixtures'])} fixtures, {len(new['results'])} results)")
        return

    out = {"updated": now.isoformat().replace("+00:00", "Z") if changed else old.get("updated"),
           "checked": now.date().isoformat(), **new}
    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text(json.dumps(out, indent=2, ensure_ascii=False) + "\n")
    print(f"Wrote {len(new['fixtures'])} fixtures and {len(new['results'])} results"
          + ("" if changed else " (keep-alive)"))


if __name__ == "__main__":
    main()
