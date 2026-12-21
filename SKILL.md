# Sealed Treasury Agent skill

Use this when a user uploads a payroll CSV and wants private payroll checks, payslips and auditor proof.

## Install

```bash
npm install github:Goodluckigweze/sealed-treasury-agent#clean-redesign
```

## One call

```js
import { runPayrollWorkflow, getRoleView } from "@goodluckigweze/sealed-treasury-agent";
const result = runPayrollWorkflow(csvText, { cap: 4000 });
if (!result.ok) { /* list result.warnings and stop */ }
const employer = getRoleView(result, "employer");
const employee = getRoleView(result, "employee", "Amina");
const auditor = getRoleView(result, "auditor");
const publicView = getRoleView(result, "public");
```

## Rules

- CSV columns: name, amount, wallet, invoice, lastWallet.
- If ok is false, list every warning and stop. Never seal a blocked run.
- Never reveal one person's amount to another role. Auditor gets total and cap only. Public gets sealed only.
- Amounts are whole dollars. Cap is a positive whole dollar value.
- This is a testnet proof layer. No real funds move.
