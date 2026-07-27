require('dotenv').config();
const path = require('path');
const fs = require('fs');

const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbClient = process.env.DB_CLIENT || 'sqlite3';

const sqliteConfig = {
  client: 'sqlite3',
  connection: {
    filename: process.env.DB_FILENAME || path.join(dataDir, 'pathai.sqlite'),
  },
  useNullAsDefault: true,
  migrations: {
    directory: './src/db/migrations',
    tableName: 'knex_migrations',
  },
  seeds: {
    directory: './src/db/seeds',
  },
  pool: {
    afterCreate: (conn, cb) => {
      conn.run('PRAGMA foreign_keys = ON', cb);
    },
  },
};

const pgConfig = {
  client: 'pg',
  connection: process.env.DATABASE_URL || {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432'),
    database: process.env.DB_NAME || 'pathai',
    user: process.env.DB_USER || 'pathai',
    password: process.env.DB_PASSWORD || 'pathai',
  },
  migrations: {
    directory: './src/db/migrations',
    tableName: 'knex_migrations',
  },
  seeds: {
    directory: './src/db/seeds',
  },
  pool: { min: 2, max: 10 },
};

module.exports = {
  development: dbClient === 'pg' ? pgConfig : sqliteConfig,
  sqlite: sqliteConfig,
  production: dbClient === 'sqlite3' ? sqliteConfig : pgConfig,
};

