# Odoo-hackathon

This repository now contains two implementation tracks for the reimbursement management problem:

- the original Odoo-based module under `custom_addons/`
- the full Reimbursely web application built with Next.js under the project root

## Reimbursely Web App

The web app includes:

- Company signup with admin bootstrap
- Employee / Manager / Admin roles
- Expense submission with OCR receipt scanning
- Sequential and conditional approval workflow
- Approval inbox with stage timeline
- Duplicate and high-value claim flagging
- Admin flow builder and company settings

### Demo Accounts

- `admin@northstar.test` / `demo1234`
- `manager@northstar.test` / `demo1234`
- `employee@northstar.test` / `demo1234`

### Run Locally

```bash
npm install
npm run db:seed
npm run dev
```

Open `http://localhost:3000`

### Key Files

- `src/app/page.tsx` - landing page
- `src/app/dashboard/page.tsx` - dashboard and approval inbox
- `src/app/dashboard/admin/page.tsx` - admin controls and approval flow builder
- `src/lib/workflow.ts` - approval engine
- `ROADMAP_AUDIT.md` - roadmap verification

## Odoo Module

The original Odoo work remains in `custom_addons/` and can still be used independently if needed.
