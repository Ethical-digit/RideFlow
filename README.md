# OAU RideFlow

**Mobile-first campus transport ticketing and virtual queue platform for Obafemi Awolowo University (OAU).**

Built for the **GDG OAU x NOVAC Builders Jam Challenge 2026**.

## The Problem

Campus transport at OAU (run by operator Guesstimate across CNG buses and tricycles) currently relies on fragmented paper-ticket stands and long physical queues at campus gates that can stretch as far as Mayfair. Students face uncertain wait times and must buy 1–3 tickets across separate stands before boarding.

## What OAU RideFlow Does

1. **Digital Ticket Wallet (NOVAC Payment)** — Students buy 1–20 tickets (default NGN 100 each) via NOVAC hosted checkout. The server verifies every transaction with NOVAC before crediting the append-only `ticket_ledger` exactly once (idempotent via row lock + unique `payment_id`).
2. **Fair Virtual Queue & QR Stop Check-In** — Students join a route queue remotely (`WAITING_REMOTE`). Joining does not reserve seats or deduct tickets. Upon arriving at the stop, students scan the stop's rotating HMAC-signed QR code (`PRESENT`); queue order is strictly the server's `check_in_at` timestamp.
3. **Race-Safe Dispatching** — Stop marshals press **Vehicle Arrived**, pick a vehicle and free seats, and atomically call the next *N* checked-in passengers (`FOR UPDATE SKIP LOCKED`) with a live countdown (`CALLED`). Dispatchers can also register no-phone walk-up passengers so there is still one unified queue.
4. **Atomic Boarding Verification** — Conductors scan the student's boarding pass QR (or enter their 6-character code). The server locks both the queue entry and the user row, checks route, expiry, and ticket balance, deducts tickets, and marks `BOARDED`.
5. **Operator Dashboard & Audit Log** — Admins manage stops (with printable rotating check-in QRs), routes, ticket fares, vehicles, and settings, view live KPIs and hourly boardings, export boardings to CSV, and review every payment and manual override in `audit_log`.

## Tech Stack

- **Frontend**: React 19, Vite, Tailwind CSS, shadcn/ui, TanStack Query, wouter, Recharts, `qrcode.react`, `html5-qrcode`
- **Backend**: Express 5, TypeScript, Drizzle ORM, PostgreSQL, `bcryptjs`, `jsonwebtoken` (httpOnly cookie), `express-rate-limit`
- **Payments**: NOVAC Payment REST API (`POST /api/v1/initiate`, `GET /api/v1/checkout/{ref}/verify`, `POST /api/novac/webhook`)
- **Realtime & Jobs**: 5-second TanStack Query polling + 30-second server call-expiry worker (+ lazy expiry on read)

## Environment Variables / Secrets

| Name | Required | Note |
| --- | --- | --- |
| `DATABASE_URL` | Auto (Replit) | Built-in PostgreSQL connection string |
| `NOVAC_PUBLIC_KEY` | Yes (for NOVAC) | `nc_testpk_...` from NOVAC Dashboard → Settings → API Settings (Test) |
| `NOVAC_SECRET_KEY` | Yes (for NOVAC) | `nc_testsk_...` (server-side only, never exposed to client) |
| `SESSION_SECRET` / `JWT_SECRET` | Yes | Used to sign httpOnly auth cookies |
| `NOVAC_BASE_URL` | Optional | Defaults to `https://api.novacpayment.com` |
| `APP_BASE_URL` | Recommended | Published HTTPS URL (no trailing slash) for NOVAC callback & stop QR URLs |
| `PAYMENT_MODE` | Optional | `novac` (default when keys exist) or `mock` (shows red MOCK banner) |
| `NOVAC_WEBHOOK_IPS` | Optional | Defaults to `18.233.137.110` |
| `ALLOW_ANY_WEBHOOK_IP` | Optional | `false` in production; `true` only for local webhook curl tests |

## NOVAC Live Docs & Sandbox Notes

- **Endpoints confirmed** against `https://developer.novacpayment.com/llms.txt`:
  - `POST /api/v1/initiate` returns `data.paymentRedirectUrl`
  - `GET /api/v1/checkout/{transactionRef}/verify` returns `data.status`, `data.amount`, `data.chargedAmount`, `data.currency`
