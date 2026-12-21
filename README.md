# Sealed Treasury Agent

An AI treasury agent that runs private payroll inside encrypted budget rules, proves the total to an auditor, and reveals each amount only to the person paid.

## Live Zama proof, BNB testnet chain 97

Contract 0xc221cae4ef043c7aec6d86d8f1a10803a55cb115

Explorer https://testnet.bscscan.com/address/0xc221cae4ef043c7aec6d86d8f1a10803a55cb115

Encrypted cap 4000, five encrypted payslips, encrypted total at or under encrypted cap. Employee decrypts own payslip 1200. Auditor decrypts total 4000 and within cap true. Auditor blocked from employee payslip. Proof in deployment.json.

## Agent package, one call

```bash
npm install github:Goodluckigweze/sealed-treasury-agent#clean-proof
```

```js
import { runPayrollWorkflow } from "sealed-treasury-agent";
const result = runPayrollWorkflow(csvText, { cap: 4000 });
```

CSV columns name, amount, wallet, invoice, lastWallet. Example examples/payroll.csv.

Checks over cap, duplicate invoice, wallet changed, bad amounts. Warnings block sealing. Clean run returns payslips, auditorPack and publicView.

## Honest limits

Amounts hidden, addresses and timing public. This is confidentiality, not full anonymity. Testnet proof layer, no real funds moved. Mainnet business payments need security audit and legal review.
