// VeilPay core logic. Pure functions, no DOM, tested in tests/core.test.mjs.
// Commitment and packet integrity hashes run locally in the browser.
// Chain anchoring, zero knowledge proof and FHE sit in the next release.

export const FIELD_DEFS = [
  { key: "invoiceId", label: "Invoice ID", sensitivity: 1 },
  { key: "payer", label: "Payer", sensitivity: 3 },
  { key: "payee", label: "Payee", sensitivity: 3 },
  { key: "amount", label: "Exact amount", sensitivity: 5 },
  { key: "currency", label: "Currency", sensitivity: 1 },
  { key: "dueDate", label: "Due date", sensitivity: 2 },
  { key: "memo", label: "Memo", sensitivity: 4 },
  { key: "taxId", label: "Tax ID", sensitivity: 5 },
  { key: "walletHint", label: "Wallet hint", sensitivity: 4 },
];

export const AUDIENCES = {
  public: {
    label: "Public",
    purpose: "Anyone can see a payment happened, nothing about the deal.",
    reveals: ["invoiceId", "currency"],
  },
  lender: {
    label: "Lender",
    purpose: "Prove healthy payment behaviour without handing over the book.",
    reveals: ["invoiceId", "currency", "dueDate"],
  },
  counterparty: {
    label: "Counterparty",
    purpose: "The other side of the deal sees the terms they already agreed.",
    reveals: ["invoiceId", "payer", "payee", "amount", "currency", "dueDate"],
  },
  auditor: {
    label: "Auditor",
    purpose: "A named auditor sees the full record for a bounded check.",
    reveals: ["invoiceId", "payer", "payee", "amount", "currency", "dueDate", "memo", "taxId"],
  },
};

export const SAMPLE_INVOICES = [
  {
    invoiceId: "INV-2041", payer: "North Pier Studio", payee: "Adaeze Components Ltd",
    amount: 4850, currency: "USDT", dueDate: "2027-01-10",
    memo: "Batch 14 sensor boards, rush freight included",
    taxId: "TIN-8841", walletHint: "0x7f...c21a",
  },
  {
    invoiceId: "INV-2042", payer: "Kite and Co Logistics", payee: "Musa Cold Chain",
    amount: 12750, currency: "USDT", dueDate: "2027-01-12",
    memo: "Refrigerated run, Lagos to Abuja, two drops",
    taxId: "TIN-2210", walletHint: "0x91...04be",
  },
  {
    invoiceId: "INV-2043", payer: "Fernline Media", payee: "Tunde Sound Lab",
    amount: 920, currency: "USDT", dueDate: "2027-01-08",
    memo: "Mix and master, three episode package",
    taxId: "TIN-5537", walletHint: "0x3d...9a77",
  },
];

function cyrb53(str, seed = 0) {
  let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, "0") + (h1 >>> 0).toString(16).padStart(8, "0");
}

export function demoHash(text) {
  const s = String(text);
  return "vp_" + cyrb53(s, 7) + cyrb53(s, 131);
}

export function normalizeInvoice(inv) {
  const out = {};
  for (const f of FIELD_DEFS) {
    let v = inv ? inv[f.key] : "";
    if (f.key === "amount") v = Math.round((Number(v) || 0) * 100) / 100;
    else v = String(v == null ? "" : v).trim();
    out[f.key] = v;
  }
  return out;
}

export function canonicalInvoice(inv) {
  const n = normalizeInvoice(inv);
  return FIELD_DEFS.map(f => f.key + "=" + (f.key === "amount" ? n.amount.toFixed(2) : n[f.key])).join("|");
}

