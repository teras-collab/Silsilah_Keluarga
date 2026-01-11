const mysql = require('mysql2/promise');
require('dotenv').config();

async function addHandleColumns() {
  let connection;

  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      port: process.env.DB_PORT || 3306,
    });

    console.log('Connected to database');

    // Add source_handle and target_handle columns
    await connection.query(`
      ALTER TABLE family_connections 
      ADD COLUMN source_handle VARCHAR(50) NULL AFTER relationship_id,
      ADD COLUMN target_handle VARCHAR(50) NULL AFTER source_handle
    `);

    console.log('✓ Successfully added source_handle and target_handle columns');

  } catch (error) {
    if (error.code === 'ER_DUP_FIELDNAME') {
      console.log('Columns already exist, skipping...');
    } else {
      console.error('Error:', error.message);
      process.exit(1);
    }
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

addHandleColumns();
