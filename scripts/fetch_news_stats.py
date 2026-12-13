#!/usr/bin/env python3
"""トップの帯（実績＋このごろ）に入る数字を取り直して data/news-stats.json に書く。

    python scripts/fetch_news_stats.py --token <YouTube の OAuth の鍵のファイル>
    python scripts/fetch_news_stats.py --token <鍵> --x 3812     # X のフォロワーも直す

再生回数と公開時刻は、だれでも見られる公開の数字。data/news.json に出てくる {views:ID}・{since:ID} の動画だけを取る。
どのチャンネルの鍵でも取れる（自分の動画である必要はない）。環境変数 YT_API_KEY があれば鍵のファイルの代わりに使う。
X のフォロワーは API で取れないので、--x を渡したときだけ書きかえる（渡さなければ前の数を残す）。
取ったあとは python scripts/build_news.py
"""
from __future__ import annotations

import argparse
import json
import os
import re
import sys
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
NEWS = ROOT / "data" / "news.json"
STATS = ROOT / "data" / "news-stats.json"
JST = timezone(timedelta(hours=9))


def video_ids() -> list[str]:
    text = NEWS.read_text(encoding="utf-8")
    return sorted(set(re.findall(r"\{(?:views|since):([\w-]{11})\}", text)))


def fetch_with_key(ids: list[str], key: str) -> list[dict]:
    q = urllib.parse.urlencode({"part": "snippet,statistics", "id": ",".join(ids), "key": key})
    with urllib.request.urlopen(f"https://www.googleapis.com/youtube/v3/videos?{q}", timeout=30) as r:
        return json.load(r)["items"]


def fetch_with_token(ids: list[str], token: str) -> list[dict]:
    from google.auth.transport.requests import Request
    from google.oauth2.credentials import Credentials
    from googleapiclient.discovery import build
    c = Credentials.from_authorized_user_file(token)
    if not c.valid:
        c.refresh(Request())
    yt = build("youtube", "v3", credentials=c, cache_discovery=False)
    return yt.videos().list(part="snippet,statistics", id=",".join(ids)).execute()["items"]


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--token", help="YouTube の OAuth の鍵のファイル（YT_API_KEY がないとき）")
    ap.add_argument("--x", type=int, help="X のフォロワー数（画面で見た数）")
    a = ap.parse_args()

    ids = video_ids()
    key = os.environ.get("YT_API_KEY")
    if key:
        items = fetch_with_key(ids, key)
    elif a.token:
        items = fetch_with_token(ids, a.token)
    else:
        sys.exit("YT_API_KEY か --token が要る")
    got = {v["id"]: {"views": int(v["statistics"].get("viewCount", 0)),
                     "published": v["snippet"]["publishedAt"]} for v in items}
    missing = [i for i in ids if i not in got]
    if missing:
        sys.exit(f"取れなかった動画（非公開・削除？）: {missing}")

    old = json.loads(STATS.read_text(encoding="utf-8")) if STATS.exists() else {}
    out = {
        "fetched": datetime.now(JST).isoformat(timespec="minutes"),
        "youtube": got,
        "x_followers": a.x if a.x else old.get("x_followers"),
        "x_checked": datetime.now(JST).date().isoformat() if a.x else old.get("x_checked"),
    }
    if not out["x_followers"]:
        sys.exit("X のフォロワー数がまだない。--x で渡す")
    STATS.write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print("ok", out["fetched"], {k: v["views"] for k, v in got.items()}, "X", out["x_followers"])


if __name__ == "__main__":
    main()
