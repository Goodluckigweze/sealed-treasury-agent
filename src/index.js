"use strict";
const crypto = require("crypto");

const PROOF = {
  network: "BNB Chain testnet",
  chainId: 97,
  explorer: "https://testnet.bscscan.com",
  zamaProof: {
    contract: "0xc221cae4ef043c7aec6d86d8f1a10803a55cb115",
    deployTx: "0x22a411b6beda80075a2518a9bf028c6a22d81a18a17064b122d0199f28910798",
    sealTx: "0x549029b5ebae8ae001fce3fd2ceae02076ca7fa86ab68977d8831abdb69811ef",
    employeeAmount: 1200,
    auditorTotal: 4000,
    cap: 4000,
    withinCap: true,
    payslipBlockedForOthers: true
  },
  confidentialTokenTransfer: {
    token: "MockConfidentialToken",
    symbol: "sMOCK",
    mock: true,
    note: "Mock only. Not Zama FHE. Not spendable. No real funds.",
    contract: "0x66C03D0019ED25Fb345Dc6846Bd8D51c032d02c6",
    deployTx: "0xef9736370b314fe87511d2ba194ce24e3826b861d0750d6cb9a1cbbbd9a4a8cf",
    transferTx: "0x5e211df409b837d31774dd060d37a813b06ebb7f9b12943bb0fcffd12f4c8f77",
    from: "0x7ef57F369F640DD9c8A782dc8Ae24deb1177620B",
    to: "0x1111111111111111111111111111111111111111",
    toLabel: "Amina test wallet",
    amountUnits: 1,
    amountDisplay: "1 unit, amount hidden offchain by commitment",
    commitment: "0x30ac763aa766cf1a91d5d81453dc05c7f6fc8e4ef998bf6f7303dfc1c982a0f1",
    block: 149845553
  }
};

const CLEAN_CSV = [
  "name,wallet,amount,invoice,previous_wallet",
  "Amina,0x1111111111111111111111111111111111111111,1200,INV-104,0x1111111111111111111111111111111111111111",
  "Efe,0x2222222222222222222222222222222222222222,800,INV-105,0x2222222222222222222222222222222222222222",
  "Chidi,0x3333333333333333333333333333333333333333,700,INV-106,0x3333333333333333333333333333333333333333",
  "Fatima,0x4444444444444444444444444444444444444444,650,INV-107,0x4444444444444444444444444444444444444444",
  "Bola,0x5555555555555555555555555555555555555555,650,INV-108,0x5555555555555555555555555555555555555555"
].join("\n");

const PLANTED_CSV = [
  "name,wallet,amount,invoice,previous_wallet",
  "Amina,0x1111111111111111111111111111111111111111,1200,INV-104,0x1111111111111111111111111111111111111111",
  "Amina,0x1111111111111111111111111111111111111111,1200,INV-104,0x1111111111111111111111111111111111111111",
  "Efe,0x2222222222222222222222222222222222222222,4500,INV-105,0x2222222222222222222222222222222222222222",
  "Chidi,0x3333333333333333333333333333333333333333,700,INV-106,0x3333333333333333333333333333333333333333",
  "Fatima,0x4444444444444444444444444444444444444444,650,INV-107,0x4444444444444444444444444444444444444444",
  "Bola,0x9999999999999999999999999999999999999999,650,INV-108,0x5555555555555555555555555555555555555555"
].join("\n");

