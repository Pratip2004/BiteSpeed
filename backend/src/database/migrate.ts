import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

async function migrate() {
  const dbName = process.env.DB_NAME || 'bitespeed';
  const bootstrap = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306'),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    timezone: '+00:00',
  });

  try {
    console.log(' Running migrations...');
    await bootstrap.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
    console.log(` Database '${dbName}' ready`);
  } finally {
    await bootstrap.end();
  }

  // Step 2: Reconnect WITH the database selected
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306'),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: dbName,
    timezone: '+00:00',
  });

  try {
    await connection.query(`
      CREATE TABLE IF NOT EXISTS Contact (
        id          INT AUTO_INCREMENT PRIMARY KEY,
        phoneNumber VARCHAR(20)  NULL,
        email       VARCHAR(255) NULL,
        linkedId    INT          NULL,
        linkPrecedence ENUM('primary', 'secondary') NOT NULL DEFAULT 'primary',
        createdAt   DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        updatedAt   DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
        deletedAt   DATETIME(3) NULL,
        CONSTRAINT fk_linkedId FOREIGN KEY (linkedId) REFERENCES Contact(id) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log(' Contact table ready');

    try {
      await connection.query(`CREATE INDEX idx_email ON Contact(email)`);
      await connection.query(`CREATE INDEX idx_phoneNumber ON Contact(phoneNumber)`);
      await connection.query(`CREATE INDEX idx_linkedId ON Contact(linkedId)`);
      console.log('Indexes created');
    } catch {
      console.log('ℹIndexes already exist, skipping');
    }

    console.log(' Migration complete!');
  } finally {
    await connection.end();
  }
}

migrate().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});