#!/usr/bin/env python3
"""蓮之空聲優同款食物資料庫：資料檢查與「該去查新貼文了」清單。

用法：
    python hasunosora-food/scripts/food_check.py validate   # 檢查資料（重複 id／重複貼文／日期／店家）
    python hasunosora-food/scripts/food_check.py report     # 每位聲優該從哪天開始查，附 X 搜尋連結
    python hasunosora-food/scripts/food_check.py report --markdown   # 同上，輸出成 GitHub Issue 用的 Markdown

只用 Python 標準函式庫；GitHub Actions 每週跑一次 report --markdown 開提醒 Issue。
"""
import argparse
import datetime as dt
import json
import re
import sys
from pathlib import Path
from urllib.parse import quote

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "js" / "data" / "seiyuu-food-data.js"
PHOTOS = ROOT / "js" / "data" / "seiyuu-food-photos.js"
CHECK_LOG = ROOT / "js" / "data" / "check-log.js"
SITE = "https://sakakifu.github.io/hasunosora-food/"
JST = dt.timezone(dt.timedelta(hours=9))
TWITTER_EPOCH_MS = 1288834974657

X_STATUS_RE = re.compile(r"(?:x|twitter)\.com/([A-Za-z0-9_]+)/status/(\d+)")
IG_POST_RE = re.compile(r"instagram\.com/(?:[A-Za-z0-9_.]+/)?(?:p|reel|reels)/([A-Za-z0-9_-]+)")


def read(path):
    return path.read_text(encoding="utf-8")


def parse_seiyuu(src):
    out = []
    for m in re.finditer(r'\{\s*name:\s*"([^"]+)",\s*ig:\s*(null|"[^"]*"),\s*x:\s*(null|"[^"]*")', src):
        out.append({
            "name": m.group(1),
            "ig": None if m.group(2) == "null" else m.group(2).strip('"'),
            "x": None if m.group(3) == "null" else m.group(3).strip('"'),
        })
    return out


def parse_shop_ids(src):
    block = src.split("var SHOPS", 1)[1].split("var FOODS", 1)[0]
    return set(re.findall(r'^\s*"([^"]+)":\s*\{', block, re.M))


def parse_foods(src):
    foods = []
    for line_no, line in enumerate(src.splitlines(), 1):
        m = re.match(r'\s*\{\s*id:"([^"]+)"', line)
        if not m:
            continue

        def field(name):
            mm = re.search(name + r':"([^"]*)"', line)
            return mm.group(1) if mm else None

        shop = re.search(r'shopId:(null|"[^"]*")', line)
        src_m = re.search(r'source:\{platform:"([^"]+)",\s*url:"([^"]*)"\}', line)
        foods.append({
            "line": line_no,
            "id": m.group(1),
            "seiyuu": field("seiyuu"),
            "category": field("category"),
            "date": field("date"),
            "shopId": None if not shop or shop.group(1) == "null" else shop.group(1).strip('"'),
            "platform": src_m.group(1) if src_m else None,
            "url": src_m.group(2) if src_m else None,
        })
    return foods


def parse_categories(src):
    m = re.search(r"var CATEGORIES\s*=\s*\[([^\]]*)\]", src)
    return re.findall(r'"([^"]+)"', m.group(1)) if m else []


def load_check_log():
    src = read(CHECK_LOG)
    m = re.search(r"var CHECK_LOG\s*=\s*(\{.*?\n\});", src, re.S)
    return json.loads(m.group(1)) if m else {}


def post_key(url):
    """同一則貼文的唯一鍵：X 用 status id，IG 用短碼。"""
    if not url:
        return None
    m = X_STATUS_RE.search(url)
    if m:
        return "x:" + m.group(2)
    m = IG_POST_RE.search(url)
    if m:
        return "ig:" + m.group(1)
    return url


def x_status_date(url):
    """X 的 status id 內含發文時間（Snowflake），換成日本時間日期。"""
    m = X_STATUS_RE.search(url or "")
    if not m:
        return None
    ms = (int(m.group(2)) >> 22) + TWITTER_EPOCH_MS
    return dt.datetime.fromtimestamp(ms / 1000, JST).date().isoformat()


def x_search_url(handle, since, images_only=False):
    q = "from:%s since:%s" % (handle, since)
    if images_only:
        q += " filter:images"
    return "https://x.com/search?q=%s&f=live" % quote(q)


