require('dotenv').config({ quiet: true });

const isProduction = process.env.NODE_ENV === 'production';

function required(name, devFallback) {
  const value = process.env[name];
  if (value) return value;
  if (!isProduction && devFallback !== undefined) {
    console.warn(`[config] ${name} is not set; using a development default.`);
    return devFallback;
  }
  throw new Error(`Missing required environment variable: ${name}`);
}

const DEFAULT_ORIGINS = [
  'http://localhost:5173',
  'https://mini-crm-two-chi.vercel.app',
  'https://mini-crm-frontend-flame.vercel.app',
];

module.exports = {
  isProduction,
  port: Number(process.env.PORT) || 5000,
  mongoUri: required('MONGO_URI', 'mongodb://localhost:27017/mini-crm'),
  redisUrl: required('REDIS_URL', 'redis://localhost:6379'),
  jwtSecret: required('JWT_SECRET', 'dev-only-jwt-secret-change-me'),
  googleClientId: process.env.GOOGLE_CLIENT_ID,
  geminiApiKey: process.env.GEMINI_API_KEY,
  geminiModel: process.env.GEMINI_MODEL || 'gemini-3.7-flash',
  corsOrigins: process.env.CORS_ORIGINS
    ? process.env.CORS_ORIGINS.split(',').map((o) => o.trim()).filter(Boolean)
    : DEFAULT_ORIGINS,
  // Vercel preview deployments for this project only (not every *.vercel.app site).
  corsOriginPattern: /^https:\/\/mini-crm-[a-z0-9-]+\.vercel\.app$/,
};
