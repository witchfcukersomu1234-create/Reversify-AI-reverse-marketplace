const { Sequelize } = require('sequelize');
require('dotenv').config();

// Windows-compatible database configuration
const sequelize = new Sequelize(
  process.env.DB_NAME || 'reversify',
  process.env.DB_USER || 'postgres',
  process.env.DB_PASSWORD || 'password',
  {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    dialect: 'postgres',
    logging: process.env.NODE_ENV === 'development' ? console.log : false,
    // Windows-specific SSL and connection settings
    dialectOptions: {
      ssl: process.env.DB_SSL === 'true' ? {
        require: true,
        rejectUnauthorized: false
      } : false,
      // Add Windows-specific connection timeout settings
      connectTimeout: 60000,
      keepAlive: true
    },
    pool: {
      max: 10,
      min: 0,
      acquire: 30000,
      idle: 10000
    },
    // Add retry logic for Windows
    retry: {
      max: 3,
      timeout: 5000
    }
  }
);

module.exports = sequelize;
