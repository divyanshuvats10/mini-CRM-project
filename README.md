Mini CRM System

This project is a full-stack Customer Relationship Management (CRM) system built to manage customers, orders, segments, and marketing campaigns. The main idea behind this project is to combine traditional CRM features with AI-assisted automation like customer segmentation and campaign message generation. The frontend is built using React and deployed on Vercel, while the backend is developed with Node.js and Express and deployed on Render.

Architecture Overview

The application follows a client–server architecture. The frontend React application handles dashboards, customer data, segments, and campaigns. It communicates with the backend using REST APIs secured with JWT authentication. Axios is used on the frontend with interceptors to attach tokens to requests.

The backend exposes authentication routes, CRUD APIs, AI endpoints, and background services. Redis is used for queues and caching so that heavy operations like analytics updates and order processing do not block API responses. MongoDB is used as the primary database. Google Gemini AI is integrated for natural language processing features.

Features
Dashboard and Analytics

The dashboard provides an overview of customers, orders, segments, and campaigns. It displays calculated values such as total customers, spending, and campaign activity. The UI is responsive and styled using Tailwind CSS, with basic visual indicators for analytics.

Customer Management

Users can add, view, and manage customer profiles. Each customer record tracks total spending, visit count, and last activity. Customer creation and updates are processed using Redis queues to improve performance and scalability.

Order Management

Orders can be created and associated with customers. Each order includes item-level details and contributes to customer analytics such as total spend. Order processing is handled asynchronously using Redis streams.

AI-Powered Customer Segmentation

The system allows users to describe customer segments using plain English. These descriptions are converted into logical rules using Google Gemini AI. A rule builder is also available for manually creating and editing segmentation rules.

Automated Marketing Campaigns

Marketing campaigns can be launched for selected customer segments. The system generates AI-based personalized messages and simulates delivery across different channels. Campaign history and communication logs are stored with delivery status.

Authentication and Security

Authentication is implemented using Google OAuth and JWT tokens. JWT was chosen to ensure proper cross-origin communication between frontend and backend. Tokens are validated for all protected API routes.

Technology Stack
Frontend

React 19

Vite

Tailwind CSS

React Router DOM

Axios with JWT interceptors

Lucide React

Google OAuth

Backend

Node.js

Express.js

MongoDB with Mongoose

Redis for queues and caching

Passport.js

JWT authentication

AI and External Services

Google Gemini AI for rule generation and campaign messages

Google OAuth for authentication

DevOps and Deployment

Vercel for frontend hosting

Render for backend hosting

PM2 for process management

MongoDB Atlas

Redis Cloud

Local Setup Instructions
Prerequisites

Node.js (v18 or higher)

MongoDB (local or Atlas)

Redis (local or cloud)

Google OAuth credentials

Google Gemini API key

Backend Setup

Clone the repository and move to the backend directory:

git clone <repository-url>
cd mini-crm-backend


Install dependencies:

npm install


Create the environment file:

cp .env.example .env


Configure environment variables:

MONGO_URI=mongodb://localhost:27017/mini-crm
REDIS_URL=redis://localhost:6379

SESSION_SECRET=your-secret
JWT_SECRET=your-jwt-secret
GOOGLE_CLIENT_ID=your-client-id
GOOGLE_CLIENT_SECRET=your-client-secret

GEMINI_API_KEY=your-gemini-api-key

NODE_ENV=development
PORT=5000


Start the backend services:

npm run dev
npm run consumer-only

Frontend Setup

Navigate to the frontend directory:

cd mini-crm-frontend


Install dependencies:

npm install


Create the environment file:

cp env.example .env


Configure environment variables:

VITE_API_URL=http://localhost:5000
VITE_GOOGLE_CLIENT_ID=your-client-id


Start the frontend:

npm run dev

Application Access

Frontend: http://localhost:5173

Backend API: http://localhost:5000

Health Check: http://localhost:5000/api/health

Project Structure
Backend

The backend is organized into models, routes, middleware, services, and configuration files. Redis consumers handle background processing for customer and order streams. Authentication logic is separated using Passport strategies and middleware.

Frontend

The frontend is structured with reusable components, page-level views, authentication context, and utility files for API communication. Routing is handled using React Router.

AI Integration

Google Gemini AI is used for converting natural language into segmentation rules and for generating campaign messages. Structured prompts are used to ensure predictable outputs. Error handling is added to manage malformed AI responses or API failures.

Queue System Architecture

Redis Streams are used to decouple API requests from background processing. Customer and order events are pushed into streams and processed by a unified consumer. Failed messages are retried, and processed messages are removed to prevent duplication.

Security Notes

JWT tokens are used for authentication with expiration handling. CORS is configured for controlled access. Sensitive values are stored using environment variables. Advanced features like RBAC, rate limiting, and audit logs are not implemented but are recommended for production.

Known Limitations

Campaign delivery is simulated and not connected to real email or SMS services

Segments are not automatically refreshed when customer data changes

Redis persistence is not enabled by default

No WebSocket support for real-time updates

No role-based access control

Deployment

The frontend is deployed on Vercel with automatic Git-based deployments. The backend is deployed on Render and managed using PM2. Environment variables must be configured separately in production environments.

API Overview

Authentication, customer management, order handling, segmentation, campaigns, and AI endpoints are exposed as REST APIs. JWT validation is required for protected routes.

Conclusion

This Mini CRM System demonstrates a practical full-stack application using modern frontend tools, a scalable backend, asynchronous processing with Redis, and real AI integration. While simplified in some areas, it provides a solid base for extending into a production-level CRM platform.
