const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');
require('dotenv').config();

async function setupDatabase() {
  let connection;

  try {
    // Connect to MySQL without selecting database
    connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      port: process.env.DB_PORT || 3306,
    });

    console.log('Connected to MySQL');

    // Create database if not exists
    await connection.query(`CREATE DATABASE IF NOT EXISTS ${process.env.DB_NAME}`);
    console.log(`Database ${process.env.DB_NAME} created/verified`);

    // Use database
    await connection.query(`USE ${process.env.DB_NAME}`);

    // Drop existing tables (in correct order due to foreign keys)
    await connection.query('SET FOREIGN_KEY_CHECKS = 0');
    await connection.query('DROP TABLE IF EXISTS family_connections');
    await connection.query('DROP TABLE IF EXISTS family_members');
    await connection.query('DROP TABLE IF EXISTS family_relationships');
    await connection.query('DROP TABLE IF EXISTS family_lists');
    await connection.query('DROP TABLE IF EXISTS users');
    await connection.query('SET FOREIGN_KEY_CHECKS = 1');
    console.log('Old tables dropped');

    // Create users table
    await connection.query(`
      CREATE TABLE users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        full_name VARCHAR(255) NOT NULL,
        role ENUM('admin', 'user') DEFAULT 'user',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    console.log('Users table created');

    // Create family_lists table
    await connection.query(`
      CREATE TABLE family_lists (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        created_by INT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE
      )
    `);
    console.log('Family_lists table created');

    // Create family_relationships table
    await connection.query(`
      CREATE TABLE family_relationships (
        id INT AUTO_INCREMENT PRIMARY KEY,
        type VARCHAR(50) UNIQUE NOT NULL,
        label VARCHAR(100) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('Family_relationships table created');

    // Create family_members table
    await connection.query(`
      CREATE TABLE family_members (
        id INT AUTO_INCREMENT PRIMARY KEY,
        family_list_id INT NOT NULL,
        name VARCHAR(255) NOT NULL,
        gender ENUM('male', 'female') NOT NULL,
        birth_date DATE,
        death_date DATE,
        photo_url TEXT,
        notes TEXT,
        is_main BOOLEAN DEFAULT FALSE,
        father_id INT NULL,
        mother_id INT NULL,
        spouse_id INT NULL,
        relationship_id INT NULL,
        related_member_id INT NULL,
        position_x FLOAT DEFAULT 0,
        position_y FLOAT DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (family_list_id) REFERENCES family_lists(id) ON DELETE CASCADE,
        FOREIGN KEY (relationship_id) REFERENCES family_relationships(id) ON DELETE SET NULL,
        FOREIGN KEY (father_id) REFERENCES family_members(id) ON DELETE SET NULL,
        FOREIGN KEY (mother_id) REFERENCES family_members(id) ON DELETE SET NULL,
        FOREIGN KEY (spouse_id) REFERENCES family_members(id) ON DELETE SET NULL,
        FOREIGN KEY (related_member_id) REFERENCES family_members(id) ON DELETE SET NULL
      )
    `);
    console.log('Family_members table created');

    // Insert default relationships
    const relationships = [
      ['father', 'Ayah'],
      ['mother', 'Ibu'],
      ['son', 'Anak Laki-laki'],
      ['daughter', 'Anak Perempuan'],
      ['husband', 'Suami'],
      ['wife', 'Istri'],
      ['brother', 'Saudara Laki-laki'],
      ['sister', 'Saudara Perempuan'],
      ['grandfather', 'Kakek'],
      ['grandmother', 'Nenek'],
      ['grandson', 'Cucu Laki-laki'],
      ['granddaughter', 'Cucu Perempuan']
    ];

    for (const [type, label] of relationships) {
      await connection.query(
        'INSERT INTO family_relationships (type, label) VALUES (?, ?)',
        [type, label]
      );
    }
    console.log('Default relationships inserted');

    // Create family_connections table
    await connection.query(`
      CREATE TABLE family_connections (
        id INT AUTO_INCREMENT PRIMARY KEY,
        family_list_id INT NOT NULL,
        member_id INT NOT NULL,
        related_member_id INT NOT NULL,
        relationship_id INT NULL,
        source_handle VARCHAR(50) NULL,
        target_handle VARCHAR(50) NULL,
        position_x FLOAT DEFAULT 0,
        position_y FLOAT DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (family_list_id) REFERENCES family_lists(id) ON DELETE CASCADE,
        FOREIGN KEY (member_id) REFERENCES family_members(id) ON DELETE CASCADE,
        FOREIGN KEY (related_member_id) REFERENCES family_members(id) ON DELETE CASCADE,
        FOREIGN KEY (relationship_id) REFERENCES family_relationships(id) ON DELETE CASCADE
      )
    `);
    console.log('Family_connections table created');

    // Create default admin user
    const adminPassword = await bcrypt.hash('password', 10);
    await connection.query(
      'INSERT INTO users (email, password_hash, full_name, role) VALUES (?, ?, ?, ?)',
      ['admin@mail.com', adminPassword, 'Administrator', 'admin']
    );
    console.log('Default admin user created (email: admin@mail.com, password: password)');

    console.log('\n✅ Database setup completed successfully!');
    console.log('\nYou can now login with:');
    console.log('  Email: admin@mail.com');
    console.log('  Password: password');

  } catch (error) {
    console.error('Error setting up database:', error);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

setupDatabase();
