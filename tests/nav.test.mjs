import assert from "node:assert";
import { readFileSync, existsSync } from "node:fs";
const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const css = readFileSync(new URL("../veil-nav.css", import.meta.url), "utf8");
const js = readFileSync(new URL("../veil-nav.js", import.meta.url), "utf8");
assert.ok(!html.includes("nav15"), "no nav15 layer in page");
assert.ok(!existsSync(new URL("../nav15.css", import.meta.url)), "nav15.css removed");
assert.ok(!existsSync(new URL("../nav15.js", import.meta.url)), "nav15.js removed");
assert.ok(html.includes("veil-bar") && html.includes("veil-panel"), "single bar plus panel");
assert.equal((html.match(/<header/g) || []).length, 1, "one header only");
for (const id of ["studio", "audiences", "verify", "proof", "roadmap"]) {
  assert.ok(html.includes(`id="${id}"`), `section ${id} exists`);
  assert.ok(html.includes(`href="#${id}"`), `link ${id} exists`);
}
assert.ok(css.includes("position:fixed!important"), "bar follows scroll");
assert.ok(css.includes("@media (max-width:900px)"), "mobile menu cell");
assert.ok(css.includes("height:88px") && css.includes("header.nav.veil-bar.scrolled"), "bar shrinks on scroll");
assert.ok(css.includes("height:58px") && css.includes("height:54px"), "shrunk heights desktop and mobile");
assert.ok(css.includes("border-right:1px solid"), "brand cell divider like reference");
assert.ok(!css.includes("border-radius:20px"), "no floating glass bar");
assert.ok(js.includes("veil-progress") && js.includes("--veil-h"), "progress hairline and panel offset sync");
assert.ok(js.includes("setActive") && js.includes("lockUntil"), "single active with click lock");
assert.ok(!html.includes("—"), "no em dash");
console.log("nav tests passed");
