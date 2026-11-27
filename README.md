# EduNova School ERP · District Edition

> Full-Stack Next-Generation District School ERP & Student Information System (SIS) with Live MongoDB Integration & Vercel One-Click Deployment.

---

## 🚀 Live Architecture & Features

This is a production-ready, full-stack application matching **100% pixel-perfect** the EduNova ERP design system, typography, animations, and all 33 modules across 8 groups:

1. **Institution Management**: Multi-Campus Command Center, Live Campus Digital Twin, Student Information System (SIS), Smart Admissions Pipeline.
2. **Artificial Intelligence**: AI School Copilot Assistant, Enterprise Analytics & BI, Predictive Scatter Map & Forecasts, Next-Gen Signature Capabilities.
3. **People & Staff**: Teacher Dashboard with Live Attendance, Substitute & Appraisal Management, HR Directory.
4. **Teaching & Learning**: Weighted Gradebook with GPA Calculations, Examinations & Seating Management, Smart Clashing Timetable, Personalized Learning Engine.
5. **Portals & Mobile**: Parent Portal with AI Weekly Summaries, Student Goal Tracker, Interactive Mobile App Simulator.
6. **Operations**: Live GPS Transit Tracker, Tuition & Installment Payment Calculator with Invoicing, Digital Library Catalog, Cafeteria & Inventory.
7. **Care & Safety**: Student Health Clinic Nurse Office, Visitor Check-In & Badge Generator, Pickup Authorization Verifier.
8. **Platform & Governance**: One-Tap Multi-Channel Emergency Broadcast, Role-Based Access Control, Connectors & Webhooks, Multi-Language & RTL Layout Engine.

---

## 🗄️ Database & Environment Setup

The application works **instantly out-of-the-box** using an intelligent reactive persistence engine, and connects seamlessly to **MongoDB Atlas** as soon as you provide your connection string.

### 1. MongoDB Connection

Open `.env.local` (or configure in Vercel) and paste your MongoDB Atlas URI:

```env
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.mongodb.net/edunova_erp?retryWrites=true&w=majority
```

Once connected, all data (students, applications, grades, invoices, health logs, visitors, emergencies) is permanently stored and synchronized in your MongoDB database collections.

---

## ⚡ Deployment to Vercel

The application is built with native Next.js and serverless API endpoints optimized for Vercel.

### Method A: Deploy via Vercel CLI
```bash
npx vercel
```
Follow the prompts, and add `MONGODB_URI` when prompted for environment variables.

### Method B: Deploy via GitHub
1. Push this repository to GitHub.
2. Import the repository in [Vercel](https://vercel.com/new).
3. Under **Environment Variables**, add:
   - **Key**: `MONGODB_URI`
   - **Value**: Your MongoDB connection link
4. Click **Deploy**.

---

## 💻 Local Development

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Or build & start production server
npm run build
npm start
```

Visit [http://localhost:3000](http://localhost:3000) in your browser.

---

## 📡 Live REST API Endpoints

- `GET /api/status`: Health check, active storage mode, and live record counts.
- `GET /api/students`, `POST /api/students`, `PUT /api/students`: Student Information System CRUD.
- `GET /api/admissions`, `POST /api/admissions`, `PATCH /api/admissions`: Admissions pipeline & Kanban stage updates.
- `GET /api/attendance`, `POST /api/attendance`: Class attendance marking & parent notifications.
- `GET /api/gradebook`, `POST /api/gradebook`: Weighted score recalculations, locking, and department approval.
- `GET /api/finance`, `POST /api/finance`: Tuition invoices, installment calculations, payment processing & reminders.
- `GET /api/health`, `POST /api/health`: Nurse clinic visits and medical documentation.
- `POST /api/safety`: Visitor registration, badge generation with QR codes, pickup authorization verification.
- `GET /api/library`, `POST /api/library`: Search catalog, toggle book issue/return.
- `GET /api/emergency`, `POST /api/emergency`, `PUT /api/emergency`: Broadcast emergency alerts across Push/SMS/Email/PA & issue all-clear.
- `POST /api/copilot`: Natural-language AI queries against the live student database with synthesized reports.
