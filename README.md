# EduNova School ERP

A full-stack school / district ERP and Student Information System built with Next.js and MongoDB.
**It ships with no sample data** — every number on every page is computed from records you enter.

## Quick start

```bash
npm install
cp .env.example .env.local   # then fill in MONGODB_URI and ADMIN_PASSWORD
npm run dev                  # http://localhost:3000
```

First run:
1. Click your profile at the bottom of the sidebar → name your institution, administrator and currency.
2. **Multi-School Management** → add campuses.
3. **Student Information System** → add students or *Import CSV* (export first to get the template).
4. Take attendance in **Teacher Dashboard**, enter scores in **Gradebook**, create invoices in **Finance**.

## Configuration

| Variable | Required | Purpose |
|---|---|---|
| `MONGODB_URI` | Yes (production) | MongoDB connection. Without it data lives in temporary server memory. |
| `ADMIN_PASSWORD` | Strongly recommended | Enables sign-in. Every page and `/api/*` call then needs a session. |
| `AUTH_SECRET` | Optional | Session-cookie signing secret. |

On Vercel, add these under *Project → Settings → Environment Variables* and redeploy.

## What's inside (33 modules)

Institution (campuses, departments, academic years, announcements), SIS with full profiles, real QR ID cards,
CSV import/export, admissions Kanban with one-click enrollment, academic management (courses, homework, lesson plans),
teacher & HR management (substitutions, certifications, leave approval, recruitment), attendance registers,
weighted gradebook with lock/approve and report-card export, exams & question bank, clash-checked timetable,
finance (invoices, payments, expenses, monthly chart, payment-plan calculator), transport fleet, library circulation,
cafeteria, inventory, documents, health clinic log, visitor check-in with QR badges, pickup verification,
drills/incidents, emergency alerts, messaging log, activities, college & career, predictive risk analytics,
BI trends, a rule-based School Assistant, audit log, role matrix, integration registry and outbound webhooks.

Derived metrics (attendance %, GPA, risk score) are computed in `lib/analytics.js` from attendance registers and
gradebooks. When there is no data, the UI shows an empty state instead of a number.

## API

All endpoints are JSON and require a session when `ADMIN_PASSWORD` is set.

```
GET/POST/PUT/DELETE  /api/data/{collection}[?id=]     generic, validated CRUD (see lib/collections.js)
GET                  /api/data/students?enrich=1       students with computed attendance/GPA/risk
GET                  /api/data/activities              audit log (read-only)
GET                  /api/dashboard                    aggregated metrics
GET                  /api/status                       storage health + record counts
GET/PUT              /api/settings                     institution settings
POST                 /api/copilot                      {"query": "..."} rule-based assistant
GET                  /api/qr?text=                     SVG QR code
GET/POST/DELETE      /api/auth                         session status / sign in / sign out
```

## Removing the old sample data

Earlier versions shipped a seed script with sample students. If your database still contains them:

```bash
npm run remove-demo-data            # dry run
npm run remove-demo-data -- --apply # backs up to demo-data-backup-*.json, then removes
```

## Known limitations

- One administrator sign-in; per-user accounts and role enforcement are not implemented yet (the role matrix documents policy).
- Messages, reminders and emergency alerts are recorded and shown in the app; sending SMS/email/push requires connecting a provider.
- Documents are a register (metadata + storage link); file uploads are not stored by the app.
- The School Assistant and teaching tools are rule/template based; no external AI service is called.
