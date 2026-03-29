import dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: Number(process.env.PORT || 8080),
  /** Public base URL of this API (for OAuth callback URLs, email links). */
  publicApiUrl: process.env.PUBLIC_API_URL || `http://localhost:${process.env.PORT || 8080}`,
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/pawverse_db',
  jwtSecret: process.env.JWT_SECRET || 'your-256-bit-secret-key-change-this-in-production-environment-minimum-32-characters',
  jwtExpirationMs: Number(process.env.JWT_EXPIRATION_MS || 86400000),
  sessionSecret: process.env.SESSION_SECRET || 'dev-session',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  google: {
    clientID: process.env.GOOGLE_CLIENT_ID || '',
    clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
  },
  github: {
    clientID: process.env.GITHUB_CLIENT_ID || '',
    clientSecret: process.env.GITHUB_CLIENT_SECRET || '',
  },
  discord: {
    clientID: process.env.DISCORD_CLIENT_ID || '',
    clientSecret: process.env.DISCORD_CLIENT_SECRET || '',
  },
  coze: {
    apiKey: process.env.COZE_API_KEY || '',
    botId: process.env.COZE_BOT_ID || '',
    endpoint: process.env.COZE_API_ENDPOINT || 'https://api.coze.com/v3/chat',
  },
};
