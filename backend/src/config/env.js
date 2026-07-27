require('dotenv').config();

const jwtSecret = process.env.JWT_SECRET || 'pathai-dev-jwt-secret-key-change-in-production-12345';
const anthropicApiKey = process.env.ANTHROPIC_API_KEY || '';

if (!process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_API_KEY.includes('your-key-here')) {
  console.warn('[Config] ANTHROPIC_API_KEY is not configured. Falling back to built-in smart DAG & quiz generator.');
}

module.exports = {
  port: parseInt(process.env.PORT || '3001'),
  nodeEnv: process.env.NODE_ENV || 'development',
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  anthropicApiKey,
  hasValidAnthropicKey: Boolean(anthropicApiKey && !anthropicApiKey.includes('your-key-here')),
  corsOrigins: (process.env.CORS_ORIGINS || 'http://localhost:3000,http://localhost:3001,http://127.0.0.1:3001,http://127.0.0.1:5500').split(',').map((s) => s.trim()),
  claude: {
    maxConcurrent: parseInt(process.env.CLAUDE_MAX_CONCURRENT || '3'),
    minTimeMs: parseInt(process.env.CLAUDE_MIN_TIME_MS || '500'),
  },
  db: {
    client: process.env.DB_CLIENT || 'sqlite3',
    url: process.env.DATABASE_URL,
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432'),
    name: process.env.DB_NAME || 'pathai',
    user: process.env.DB_USER || 'pathai',
    password: process.env.DB_PASSWORD || 'pathai',
  },
};

