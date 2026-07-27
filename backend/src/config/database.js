const knex = require('knex');
const knexConfig = require('../../knexfile');
const env = require('./env');

const config = knexConfig[env.nodeEnv] || knexConfig.development;
const db = knex(config);

db.raw('SELECT 1')
  .then(() => console.log(`[DB] Database (${config.client}) connected successfully`))
  .catch((err) => {
    console.error('[DB] Connection failed:', err.message);
  });

module.exports = db;

