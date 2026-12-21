// Sealed Treasury Agent package.
// Honest scope: runPayrollWorkflow checks a CSV locally (browser or Node).
// It does NOT send a transaction. The Zama FHE proof on BNB Chain testnet
// is a separate seeded run, referenced by PROOF below. A per-upload onchain
// run needs a wallet signature, testnet gas and FHE encryption in the
// client; that is labelled in the UI, never faked.
export const PROOF = {
  network: "BNB Chain testnet",
  chainId: 97,
  contract: "0xc221cae4ef043c7aec6d86d8f1a10803a55cb115",
  deployTx: "0x22a411b6beda80075a2518a9bf028c6a22d81a18a17064b122d0199f28910798",
  sealTx: "0x549029b5ebae8ae001fce3fd2ceae02076ca7fa86ab68977d8831abdb69811ef",
  contractExplorer: "https://testnet.bscscan.com/address/0xc221cae4ef043c7aec6d86d8f1a10803a55cb115",
  sealTxExplorer: "https://testnet.bscscan.com/tx/0x549029b5ebae8ae001fce3fd2ceae02076ca7fa86ab68977d8831abdb69811ef",
  deployTxExplorer: "https://testnet.bscscan.com/tx/0x22a411b6beda80075a2518a9bf028c6a22d81a18a17064b122d0199f28910798",
  runKind: "seeded-proof-run",
};

const MAX_ROWS = 500, MAX_CELL = 200;
const WALLET_RE = /^0x[0-9a-fA-F]{40}$/;
const COLUMNS = ["name", "amount", "wallet", "invoice", "lastwallet"];

function splitLine(line) {
  const cells = []; let cur = "", quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') quoted = false; else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") { cells.push(cur); cur = ""; } else cur += ch;
  }
  cells.push(cur);
  return cells.map((c) => c.trim().slice(0, MAX_CELL));
}

export function parseCsv(csvText) {
  const warnings = [];
  if (typeof csvText !== "string" || !csvText.trim())
    return { rows: [], warnings: [{ code: "empty_csv", message: "CSV is empty. Add a header row and at least one payee." }] };
  const lines = csvText.replace(/^\uFEFF/, "").split(/\r?\n/).filter((l) => l.trim().length);
  const header = splitLine(lines[0]).map((h) => h.toLowerCase().replace(/[^a-z]/g, ""));
  const idx = {}; for (const col of COLUMNS) idx[col] = header.indexOf(col);
  for (const r of ["name", "amount", "wallet"])
    if (idx[r] === -1) warnings.push({ code: "missing_column", message: `Missing required column: ${r}.` });
  if (warnings.length) return { rows: [], warnings };
  if (lines.length - 1 > MAX_ROWS) warnings.push({ code: "too_many_rows", message: `Too many rows. Limit is ${MAX_ROWS}.` });
  const rows = lines.slice(1, MAX_ROWS + 1).map((line, n) => {
    const cells = splitLine(line);
    const get = (col) => (idx[col] >= 0 ? cells[idx[col]] || "" : "");
    return { line: n + 2, name: get("name"), amountRaw: get("amount"), wallet: get("wallet"), invoice: get("invoice"), lastWallet: get("lastwallet") };
  });
  return { rows, warnings };
}

