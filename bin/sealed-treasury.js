#!/usr/bin/env node
"use strict";
const fs = require("fs");
const path = require("path");
const { runPayrollWorkflow, getRoleView, buildPayslipInvoice, renderInvoiceSvg, buildAuditorPack } = require("../src/index.js");
function arg(name, fallback) { const i = process.argv.indexOf(name); return i >= 0 && process.argv[i+1] ? process.argv[i+1] : fallback; }
const file = process.argv[2];
if (!file || file.startsWith("--")) { console.error("Usage: npx sealed-treasury payroll.csv --cap 4000 --employee Amina --invoice payslip.svg"); process.exit(2); }
const cap = Number(arg("--cap", "4000"));
const employee = arg("--employee", "Amina");
const invoicePath = arg("--invoice", "");
let csv;
try { csv = fs.readFileSync(path.resolve(file), "utf8"); } catch (e) { console.error("Cannot read " + file + ": " + e.message); process.exit(2); }
const result = runPayrollWorkflow(csv, { cap });
console.log("Sealed Treasury agent checks");
console.log("Status: " + result.status);
console.log("People: " + result.people + "  Rows: " + result.rowCount);
console.log("Total: " + result.total + "  Cap: " + result.cap + "  Within cap: " + (result.total <= result.cap));
result.warnings.forEach(w => console.log("Warning: " + w));
result.errors.forEach(w => console.log("Error: " + w));
console.log("CSV hash: " + result.csvHash);
console.log("Anchor hash: " + result.anchorHash);
console.log("Employee view: " + JSON.stringify(getRoleView(result, "employee", employee)));
console.log("Auditor view: " + JSON.stringify(getRoleView(result, "auditor", employee)));
const invoice = buildPayslipInvoice(result, employee);
if (invoicePath && invoice) { fs.writeFileSync(path.resolve(invoicePath), renderInvoiceSvg(invoice)); console.log("Invoice written: " + invoicePath); }
if (arg("--auditor-pack", "")) { fs.writeFileSync(path.resolve(arg("--auditor-pack","")), JSON.stringify(buildAuditorPack(result), null, 2)); }
process.exit(result.blocked ? 1 : 0);
