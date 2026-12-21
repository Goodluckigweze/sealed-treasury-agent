# Sealed Treasury Agent

Private payroll, public proof. An AI treasury agent that pays people privately and proves the total without revealing salaries.

Live site: https://goodluckigweze.github.io/sealed-treasury-agent/

## Try it now

Open the site, tap Try it now: upload your CSV, choose a file or paste the clean sample, set the cap, and run the agent checks. Red warnings block sealing. A clean run seals and unlocks Employer, Employee Amina, Auditor and Public role views, plus payslip and auditor pack downloads. Your CSV never leaves the browser.

CSV columns: name, amount, wallet, invoice, lastWallet. Sample: examples/payroll.csv.

Checks: over cap, duplicate invoice, duplicate wallet, duplicate name, wallet changed, bad amounts, bad wallets, missing columns. Warnings block sealing. A clean run returns payslips, auditorPack and publicView.

## Agent package

Published package: @goodluckigweze/sealed-treasury-agent on GitHub Packages. GitHub Packages npm installs need a token, so the no-token route installs the same code from the repo:

```bash
npm install github:Goodluckigweze/sealed-treasury-agent#clean-redesign
npx sealed-treasury payroll.csv --cap 4000
npx sealed-treasury payroll.csv --cap 4000 --employee Amina
```

One call from code:

```js
import { runPayrollWorkflow, getRoleView } from "@goodluckigweze/sealed-treasury-agent";
const result = runPayrollWorkflow(csvText, { cap: 4000 });
const auditor = getRoleView(result, "auditor");
```

Expected clean output: ok true, total 4000, headcount 5, auditorPack withinCap true and amountsSealed true, Amina 1200 in her own view only.

## Zama proof

SealedPayroll contract on BNB Chain testnet, chain 97: https://testnet.bscscan.com/address/0xc221cae4ef043c7aec6d86d8f1a10803a55cb115

Encrypted cap 4000, five encrypted payslips, seal transaction success, employee decrypts 1200, auditor decrypts total 4000 within cap, auditor blocked from the payslip. Machine readable proof: deployment.json.

## Honest limits

Amounts hidden, addresses and timing public. This is confidentiality, not full anonymity. Testnet proof layer, no real funds moved. Mainnet business payments need security audit and legal review.
