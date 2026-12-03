#!/usr/bin/env python3
"""University Gyaan - Telegram channel -> website Current Affairs sync (Termux / any Python 3).
Channel me jo bhi post aati hai, wo Firebase `ca/posts` me date ke saath save ho jaati hai.
Naya BOT use kijiye (BotFather se) aur use channel ka Admin banaiye - purane bots se token na milaiye.

Environment variables (khud set kijiye, kisi ko bhejiye mat):
  CA_BOT_TOKEN      naye bot ka token
  CA_CHANNEL        channel ka username, @ ke bina (jaise universitygyaan_ca)  [link banane ke liye]
  FB_EMAIL, FB_PASSWORD   admin portal wala hi login
Run:  python ca_sync.py
"""
import os, sys, time, json, urllib.request, urllib.parse
from datetime import datetime, timezone, timedelta

TOKEN = os.environ.get("CA_BOT_TOKEN", "")
CHANNEL = os.environ.get("CA_CHANNEL", "").lstrip("@")
EMAIL, PASSWORD = os.environ.get("FB_EMAIL", ""), os.environ.get("FB_PASSWORD", "")
DB = "https://university-notice-bot-default-rtdb.asia-southeast1.firebasedatabase.app"
API_KEY = "AIzaSyARLl7amPQOjtNJkJb28OjJv_XsH7nvW4U"      # public web key (admin portal me bhi yahi hai)
OFFSET_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "ca_offset.txt")
IST = timezone(timedelta(hours=5, minutes=30))

def http(url, data=None, method=None, timeout=60):
    req = urllib.request.Request(url, data=data, method=method, headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode() or "null")

_tok = {"t": "", "exp": 0}
def id_token():
    if time.time() < _tok["exp"]:
        return _tok["t"]
    j = http("https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=" + API_KEY,
             json.dumps({"email": EMAIL, "password": PASSWORD, "returnSecureToken": True}).encode())
    _tok["t"], _tok["exp"] = j["idToken"], time.time() + 3000
    return _tok["t"]

def to_markup(text, entities):
    """Telegram entities -> **bold**, [text](url). Offsets are UTF-16 code units."""
    if not text:
        return ""
    u = text.encode("utf-16-le")
    ins = []                      # (position, order, string)
    for e in entities or []:
        s, l, t = e["offset"] * 2, e["length"] * 2, e["type"]
        if t == "bold":
            ins += [(s, 1, "**"), (s + l, 0, "**")]
        elif t == "text_link":
            ins += [(s, 1, "["), (s + l, 0, "](" + e["url"] + ")")]
    ins.sort(key=lambda x: (x[0], x[1]))
    out, last = b"", 0
    for pos, _, st in ins:
        out += u[last:pos] + st.encode("utf-16-le")
        last = pos
    out += u[last:]
    return out.decode("utf-16-le")

def save(msg):
    text = msg.get("text") or msg.get("caption") or ""
    ents = msg.get("entities") if "text" in msg else msg.get("caption_entities")
    doc = (msg.get("document") or {}).get("file_name", "")
    if not text and not doc:
        return
    ts = int(msg.get("edit_date") and msg["date"] or msg["date"])
    day = datetime.fromtimestamp(ts, IST).strftime("%Y-%m-%d")
    rec = {"ts": ts, "date": day, "text": to_markup(text, ents)[:20000], "mid": msg["message_id"]}
    if doc:
        rec["doc"] = doc
    if CHANNEL:
        rec["link"] = "https://t.me/%s/%s" % (CHANNEL, msg["message_id"])
    http("%s/ca/posts/m%s.json?auth=%s" % (DB, msg["message_id"], id_token()), json.dumps(rec).encode(), "PUT")
    print("saved", day, msg["message_id"], flush=True)

def main():
    if not (TOKEN and EMAIL and PASSWORD):
        sys.exit("CA_BOT_TOKEN, FB_EMAIL, FB_PASSWORD set kijiye (upar docstring dekhiye).")
    try:
        off = int(open(OFFSET_FILE).read().strip())
    except Exception:
        off = 0
    while True:
        try:
            q = urllib.parse.urlencode({"timeout": 50, "offset": off,
                "allowed_updates": json.dumps(["channel_post", "edited_channel_post"])})
            res = http("https://api.telegram.org/bot%s/getUpdates?%s" % (TOKEN, q), timeout=70)
            for u in res.get("result", []):
                off = u["update_id"] + 1
                m = u.get("channel_post") or u.get("edited_channel_post")
                if m:
                    save(m)
                open(OFFSET_FILE, "w").write(str(off))
        except Exception as e:
            print("err", type(e).__name__, e, flush=True)
            time.sleep(10)

if __name__ == "__main__":
    main()
