#!/usr/bin/env python3
"""Builds ONE self-contained html file (all chapters inside) for previews, email or offline use.
Usage: python3 tools/make-single-file.py [output.html]
The hosted app (GitHub Pages) does NOT need this: it loads chapters/*.html on demand."""
import json, sys, os, glob
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(root, "KK-Cyber-Law-single-file.html")
html = open(os.path.join(root, "index.html"), encoding="utf-8").read()
files = {}
for p in sorted(glob.glob(os.path.join(root, "chapters", "*.html"))):
    files["chapters/" + os.path.basename(p)] = open(p, encoding="utf-8").read()
files["chapters.json"] = open(os.path.join(root, "chapters.json"), encoding="utf-8").read()
blob = json.dumps(files, ensure_ascii=False).replace("</", "<\\/")
marker = "<script>\n(function(){"
i = html.index(marker)
html = html[:i] + "<script>window.CL_PREVIEW = true; window.CL_INLINE = " + blob + ";</script>\n" + html[i:]
html = html.replace('<script type="module" src="firebase-sync.js"></script>', "")
# The preview host supplies its own page skeleton, so remove ours
html = html.replace('<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n', "")
import re
html = re.sub(r"</head>\n<body[^>]*>\n", "", html).replace("</body>\n</html>\n", "")
open(out, "w", encoding="utf-8").write(html)
print("wrote", out, round(len(html) / 1e6, 2), "MB")
