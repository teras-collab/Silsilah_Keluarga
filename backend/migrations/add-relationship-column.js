const mysql = require('mysql2/promise');
require('dotenv').config();

async function addRelationshipColumn() {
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

    // Add relationship_id column to family_members
    await connection.query(`
      ALTER TABLE family_members 
      ADD COLUMN relationship_id INT NULL AFTER is_main,
      ADD CONSTRAINT fk_member_relationship 
        FOREIGN KEY (relationship_id) 
        REFERENCES family_relationships(id) 
        ON DELETE SET NULL
    `);

    console.log('✓ Successfully added relationship_id column to family_members');

  } catch (error) {
    if (error.code === 'ER_DUP_FIELDNAME') {
      console.log('Column already exists, skipping...');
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

addRelationshipColumn();
