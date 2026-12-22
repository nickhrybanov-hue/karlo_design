#!/usr/bin/env python3
"""app.html from the shell of about.html + the app's tags in every public page. Run: python3 tools/app_page.py [version]"""
import re, os, sys, glob, json
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")); V = sys.argv[1] if len(sys.argv) > 1 else "ap1"
HEAD = f'<!--app--><link rel="manifest" href="manifest.webmanifest"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Karlo"><meta name="apple-mobile-web-app-status-bar-style" content="black"><link rel="stylesheet" href="assets/css/kd-app.css?v={V}"><!--/app-->\n'
JS = f'<script src="assets/js/kd-app.js?v={V}" defer></script>\n'
SKIP = {"master.html", "admin.html", "lab.html", "engineering.html", "cabinet-demo.html", "karlo-ai-demo.html", "offline.html", "google58551d8f7cc47dd3.html"}
s = open("about.html", encoding="utf8").read()
a, b = s.index("<main"), s.index('<section class="sec" id="contact"') if '<section class="sec" id="contact"' in s else s.index("</main>")
main = '''<main id="main">
<section class="sec wb pg-top"><div class="wrap ap-hero">
  <div><img class="ap-ic" src="assets/app/icon-192.png" width="92" height="92" alt=""><h1 class="h2" data-i18n-html="ap_h">Karlo <em>app</em></h1><p class="lead" data-i18n="ap_l">My workshop on your phone: the cabinet, 3D models, classes and games. Free.</p></div>
  <div class="ap-ph"><img src="assets/app/shot-1.webp" width="780" height="1688" alt="" data-i18n-attr="alt:ap_s1"><img src="assets/app/shot-2.webp" width="780" height="1688" alt="" data-i18n-attr="alt:ap_s2"><img src="assets/app/shot-3.webp" width="780" height="1688" alt="" data-i18n-attr="alt:ap_s3"></div>
</div></section>
<section class="sec" id="install"><div class="wrap">
  <h2 class="h2" data-i18n-html="ap_t">Put it on <em>your phone</em></h2>
  <div class="ap-tabs" role="tablist" style="margin-top:32px"><button type="button" role="tab" id="apTi" aria-controls="apI" aria-selected="true">iPhone</button><button type="button" role="tab" id="apTa" aria-controls="apA" aria-selected="false">Android</button></div>
  <p class="ap-warn" id="apDone" hidden data-i18n="ap_done"></p>
  <div id="apI" role="tabpanel" aria-labelledby="apTi">
    <div class="ap-warn" id="apSaf" hidden><p data-i18n="ap_saf"></p><button type="button" class="btn pri" id="apCp"><span data-i18n="ap_cp"></span></button></div>
    <ol class="ap-st"><li><span data-i18n-html="ap_i1"></span></li><li><span data-i18n-html="ap_i2"></span></li><li><span data-i18n-html="ap_i3"></span></li></ol>
    <p class="ap-note" data-i18n="ap_in"></p>
  </div>
  <div id="apA" role="tabpanel" aria-labelledby="apTa" hidden>
    <div class="ap-b"><button type="button" class="btn pri" id="apGo" hidden><span data-i18n="ap_go"></span></button><a class="btn" id="apFile" href="assets/app/karlo.apk" download="karlo.apk"><span data-i18n="ap_file"></span></a></div>
    <ol class="ap-st"><li><span data-i18n-html="ap_a1"></span></li><li><span data-i18n-html="ap_a2"></span></li><li><span data-i18n-html="ap_a3"></span></li></ol>
    <p class="ap-note" data-i18n="ap_an"></p>
  </div>
</div></section>
'''
s = s[:a] + main + s[b:]
s = re.sub(r'<script src="assets/js/(home|knob|neuro-knob)\.js[^>]*></script>\n', "", s); s = s.replace('<script src="assets/js/karlo-config', f'<script src="assets/js/app-page.js?v={V}" defer></script>\n<script src="assets/js/karlo-config', 1)
t, d = "Karlo app for iPhone and Android · Karlo_design, Tampere", "Karlo Workshop on your phone: the student's cabinet, 3D models, classes and games. Free, straight from the site, without an app store."
s = re.sub(r"<title>.*?</title>", f"<title>{t}</title>", s); s = re.sub(r'((?:name="description"|property="og:description") content=")[^"]*', lambda m: m[1] + d, s); s = re.sub(r'(property="og:title" content=")[^"]*', lambda m: m[1] + t, s)
s = s.replace("karloworld.com/about.html", "karloworld.com/app.html"); open("app.html", "w", encoding="utf8").write(s)
for f in glob.glob("*.html"):
    if f in SKIP: continue
    s = open(f, encoding="utf8").read(); s = re.sub(r"<!--app-->.*?<!--/app-->\n", "", s, flags=re.S); s = re.sub(r'<script src="assets/js/kd-app\.js[^>]*></script>\n', "", s)
    i = s.index("</head>"); s = s[:i] + HEAD + s[i:]; k = re.search(r'<script src="assets/js/site\.js[^>]*></script>\n', s)
    if not k: print("no site.js:", f); continue
    s = s[:k.end()] + JS + s[k.end():]; open(f, "w", encoding="utf8").write(s)
