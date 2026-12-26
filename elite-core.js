// VeilPay elite mechanism: Packet Passport plus the union check.
// One packet, four doors. The passport stamps audience, field set and
// expiry into a digest, and the union check shows what combining packets
// for different audiences would reveal before anything is sent.
import { AUDIENCES, FIELD_DEFS, buildDisclosure, verifyPacket, privacyScore, demoHash, leakageWarnings } from "./core.js";

export const PASSPORT_VERSION = 2;
export const PASSPORT_DAYS = 14;

function addDays(iso, days) {
  const d = new Date(String(iso) + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
export function fieldSetDigest(packet) {
  const keys = Object.keys(packet.revealed || {}).sort();
  return demoHash([packet.commitment, packet.audience, keys.join(","), packet.amountBand].join("|"));
}

export function issuePassport(record, audienceKey, issuedOn = "2026-12-26") {
  const packet = buildDisclosure(record, audienceKey, issuedOn);
  packet.passport = {
    version: PASSPORT_VERSION,
    issuedOn,
    expiresOn: addDays(issuedOn, PASSPORT_DAYS),
    audience: audienceKey,
    fieldSet: Object.keys(packet.revealed).sort(),
    digest: fieldSetDigest(packet),
    doors: Object.keys(AUDIENCES),
  };
  // Re-seal so the passport travels inside the integrity hash.
  packet.proofHash = demoHash(JSON.stringify({ ...packet, proofHash: undefined }));
  return packet;
}

export function verifyPassport(packet, today = "2026-12-26") {
  const checks = [];
  const base = verifyPacket(packet);
  for (const c of base.checks) checks.push(c);
  const p = packet && packet.passport;
  checks.push({
    label: "Passport stamp present",
    pass: Boolean(p && p.version === PASSPORT_VERSION),
    detail: p ? "Passport version " + p.version + " for the " + (AUDIENCES[p.audience]?.label || p.audience) + " door."
      : "No passport stamp on this packet. Issue a fresh packet from the desk.",
  });
  if (p) {
    checks.push({
      label: "Field set digest matches",
      pass: p.digest === fieldSetDigest(packet),
      detail: p.digest === fieldSetDigest(packet)
        ? "Revealed fields match the stamped field set: " + p.fieldSet.join(", ") + "."
        : "Revealed fields no longer match the stamped field set.",
    });
    checks.push({
      label: "Passport inside its window",
      pass: String(today) <= String(p.expiresOn),
      detail: "Issued " + p.issuedOn + ", expires " + p.expiresOn + ", checked " + today + ".",
    });
    checks.push({
      label: "Door matches audience",
      pass: p.audience === packet.audience,
      detail: "Stamped for " + p.audience + ", packet audience is " + packet.audience + ".",
    });
  }
  return { ok: checks.every((c) => c.pass), checks };
}

// What a reader learns by holding several audience packets at once.
export function unionCheck(record, audienceKeys) {
  const keys = [...new Set(audienceKeys)].filter((k) => AUDIENCES[k]);
  const packets = keys.map((k) => buildDisclosure(record, k));
  const union = [...new Set(packets.flatMap((p) => Object.keys(p.revealed)))];
  const labels = Object.fromEntries(FIELD_DEFS.map((f) => [f.key, f.label]));
  const bestSingle = Math.max(...packets.map((p) => p.privacyScore), 0);
  const unionScore = privacyScore(union);
  const dangerous = [];
  if (union.includes("amount") && (union.includes("payer") || union.includes("payee"))) dangerous.push("Exact amount plus a named party identifies the deal size.");
  if (union.includes("taxId")) dangerous.push("Tax ID in the union links the packet to a registered business.");
  if (union.includes("memo") && union.includes("amount")) dangerous.push("Memo plus exact amount reveals what was bought and for how much.");
  if (union.includes("walletHint") && union.includes("amount")) dangerous.push("Wallet hint plus exact amount narrows the on chain search.");
  return {
    audiences: keys,
    unionFields: union,
    unionLabels: union.map((k) => labels[k] || k),
    hiddenLabels: FIELD_DEFS.filter((f) => !union.includes(f.key)).map((f) => f.label),
    bestSingleScore: bestSingle,
    unionScore,
    scoreDrop: bestSingle - unionScore,
    dangerous,
    verdict: dangerous.length
      ? "Combining these packets leaks more than any single door. Send one door per reader."
      : "Combining these packets stays inside the band. No exact amount, memo or tax ID in the union.",
  };
}

// Field by audience matrix: the four doors on one screen.
export function fourDoors(record) {
  const packets = Object.keys(AUDIENCES).map((k) => buildDisclosure(record, k));
  return {
    doors: packets.map((p) => ({ audience: p.audience, label: p.audienceLabel, privacyScore: p.privacyScore, amountBand: p.amountBand })),
    rows: FIELD_DEFS.map((f) => ({
      key: f.key, label: f.label, sensitivity: f.sensitivity,
      shown: packets.map((p) => Object.prototype.hasOwnProperty.call(p.revealed, f.key)),
    })),
  };
}

export function bnbRoadmap() {
  return [
    { step: "Disclosure model and proof desk", state: "Running in this build: commit, four audience doors, passport packets, union check, verify flow." },
    { step: "Partner track pick", state: "Roadmap: choose the BNB Privacy partner track that fits the disclosure model, confidential finance first." },
    { step: "Commitment anchoring", state: "Roadmap: anchor the commitment on BNB Smart Chain testnet, verifier reads only the packet." },
    { step: "Encrypted amount checks", state: "Roadmap: partner track cryptography on the same field set, amount band proved without the exact amount." },
    { step: "Submission pack", state: "Roadmap: codebase, live app, X post and video pitch on HackQuest before 15 Jan 2027, 23:59 UTC." },
  ];
}


// Disclosure optimiser: audience plus purpose in, minimum field set out.
// The baseline is the full audience preset. The recommendation keeps only
// the fields that purpose needs, prices the privacy gain, and runs a union
// leak check against another door the same reader might also hold. If a
// purpose needs fields outside the chosen door, the optimiser says so and
// names the narrowest door that covers it instead of widening quietly.
export const PURPOSES = {
  public: [
    { id: "prove-payment", label: "Prove a payment happened", needs: ["invoiceId", "currency"],
      why: { invoiceId: "Ties the proof to one invoice.", currency: "Names the currency of the stated band." } },
    { id: "prove-on-time", label: "Prove it was paid on time", needs: ["invoiceId", "currency", "dueDate"],
      why: { invoiceId: "Ties the proof to one invoice.", currency: "Names the currency of the stated band.", dueDate: "Lets a reader check the on time statement against the due date." } },
  ],
  lender: [
    { id: "payment-behaviour", label: "Show payment behaviour for credit", needs: ["invoiceId", "currency", "dueDate"],
      why: { invoiceId: "Ties each record to one invoice.", currency: "Names the currency of the stated band.", dueDate: "Shows whether payment landed on or before the due date." } },
    { id: "paid-in-full", label: "Prove one invoice is settled", needs: ["invoiceId", "currency"],
      why: { invoiceId: "Ties the proof to one invoice.", currency: "Names the currency of the stated band." } },
  ],
  counterparty: [
    { id: "confirm-receipt", label: "Confirm receipt of payment", needs: ["invoiceId", "payee", "currency"],
      why: { invoiceId: "Ties the proof to one invoice.", payee: "Confirms who received it.", currency: "Names the currency of the stated band." } },
    { id: "confirm-terms", label: "Confirm the agreed terms", needs: ["invoiceId", "payer", "payee", "amount", "currency", "dueDate"],
      why: { invoiceId: "Ties the proof to one invoice.", payer: "Names the paying side.", payee: "Names the receiving side.", amount: "Exact amount is the term being confirmed.", currency: "Names the currency.", dueDate: "Names the agreed due date." } },
    { id: "dispute-amount", label: "Settle a dispute over the amount", needs: ["invoiceId", "amount", "currency"],
      why: { invoiceId: "Ties the proof to one invoice.", amount: "Exact amount is the point in dispute.", currency: "Names the currency." } },
  ],
  auditor: [
    { id: "tax-check", label: "Tax check on one invoice", needs: ["invoiceId", "payer", "payee", "amount", "currency", "taxId"],
      why: { invoiceId: "Ties the proof to one invoice.", payer: "Names the paying side.", payee: "Names the receiving side.", amount: "Exact amount for the tax record.", currency: "Names the currency.", taxId: "Links the invoice to the registered business." } },
    { id: "full-audit", label: "Full bounded audit", needs: ["invoiceId", "payer", "payee", "amount", "currency", "dueDate", "memo", "taxId"],
      why: { invoiceId: "Ties the proof to one invoice.", payer: "Names the paying side.", payee: "Names the receiving side.", amount: "Exact amount for the audit.", currency: "Names the currency.", dueDate: "Checks timing against terms.", memo: "Shows what was bought.", taxId: "Links the invoice to the registered business." } },
    { id: "fraud-check", label: "Fraud check with wallet link", needs: ["invoiceId", "payer", "payee", "amount", "currency", "walletHint"],
      why: { invoiceId: "Ties the proof to one invoice.", payer: "Names the paying side.", payee: "Names the receiving side.", amount: "Exact amount to match on chain.", currency: "Names the currency.", walletHint: "Narrows the on chain search to one wallet." } },
  ],
};

const labelOf = (key) => (FIELD_DEFS.find((f) => f.key === key) || {}).label || key;
const heatOf = (key) => (FIELD_DEFS.find((f) => f.key === key) || {}).sensitivity || 0;

export function purposesFor(audienceKey) {
  return PURPOSES[audienceKey] || [];
}

function dangerousCombos(union) {
  const dangerous = [];
  if (union.includes("amount") && (union.includes("payer") || union.includes("payee"))) dangerous.push("Exact amount plus a named party identifies the deal size.");
  if (union.includes("taxId")) dangerous.push("Tax ID in the union links the packet to a registered business.");
  if (union.includes("memo") && union.includes("amount")) dangerous.push("Memo plus exact amount reveals what was bought and for how much.");
  if (union.includes("walletHint") && union.includes("amount")) dangerous.push("Wallet hint plus exact amount narrows the on chain search.");
  return dangerous;
}

export function optimiseForPurpose(record, audienceKey, purposeId, alsoHoldsKey) {
  const audience = AUDIENCES[audienceKey];
  if (!audience) throw new Error("Unknown audience: " + audienceKey);
  const purpose = purposesFor(audienceKey).find((p) => p.id === purposeId) || purposesFor(audienceKey)[0];
  const preset = [...audience.reveals];
  const needs = [...purpose.needs];
  const outsideDoor = needs.filter((k) => !preset.includes(k));
  const fitsDoor = outsideDoor.length === 0;
  // Narrowest door whose preset covers every needed field.
  const covering = Object.keys(AUDIENCES)
    .filter((k) => needs.every((n) => AUDIENCES[k].reveals.includes(n)))
    .sort((a, b) => AUDIENCES[a].reveals.length - AUDIENCES[b].reveals.length)[0] || null;
  const recommended = fitsDoor ? needs : needs.filter((k) => preset.includes(k));
  const dropped = preset.filter((k) => !recommended.includes(k));
  const beforeScore = privacyScore(preset);
  const afterScore = privacyScore(recommended);
  // Union leak check: recommended set plus another door held by one reader.
  const otherKey = alsoHoldsKey && AUDIENCES[alsoHoldsKey] && alsoHoldsKey !== audienceKey
    ? alsoHoldsKey : (audienceKey === "public" ? "lender" : "public");
  const otherFields = AUDIENCES[otherKey].reveals;
  const union = [...new Set([...recommended, ...otherFields])];
  const unionScore = privacyScore(union);
  const dangerous = dangerousCombos(union);
  return {
    audience: audienceKey, audienceLabel: audience.label,
    purpose: purpose.id, purposeLabel: purpose.label,
    preset, presetLabels: preset.map(labelOf),
    recommended, recommendedLabels: recommended.map(labelOf),
    kept: recommended.map((k) => ({ key: k, label: labelOf(k), heat: heatOf(k), why: purpose.why[k] || "Needed for this purpose." })),
    dropped: dropped.map((k) => ({ key: k, label: labelOf(k), heat: heatOf(k) })),
    hiddenLabels: FIELD_DEFS.filter((f) => !recommended.includes(f.key)).map((f) => f.label),
    beforeScore, afterScore, gain: afterScore - beforeScore,
    fitsDoor, outsideDoor, outsideLabels: outsideDoor.map(labelOf),
    coveringDoor: covering, coveringLabel: covering ? AUDIENCES[covering].label : null,
    warnings: leakageWarnings(recommended),
    union: {
      alsoHolds: otherKey, alsoHoldsLabel: AUDIENCES[otherKey].label,
      unionFields: union, unionLabels: union.map(labelOf),
      unionScore, drop: afterScore - unionScore, dangerous,
      verdict: dangerous.length
        ? "One reader holding both packets learns more than this door allows. Send one door per reader."
        : "Holding both packets stays inside the band. No exact amount, memo or tax ID joins up.",
    },
    verdict: !fitsDoor
      ? "This purpose needs " + outsideDoor.map(labelOf).join(", ") + ", outside the " + audience.label +
        " door. Use the " + (covering ? AUDIENCES[covering].label : "auditor") + " door for it, or pick a narrower purpose. Nothing was widened quietly."
      : dropped.length
        ? "Minimum set for this purpose: " + recommended.length + " of " + preset.length + " preset fields. Privacy rises from " +
          beforeScore + " to " + afterScore + " out of 100."
        : "The " + audience.label + " preset is already the minimum for this purpose. Privacy stays at " + afterScore + " out of 100.",
  };
}

// Issue a passport packet trimmed to the optimiser minimum set. The packet
// still verifies: revealed fields stay inside the audience preset, and the
// passport stamp seals the trimmed field set.
export function issueOptimisedPassport(record, audienceKey, purposeId, issuedOn = "2026-12-26") {
  const plan = optimiseForPurpose(record, audienceKey, purposeId);
  if (!plan.fitsDoor) {
    throw new Error(plan.verdict);
  }
  const packet = issuePassport(record, audienceKey, issuedOn);
  const revealed = {};
  for (const key of plan.recommended) revealed[key] = record.invoice[key];
  packet.revealed = revealed;
  packet.hidden = FIELD_DEFS.filter((f) => !plan.recommended.includes(f.key)).map((f) => f.label);
  packet.privacyScore = plan.afterScore;
  packet.warnings = plan.warnings;
  packet.optimiser = { purpose: plan.purpose, purposeLabel: plan.purposeLabel,
    beforeScore: plan.beforeScore, afterScore: plan.afterScore,
    dropped: plan.dropped.map((d) => d.key) };
  packet.passport.fieldSet = [...plan.recommended].sort();
  packet.passport.digest = fieldSetDigest(packet);
  packet.proofHash = demoHash(JSON.stringify({ ...packet, proofHash: undefined }));
  return packet;
}
