# My Smart Ledger

A modern personal finance app — a full-featured digital passbook with dark mode, AI insights, investments, EMI tracking, PIN lock, PWA support, and multi-currency.

## Run & Operate

- `pnpm --filter @workspace/smart-ledger run dev` — run the frontend (auto-managed by workflow)
- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite + Tailwind CSS + shadcn/ui
- Auth: Firebase Authentication (Email/Password + Google OAuth)
- Database: Firebase Firestore (per-user subcollections)
- Charts: Recharts
- Animations: Framer Motion
- API server: Express 5 (health check only; app is Firebase-direct)

## Where things live

- `artifacts/smart-ledger/` — main React app
- `artifacts/smart-ledger/src/lib/firebase.ts` — Firebase config
- `artifacts/smart-ledger/src/lib/firestore.ts` — Firestore CRUD helpers
- `artifacts/smart-ledger/src/lib/types.ts` — shared types (Transaction, Category, etc.)
- `artifacts/smart-ledger/src/context/AuthContext.tsx` — Firebase auth state
- `artifacts/smart-ledger/src/context/TransactionContext.tsx` — transaction state
- `artifacts/smart-ledger/src/pages/` — Dashboard, Transactions, Reports
- `artifacts/smart-ledger/src/components/TransactionForm.tsx` — add/edit modal
- `artifacts/smart-ledger/src/components/Layout.tsx` — sidebar + mobile nav

## Architecture decisions

- Firebase is used directly from the frontend (no backend proxy) — Auth and Firestore handle all security rules.
- Transactions are stored in `users/{userId}/transactions/{transactionId}` — Firestore security rules enforce per-user isolation.
- Running balance is computed client-side from the sorted transaction list — no server aggregation needed.
- Recharts v2 is used for charts; it's a frontend-only devDependency.
- Firebase v10 (modular API) is declared as a `dependencies` entry (not devDependencies) since Vite bundles it.

## Product

- Login/signup with Email or Google
- Dashboard with balance, total income, total expense, and monthly expense cards
- Add transaction (date, type, category, amount, payment mode, description)
- Transaction list with search, filter by type/category/date, running balance column, edit & delete
- Reports page with income vs expense bar chart (last 6 months) and category-wise pie chart
- CSV export of filtered transactions

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Firebase v10 must be in `dependencies` (not devDependencies) — Vite needs it at bundle time.
- After adding/changing Firebase secrets (VITE_FIREBASE_*), restart the smart-ledger workflow.
- Firestore security rules must be configured in the Firebase Console to restrict reads/writes to the authenticated `userId`. The app enforces this at the query level too (userId param on every query).

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
- Required secrets: `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`
