#!/usr/bin/env python3
"""Splits the full app (index.html) into
   dist/index.html : tiny public page with only the login (this goes on GitHub)
   dist/app.html   : the whole app, minified (upload it in the Admin panel; it is stored in the database,
                     so only approved students and the teacher can ever receive it)
Needs node and: npm i terser     Usage: python3 tools/build-split.py [source index.html] [output folder]"""
import re, subprocess, sys, os
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.dirname(here)
src = sys.argv[1] if len(sys.argv) > 1 else os.path.join(root, "index.html")
out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(root, "dist")
os.makedirs(out, exist_ok=True)
h = open(src, encoding="utf-8").read()
styles = "".join(re.findall(r"<style>[\s\S]*?</style>", h))
body = re.search(r"<body[^>]*>\n([\s\S]*)\n</body>", h).group(1).replace('<script type="module" src="firebase-sync.js"></script>', "")
open(os.path.join(out, "app.src.html"), "w", encoding="utf-8").write(styles + "\n" + body + "\n")
mini = os.path.join(here, "minify-shell.js")
subprocess.check_call(["node", mini, os.path.join(out, "app.src.html"), os.path.join(out, "app.html")])
os.remove(os.path.join(out, "app.src.html"))
# stub page
css = styles[len("<style>"):-len("</style>")]
base = css[css.index(":root{"):css.index("/* Stat tiles */")]
extra = "".join(l + "\n" for l in css.split("\n") if re.match(r"\.(btn|gate-tabs|linkbtn|admin-form|admin-err|admin-ok)\b", l))
stub_css = base + extra
open(os.path.join(out, "stub.src.js"), "w", encoding="utf-8").write(open(os.path.join(here, "stub.js"), encoding="utf-8").read())
subprocess.check_call(["node", os.path.join(here, "minify-shell.js"), os.path.join(here, "stub.js"), os.path.join(out, "stub.min.js"), "--js"])
js = open(os.path.join(out, "stub.min.js"), encoding="utf-8").read(); os.remove(os.path.join(out, "stub.min.js")); os.remove(os.path.join(out, "stub.src.js"))
head = re.search(r"<head>\n([\s\S]*?)<style>", h).group(1)
page = "<!doctype html>\n<html lang=\"en\">\n<head>\n" + head + "<style>\n" + stub_css + "</style>\n</head>\n<body class=\"locked\">\n" + \
  '<header class="hero"><div class="wrap"><div class="hero-top"><p class="eyebrow">KK Learning App - Cyber Law</p></div><h1>Cyber Laws</h1></div></header>\n' + \
  '<main class="wrap" id="stub"><div class="card" id="stubBox"><h2>Loading…</h2></div></main>\n<script type="module" src="firebase-sync.js"></script>\n<script>' + js + "</script>\n</body>\n</html>\n"
open(os.path.join(out, "index.html"), "w", encoding="utf-8").write(page)
print("built", out, os.path.getsize(os.path.join(out, "index.html")), "bytes stub;", os.path.getsize(os.path.join(out, "app.html")), "bytes app")
