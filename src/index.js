const MAX_ROWS = 500;
const MAX_CELL = 200;
const WALLET_RE = /^0x[0-9a-fA-F]{40}$/;
const COLUMNS = ["name", "amount", "wallet", "invoice", "lastwallet"];

function splitLine(line) {
  const cells = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") { cells.push(cur); cur = ""; }
    else cur += ch;
  }
  cells.push(cur);
  return cells.map((c) => c.trim().slice(0, MAX_CELL));
}

export function parseCsv(csvText) {
  const warnings = [];
  if (typeof csvText !== "string" || !csvText.trim()) {
    return { rows: [], warnings: [{ code: "empty_csv", message: "CSV is empty. Add a header row and at least one payee." }] };
  }
  const lines = csvText.replace(/^\uFEFF/, "").split(/\r?\n/).filter((l) => l.trim().length);
  if (!lines.length) return { rows: [], warnings: [{ code: "empty_csv", message: "CSV is empty." }] };
  const header = splitLine(lines[0]).map((h) => h.toLowerCase().replace(/[^a-z]/g, ""));
  const idx = {};
  for (const col of COLUMNS) idx[col] = header.indexOf(col);
  for (const required of ["name", "amount", "wallet"]) {
    if (idx[required] === -1) warnings.push({ code: "missing_column", message: `Missing required column: ${required}.` });
  }
  if (warnings.length) return { rows: [], warnings };
  if (lines.length - 1 > MAX_ROWS) warnings.push({ code: "too_many_rows", message: `Too many rows. Limit is ${MAX_ROWS}.` });
  const rows = lines.slice(1, MAX_ROWS + 1).map((line, n) => {
    const cells = splitLine(line);
    const get = (col) => (idx[col] >= 0 ? (cells[idx[col]] || "") : "");
    return {
      line: n + 2,
      name: get("name"),
      amountRaw: get("amount"),
      wallet: get("wallet"),
      invoice: get("invoice"),
      lastWallet: get("lastwallet"),
    };
  });
  return { rows, warnings };
}

export function runPayrollWorkflow(csvText, options = {}) {
  const cap = options.cap;
  const warnings = [];
  if (!Number.isInteger(cap) || cap <= 0) {
    warnings.push({ code: "bad_cap", message: "Cap must be a positive whole dollar amount." });
  }
  const { rows, warnings: parseWarnings } = parseCsv(csvText);
  warnings.push(...parseWarnings);
  if (!rows.length && !warnings.length) warnings.push({ code: "no_rows", message: "No payee rows found." });

  const seenNames = new Map(), seenWallets = new Map(), seenInvoices = new Map();
  let total = 0;
  const payslips = [];
  for (const row of rows) {
    const label = row.name || `line ${row.line}`;
    if (!row.name) warnings.push({ code: "missing_name", message: `Line ${row.line}: name is missing.` });
    const amount = Number(row.amountRaw);
    if (!/^\d+$/.test(row.amountRaw) || !Number.isInteger(amount) || amount <= 0) {
      warnings.push({ code: "bad_amount", message: `${label}: amount must be a positive whole dollar value, got "${row.amountRaw}".` });
    } else total += amount;
    if (!WALLET_RE.test(row.wallet)) warnings.push({ code: "bad_wallet", message: `${label}: wallet is not a valid 0x address.` });
    if (row.lastWallet && row.wallet && row.lastWallet.toLowerCase() !== row.wallet.toLowerCase()) {
      warnings.push({ code: "wallet_changed", message: `${label}: wallet changed since last run. Confirm with the payee before paying.` });
    }
    const nameKey = row.name.toLowerCase();
    if (nameKey && seenNames.has(nameKey)) warnings.push({ code: "duplicate_name", message: `${label}: duplicate name.` });
    if (nameKey) seenNames.set(nameKey, row.line);
    const walletKey = row.wallet.toLowerCase();
    if (walletKey && seenWallets.has(walletKey)) warnings.push({ code: "duplicate_wallet", message: `${label}: duplicate wallet.` });
    if (walletKey) seenWallets.set(walletKey, row.line);
    const invKey = row.invoice.toLowerCase();
    if (invKey && seenInvoices.has(invKey)) warnings.push({ code: "duplicate_invoice", message: `${label}: duplicate invoice ${row.invoice}.` });
    if (invKey) seenInvoices.set(invKey, row.line);
    payslips.push({ name: row.name, amount: Number.isInteger(amount) ? amount : 0, wallet: row.wallet, invoice: row.invoice });
  }
  if (Number.isInteger(cap) && cap > 0 && total > cap) {
    warnings.push({ code: "over_cap", message: `Total $${total.toLocaleString()} is over the $${cap.toLocaleString()} cap.` });
  }
  const ok = warnings.length === 0;
  return {
    ok,
    warnings,
    total,
    headcount: rows.length,
    cap: Number.isInteger(cap) ? cap : null,
    sealed: ok,
    payslips: ok ? payslips : [],
    auditorPack: ok ? { total, headcount: rows.length, cap, withinCap: total <= cap, amountsSealed: true } : null,
    publicView: ok ? { headcount: rows.length, amountsSealed: true, sealed: true } : null,
  };
}

export function getRoleView(result, role, employeeName) {
  if (!result || !result.ok) return { role, sealed: false, warnings: result ? result.warnings : [] };
  if (role === "employer") return { role, total: result.total, headcount: result.headcount, cap: result.cap, payslips: result.payslips, amountsSealed: true };
  if (role === "employee") {
    const slip = result.payslips.find((p) => p.name.toLowerCase() === String(employeeName || "").toLowerCase());
    return slip ? { role, name: slip.name, amount: slip.amount, wallet: slip.wallet, invoice: slip.invoice, amountsSealed: true }
      : { role, amountsSealed: true, message: "No payslip for that name in this run." };
  }
  if (role === "auditor") return { role, ...result.auditorPack };
  return { role: "public", ...result.publicView };
}
