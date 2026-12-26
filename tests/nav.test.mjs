import assert from "node:assert";
import { readFileSync, existsSync } from "node:fs";
const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const css = readFileSync(new URL("../veil-nav.css", import.meta.url), "utf8");
const js = readFileSync(new URL("../veil-nav.js", import.meta.url), "utf8");
assert.ok(!html.includes("nav15"), "no nav15 layer in page");
assert.ok(!existsSync(new URL("../nav15.css", import.meta.url)), "nav15.css removed");
assert.equal((html.match(/<header/g) || []).length, 1, "one header only");
assert.ok(html.includes("breakpoint-bar") && html.includes("veil-overlay"), "segmented bar plus overlay");
assert.ok(!html.includes("veil-links"), "no desktop link row, menu cell only");
assert.ok(!html.includes('class="tile"'), "no menu icon tiles");
assert.ok(!html.includes("lines"), "no hamburger lines, plus icon instead");
// Icon arrangement order in header: logo, status dot, CTA arrow, theme, plus Menu
const head = html.slice(html.indexOf("<header"), html.indexOf("</header>"));
const order = ["brand", "veil-spacer", "veil-status", "veil-cta-cell", "themeBtn", "veil-plus", "Menu"];
let pos = -1;
for (const token of order) { const i = head.indexOf(token); assert.ok(i > pos, `header order ${token}`); pos = i; }
// Overlay segbar: brand, status, CTA, theme, X Close
const seg = html.slice(html.indexOf("veil-segbar"), html.indexOf("veil-navlabel"));
pos = -1;
for (const token of ["seg-brand", "veil-status", "veil-cta-cell", "theme-btn", "veil-x", ">Close"]) {
  const i = seg.indexOf(token); assert.ok(i > pos, `overlay order ${token}`); pos = i;
}
for (const label of ["Studio", "Audiences", "Verify", "Proof desk", "BNB Proof", "Proof and roadmap", "Roadmap"]) {
  assert.ok(html.includes(`>${label}</a>`), `big word ${label}`);
}
for (const id of ["studio", "audiences", "verify", "desk", "proof", "roadmap", "verdict"]) {
  assert.ok(html.includes(`id="${id}"`), `section ${id} exists`);
  assert.ok(html.includes(`href="#${id}"`), `link ${id} exists`);
}
for (const tile of ["Commit", "Disclosure", "Verdict"]) assert.ok(html.includes(`<b>${tile}</b>`), `hero tile ${tile}`);
assert.ok(css.includes("position:sticky!important"), "bar follows scroll");
assert.ok(css.includes("grid-template-columns:minmax(190px,auto) 1fr auto auto auto auto"), "segmented grid");
assert.ok(css.includes("border-right:3px solid var(--veil-gold)"), "logo cell accent divider");
assert.ok(css.includes("background:#fff!important"), "white Menu cell");
assert.ok(css.includes("header #menuBtn.open .veil-plus{transform:rotate(45deg)}"), "plus becomes X");
assert.ok(css.includes("#menu.veil-overlay .veil-bigwords a{font-size:clamp(30px,4.6vw,46px)!important"), "big muted words");
assert.ok(css.includes("transform:translateX(6px)"), "hover slide");
assert.ok(css.includes("@media(max-width:899px)"), "mobile segmented bar");
assert.ok(!css.includes("height:88px"), "shrinking bar removed");
assert.ok(js.includes("veil-nav-open") && js.includes("menuCloseBtn"), "overlay close and scroll lock");
assert.ok(js.includes("setActive") && js.includes("lockUntil"), "single active with click lock");
assert.ok(!html.includes("—"), "no em dash");
for (const token of ["BNB Chain Privacy Hackathon", "Zama confidential finance", "BNB Smart Chain testnet, chain 97", "BNB testnet", "Commit on BNB", "Encrypt amount", "Verdict only revealed", "Auditor grant", "bnb-proof", "cUSDCMock ERC-7984", "relayer.testnet.zama.org", "testnet.bscscan.com/address/0x1F7CAD0c05fDED5F988683AdfDB4F242b310cdcB"]) {
  assert.ok(html.includes(token), `BNB explicit ${token}`);
}
const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");
const writeup = readFileSync(new URL("../WRITEUP.md", import.meta.url), "utf8");
assert.ok(readme.startsWith("# VeilPay. Confidential invoices for BNB Chain."), "README title");
assert.ok(writeup.startsWith("# VeilPay. Confidential invoices for BNB Chain."), "writeup title");
console.log("nav tests passed");