export function runPayrollWorkflow(csvText, options = {}) {
  const cap = options.cap, warnings = [];
  if (!Number.isInteger(cap) || cap <= 0) warnings.push({ code: "bad_cap", message: "Cap must be a positive whole dollar amount." });
  const { rows, warnings: pw } = parseCsv(csvText); warnings.push(...pw);
  if (!rows.length && !warnings.length) warnings.push({ code: "no_rows", message: "No payee rows found." });
  const seenN = new Map(), seenW = new Map(), seenI = new Map();
  let total = 0; const payslips = [];
  for (const row of rows) {
    const label = row.name || `line ${row.line}`;
    if (!row.name) warnings.push({ code: "missing_name", message: `Line ${row.line}: name is missing.` });
    const amount = Number(row.amountRaw);
    if (!/^\d+$/.test(row.amountRaw) || !Number.isInteger(amount) || amount <= 0)
      warnings.push({ code: "bad_amount", message: `${label}: amount must be a positive whole dollar value, got "${row.amountRaw}".` });
    else total += amount;
    if (!WALLET_RE.test(row.wallet)) warnings.push({ code: "bad_wallet", message: `${label}: wallet is not a valid 0x address.` });
    if (row.lastWallet && row.wallet && row.lastWallet.toLowerCase() !== row.wallet.toLowerCase())
      warnings.push({ code: "wallet_changed", message: `${label}: wallet changed since last run. Confirm with the payee before paying.` });
    const nk = row.name.toLowerCase();
    if (nk && seenN.has(nk)) warnings.push({ code: "duplicate_name", message: `${label}: duplicate name.` });
    if (nk) seenN.set(nk, row.line);
    const wk = row.wallet.toLowerCase();
    if (wk && seenW.has(wk)) warnings.push({ code: "duplicate_wallet", message: `${label}: duplicate wallet.` });
    if (wk) seenW.set(wk, row.line);
    const ik = row.invoice.toLowerCase();
    if (ik && seenI.has(ik)) warnings.push({ code: "duplicate_invoice", message: `${label}: duplicate invoice ${row.invoice}.` });
    if (ik) seenI.set(ik, row.line);
    payslips.push({ name: row.name, amount: Number.isInteger(amount) ? amount : 0, wallet: row.wallet, invoice: row.invoice });
  }
  if (Number.isInteger(cap) && cap > 0 && total > cap)
    warnings.push({ code: "over_cap", message: `Total $${total.toLocaleString()} is over the $${cap.toLocaleString()} cap.` });
  const ok = warnings.length === 0;
  return {
    ok, warnings, total, headcount: rows.length,
    cap: Number.isInteger(cap) ? cap : null,
    sealed: ok,
    // Honest run labels: this call is a local check, never a chain tx.
    runKind: "browser-or-local-check",
    onchainTxCreated: false,
    proofReference: PROOF,
    payslips: ok ? payslips : [],
    auditorPack: ok ? { total, headcount: rows.length, cap, withinCap: total <= cap, amountsSealed: true, proofReference: PROOF } : null,
    publicView: ok ? { headcount: rows.length, amountsSealed: true, sealed: true } : null,
  };
}

export function getRoleView(result, role, employeeName) {
  if (!result || !result.ok) return { role, sealed: false, warnings: result ? result.warnings : [] };
  if (role === "employer") return { role, total: result.total, headcount: result.headcount, cap: result.cap, payslips: result.payslips, amountsSealed: true, runKind: result.runKind, onchainTxCreated: false };
  if (role === "employee") {
    const slip = result.payslips.find((p) => p.name.toLowerCase() === String(employeeName || "").toLowerCase());
    return slip ? { role, ...slip, amountsSealed: true, runKind: result.runKind, onchainTxCreated: false, proofReference: PROOF }
      : { role, amountsSealed: true, message: "No payslip for that name in this run." };
  }
  if (role === "auditor") return { role, ...result.auditorPack };
  return { role: "public", ...result.publicView };
}

// Modern invoice model for one payslip. Works for web2 (print, PDF, PNG)
// and web3 (wallet, contract and transaction proof links on the invoice).
export function buildPayslipInvoice(result, employeeName, options = {}) {
  const view = getRoleView(result, "employee", employeeName);
  if (!view.amount) return null;
  const date = options.date || new Date().toISOString().slice(0, 10);
  return {
    kind: "sealed-treasury-payslip-invoice",
    invoiceNo: view.invoice || `PAY-${date}`,
    date,
    from: options.from || "Sealed Treasury Agent payroll",
    to: view.name,
    wallet: view.wallet,
    amountUsd: view.amount,
    currency: "USD",
    status: "Checked locally. Amount sealed in the proof run.",
    runKind: "browser-or-local-check",
    onchainTxCreated: Boolean(options.anchorTx),
    note: options.anchorTx ? "Your wallet anchored a hash commitment of this CSV run on BNB Chain testnet (anchor tx below, no names or amounts in the transaction data). The Zama hashes are the seeded FHE proof run that verifies the sealing mechanism." : "This CSV check ran locally and created no new transaction. The hashes below are the seeded Zama FHE proof run on BNB Chain testnet, shown so anyone can verify the sealing mechanism onchain.",
    anchorTx: options.anchorTx || null,
    anchorTxExplorer: options.anchorTx ? `https://testnet.bscscan.com/tx/${options.anchorTx}` : null,
    commitment: options.commitment || null,
    proof: {
      network: PROOF.network, chainId: PROOF.chainId,
      contract: PROOF.contract, contractExplorer: PROOF.contractExplorer,
      sealTx: PROOF.sealTx, sealTxExplorer: PROOF.sealTxExplorer,
      deployTx: PROOF.deployTx, deployTxExplorer: PROOF.deployTxExplorer,
    },
  };
}

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const short = (h) => (h && h.length > 18 ? `${h.slice(0, 10)}...${h.slice(-8)}` : h || "");

