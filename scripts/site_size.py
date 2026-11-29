"""サイト(公開されるツリー)の大きさを測る。GitHub Pages の公開サイトは 1GB まで。

    python scripts/site_size.py              # HEAD を測る
    python scripts/site_size.py origin/main  # 本番を測る
    python scripts/site_size.py --top 30     # 大きいファイルを30個まで出す

800MB を超えたら注意、950MB を超えたら終了コード 1。
重い動画・曲は pCloud の公開フォルダへ移す（assets/js/pcloud-media.js の説明を参照）。
同じ検査を .github/workflows/site-size.yml が main への push ごとに行う。"""
import argparse, collections, os, subprocess, sys

WARN_MB, LIMIT_MB = 800, 950

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("ref", nargs="?", default="HEAD")
    ap.add_argument("--top", type=int, default=15)
    a = ap.parse_args()
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    out = subprocess.run(["git", "-C", root, "ls-tree", "-r", "-l", "-z", a.ref], capture_output=True, check=True).stdout
    files = []
    for ent in out.split(b"\0"):
        if not ent:
            continue
        meta, path = ent.split(b"\t", 1)
        parts = meta.split()
        if parts[1] == b"blob":
            files.append((int(parts[3]), path.decode("utf-8", "replace")))
    total = sum(s for s, _ in files)
    dirs = collections.Counter()
    for s, p in files:
        bits = p.split("/")
        dirs["/".join(bits[:2]) if len(bits) > 2 else (bits[0] if len(bits) > 1 else "(root)")] += s
    print(f"{a.ref}: {len(files)} files, {total / 1e6:.1f}MB (上限 1000MB / 注意 {WARN_MB}MB / 止める {LIMIT_MB}MB)")
    print("\n大きいフォルダ")
    for k, v in dirs.most_common(a.top):
        print(f"  {v / 1e6:7.1f}MB  {k}")
    print("\n大きいファイル")
    for s, p in sorted(files, reverse=True)[:a.top]:
        print(f"  {s / 1e6:7.2f}MB  {p}")
    if total > LIMIT_MB * 1e6:
        print(f"\n!! {LIMIT_MB}MB を超えています。重いものを pCloud へ移すか、使っていないものを消してください。")
        return 1
    if total > WARN_MB * 1e6:
        print(f"\n! {WARN_MB}MB を超えています。そろそろ整理を。")
    return 0

if __name__ == "__main__":
    sys.exit(main())
