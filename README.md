# Sealed Treasury Agent

Private payroll, public proof. An AI treasury agent checks a pay run, stops duplicate invoices and wallet change fraud, seals each salary, gives every person a private payslip, and gives an auditor the total only.

Live demo: https://goodluckigweze.github.io/sealed-treasury-agent/

## Who it helps

Web2 business: an owner uploads a spreadsheet, the agent flags mistakes, managers get private receipts, the accountant gets the total only.

Web3 DAO: contributors keep salaries private, the community auditor proves total, headcount and budget cap from grant funds.

Other AI agents: call the package and gain private payroll checks without building confidential computation themselves.

## Install

```bash
npm install github:Goodluckigweze/sealed-treasury-agent
```

## Call

```js
import { checkPayroll, auditorProof } from "sealed-treasury-agent";

const result = checkPayroll(rows, { cap: 5000 });
const proof = auditorProof(rows, { cap: 5000 });
```

## Privacy limits

Amounts are the confidential part. Wallet addresses and payment timing stay public. This is confidentiality, not full anonymity. The demo is testnet design path and moves no real funds. Mainnet business payments need security audit, legal review and scoped auditor access with revocation.

## Design directions considered

Ledger and wax seal, chosen: paper payroll ledger, red seal stamp, gold proof line. It looks like finance people trust.

Dark vault, rejected: generic neon on dark, crypto template.

Plain payroll SaaS, rejected: clean but forgettable, no privacy story visible.

Reference by job: landing structure from payroll product pages, navigation from finance tools, call to action from seeded demo products, motion light CSS only with motion tokens, one scroll moment where salaries seal while auditor total stays.

## Status

Seeded demo, agent checks, role views, payslip and auditor proof export, CSV check in browser, agent package with tests. Zama confidential layer on BNB Chain testnet is the integration path, feasibility questions prepared for the 22 Dec 2026 workshop.
