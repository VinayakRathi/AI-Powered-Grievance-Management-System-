# Delhi JanSamadhan AI – Smart Grievance Management System

Delhi JanSamadhan AI is a modern, production-ready, AI-powered Government Grievance Management Platform designed for the **Delhi Chief Minister's Office (CMO)**. It streamlines public service delivery by automatically categorizing grievances, analyzing citizen sentiment, predicting ticket urgency, and scanning for duplicates in real-time.

---

## 🏛️ System Features

### 1. Citizens Portal
- **Drafting Desk:** Lodge complaints with title, description, district, and exact coordinates.
- **Real-Time AI Processing:** The NLP engine automatically predicts the **Department Category** and **Priority** as the citizen drafts the text.
- **Fuzzy Duplicate Warn Panel:** Employs Jaccard similarity word overlap check to warn users if a similar grievance already exists nearby, allowing them to support the existing concern instead of creating spam.
- **Tracking Timeline:** An interactive timeline displaying ticket transitions (lodged &rarr; assigned &rarr; in progress &rarr; resolved) with officer action remarks.
- **Service Feedback Rating:** Rate resolution quality (1-5 stars) for resolved grievances.

### 2. Department Officers Portal
- **Scoped Queue:** View active, assigned issues matching the officer's department.
- **SLA Countdown Timer:** Highlights hours remaining before target breach (e.g. 12-hour limit for Electricity, 24-hour limit for Water).
- **Workflow update triggers:** Transition complaints to `in_progress` or `resolved` with proof of resolution details.

### 3. Chief Minister Office Executive Dashboard
- **Statewide Analytics KPIs:** Tracking active, pending, resolved, and escalated SLA-breached tickets.
- **District Performance Leaderboard:** Rankings of the 11 Delhi districts sorted by resolution rates.
- **Accountability Charts:** Interactive Bar & Line graphs (Chart.js) comparing departmental response speed and monthly monthly grievance trends.
- **Real-time AI Insights Panel:** Generates alerts on complaint density spikes, high-frequency MCD trash hotspots, and district sentiment metrics.
- **Report Exporters:** Export summaries to structured CSV tables or print-optimized PDF view sheets.

### 4. Floating AI Helpdesk Chatbot
- Interactive dialog helping citizens check grievance status (e.g. typing **"status JS-1"** queries the database directly).
- Multi-language support explanation (English and Hindi toggles) and FAQ routers.

---

## 📂 Project Structure

```
Delhi Project/
├── backend/
│   ├── src/
│   │   ├── config/          # db.js (SQLite setup and automatic seeder)
│   │   ├── controllers/     # auth, complaint, analytics, chatbot endpoints
│   │   ├── middleware/      # authMiddleware.js (JWT validation & Role checks)
│   │   ├── services/        # aiService, pdfService, excelService
│   │   └── server.js        # Express application entry
│   ├── .env                 # Port & Database Toggle settings
│   ├── package.json
│   └── schema.sql           # Production MySQL initialization script
├── frontend/
│   ├── index.html           # Leaflet CSS, Google fonts, and root container
│   ├── package.json         # React 18, Chart.js, Leaflet, Framer Motion
│   ├── postcss.config.js
│   ├── tailwind.config.js   # Delhi government color themes and presets
│   ├── vite.config.js       # Bundler proxy config to route to backend
│   └── src/
│       ├── main.jsx
│       ├── index.css        # Scrollbar, backdrop blur card styles
│       ├── App.jsx          # Route coordinator & Login gateways
│       ├── components/      # Navbar, Sidebar, DelhiMap, Chatbot
│       ├── context/         # AppContext (Dual-mode local storage / backend api fallback)
│       ├── pages/           # Home, CitizenPortal, OfficerPortal, CMPortal
│       └── utils/           # cn.js (Tailwind class merges)
└── README.md
```

---

## 🚀 How to Run the Platform

This platform features a **Dual-Mode Execution** fallback. By default, the frontend is built to communicate with the Node.js API server. If the backend server is offline, the frontend **automatically switches to a local sandbox mode** utilizing `localStorage`. This allows you to explore the entire interface, register accounts, post grievances, trigger AI categorizations, check duplicate alerts, and view simulated CM charts and maps **offline with zero configuration**!

### Step 1: Install Dependencies
Run the install command inside both directories:

**Backend Setup:**
```bash
cd backend
npm install
```

**Frontend Setup:**
```bash
cd ../frontend
npm install
```

### Step 2: Run the Servers
Open two terminal windows to launch both processes:

**Start Backend Server:**
```bash
cd backend
npm run dev
```
*(This starts the API server at `http://localhost:5000` and creates the SQLite database file `jansamadhan.db` with seeded mock data).*

**Start Frontend Server:**
```bash
cd frontend
npm run dev
```
*(This starts the Vite React server at `http://localhost:3000`).*

---

## 🔑 Demo Login Accounts

We have pre-seeded test accounts in the database. In the Login Dialog modal, you can type these or click the **"Hackathon Quick Login Shortcuts"** buttons at the bottom to instantly populate them:

1. **Chief Minister Office (CM Dashboard)**
   - **Email:** `cm@delhi.gov.in`
   - **Password:** `cm123`

2. **Roads Department Officer (Officer Dashboard)**
   - **Email:** `officer.roads@delhi.gov.in`
   - **Password:** `officer123`

3. **Citizen Account**
   - **Email:** `citizen@gmail.com`
   - **Password:** `citizen123`
   - *(You can also register a brand new Citizen account by toggling to Sign Up)*
