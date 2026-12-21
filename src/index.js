export function parseCsv(text) {
  const lines = text.trim().split(/\r?\n/).filter(Boolean);
  const head = lines[0].split(",").map((s) => s.trim());
  return lines.slice(1).map((line) => {
    const cells = line.split(",").map((s) => s.trim());
    const row = {};
    head.forEach((h, i) => { row[h] = cells[i] || ""; });
    row.amount = Number(row.amount);
    return row;
  });
}

export function runPayrollWorkflow(csvText, options = {}) {
  const cap = options.cap ?? 4000;
  const rows = parseCsv(csvText);
  const warnings = [];
  const seenInvoices = new Set();
  let total = 0;
  for (const row of rows) {
    if (!row.name || !Number.isFinite(row.amount) || row.amount <= 0) warnings.push({ type: "bad_amount", name: row.name || "unknown" });
    else total += row.amount;
    if (row.invoice) {
      if (seenInvoices.has(row.invoice)) warnings.push({ type: "duplicate_invoice", invoice: row.invoice, name: row.name });
      seenInvoices.add(row.invoice);
    }
    if (row.wallet && row.lastWallet && row.wallet.toLowerCase() !== row.lastWallet.toLowerCase()) {
      warnings.push({ type: "wallet_changed", name: row.name });
    }
  }
  if (total > cap) warnings.push({ type: "over_cap", total, cap });
  if (warnings.length) return { ok: false, warnings, total, cap, headcount: rows.length };
  return {
    ok: true,
    warnings: [],
    total,
    cap,
    headcount: rows.length,
    payslips: rows.map((r) => ({ name: r.name, amount: r.amount, wallet: r.wallet })),
    auditorPack: { total, cap, headcount: rows.length, withinCap: total <= cap, amountsSealed: true },
    publicView: { headcount: rows.length, amountsSealed: true, withinCap: total <= cap },
    zamaProof: options.zamaProof || null,
  };
}