def validate():
    src = read(DATA)
    seiyuu = {s["name"] for s in parse_seiyuu(src)}
    shops = parse_shop_ids(src)
    cats = set(parse_categories(src))
    foods = parse_foods(src)
    errors, warnings = [], []

    seen_ids, seen_posts = {}, {}
    for f in foods:
        where = "%s（第 %d 行）" % (f["id"], f["line"])
        if f["id"] in seen_ids:
            errors.append("%s：id 重複，第 %d 行已經用過" % (where, seen_ids[f["id"]]))
        seen_ids[f["id"]] = f["line"]
        if f["seiyuu"] not in seiyuu:
            errors.append("%s：seiyuu「%s」不在 SEIYUU 名單" % (where, f["seiyuu"]))
        if f["shopId"] and f["shopId"] not in shops:
            errors.append("%s：shopId「%s」不在 SHOPS" % (where, f["shopId"]))
        if f["category"] not in cats:
            errors.append("%s：category「%s」不在 CATEGORIES" % (where, f["category"]))
        if not f["date"] or not re.fullmatch(r"\d{4}-\d{2}-\d{2}", f["date"]):
            errors.append("%s：date 格式要是 YYYY-MM-DD" % where)
        if f["platform"] not in ("X", "IG"):
            errors.append("%s：source.platform 要是 X 或 IG" % where)
        if not f["url"]:
            errors.append("%s：缺 source.url" % where)
            continue
        key = post_key(f["url"])
        if key in seen_posts:
            # 同一則貼文拍到多樣食物是正常的，只提醒
            warnings.append("%s：和 %s 是同一則貼文（同一則多樣食物可忽略）" % (where, seen_posts[key]))
        else:
            seen_posts[key] = f["id"]
        real = x_status_date(f["url"])
        if real and f["date"] and abs((dt.date.fromisoformat(real) - dt.date.fromisoformat(f["date"])).days) > 1:
            warnings.append("%s：date 填 %s，但貼文實際發文日是 %s（日本時間）" % (where, f["date"], real))

    photo_ids = set(re.findall(r'^\s*"([^"]+)":\s*\[', read(PHOTOS), re.M))
    for pid in sorted(photo_ids - set(seen_ids)):
        errors.append("PHOTOS 有「%s」，但 FOODS 沒有這個 id" % pid)

    log = load_check_log()
    for name in sorted(seiyuu - set(log)):
        warnings.append("check-log.js 沒有「%s」的檢查進度" % name)

    for w in warnings:
        print("注意：" + w)
    for e in errors:
        print("錯誤：" + e)
    print("共 %d 筆紀錄，%d 個錯誤，%d 個提醒。" % (len(foods), len(errors), len(warnings)))
    return 1 if errors else 0


def report(markdown):
    src = read(DATA)
    seiyuu = parse_seiyuu(src)
    foods = parse_foods(src)
    log = load_check_log()
    today = dt.datetime.now(JST).date()

    rows = []
    for s in seiyuu:
        mine = [f for f in foods if f["seiyuu"] == s["name"]]
        latest = max((f["date"] for f in mine if f["date"]), default=None)
        entry = log.get(s["name"], {})
        rows.append((s, len(mine), latest, entry.get("x"), entry.get("ig")))

    def days_since(d):
        return (today - dt.date.fromisoformat(d)).days if d else None

    if not markdown:
        for s, n, latest, cx, cig in rows:
            print("%s：%d 筆，最新紀錄 %s" % (s["name"], n, latest or "無"))
            if s["x"]:
                since = cx or "2025-11-10"
                print("  X  @%s 已查到 %s（%s 天前）" % (s["x"], since, days_since(since)))
                print("     " + x_search_url(s["x"], since))
            if s["ig"]:
                print("  IG @%s 已查到 %s" % (s["ig"], cig or "未查"))
                print("     https://www.instagram.com/%s/" % s["ig"])
        return 0

    print("今天是 %s（日本時間）。下面每位聲優的連結只會列出「上次查到的那天」之後的新貼文。" % today.isoformat())
    print()
    print("**怎麼補：** 打開 [補資料工作台](%supdate.html)，裡面有同樣的連結、給 Grok 的提問範本，"
          "以及貼上貼文網址就自動判斷「有沒有收錄過」並產生 FOODS 草稿的工具。" % SITE)
    print()
    print("| 聲優 | 已收錄 | 最新紀錄 | X 已查到 | X 新貼文 | IG |")
    print("| --- | ---: | --- | --- | --- | --- |")
    for s, n, latest, cx, cig in rows:
        x_cell = "—"
        if s["x"]:
            since = cx or "2025-11-10"
            x_cell = "[全部](%s)・[有圖](%s)" % (x_search_url(s["x"], since), x_search_url(s["x"], since, True))
        ig_cell = "—"
        if s["ig"]:
            ig_cell = "[@%s](https://www.instagram.com/%s/)（已查到 %s）" % (s["ig"], s["ig"], cig or "未查")
        print("| %s | %d | %s | %s（%s 天前） | %s | %s |" % (
            s["name"], n, latest or "—", cx or "未查", days_since(cx) if cx else "—", x_cell, ig_cell))
    print()
    print("### 本週待辦")
    print()
    for s, *_ in rows:
        print("- [ ] %s" % s["name"])
    print()
    print("查完後在工作台按「標記今天查完」，把產生的 `check-log.js` 貼回 "
          "`hasunosora-food/js/data/check-log.js` 推上去，下週的提醒就會從新的日期開始算。")
    return 0


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("validate", help="檢查資料")
    rp = sub.add_parser("report", help="列出每位聲優該從哪天開始查")
    rp.add_argument("--markdown", action="store_true", help="輸出 GitHub Issue 用的 Markdown")
    args = ap.parse_args()
    if sys.stdout.encoding and sys.stdout.encoding.lower() != "utf-8":
        sys.stdout.reconfigure(encoding="utf-8")
    sys.exit(validate() if args.cmd == "validate" else report(args.markdown))


if __name__ == "__main__":
    main()
