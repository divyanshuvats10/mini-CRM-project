# Crmora — Mini CRM with AI Segmentation

**🔗 Live demo:** https://mini-crm-two-chi.vercel.app
(The backend runs on Render's free tier, so the first request after a quiet period can take about 30 seconds.)

![React](https://img.shields.io/badge/React_19-20232A?logo=react) ![Node.js](https://img.shields.io/badge/Node.js-339933?logo=nodedotjs&logoColor=white) ![Redis](https://img.shields.io/badge/Redis_Streams-DC382D?logo=redis&logoColor=white) ![MongoDB](https://img.shields.io/badge/MongoDB-47A248?logo=mongodb&logoColor=white) ![Gemini](https://img.shields.io/badge/Google_Gemini-8E75B2?logo=googlegemini&logoColor=white)

![Crmora landing page](docs/screenshot.png)

A full-stack Customer Relationship Management (CRM) system for managing customers, orders, segments and marketing campaigns. It combines standard CRM features with AI help: you describe a customer segment in plain English and Google Gemini turns it into filter rules, and Gemini also drafts personalised campaign messages.

## 🏗️ Architecture

```mermaid
flowchart LR
    U[User] --> F[React + Vite<br/>Vercel]
    F -->|REST + JWT| API[Express API<br/>Render]
    F -->|Google OAuth| G[Google]
    API -->|XADD customer / order events| RS[(Redis Streams)]
    RS -->|XREAD| C[Stream consumer<br/>PM2 process]
    C --> DB[(MongoDB Atlas)]
    API <--> DB
    API -->|natural language to rules,<br/>campaign copy| AI[Google Gemini]
```

Writes for customers and orders return immediately: the API pushes an event onto a Redis stream, and the consumer saves it to MongoDB. Each order also updates the customer's total spend, visit count and last-active date. The consumer uses its own Redis connection, so its blocking reads never slow down the API. Processed messages are removed; a message that fails 5 times is moved to a `<stream>_dead` stream instead of blocking the queue.

## ✨ Features

- **Live demo, no account needed:** "Explore the live demo" signs you in as a demo user. If the database is empty, it is filled with sample data first (72 customers, six months of orders, segments and campaigns). Set `DEMO_LOGIN=off` to disable it.
- **Dashboard:** revenue, orders and new customers for the last 30 days compared with the 30 before, a revenue area chart, a customer-health donut, latest orders, best sellers, recent campaigns and top customers.
- **Customer health tiers:** every customer is Champion, Loyal, New, Active, At risk or Lost, based on recency, spend, visits and age (`lib/tiers.js`). Filter the customer list by tier straight from the dashboard.
- **Customer timeline:** each customer page shows orders and campaign messages in one timeline.
- **CSV export:** download the (filtered) customer list or orders.
- **Customers and orders:** create and view customers and orders. Each customer tracks total spend, visit count and last activity, updated in the background through Redis Streams. If Redis is unavailable, writes are saved straight to MongoDB so the CRM keeps working.
- **AI segmentation:** type something like *"customers who spent over ₹5,000 and haven't visited in 90 days"* and Gemini turns it into rules. A manual rule builder with a live audience-size preview is also available.
- **Campaigns:** launch a campaign to a segment with AI-written personalised messages. Delivery is simulated, and every message is logged with its status.
- **Auth:** Google sign-in, exchanged for a JWT that every `/api` route requires.

## 🛠️ Tech stack

| Layer | Tools |
| --- | --- |
| Frontend | React 19, Vite 8, Tailwind CSS 4, React Router 7, Axios (JWT interceptors), Lucide icons |
| Backend | Node.js 20+, Express 5, Google ID-token verification, JWT, Helmet, rate limiting |
| Data | MongoDB + Mongoose, Redis Streams |
| AI | Google Gemini |
| Deployment | Vercel (frontend), Render + PM2 (API and consumer), MongoDB Atlas, Redis Cloud |

## ⚙️ Local setup

### Prerequisites

- Node.js 20+
- MongoDB (local or Atlas)
- Redis (local or cloud)
- Google OAuth client ID and secret
- Google Gemini API key

### 1. Backend

```bash
git clone https://github.com/divyanshuvats10/mini-CRM-project.git
cd mini-CRM-project/mini-crm-backend
npm install
```

Create `mini-crm-backend/.env`:

```env
MONGO_URI=mongodb://localhost:27017/mini-crm
REDIS_URL=redis://localhost:6379
JWT_SECRET=a-long-random-string        # required when NODE_ENV=production
GOOGLE_CLIENT_ID=your-client-id
GEMINI_API_KEY=your-gemini-api-key
GEMINI_MODEL=gemini-3.7-flash          # optional
CORS_ORIGINS=http://localhost:5173     # optional, comma-separated
PORT=5000
```

Start the API and the stream consumer together:

```bash
npm run dev            # API + consumer on http://localhost:5000
```

Or run them as separate processes: `npm run start:api` and `npm run consumer-only`, or both with PM2: `npm run start:pm2`.

Run the unit tests with `npm test`.

### 2. Frontend

```bash
cd ../mini-crm-frontend
npm install
cp env.example .env
```

Set in `.env`:

```env
VITE_API_URL=http://localhost:5000
VITE_GOOGLE_CLIENT_ID=your-client-id
```

```bash
npm run dev            # http://localhost:5173
```

Health check (reports MongoDB and Redis status): http://localhost:5000/api/health

### Sample data

```bash
cd mini-crm-backend
npm run seed:demo             # add the demo dataset (skipped if it already exists)
npm run seed:demo -- --reset  # regenerate it
npm run seed:demo -- --remove # remove it
```

Demo customers use the `@demo.crmora.dev` domain and demo segments and campaigns belong to the demo user, so removing them never touches real data.

## 📁 Project structure

```
mini-crm-backend/
  lib/           config, MongoDB connection, segment rule → query builder, Gemini client
  middleware/    JWT auth
  models/        Customer, Order, Segment, Campaign, CommunicationLog, User
  routes/        auth, customer, order, segment, campaign, stats, api (AI)
  services/      Redis Streams consumer
  test/          unit tests (node --test)
  ecosystem.config.js   PM2: API + consumer
mini-crm-frontend/
  src/pages/       one file per screen
  src/components/  layout, shared UI, rule builder
  src/context/     auth and toast providers
  src/utils/       API client, formatting, rule helpers
```

## ⚠️ Known limitations

- Campaign delivery is simulated, not sent through a real email or SMS provider.
- All signed-in users share one workspace; there is no role-based access control yet.
- Lists load all records at once (no server-side pagination yet).
