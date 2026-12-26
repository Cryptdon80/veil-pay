import test from "node:test";
import assert from "node:assert/strict";
import { SAMPLE_INVOICES, createRecord, markPaid, buildDisclosure } from "../core.js";
import { issuePassport, verifyPassport, unionCheck, fourDoors, bnbRoadmap, purposesFor, optimiseForPurpose, issueOptimisedPassport } from "../elite-core.js";

const record = markPaid(createRecord(SAMPLE_INVOICES[0], "veil-salt-keep-private", "2026-12-26"), SAMPLE_INVOICES[0].amount, "2026-12-26");

test("passport packet verifies inside its window", () => {
  const p = issuePassport(record, "lender", "2026-12-26");
  assert.equal(p.passport.expiresOn, "2027-01-09");
  const v = verifyPassport(p, "2026-12-26");
  assert.equal(v.ok, true, JSON.stringify(v.checks));
});
test("tampered passport packet fails closed", () => {
  const p = issuePassport(record, "lender", "2026-12-26");
  p.amountBand = "over 100,000";
  assert.equal(verifyPassport(p, "2026-12-26").ok, false);
});
test("packet without passport stamp fails passport verify", () => {
  const old = buildDisclosure(record, "lender", "2026-12-26");
  const v = verifyPassport(old, "2026-12-26");
  assert.equal(v.ok, false);
  assert.ok(v.checks.some((c) => /Passport stamp/.test(c.label) && !c.pass));
});
test("expired passport fails", () => {
  const p = issuePassport(record, "public", "2026-12-26");
  assert.equal(verifyPassport(p, "2027-02-01").ok, false);
});
test("union of public and lender stays in the band", () => {
  const u = unionCheck(record, ["public", "lender"]);
  assert.equal(u.dangerous.length, 0);
  assert.ok(!u.unionFields.includes("amount"));
});
test("union with counterparty leaks exact amount plus party", () => {
  const u = unionCheck(record, ["public", "counterparty"]);
  assert.ok(u.dangerous.length >= 1);
  assert.ok(u.scoreDrop > 0);
});
test("four doors matrix covers every field and audience", () => {
  const m = fourDoors(record);
  assert.equal(m.doors.length, 4);
  assert.equal(m.rows.length, 9);
  const amount = m.rows.find((r) => r.key === "amount");
  assert.deepEqual(amount.shown, [false, false, true, true]);
});
test("bnb roadmap names the deadline", () => {
  assert.ok(bnbRoadmap().some((s) => /15 Jan 2027/.test(s.state)));
});

test("optimiser trims counterparty receipt to the minimum set", () => {
  const plan = optimiseForPurpose(record, "counterparty", "confirm-receipt", "public");
  assert.deepEqual(plan.recommended, ["invoiceId", "payee", "currency"]);
  assert.ok(plan.dropped.some((d) => d.key === "amount"));
  assert.ok(plan.afterScore > plan.beforeScore);
  assert.equal(plan.gain, plan.afterScore - plan.beforeScore);
});
test("optimiser lender behaviour keeps due date and prices the gain", () => {
  const plan = optimiseForPurpose(record, "lender", "payment-behaviour", "public");
  assert.deepEqual(plan.recommended, ["invoiceId", "currency", "dueDate"]);
  assert.equal(plan.beforeScore, plan.afterScore);
  const settled = optimiseForPurpose(record, "lender", "paid-in-full", "public");
  assert.deepEqual(settled.recommended, ["invoiceId", "currency"]);
  assert.ok(settled.afterScore > settled.beforeScore);
});
test("optimiser refuses to widen a door quietly", () => {
  const plan = optimiseForPurpose(record, "public", "prove-on-time", "lender");
  assert.equal(plan.fitsDoor, false);
  assert.deepEqual(plan.outsideDoor, ["dueDate"]);
  assert.equal(plan.coveringDoor, "lender");
  assert.throws(() => issueOptimisedPassport(record, "public", "prove-on-time"), /outside the Public door/);
});
test("optimiser union leak check prices a second packet", () => {
  const plan = optimiseForPurpose(record, "counterparty", "confirm-receipt", "auditor");
  assert.ok(plan.union.unionFields.includes("amount"));
  assert.ok(plan.union.dangerous.length >= 1);
  assert.ok(plan.union.drop > 0);
  const safe = optimiseForPurpose(record, "lender", "paid-in-full", "public");
  assert.equal(safe.union.dangerous.length, 0);
});
test("optimised passport packet verifies with the trimmed field set", () => {
  const p = issueOptimisedPassport(record, "counterparty", "confirm-receipt", "2026-12-26");
  assert.deepEqual(Object.keys(p.revealed).sort(), ["currency", "invoiceId", "payee"]);
  assert.equal(p.passport.fieldSet.join(","), "currency,invoiceId,payee");
  assert.ok(p.optimiser.afterScore > p.optimiser.beforeScore);
  assert.equal(verifyPassport(p, "2026-12-26").ok, true);
  p.revealed.amount = 4850;
  assert.equal(verifyPassport(p, "2026-12-26").ok, false);
});
test("every audience offers purposes with reasons", () => {
  for (const aud of ["public", "lender", "counterparty", "auditor"]) {
    assert.ok(purposesFor(aud).length >= 2, aud);
    for (const p of purposesFor(aud)) for (const k of p.needs) assert.ok(p.why[k], aud + " " + p.id + " " + k);
  }
});
