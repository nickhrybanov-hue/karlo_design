#!/usr/bin/env python3
"""Tells the search engines of IndexNow (Bing, Yandex, Seznam, Naver…; Google does not take part) which pages are new: free, no account.
The <32 hex>.txt at the root is NOT a secret: the protocol asks for it to be public, it only shows that the site is ours.
Run by .github/workflows/indexnow.yml with the changed files as arguments; without arguments: every page of sitemap.xml."""
import glob, json, os, re, sys, urllib.request, urllib.error
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../.."))
B = "https://karloworld.com/"; key = next(k for k in (os.path.basename(f)[:-4] for f in glob.glob("*.txt")) if re.fullmatch(r"[0-9a-f]{32}", k))
site = re.findall(r"<loc>([^<]+)</loc>", open("sitemap.xml", encoding="utf8").read()); want = {B + ("" if a == "index.html" else a) for a in sys.argv[1:]}
urls = [u for u in site if "/assets/" not in u and (not want or u in want)]
if not urls: print("nothing for the search engines"); sys.exit()
print(len(urls), "pages:", *urls, sep="\n  ")
if os.environ.get("DRY"): sys.exit()
r = urllib.request.Request("https://api.indexnow.org/indexnow", json.dumps({"host": "karloworld.com", "key": key, "keyLocation": f"{B}{key}.txt", "urlList": urls}).encode(), {"content-type": "application/json; charset=utf-8"})
try: print("answer", urllib.request.urlopen(r, timeout=30).status)
except urllib.error.HTTPError as e: print("answer", e.code, e.read()[:300]); sys.exit(1)
