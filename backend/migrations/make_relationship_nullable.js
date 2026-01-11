const mysql = require('mysql2/promise');
require('dotenv').config();

async function makeRelationshipNullable() {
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

    // Make relationship_id nullable in family_connections
    await connection.query(`
      ALTER TABLE family_connections 
      MODIFY COLUMN relationship_id INT NULL
    `);

    console.log('✓ Successfully made relationship_id nullable in family_connections');

  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

makeRelationshipNullable();