// Standalone SVG invoice image (downloadable, printable, shareable).
export function renderInvoiceSvg(inv) {
  if (!inv) return "";
  const rows = [
    ["Payee", inv.to], ["Wallet", short(inv.wallet)], ["Invoice", inv.invoiceNo], ["Date", inv.date],
  ].map(([k, v], i) => `<text x="64" y="${300 + i * 44}" font-family="Inter,Arial" font-size="20" fill="#9AA3AF">${esc(k)}</text><text x="736" y="${300 + i * 44}" text-anchor="end" font-family="Inter,Arial" font-size="20" fill="#F4F1EA">${esc(v)}</text>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1040" viewBox="0 0 800 1040">
<rect width="800" height="1040" fill="#0B0D10"/>
<rect x="32" y="32" width="736" height="976" rx="24" fill="#12161C" stroke="#232A33"/>
<circle cx="88" cy="96" r="24" fill="#F5D90A"/><text x="88" y="104" text-anchor="middle" font-family="Arial" font-weight="700" font-size="22" fill="#0B0D10">S</text>
<text x="128" y="90" font-family="Arial" font-weight="700" font-size="26" fill="#F4F1EA">Sealed Treasury Agent</text>
<text x="128" y="118" font-family="Arial" font-size="17" fill="#9AA3AF">Private payroll. Public proof.</text>
<rect x="560" y="72" width="176" height="38" rx="19" fill="none" stroke="#F5D90A"/><text x="648" y="97" text-anchor="middle" font-family="monospace" font-size="15" fill="#F5D90A">SEALED</text>
<text x="64" y="196" font-family="Arial" font-size="18" fill="#9AA3AF">Payslip invoice ${esc(inv.invoiceNo)}</text>
<text x="64" y="252" font-family="Arial" font-weight="700" font-size="64" fill="#F4F1EA">$${inv.amountUsd.toLocaleString()}</text>
${rows}
<line x1="64" y1="492" x2="736" y2="492" stroke="#232A33"/>
<text x="64" y="540" font-family="Arial" font-weight="700" font-size="20" fill="#F4F1EA">Onchain proof reference (seeded Zama run)</text>
<text x="64" y="582" font-family="monospace" font-size="16" fill="#9AA3AF">network ${esc(inv.proof.network)} · chain ${inv.proof.chainId}</text>
<text x="64" y="618" font-family="monospace" font-size="16" fill="#9AA3AF">contract ${esc(short(inv.proof.contract))}</text>
<text x="64" y="654" font-family="monospace" font-size="16" fill="#F5D90A">seal tx ${esc(short(inv.proof.sealTx))}</text>
<text x="64" y="690" font-family="monospace" font-size="13" fill="#9AA3AF">${esc(inv.proof.sealTx)}</text>
${inv.anchorTx ? `<text x="64" y="716" font-family="monospace" font-size="16" fill="#3DDC84">your anchor tx ${esc(short(inv.anchorTx))}</text>` : ""}
<text x="64" y="742" font-family="Arial" font-size="16" fill="#9AA3AF">This CSV check ran locally and created no new</text>
<text x="64" y="768" font-family="Arial" font-size="16" fill="#9AA3AF">transaction. Hashes verify the sealing mechanism.</text>
<text x="64" y="828" font-family="Arial" font-size="16" fill="#9AA3AF">Amounts hidden, addresses and timing public.</text>
<text x="64" y="854" font-family="Arial" font-size="16" fill="#9AA3AF">Confidentiality, not full anonymity. Testnet proof.</text>
<text x="64" y="944" font-family="monospace" font-size="14" fill="#9AA3AF">goodluckigweze.github.io/sealed-treasury-agent</text>
</svg>`;
}

// Auditor pack with every transaction hash, professional and complete.
export function buildAuditorPack(result, options = {}) {
  if (!result || !result.ok) return null;
  return {
    kind: "sealed-treasury-auditor-pack",
    date: options.date || new Date().toISOString().slice(0, 10),
    total: result.total, headcount: result.headcount, cap: result.cap,
    withinCap: result.total <= result.cap, amountsSealed: true,
    individualAmountsIncluded: false,
    runKind: options.anchorTx ? "wallet-anchored-check" : "browser-or-local-check",
    commitment: options.commitment || null,
    hashes: {
      anchorTx: options.anchorTx || null,
      anchorTxExplorer: options.anchorTx ? `https://testnet.bscscan.com/tx/${options.anchorTx}` : null,
      contract: PROOF.contract, contractExplorer: PROOF.contractExplorer,
      deployTx: PROOF.deployTx, deployTxExplorer: PROOF.deployTxExplorer,
      sealTx: PROOF.sealTx, sealTxExplorer: PROOF.sealTxExplorer,
      network: PROOF.network, chainId: PROOF.chainId,
    },
    note: "Anchor tx (when present) is your wallet transaction carrying only a hash commitment, no names or amounts. Deploy and seal hashes are the seeded Zama FHE proof run.",
  };
}
