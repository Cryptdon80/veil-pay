import assert from "node:assert/strict";
import {
  AUDIENCES, SAMPLE_INVOICES, amountBand, buildDisclosure, commitInvoice,
  compareAudiences, createRecord, leakageWarnings, markPaid, privacyScore,
  tamperPacket, validateInvoice, verifyPacket,
} from "../core.js";

let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log("ok - " + name); };
const inv = SAMPLE_INVOICES[0];

t("sample invoices validate clean", () => {
  for (const s of SAMPLE_INVOICES) assert.deepEqual(validateInvoice(s), []);
});

t("invalid invoice reports every problem", () => {
  const errors = validateInvoice({ amount: 0, dueDate: "soon" });
  assert.ok(errors.length >= 5);
});

t("commitment is deterministic and salt sensitive", () => {
  assert.equal(commitInvoice(inv, "salt-one"), commitInvoice({ ...inv }, "salt-one"));
  assert.notEqual(commitInvoice(inv, "salt-one"), commitInvoice(inv, "salt-two"));
  assert.notEqual(commitInvoice(inv, "salt-one"), commitInvoice({ ...inv, amount: 4851 }, "salt-one"));
});

t("short salt is rejected", () => {
  assert.throws(() => commitInvoice(inv, "abc"), /at least 4/);
});

t("payment states move unpaid to part-paid to paid", () => {
  let r = createRecord(inv, "demo-salt");
  assert.equal(r.status, "unpaid");
  r = markPaid(r, 2000, "2027-01-05");
  assert.equal(r.status, "part-paid");
  r = markPaid(r, 2850, "2027-01-09");
  assert.equal(r.status, "paid");
  assert.equal(r.paidAmount, 4850);
});

t("amount bands hide the exact figure", () => {
  assert.equal(amountBand(4850).label, "2,500 to 5,000");
  assert.equal(amountBand(920).label, "500 to 1,000");
  assert.equal(amountBand(250000).label, "100,000 and above");
});

t("public disclosure reveals almost nothing", () => {
  const r = markPaid(createRecord(inv, "demo-salt"), inv.amount, "2027-01-09");
  const p = buildDisclosure(r, "public");
  assert.deepEqual(Object.keys(p.revealed).sort(), ["currency", "invoiceId"]);
  assert.ok(p.hidden.includes("Exact amount"));
  assert.ok(p.hidden.includes("Tax ID"));
  assert.equal(p.amountBand, "2,500 to 5,000");
});

t("privacy score falls as more is revealed", () => {
  const scores = ["public", "lender", "counterparty", "auditor"].map(k => privacyScore(AUDIENCES[k].reveals));
  assert.ok(scores[0] > scores[1] && scores[1] > scores[2] && scores[2] > scores[3]);
  assert.ok(scores[0] >= 85);
});

t("statements reflect paid and on time truthfully", () => {
  const unpaid = buildDisclosure(createRecord(inv, "demo-salt"), "lender");
  assert.equal(unpaid.statements.find(s => s.id === "paid-in-full").pass, false);
  const late = markPaid(createRecord(inv, "demo-salt"), inv.amount, "2027-01-20");
  const p = buildDisclosure(late, "lender");
  assert.equal(p.statements.find(s => s.id === "paid-in-full").pass, true);
  assert.equal(p.statements.find(s => s.id === "on-time").pass, false);
});

t("honest packet verifies, with and without private invoice", () => {
  const r = markPaid(createRecord(inv, "demo-salt"), inv.amount, "2027-01-09");
  const p = buildDisclosure(r, "counterparty");
  assert.equal(verifyPacket(p).ok, true);
  assert.equal(verifyPacket(p, inv, "demo-salt").ok, true);
});

t("tampered packet fails integrity", () => {
  const r = markPaid(createRecord(inv, "demo-salt"), inv.amount, "2027-01-09");
  const p = buildDisclosure(r, "auditor");
  const bad = tamperPacket(p);
  const v = verifyPacket(bad);
  assert.equal(v.ok, false);
  assert.equal(v.checks[0].pass, false);
});

t("changed private terms fail the commitment check", () => {
  const r = markPaid(createRecord(inv, "demo-salt"), inv.amount, "2027-01-09");
  const p = buildDisclosure(r, "lender");
  assert.equal(verifyPacket(p, { ...inv, amount: 3000 }, "demo-salt").ok, false);
  assert.equal(verifyPacket(p, inv, "wrong-salt").ok, false);
});

t("extra revealed field breaks audience rules", () => {
  const r = createRecord(inv, "demo-salt");
  const p = buildDisclosure(r, "public");
  p.revealed.taxId = inv.taxId;
  assert.equal(verifyPacket(p).ok, false);
});

t("leakage warnings name risky combinations", () => {
  const w = leakageWarnings(["amount", "payee", "memo", "taxId"]);
  assert.equal(w.length, 3);
  assert.match(leakageWarnings(["invoiceId"])[0], /No high risk/);
});

t("audience comparison covers all four presets", () => {
  const rows = compareAudiences(createRecord(inv, "demo-salt"));
  assert.equal(rows.length, 4);
  assert.equal(rows[0].audience, "public");
  assert.ok(rows[0].privacyScore > rows[3].privacyScore);
});

t("packet carries scope and roadmap note", () => {
  const p = buildDisclosure(createRecord(inv, "demo-salt"), "public");
  assert.equal(p.scope, "selective-disclosure");
  assert.match(p.note, /Roadmap: BNB Chain anchoring/);
  assert.match(p.note, /Roadmap: BNB Chain/);
});

console.log(passed + " tests passed");
