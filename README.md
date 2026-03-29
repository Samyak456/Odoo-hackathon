# Reimbursely

Smart reimbursement management platform built for the hackathon problem statement.

## What it includes

- Company signup with admin bootstrap
- Employee / Manager / Admin roles
- Expense submission with OCR receipt scanning
- Sequential and conditional approval workflow
- Approval inbox with stage timeline
- Duplicate and high-value claim flagging
- Admin flow builder and company settings

## Demo Accounts

- `admin@northstar.test` / `demo1234`
- `manager@northstar.test` / `demo1234`
- `employee@northstar.test` / `demo1234`

You can also use the instant demo login buttons on the login page.

## Run Locally

```bash
npm install
npm run db:seed
npm run dev
```

Open `http://localhost:3000`

## Important Files

- `src/app/page.tsx` - landing page
- `src/app/dashboard/page.tsx` - main dashboard and approval inbox
- `src/app/dashboard/admin/page.tsx` - admin controls and approval flow builder
- `src/lib/workflow.ts` - approval engine
- `ROADMAP_AUDIT.md` - roadmap verification against the original hackathon plan
