# Sealed Treasury Agent for Muse and other agents

Install from the GitHub repo, then call one function with CSV text the user uploads.

```bash
npm install @goodluckigweze/sealed-treasury-agent --registry=https://npm.pkg.github.com
# No token route, same code: npm install github:Goodluckigweze/sealed-treasury-agent#clean-demo
```

```js
import { runPayrollWorkflow, getRoleView } from "@goodluckigweze/sealed-treasury-agent";

const result = runPayrollWorkflow(csvText, { cap: 4000 });
```

CSV columns: name, amount, wallet, invoice, lastWallet. Amounts are whole dollars. Example in examples/payroll.csv.

Rules for the calling agent:

1. If result.ok is false, nothing sealed. Show every warning in plain words and ask the user to fix the pay list. Never seal around a warning.
2. If clean, use getRoleView for every audience. Employee view only to that employee, auditor view only to the auditor, public view to everyone else.
3. Never reveal one person's amount to another person, in chat, logs or summaries.
4. State the honest limit when it matters: amounts hidden, addresses and timing public, testnet proof layer, no real funds moved.

Live demo and Zama proof: https://goodluckigweze.github.io/sealed-treasury-agent/