function sha256(text) {
  return "0x" + crypto.createHash("sha256").update(String(text)).digest("hex");
}
function escapeXml(value) {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function splitCsvLine(line) {
  const out = []; let cur = ""; let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (quoted) {
      if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') quoted = false;
      else cur += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { out.push(cur.trim()); cur = ""; }
    else cur += c;
  }
  out.push(cur.trim());
  return out;
}
function parseCsv(text) {
  const errors = [];
  const raw = String(text == null ? "" : text).trim();
  if (!raw) return { rows: [], errors: ["CSV is empty. Payment blocked."] };
  const lines = raw.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return { rows: [], errors: ["CSV needs a header and at least one row. Payment blocked."] };
  const header = splitCsvLine(lines[0]).map((h) => h.toLowerCase());
  const required = ["name", "wallet", "amount", "invoice"];
  for (const col of required) {
    if (!header.includes(col)) errors.push("Missing required column: " + col + ". Payment blocked.");
  }
  if (errors.length) return { rows: [], errors };
  const idx = {};
  header.forEach((h, i) => { idx[h] = i; });
  const rows = [];
  for (let n = 1; n < lines.length; n++) {
    const cells = splitCsvLine(lines[n]);
    const get = (col) => (idx[col] === undefined ? "" : (cells[idx[col]] || ""));
    rows.push({
      line: n + 1,
      name: get("name"),
      wallet: get("wallet"),
      amountRaw: get("amount"),
      amount: Number(get("amount")),
      invoice: get("invoice"),
      previousWallet: get("previous_wallet")
    });
  }
  return { rows, errors };
}

function runPayrollWorkflow(csvText, options) {
  const opts = options || {};
  const cap = Number(opts.cap == null ? 4000 : opts.cap);
  const warnings = [];
  const errors = [];
  if (!Number.isFinite(cap) || cap <= 0) errors.push("Cap must be a positive number. Payment blocked.");
  const parsed = parseCsv(csvText);
  errors.push.apply(errors, parsed.errors);
  const rows = parsed.rows;
  const seenInvoice = new Map();
  const walletRe = /^0x[0-9a-fA-F]{40}$/;
  let total = 0;
  for (const row of rows) {
    if (!row.name) errors.push("Line " + row.line + ": missing name. Payment blocked.");
    if (!walletRe.test(row.wallet || "")) errors.push("Line " + row.line + " (" + (row.name || "unknown") + "): invalid wallet address. Payment blocked.");
    if (!row.invoice) errors.push("Line " + row.line + " (" + (row.name || "unknown") + "): missing invoice id. Payment blocked.");
    if (!Number.isFinite(row.amount) || row.amount <= 0 || String(row.amountRaw).trim() === "") {
      errors.push("Line " + row.line + " (" + (row.name || "unknown") + "): bad amount \"" + row.amountRaw + "\". Payment blocked.");
    } else {
      total += row.amount;
      if (Number.isFinite(cap) && row.amount > cap) {
        warnings.push(row.name + " is over cap: " + row.amount + " vs cap " + cap + ".");
      }
    }
    if (row.invoice) {
      if (seenInvoice.has(row.invoice)) {
        warnings.push("Duplicate invoice " + row.invoice + " for " + row.name + " (first seen on line " + seenInvoice.get(row.invoice) + "). Possible double pay.");
      } else seenInvoice.set(row.invoice, row.line);
    }
    if (row.previousWallet && walletRe.test(row.previousWallet) && row.wallet &&
        row.previousWallet.toLowerCase() !== row.wallet.toLowerCase()) {
      warnings.push("Wallet changed for " + row.name + ": " + row.previousWallet + " to " + row.wallet + ". Confirm out of band before paying.");
    }
  }
  if (rows.length && Number.isFinite(cap) && total > cap) {
    warnings.push("Batch total " + total + " is over cap " + cap + ".");
  }
  const blocked = errors.length > 0 || warnings.length > 0;
  const people = new Set(rows.map((r) => r.name.toLowerCase()).filter(Boolean)).size;
  const csvHash = sha256(String(csvText || ""));
  const rowHashes = rows.map((r) => ({
    invoice: r.invoice, name: r.name,
    hash: sha256([r.name, r.wallet, r.amountRaw, r.invoice].join("|"))
  }));
  return {
    ok: !blocked,
    blocked,
    status: blocked ? "blocked" : "ready",
    cap, total, people, rowCount: rows.length,
    rows, warnings, errors, csvHash, rowHashes,
    anchorHash: sha256(csvHash + "|" + total + "|" + cap + "|" + rows.length),
    proof: PROOF
  };
}

function getRoleView(result, role, employeeName) {
  const name = employeeName || "Amina";
  const r = String(role || "public").toLowerCase();
  if (r === "employer") {
    return { role: "employer", total: result.total, cap: result.cap, people: result.people,
      status: result.status, warnings: result.warnings, errors: result.errors,
      rows: result.rows.map((x) => ({ name: x.name, wallet: x.wallet, amount: x.amount, invoice: x.invoice })) };
  }
  if (r === "employee") {
    const mine = result.rows.filter((x) => x.name.toLowerCase() === name.toLowerCase());
    const first = mine[0] || null;
    return { role: "employee", employee: name,
      amount: first ? first.amount : null, invoice: first ? first.invoice : null,
      wallet: first ? first.wallet : null,
      othersHidden: Math.max(0, result.people - (first ? 1 : 0)),
      note: "You see only your own payslip. Other salaries stay hidden." };
  }
  if (r === "auditor") {
    return { role: "auditor", total: result.total, cap: result.cap,
      withinCap: result.total <= result.cap, people: result.people,
      status: result.status, csvHash: result.csvHash, anchorHash: result.anchorHash,
      rowHashes: result.rowHashes.map((x) => ({ invoice: x.invoice, hash: x.hash })),
      note: "Auditor sees the total, the cap check and hashes. No individual salaries." };
  }
  return { role: "public", people: result.people, status: result.status,
    csvHash: result.csvHash, anchorHash: result.anchorHash,
    proofContract: PROOF.zamaProof.contract,
    transferTx: PROOF.confidentialTokenTransfer.transferTx,
    note: "Public sees proof hashes and counts only. No names, no salaries." };
}

function buildPayslipInvoice(result, employeeName) {
  const name = employeeName || "Amina";
  const row = result.rows.find((x) => x.name.toLowerCase() === name.toLowerCase()) || null;
  if (!row) return null;
  return {
    type: "sealed-treasury-payslip-invoice",
    employee: row.name, wallet: row.wallet, amount: row.amount,
    currency: "USD equivalent, testnet proof only",
    invoice: row.invoice, batchTotal: result.total, cap: result.cap,
    people: result.people, status: result.status,
    csvHash: result.csvHash, anchorHash: result.anchorHash,
    confidentialTokenTransfer: PROOF.confidentialTokenTransfer,
    zamaProof: PROOF.zamaProof,
    limits: "Amounts hidden from public view. Addresses and timing are public onchain. Testnet only, no real funds."
  };
}

function renderInvoiceSvg(invoice) {
  if (!invoice) throw new Error("No invoice to render.");
  const t = invoice.confidentialTokenTransfer;
  const e = escapeXml;
  const lines = [
    ["Employee", invoice.employee], ["Invoice", invoice.invoice],
    ["Amount", String(invoice.amount)], ["Wallet", invoice.wallet],
    ["Batch total", String(invoice.batchTotal) + " / cap " + String(invoice.cap)],
    ["People in batch", String(invoice.people)], ["Status", invoice.status]
  ];
  let y = 210; let body = "";
  for (const pair of lines) {
    body += '<text x="64" y="' + y + '" fill="#9AA7B4" font-family="monospace" font-size="15">' + e(pair[0].toUpperCase()) + '</text>';
    body += '<text x="300" y="' + y + '" fill="#F4F1EA" font-family="monospace" font-size="17">' + e(pair[1]) + '</text>';
    y += 42;
  }
  return '<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="980" viewBox="0 0 1000 980">' +
    '<rect width="1000" height="980" fill="#0B0D10"/>' +
    '<rect x="32" y="32" width="936" height="916" rx="24" fill="#12161C" stroke="#232A33"/>' +
    '<rect x="32" y="32" width="936" height="10" fill="#F5D90A"/>' +
    '<text x="64" y="110" fill="#F5D90A" font-family="sans-serif" font-size="20" letter-spacing="4">SEALED TREASURY</text>' +
    '<text x="64" y="160" fill="#F4F1EA" font-family="sans-serif" font-size="42" font-weight="700">Payslip invoice</text>' +
    body +
    '<line x1="64" y1="' + (y + 6) + '" x2="936" y2="' + (y + 6) + '" stroke="#232A33"/>' +
    '<text x="64" y="' + (y + 48) + '" fill="#F5D90A" font-family="sans-serif" font-size="19" font-weight="700">Confidential token transfer proof (mock)</text>' +
    '<text x="64" y="' + (y + 82) + '" fill="#F4F1EA" font-family="monospace" font-size="15">' + e(t.token + " " + t.symbol + " - mock, not Zama FHE, not spendable") + '</text>' +
    '<text x="64" y="' + (y + 112) + '" fill="#9AA7B4" font-family="monospace" font-size="14">Contract ' + e(t.contract) + '</text>' +
    '<text x="64" y="' + (y + 140) + '" fill="#9AA7B4" font-family="monospace" font-size="14">Transfer ' + e(t.transferTx) + '</text>' +
    '<text x="64" y="' + (y + 168) + '" fill="#9AA7B4" font-family="monospace" font-size="14">To ' + e(t.to) + ' (Amina test wallet)</text>' +
    '<text x="64" y="' + (y + 196) + '" fill="#9AA7B4" font-family="monospace" font-size="14">Commitment ' + e(t.commitment) + '</text>' +
    '<text x="64" y="' + (y + 224) + '" fill="#9AA7B4" font-family="monospace" font-size="14">Block ' + e(t.block) + ' - BNB Chain testnet, chain 97</text>' +
    '<text x="64" y="' + (y + 262) + '" fill="#9AA7B4" font-family="sans-serif" font-size="14">Anchor ' + e(invoice.anchorHash) + '</text>' +
    '<text x="64" y="916" fill="#9AA7B4" font-family="sans-serif" font-size="13">Testnet proof only. No real funds. Addresses and timing are public.</text>' +
    '</svg>';
}

function buildAuditorPack(result) {
  return {
    type: "sealed-treasury-auditor-pack",
    total: result.total, cap: result.cap, withinCap: result.total <= result.cap,
    people: result.people, status: result.status,
    warnings: result.warnings, errors: result.errors,
    csvHash: result.csvHash, anchorHash: result.anchorHash,
    rowHashes: result.rowHashes,
    hashes: {
      csv: result.csvHash, anchor: result.anchorHash,
      rows: result.rowHashes.map((x) => x.hash),
      zamaDeployTx: PROOF.zamaProof.deployTx, zamaSealTx: PROOF.zamaProof.sealTx,
      transferDeployTx: PROOF.confidentialTokenTransfer.deployTx,
      transferTx: PROOF.confidentialTokenTransfer.transferTx,
      commitment: PROOF.confidentialTokenTransfer.commitment
    },
    proof: PROOF,
    note: "No individual salaries in the auditor view beyond what the employer shares separately."
  };
}

module.exports = {
  PROOF, CLEAN_CSV, PLANTED_CSV,
  parseCsv, runPayrollWorkflow, getRoleView,
  buildPayslipInvoice, renderInvoiceSvg, buildAuditorPack,
  sha256, escapeXml
};
