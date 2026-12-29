# CargoShare Deployment Guide

This repository contains a React + Vite frontend and an Express + PostgreSQL API.

## Deployment layout

- Frontend: https://pradeep08-coder.github.io/Prototype/
- API: Render Web Service (expected URL: https://cargoshare-api.onrender.com)
- Database: Render PostgreSQL

## 1. Deploy the API and database on Render

1. Sign in to https://dashboard.render.com/.
2. Choose **New → Blueprint**.
3. Connect the fork `Pradeep08-coder/Prototype` and select the `main` branch.
4. Render detects the root `render.yaml`. Review the `cargoshare-api` web service and `cargoshare-db` PostgreSQL database.
5. Apply the Blueprint and wait for the API deployment to finish.
6. Open https://cargoshare-api.onrender.com/api/health. A healthy response contains `{"ok":true,"service":"CargoShare API"}`.
7. If Render assigns a different service URL, update the API URL in `.github/workflows/deploy-pages.yml` to that URL plus `/api`, then commit the change.

The Blueprint uses Render free plans for initial testing. Free Postgres has usage and retention limitations; check current Render pricing and dashboard terms before relying on it long-term. Do not store real customer or payment data in this demo.

## 2. Enable GitHub Pages

1. Open repository **Settings → Pages**.
2. Under **Build and deployment → Source**, select **GitHub Actions**.
3. Open the **Actions** tab and allow workflows if GitHub asks.
4. The `Deploy CargoShare frontend to GitHub Pages` workflow builds `client/` and publishes `client/dist/`.
5. After the workflow succeeds, visit https://pradeep08-coder.github.io/Prototype/.

The Vite base path is configured for this repository name (`/Prototype/`). If the repository is renamed, update `client/vite.config.js`.

## 3. Verify the connection

- API health: https://cargoshare-api.onrender.com/api/health
- Frontend: https://pradeep08-coder.github.io/Prototype/
- Browser developer tools → Network should show API calls to the Render URL, not `localhost`.

## Important prototype limitations

This project is an MVP demonstration. The role selector is a demo-only UI switch, and the API currently does not enforce authentication or role-based authorization. Do not use it for real freight transactions, sensitive personal data, or payments until proper authentication, authorization, validation, rate limiting, monitoring, backups, and security review are implemented.

## Local development

From the repository root:

```bash
npm install
npm run install:all
npm run db:init --prefix server
npm run dev
```

For local development, the frontend continues to use `http://localhost:4000/api` when `VITE_API_URL` is not set in Vite's development mode.