export function validateInvoice(inv) {
  const n = normalizeInvoice(inv);
  const errors = [];
  if (!n.invoiceId) errors.push("Invoice ID is required.");
  if (!n.payer) errors.push("Payer is required.");
  if (!n.payee) errors.push("Payee is required.");
  if (!(n.amount > 0)) errors.push("Amount must be above zero.");
  if (!n.currency) errors.push("Currency is required.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(n.dueDate)) errors.push("Due date must use YYYY-MM-DD.");
  return errors;
}

export function commitInvoice(inv, salt) {
  const cleanSalt = String(salt || "").trim();
  if (cleanSalt.length < 4) throw new Error("Salt needs at least 4 characters. Keep it private.");
  return demoHash(canonicalInvoice(inv) + "|salt=" + cleanSalt);
}

export function createRecord(inv, salt, createdOn = "2026-12-23") {
  const errors = validateInvoice(inv);
  if (errors.length) throw new Error(errors.join(" "));
  return {
    invoice: normalizeInvoice(inv),
    salt: String(salt),
    commitment: commitInvoice(inv, salt),
    status: "unpaid",
    paidAmount: 0,
    paidOn: "",
    createdOn,
  };
}

export function markPaid(record, paidAmount, paidOn) {
  const amount = Math.round((Number(paidAmount) || 0) * 100) / 100;
  if (!(amount > 0)) throw new Error("Paid amount must be above zero.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(paidOn || ""))) throw new Error("Paid date must use YYYY-MM-DD.");
  const total = Math.round((record.paidAmount + amount) * 100) / 100;
  const status = total >= record.invoice.amount ? "paid" : "part-paid";
  return { ...record, paidAmount: total, paidOn: String(paidOn), status };
}

export function amountBand(amount) {
  const a = Number(amount) || 0;
  const bands = [
    [0, 500], [500, 1000], [1000, 2500], [2500, 5000],
    [5000, 10000], [10000, 25000], [25000, 100000],
  ];
  for (const [min, max] of bands) {
    if (a >= min && a < max) return { min, max, label: min.toLocaleString("en-US") + " to " + max.toLocaleString("en-US") };
  }
  return { min: 100000, max: Infinity, label: "100,000 and above" };
}

export function privacyScore(revealedKeys) {
  const total = FIELD_DEFS.reduce((s, f) => s + f.sensitivity, 0);
  const leaked = FIELD_DEFS.filter(f => revealedKeys.includes(f.key))
    .reduce((s, f) => s + f.sensitivity, 0);
  return Math.round(((total - leaked) / total) * 100);
}

export function leakageWarnings(revealedKeys) {
  const has = k => revealedKeys.includes(k);
  const warnings = [];
  if (has("amount") && has("payee")) warnings.push("Exact amount plus payee lets competitors price your supplier deal.");
  if (has("memo")) warnings.push("Memo can reveal product, route or project details.");
  if (has("taxId")) warnings.push("Tax ID should go to a named auditor only, never a public link.");
  if (has("walletHint")) warnings.push("Wallet hint can help link this invoice to other payments.");
  if (!warnings.length) warnings.push("No high risk field combination in this disclosure.");
  return warnings;
}

function statementsFor(record) {
  const inv = record.invoice;
  const band = amountBand(inv.amount);
  return [
    {
      id: "paid-in-full", label: "Paid in full",
      pass: record.status === "paid",
      detail: record.status === "paid" ? "Paid amount covers the invoice total." :
        record.status === "part-paid" ? "Only part of the invoice is covered so far." : "No payment recorded yet.",
    },
    {
      id: "on-time", label: "Paid on or before due date",
      pass: Boolean(record.paidOn) && record.paidOn <= inv.dueDate,
      detail: record.paidOn ? "Paid " + record.paidOn + ", due " + inv.dueDate + "." : "No paid date recorded yet.",
    },
    {
      id: "amount-band", label: "Amount sits in a stated band",
      pass: true,
      detail: "Band " + band.label + " " + inv.currency + ". Exact amount stays hidden unless revealed.",
    },
    {
      id: "commitment-bound", label: "Bound to one committed invoice",
      pass: true,
      detail: "Packet carries the commitment made before payment, so terms cannot quietly change.",
    },
  ];
}

export function buildDisclosure(record, audienceKey, issuedOn = "2026-12-23") {
  const audience = AUDIENCES[audienceKey];
  if (!audience) throw new Error("Unknown audience: " + audienceKey);
  const revealed = {};
  for (const key of audience.reveals) revealed[key] = record.invoice[key];
  const hidden = FIELD_DEFS.filter(f => !audience.reveals.includes(f.key)).map(f => f.label);
  const statements = statementsFor(record);
  const packet = {
    kind: "veilpay-proof-packet",
    version: 1,
    scope: "selective-disclosure",
    audience: audienceKey,
    audienceLabel: audience.label,
    commitment: record.commitment,
    status: record.status,
    revealed,
    hidden,
    amountBand: amountBand(record.invoice.amount).label,
    statements,
    privacyScore: privacyScore(audience.reveals),
    warnings: leakageWarnings(audience.reveals),
    issuedOn,
    note: "Roadmap: BNB Chain anchoring, zero knowledge proof and FHE in the next release.",
  };
  packet.proofHash = demoHash(JSON.stringify({ ...packet, proofHash: undefined }));
  return packet;
}

export function verifyPacket(packet, fullInvoice, salt) {
  const checks = [];
  if (!packet || packet.kind !== "veilpay-proof-packet") {
    return { ok: false, checks: [{ label: "Packet type", pass: false, detail: "Not a VeilPay proof packet." }] };
  }
  const recomputed = demoHash(JSON.stringify({ ...packet, proofHash: undefined }));
  checks.push({
    label: "Packet integrity hash",
    pass: recomputed === packet.proofHash,
    detail: recomputed === packet.proofHash ? "Nothing in the packet changed after issue." :
      "Packet contents changed after issue. Treat it as tampered.",
  });
  const audience = AUDIENCES[packet.audience];
  const revealedKeys = Object.keys(packet.revealed || {});
  const allowed = audience ? audience.reveals : [];
  const extra = revealedKeys.filter(k => !allowed.includes(k));
  checks.push({
    label: "Disclosure matches audience rules",
    pass: Boolean(audience) && extra.length === 0,
    detail: extra.length ? "Extra revealed fields: " + extra.join(", ") + "." :
      "Revealed fields stay inside the " + (audience ? audience.label : "unknown") + " preset.",
  });
  if (packet.revealed && typeof packet.revealed.amount === "number") {
    const band = amountBand(packet.revealed.amount);
    checks.push({
      label: "Revealed amount fits stated band",
      pass: band.label === packet.amountBand,
      detail: "Revealed amount band is " + band.label + ", packet states " + packet.amountBand + ".",
    });
  }
  if (fullInvoice && salt) {
    let match = false;
    try { match = commitInvoice(fullInvoice, salt) === packet.commitment; } catch (e) { match = false; }
    checks.push({
      label: "Full invoice matches commitment",
      pass: match,
      detail: match ? "Private invoice and salt reproduce the commitment." :
        "Private invoice or salt does not reproduce the commitment. Terms changed or wrong salt.",
    });
  }
  checks.push({
    label: "Roadmap note",
    pass: packet.scope === "selective-disclosure" && /Roadmap: BNB Chain/.test(packet.note || ""),
    detail: "Packet carries its selective disclosure scope and the chain roadmap.",
  });
  return { ok: checks.every(c => c.pass), checks };
}

export function compareAudiences(record) {
  return Object.keys(AUDIENCES).map(key => {
    const p = buildDisclosure(record, key);
    return {
      audience: key, label: p.audienceLabel,
      purpose: AUDIENCES[key].purpose,
      revealedCount: Object.keys(p.revealed).length,
      hiddenCount: p.hidden.length,
      privacyScore: p.privacyScore,
      warnings: p.warnings,
    };
  });
}

export function tamperPacket(packet) {
  const copy = JSON.parse(JSON.stringify(packet));
  if (typeof copy.revealed.amount === "number") copy.revealed.amount = copy.revealed.amount + 500;
  else copy.amountBand = "500 to 1,000";
  return copy;
}
