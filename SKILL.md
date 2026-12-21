# Sealed Treasury Agent for Muse and other agents

Install from the GitHub repo, then call one function with CSV text.

```bash
npm install github:Goodluckigweze/sealed-treasury-agent#clean-proof
```

```js
import { runPayrollWorkflow } from "sealed-treasury-agent";
const result = runPayrollWorkflow(csvText, { cap: 4000 });
```

CSV columns: name, amount, wallet, invoice, lastWallet. Example in examples/payroll.csv.

If warnings exist, result.ok is false and nothing seals. Show warnings and ask the user to fix them. If clean, give each payslip only to that person, auditorPack only to the auditor, and publicView to everyone else. Never reveal one amount to another person.

Amounts hidden, addresses and timing public. Testnet proof layer, no real funds. Mainnet needs audit and legal review.
