// Usage: node tools/minify-shell.js index.html index.min.html   (needs: npm i terser)
// Makes the app's script hard to read before you upload index.html to GitHub. Keep the readable file private.
const fs = require("fs"), { minify } = require("terser");
(async () => {
  const [src, out, flag] = process.argv.slice(2);
  if (flag === "--js") { const r = await minify(fs.readFileSync(src, "utf8"), { compress: true, mangle: true, format: { comments: false } }); fs.writeFileSync(out, r.code); return; }
  let h = fs.readFileSync(src, "utf8"), n = 0, parts = [], last = 0;
  const re = /<script>([\s\S]*?)<\/script>/g; let m;
  while ((m = re.exec(h))) {
    const r = await minify(m[1], { compress: true, mangle: { toplevel: false }, format: { comments: false } });
    if (r.error) throw r.error;
    parts.push(h.slice(last, m.index), "<script>" + r.code + "</script>"); last = m.index + m[0].length; n++;
  }
  parts.push(h.slice(last));
  h = parts.join("").replace(/\n\s*\n+/g, "\n");
  fs.writeFileSync(out, h); console.log("minified", n, "scripts:", h.length, "bytes");
})();
