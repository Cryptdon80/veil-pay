import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const css = readFileSync(new URL("../chips-fix.css", import.meta.url), "utf8");
const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
test("floating chips are in-flow below card, never absolute over text", () => {
  assert.ok(!css.includes("position:absolute"));
  assert.ok(css.includes(".hero-stage{display:flex;flex-wrap:wrap"));
  assert.ok(css.includes("position:relative!important"));
  for (const s of [".doorChip", ".chip", ".passportSeal", ".veil-card"]) assert.ok(css.includes(s), s);
});
test("chip animation contained and small at mobile widths", () => {
  assert.ok(css.includes("translateY(-3px)"));
  assert.ok(css.includes("@media(max-width:480px)"));
  assert.ok(css.includes("@media(max-width:380px)"));
  assert.ok(css.includes("prefers-reduced-motion"));
});
test("chips-fix loads after verdict/contrast css", () => {
  assert.ok(html.indexOf("chips-fix.css") > html.indexOf("verdict.css"));
  for (const w of ["Exact amount", "Commitment", "Counterparty view", "Lender view", "Passport sealed"]) assert.ok(html.includes(w), w);
});