- **Amount unit confirmed**: Plain **Naira** (e.g. `200` for NGN 200), stored internally in kobo (`20000`).
- **Auth header**: Live docs show `Authorization: <key>` while the brief used `Authorization: Bearer <key>`. Our client supports `Bearer` with automatic fallback to raw `<key>` on 401/403.
- **Test sandbox quirk**: An initiated-but-unpaid checkout reference can return `status: "successful"` with an empty `channel: ""` and `redirectUrl` containing `status=pending`. `verifyNovacCheckout` detects this combination and keeps the payment `PENDING` until an actual payment channel is completed.

## Demo Accounts (Seeded Automatically)

All seeded stops, routes, vehicles, and historical departures are **sample data** (labelled in the UI) and editable in the Admin panel.

| Role | Email | Password |
| --- | --- | --- |
| **Admin** | `admin@rideflow.test` | `Admin123!` |
| **Dispatcher** | `dispatch@rideflow.test` | `Dispatch123!` |
| **Conductor** | `conductor@rideflow.test` | `Conductor123!` |
| **Student 1** | `student1@rideflow.test` | `Student123!` |
| **Student 2** | `student2@rideflow.test` | `Student123!` |
| **Student 3** | `student3@rideflow.test` | `Student123!` |

**NOVAC Test Cards (Sandbox):**
- Success: `5555 5555 5555 4444`, expiry `12/30`, CVC `123`, PIN `1234`, OTP `123456`
- Failed: `1234 5678 9876 5432`, expiry `12/30`, CVC `455`, PIN `567`

## Demo Script

1. Log in as `student1@rideflow.test`, tap **Buy Tickets**, select **3 tickets (NGN 300)**, pay on NOVAC checkout with the success test card, return → balance = 3.
2. Join **Main Gate → Faculty Cluster** (2 tickets). Repeat with `student2@rideflow.test` (buy 2 tickets, join same route). Both are `WAITING_REMOTE`.
3. Open **Admin → Stops** (`admin@rideflow.test`) and display **Main Gate QR**. Check in `student2` first, then `student1` — queue order is set by check-in timestamp.
4. Log in as `dispatch@rideflow.test`, pick **Main Gate → Faculty Cluster**, click **Vehicle Arrived**, select `BUS-03` with `1` free seat → only `student2` is `CALLED`. Repeat with `BUS-04`, `1` seat → `student1` is `CALLED`.
5. Log in as `conductor@rideflow.test`, scan `student2`'s Boarding Pass QR (or enter 6-char code) → full-screen green **BOARDED (2 tickets used)**. Scan again → full-screen red **Boarding pass already used**.
6. Show `student3@rideflow.test` (0 tickets) blocked from joining a 2-ticket route with a **Top up** prompt.
7. Open **Admin → Dashboard**, **Payments**, and **Audit Log** to show live metrics, hourly chart, CSV export, and full audit trail.

## Automated Verification Report

- **PASS**: `GET /api/config`, `GET /api/stops`, `GET /api/routes` (seeded sample data + wait-time ranges)
- **PASS**: Unauthenticated `/api/admin/stats` → `401`; Student on `/api/admin/stats` & `/api/staff/queue` → `403` (logged to `audit_log`)
- **PASS**: Student with 0 tickets blocked from joining 2-ticket route (`402`)
- **PASS**: Live NOVAC `POST /api/payments/initiate` returns hosted `https://checkout.novacpayment.com/...` URL
- **PASS**: Unpaid NOVAC reference stays `PENDING` with 0 balance (sandbox quirk guarded)
- **PASS**: Rotating HMAC-SHA256 stop QR generation (`GET /api/stops/:id/qr`)
- **PASS**: Walk-up passenger registration (`PRESENT`)
- **PASS**: 5 parallel `POST /api/staff/arrive` calls never double-call passengers (`FOR UPDATE SKIP LOCKED`)
- **PASS**: 5 parallel `POST /api/board` calls for the same boarding code succeed exactly once (`1 × 200`, `4 × 409 Already used`)
- **PASS**: Audit log records role-guard denials, walk-ups, vehicle arrivals, and boardings

## Known Limitations & Caveats

- Routes, ticket counts, bus capacities, and stand locations are **sample data** pending validation with the campus operator. No claim of OAU or operator endorsement is made.
- NOVAC runs in **Test Mode** for the hackathon demo; switch to Live keys and configure the published `APP_BASE_URL/api/novac/webhook` URL in the NOVAC dashboard before production use.
- Single operator, single campus, no refunds, no offline booking, no live GPS bus tracking (out of MVP scope).
