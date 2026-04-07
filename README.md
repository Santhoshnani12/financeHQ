# FinanceHQ — Personal Finance Command Center

A comprehensive personal finance management app built with React, Recharts, and Lucide Icons.

## Quick Start (Local)

### Prerequisites
- **Node.js** (v18 or higher) — [Download](https://nodejs.org/)
- **npm** (comes with Node.js)

### Steps

```bash
# 1. Unzip and enter the project folder
cd financehq-local

# 2. Install dependencies
npm install

# 3. Start dev server
npm run dev
```

App opens at **http://localhost:3000** — that's it.

### Login
Demo mode — enter any email/password or click "Continue with Google". All credentials work.

---

## Project Structure

```
financehq-local/
├── index.html          # Entry HTML
├── package.json        # Dependencies & scripts
├── vite.config.js      # Vite configuration
├── src/
│   ├── main.jsx        # React entry point
│   ├── index.css       # Global styles
│   └── App.jsx         # The entire app (single file)
```

---

## Deploy to Vercel (Free)

### Option 1: Vercel CLI (Fastest)

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy (from project root)
vercel

# Follow the prompts — that's it
```

### Option 2: GitHub + Vercel Dashboard

1. Push this folder to a GitHub repo:
   ```bash
   git init
   git add .
   git commit -m "FinanceHQ v1"
   git remote add origin https://github.com/YOUR_USERNAME/financehq.git
   git push -u origin main
   ```

2. Go to [vercel.com](https://vercel.com), sign in with GitHub

3. Click **"Add New Project"** → Import your `financehq` repo

4. Vercel auto-detects Vite. Click **Deploy**.

5. Done — you get a URL like `financehq-xyz.vercel.app`

---

## Build for Production

```bash
npm run build
```

Output goes to `dist/` folder. This is what Vercel serves.

---

## Data

Currently uses in-memory React state with sample data loaded. Your data resets on page refresh.

**To persist data:**
- Use **Export** button (top right on Home page) to save a JSON backup
- Use **Import** to restore it

**Next step (Firebase):** Wire up Firebase Auth + Firestore for permanent storage with login.

---

## Tech Stack

| Tool        | Purpose              |
|-------------|----------------------|
| React 18    | UI framework         |
| Vite 5      | Build tool & dev server |
| Recharts    | Charts & graphs      |
| Lucide React| Icons                |
| CSS-in-JS   | Inline styles with CSS variables |

---

## Features

- 9 modules: Dashboard, Income, Expenses, Investments, Money Flow, EMIs, Goals, Bills, Analytics
- Financial health score (0-100)
- 50/30/20 budget rule analysis
- Smart money flow suggestions
- Full CRUD on all data
- Export/Import JSON backup
- Responsive: sidebar on desktop, bottom nav on mobile
- Dark theme with Carbon Jade design system
