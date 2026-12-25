// VeilPay proof desk logic. Pure functions, tested in tests/desk.test.mjs.
import { FIELD_DEFS, AUDIENCES, privacyScore, amountBand } from "./core.js";

export function optimiseDisclosure(targetScore, mustReveal = []) {
  const must = [...new Set(mustReveal.filter(k => FIELD_DEFS.some(f => f.key === k)))];
  const candidates = Object.keys(AUDIENCES).map(key => ({
    audience: key, label: AUDIENCES[key].label,
    reveals: AUDIENCES[key].reveals, score: privacyScore(AUDIENCES[key].reveals),
    coversMust: must.every(k => AUDIENCES[key].reveals.includes(k)),
  })).filter(c => c.coversMust && c.score >= targetScore)
    .sort((a, b) => a.score - b.score);
  if (candidates.length) return { ok: true, ...candidates[0], custom: false };
  // Custom set: must fields only, the tightest veil that covers the need.
  const score = privacyScore(must);
  return { ok: score >= targetScore, audience: "custom", label: "Custom veil",
    reveals: must, score, coversMust: true, custom: true };
}

export function behaviourScorecard(rows) {
  const clean = (rows || []).filter(r => r && r.dueDate);
  const paid = clean.filter(r => r.paidOn);
  const onTime = paid.filter(r => r.paidOn <= r.dueDate);
  const bands = {};
  for (const r of clean) { const b = amountBand(r.amount).label; bands[b] = (bands[b] || 0) + 1; }
  const onTimeRate = paid.length ? Math.round((onTime.length / paid.length) * 100) : 0;
  const grade = onTimeRate >= 90 ? "A" : onTimeRate >= 75 ? "B" : onTimeRate >= 50 ? "C" : "D";
  return { total: clean.length, paid: paid.length, onTime: onTime.length,
    onTimeRate, grade, bands,
    summary: paid.length
      ? onTime.length + " of " + paid.length + " payments on or before due date (" + onTimeRate + "%), grade " + grade + ". Bands only, exact amounts stay veiled."
      : "No paid invoices yet. Record a payment to start the behaviour record." };
}

export function accessGrant(audience, issuedOn, days) {
  const d = Math.max(1, Math.min(90, Math.round(Number(days) || 7)));
  const start = new Date(issuedOn + "T00:00:00Z");
  if (isNaN(start)) throw new Error("Issued date must use YYYY-MM-DD.");
  const end = new Date(start.getTime() + d * 86400000);
  return { audience, issuedOn, days: d, expiresOn: end.toISOString().slice(0, 10),
    scope: (AUDIENCES[audience] ? AUDIENCES[audience].reveals : []),
    checklist: ["Named recipient only", "Expiry in the packet", "Revoke by rotating the salt and reissuing",
      "Access log reviewed by the payer"] };
}

export function milestonePlan(amount, count, currency = "USDT") {
  const total = Math.round((Number(amount) || 0) * 100) / 100;
  const n = Math.max(1, Math.min(12, Math.round(Number(count) || 1)));
  if (!(total > 0)) throw new Error("Amount must be above zero.");
  const base = Math.floor((total / n) * 100) / 100;
  const rows = [];
  let assigned = 0;
  for (let i = 0; i < n; i++) {
    const value = i === n - 1 ? Math.round((total - assigned) * 100) / 100 : base;
    assigned = Math.round((assigned + value) * 100) / 100;
    rows.push({ step: i + 1, value, band: amountBand(value).label + " " + currency,
      release: "Release on proof of milestone " + (i + 1) });
  }
  return { total, count: n, rows, sum: assigned };
}

export function leakageHeat(revealedKeys) {
  const rows = FIELD_DEFS.map(f => ({ key: f.key, label: f.label,
    sensitivity: f.sensitivity, revealed: revealedKeys.includes(f.key),
    heat: revealedKeys.includes(f.key) ? f.sensitivity * 20 : 0 }));
  const risk = Math.round(rows.reduce((s, r) => s + r.heat, 0) / rows.length);
  return { rows, risk, score: privacyScore(revealedKeys) };
}

export function receiptModel({ invoiceId, audienceLabel, band, score, commitment, status }) {
  return { title: "VeilPay proof receipt", invoiceId: invoiceId || "-",
    audience: audienceLabel || "-", band: band || "-", score: score ?? "-",
    commitment: commitment ? commitment.slice(0, 14) + "..." : "-", status: status || "-" };
}
