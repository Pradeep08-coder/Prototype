# CargoShare

A full-stack college MVP for a shared cargo-space marketplace. It includes trader, logistics-provider and administrator workspaces, cargo listings, bookings, provider approval, and a transparent rule-based cargo compatibility check.

> **Prototype status:** This is a demonstration MVP, not a production freight or payment platform. It uses seeded sample data and a demo role switch. There is no real authentication, payment processing, live shipment tracking, document verification, or legally authoritative cargo-safety validation.

## Features

- Trader: search available capacity by origin, destination and transport mode; check cargo compatibility; create a booking.
- Logistics provider: publish cargo-space listings (only approved providers can publish); view provider listings.
- Administrator: review providers and approve/revoke their listing permission; view marketplace listings and booking activity.
- Capacity-safe booking: PostgreSQL row locking (`SELECT ... FOR UPDATE`) prevents concurrent bookings from overselling a listing's CBM capacity.
- Compatibility screening: checks volume, listing weight limit, accepted cargo category and temperature-control requirement.
- Seed data: sample providers and freight listings for a quick demo.

## Requirements

- Node.js 20 or newer
- PostgreSQL 14 or newer
- npm

## 1. Create the database

```bash
createdb cargoshare
```

If `createdb` is unavailable, create a database named `cargoshare` using pgAdmin or your PostgreSQL client.

## 2. Configure the API

```bash
cd server
cp .env.example .env
```

Edit `server/.env` and set `DATABASE_URL` to your local PostgreSQL connection string. Example:

```env
PORT=4000
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/cargoshare
CLIENT_ORIGIN=http://localhost:5173
```

## 3. Install and initialize

From the project root:

```bash
npm install
npm run install:all
npm run db:init --prefix server
```

The database initialization creates tables and inserts sample providers/listings when the provider table is empty.

## 4. Run the app

From the project root:

```bash
npm run dev
```

Open **http://localhost:5173**. The API runs at **http://localhost:4000**.

You can also run the API and frontend separately:

```bash
npm run dev --prefix server
npm run dev --prefix client
```

## Demo walkthrough

1. Open the role selector in the left sidebar and choose **Trader**.
2. Open **Find cargo space**, filter listings and click **Book space**.
3. Enter cargo volume, weight and type. Run the compatibility check, then confirm the demo booking.
4. Switch to **Administrator** and open **Provider verification**. Approve the pending demo provider.
5. Switch to **Logistics provider** and add a cargo listing. The demo provider workspace is BlueWave Logistics; use admin approval first if you are testing a pending provider.
6. Return to the trader marketplace and confirm that the new listing appears.

## API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | API/database health |
| GET | `/api/listings` | Search available listings (`origin`, `destination`, `mode` query params) |
| POST | `/api/listings` | Create listing for approved provider |
| POST | `/api/compatibility` | Evaluate cargo against a listing |
| POST | `/api/bookings` | Validate and create booking; decrement available CBM atomically |
| GET | `/api/bookings` | List bookings |
| GET | `/api/providers` | List providers |
| POST | `/api/providers` | Register provider (pending approval) |
| PATCH | `/api/providers/:id/verification` | Approve/revoke provider (prototype admin action) |
| GET | `/api/stats` | Dashboard summary metrics |

## Compatibility model

The initial compatibility engine is deliberately explainable and deterministic. It rejects a request when:

- requested CBM is greater than available CBM;
- requested weight exceeds the listing's declared weight limit (when a limit is set);
- cargo category is not in the listing's accepted cargo categories; or
- temperature control is required but not offered.

A compatible result receives a simple illustrative score. This score is **not a trained AI prediction** and must not be presented as one in a research paper. Before real use, extend the model with validated packaging dimensions, stacking/load-bearing rules, dangerous-goods segregation, route/time-window compatibility, vehicle/container constraints, carrier approval, and applicable transport regulations. A qualified carrier must make the final acceptance decision.

## Important production work still required

- Implement authentication, password hashing, JWT/session management and server-side role-based authorization. Current role switching is only a UI demonstration and API routes are not protected.
- Add provider document upload, inspection scheduling, reviewer audit trail and secure file storage.
- Integrate a real payment gateway, verified payment webhooks, refunds and provider settlement.
- Add booking expiry/hold workflow, cancellation policy, notifications, messaging and shipment tracking.
- Add validation, rate limiting, logging, monitoring, backups, migrations, automated tests and deployment configuration.
- Review privacy, consumer, tax, freight, insurance and cross-border requirements before commercial use.

## Repository structure

```text
CargoShare/
├── client/                 # React + Vite frontend
│   └── src/
│       ├── App.jsx
│       └── styles.css
├── server/                 # Express REST API
│   ├── sql/schema.sql
│   └── src/
│       ├── compatibility.js
│       ├── db.js
│       ├── index.js
│       └── initDb.js
├── .gitignore
└── README.md
```

## License

Add a license only after confirming your college/team's ownership and distribution requirements. Keep this GitHub repository private while the project and potential IP are being reviewed.
