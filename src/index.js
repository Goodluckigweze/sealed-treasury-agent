// Sealed Treasury Agent: private payroll checks and auditor proof.
// One call for AI agents. CSV in, warnings or sealed views out.
// Amounts are whole dollars, matching the euint64 values in the Zama proof.

const MAX_ROWS = 500;
const MAX_CELL = 200;
const MAX_AMOUNT = 1_000_000_000;
const WALLET_RE = /^0x[0-9a-fA-F]{40}$/;
const REQUIRED = ["name", "amount", "wallet"];
const KNOWN = new Set(["name", "amount", "wallet", "invoice", "lastWallet"]);

// Minimal RFC 4180 style parser: quoted fields, escaped quotes, CRLF, BOM.
export function parseCsv(text) {
  if (typeof text !== "string") throw new TypeError("csvText must be a string");
  const src = text.replace(/^\uFEFF/, "");
  const records = [];
  let field = "";
  let record = [];
  let inQuotes = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') { field += '"'; i++; }
        else inQuotes = false;
      } else field += ch;
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      record.push(field); field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      record.push(field); field = "";
      records.push(record); record = [];
    } else field += ch;
    if (field.length > MAX_CELL) throw new RangeError("CSV cell too long");
  }
  record.push(field);
  records.push(record);
  const rows = records.filter((r) => r.some((c) => c.trim() !== ""));
  if (!rows.length) return { headers: [], rows: [] };
  const headers = rows[0].map((h) => h.trim());
  const out = rows.slice(1).map((cells) => {
    const row = Object.create(null);
    headers.forEach((h, i) => {
      if (KNOWN.has(h)) row[h] = (cells[i] ?? "").trim();
    });
    return row;
  });
  return { headers, rows: out };
}

export function runPayrollWorkflow(csvText, options = {}) {
  const cap = options.cap ?? 4000;
  const warnings = [];
  if (!Number.isSafeInteger(cap) || cap <= 0 || cap > MAX_AMOUNT) {
    return { ok: false, warnings: [{ type: "bad_cap", cap }], total: 0, cap, headcount: 0 };
  }
  let parsed;
  try {
    parsed = parseCsv(csvText);
  } catch (err) {
    return { ok: false, warnings: [{ type: "bad_csv", detail: String(err.message || err) }], total: 0, cap, headcount: 0 };
  }
  const { headers, rows } = parsed;
  for (const col of REQUIRED) {
    if (!headers.includes(col)) warnings.push({ type: "missing_column", column: col });
  }
  if (!rows.length) warnings.push({ type: "empty_payroll" });
  if (rows.length > MAX_ROWS) warnings.push({ type: "too_many_rows", headcount: rows.length, max: MAX_ROWS });

  const seenInvoices = new Set();
  const seenWallets = new Set();
  const seenNames = new Set();
  let total = 0;
  for (const row of rows.slice(0, MAX_ROWS)) {
    const name = row.name || "unknown";
    if (!row.name) warnings.push({ type: "missing_name" });
    else if (seenNames.has(row.name.toLowerCase())) warnings.push({ type: "duplicate_name", name });
    else seenNames.add(row.name.toLowerCase());

    const amount = Number(row.amount);
    if (!Number.isSafeInteger(amount) || amount <= 0 || amount > MAX_AMOUNT) {
      warnings.push({ type: "bad_amount", name, amount: row.amount ?? "" });
    } else {
      total += amount;
      row.amountValue = amount;
    }
    if (!WALLET_RE.test(row.wallet || "")) {
      warnings.push({ type: "bad_wallet", name });
    } else {
      const w = row.wallet.toLowerCase();
      if (seenWallets.has(w)) warnings.push({ type: "duplicate_wallet", name });
      seenWallets.add(w);
      if (row.lastWallet && WALLET_RE.test(row.lastWallet) && w !== row.lastWallet.toLowerCase()) {
        warnings.push({ type: "wallet_changed", name });
      } else if (row.lastWallet && !WALLET_RE.test(row.lastWallet)) {
        warnings.push({ type: "bad_last_wallet", name });
      }
    }
    if (row.invoice) {
      const inv = row.invoice.toLowerCase();
      if (seenInvoices.has(inv)) warnings.push({ type: "duplicate_invoice", invoice: row.invoice, name });
      seenInvoices.add(inv);
    }
  }
  if (!Number.isSafeInteger(total)) warnings.push({ type: "total_overflow" });
  if (total > cap) warnings.push({ type: "over_cap", total, cap, overBy: total - cap });

  if (warnings.length) return { ok: false, warnings, total, cap, headcount: rows.length };
  return {
    ok: true,
    warnings: [],
    total,
    cap,
    headcount: rows.length,
    // Employer view only. Never hand this whole list to employees or auditor.
    payslips: rows.map((r) => ({ name: r.name, amount: r.amountValue, wallet: r.wallet })),
    auditorPack: { total, cap, headcount: rows.length, withinCap: total <= cap, amountsSealed: true },
    publicView: { headcount: rows.length, amountsSealed: true, withinCap: total <= cap },
    zamaProof: options.zamaProof || null,
  };
}

// Role scoped view. Employee sees only their own payslip, auditor sees
// total and cap verdict only, public sees sealed amounts only.
export function getRoleView(result, role, name) {
  if (!result || result.ok !== true) return { role, sealed: false, warnings: result?.warnings ?? [] };
  if (role === "employer") return { role, total: result.total, cap: result.cap, payslips: result.payslips };
  if (role === "employee") {
    const slip = result.payslips.find((p) => p.name.toLowerCase() === String(name || "").toLowerCase());
    return slip ? { role, name: slip.name, amount: slip.amount, wallet: slip.wallet } : { role, error: "payslip_not_found" };
  }
  if (role === "auditor") return { role, ...result.auditorPack };
  return { role: "public", ...result.publicView };
}
