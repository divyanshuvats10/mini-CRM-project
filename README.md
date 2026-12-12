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

Writes for customers and orders return immediately: the API pushes an event onto a Redis stream, and a separate consumer process (run by PM2) saves it to MongoDB and updates each customer's totals. Failed messages are retried, and processed ones are removed so they are not handled twice.

## ✨ Features

- **Dashboard:** totals for customers, spending, orders and campaign activity.
- **Customers and orders:** create and view customers and orders. Each customer tracks total spend, visit count and last activity, updated in the background through Redis Streams.
- **AI segmentation:** type something like *"customers who spent over ₹5,000 and haven't visited in 90 days"* and Gemini turns it into rules. A manual rule builder is also available.
- **Campaigns:** launch a campaign to a segment with AI-written personalised messages. Delivery is simulated, and every message is logged with its status.
- **Auth:** Google OAuth sign-in, with JWTs used on every protected API route.

## 🛠️ Tech stack

| Layer | Tools |
| --- | --- |
| Frontend | React 19, Vite, Tailwind CSS, React Router, Axios (JWT interceptors), Lucide icons |
| Backend | Node.js, Express, Passport.js (Google OAuth), JWT |
| Data | MongoDB + Mongoose, Redis Streams |
| AI | Google Gemini |
| Deployment | Vercel (frontend), Render + PM2 (API and consumer), MongoDB Atlas, Redis Cloud |

## ⚙️ Local setup

### Prerequisites

- Node.js 18+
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
SESSION_SECRET=your-session-secret
JWT_SECRET=your-jwt-secret
GOOGLE_CLIENT_ID=your-client-id
GOOGLE_CLIENT_SECRET=your-client-secret
GOOGLE_CALLBACK_URL=http://localhost:5000/auth/google/callback
GEMINI_API_KEY=your-gemini-api-key
PORT=5000
```

Start the API and the stream consumer in two terminals:

```bash
npm run dev            # API on http://localhost:5000
npm run consumer-only  # Redis Streams consumer
```

Or run both with PM2: `npm run start:pm2`.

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

Health check: http://localhost:5000/api/health

## 📁 Project structure

```
mini-crm-backend/
  config/        Passport (Google OAuth) strategy
  middleware/    JWT auth
  models/        Customer, Order, Segment, Campaign, CommunicationLog, User
  routes/        auth, customer, order, segment, campaign, api (AI)
  services/      Redis Streams consumers
  ecosystem.config.js   PM2: API + consumer
mini-crm-frontend/
  src/           pages, components, auth context, API client
```

## ⚠️ Known limitations

- Campaign delivery is simulated, not sent through a real email or SMS provider.
- Segments are not refreshed automatically when customer data changes.
- No role-based access control, rate limiting or WebSocket updates yet.
