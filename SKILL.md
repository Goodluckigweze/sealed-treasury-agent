# Sealed Treasury Agent skill

Private payroll. Public proof.

Use this skill when an employer, DAO or agency wants payroll checked before payment, with each role seeing only what it should see.

## Install

```bash
npm install github:Goodluckigweze/sealed-treasury-agent
```

## Run

```bash
npx sealed-treasury payroll.csv --cap 4000 --employee Amina --invoice payslip.svg
```

## CSV format

Columns: `name,wallet,amount,invoice,previous_wallet`

The previous wallet column is optional. When it differs from the wallet column, the agent blocks and asks for out of band confirmation.

## What the agent checks

- Duplicate invoice ids, which can mean double pay.
- Wallet changes against the previous wallet.
- A single amount over the cap, and a batch total over the cap.
- Bad amounts, bad wallet addresses and missing fields. These fail closed.

## Role views

- Employer sees every row, the total and every warning.
- Employee sees only their own payslip. Amina sees 1200 in the sample.
- Auditor sees the total, the cap check and hashes. No individual salaries.
- Public sees proof hashes and counts only. No names, no salaries.

## Proof

BNB Chain testnet, chain 97. Zama proof contract and a mock confidential token transfer proof are in `deployment.json` and `transfer-proof.json`. The mock token is sMOCK. It is not Zama FHE and it is not spendable.

## Honest limits

Amounts are hidden from public view. Addresses and timing are public onchain. Testnet only, no real funds. Mainnet use needs an audit and legal review first.
