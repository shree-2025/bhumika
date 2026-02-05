import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '.env.local') });

function requireEnvOptional(name, fallback = '') {
  const v = process.env[name] || fallback;
  return v;
}

function requireEnv(name) {
  const v = process.env[name];
  if (!v) {
    throw new Error(`Missing environment variable: ${name}`);
  }
  return v;
}

let pool;

async function getDb() {
  if (pool) return pool;
  pool = mysql.createPool({
    host: requireEnvOptional('DB_HOST', 'localhost'),
    port: Number(requireEnvOptional('DB_PORT', '3306')),
    user: requireEnvOptional('DB_USER', 'root'),
    password: requireEnvOptional('DB_PASSWORD', ''),
    database: requireEnvOptional('DB_NAME', 'solar'),
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
  });
  return pool;
}

// ----------------------------------------------------
// Schema Helpers (Shared across modules)
// ----------------------------------------------------

async function ensureColumnExists(db, { tableName, columnName, columnTypeSql }) {
  const [rows] = await db.execute(
    `SELECT COUNT(*) AS cnt
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND LOWER(TABLE_NAME) = LOWER(?)
       AND LOWER(COLUMN_NAME) = LOWER(?)`,
    [tableName, columnName]
  );
  const cnt = Number(Array.isArray(rows) ? rows?.[0]?.cnt : 0);
  if (cnt > 0) return;
  await db.execute(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${columnTypeSql}`);
}

async function ensureColumnDropped(db, { tableName, columnName }) {
  const [rows] = await db.execute(
    `SELECT COUNT(*) AS cnt
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND LOWER(TABLE_NAME) = LOWER(?)
       AND LOWER(COLUMN_NAME) = LOWER(?)`,
    [tableName, columnName]
  );
  const cnt = Number(Array.isArray(rows) ? rows?.[0]?.cnt : 0);
  if (cnt === 0) return;
  await db.execute(`ALTER TABLE ${tableName} DROP COLUMN ${columnName}`);
}

async function ensureRoleColumnFlexible(db) {
  const [rows] = await db.execute(
    `SELECT DATA_TYPE AS dataType, COLUMN_TYPE AS columnType
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'users'
       AND COLUMN_NAME = 'role'
     LIMIT 1`
  );
  const dataType = String(Array.isArray(rows) ? rows?.[0]?.dataType : '').toLowerCase();
  if (dataType === 'enum') {
    await db.execute(`ALTER TABLE users MODIFY COLUMN role VARCHAR(50) NULL`);
  }
}

async function ensureProjectSourceColumnFlexible(db) {
  const [rows] = await db.execute(
    `SELECT DATA_TYPE AS dataType
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'projects'
       AND COLUMN_NAME = 'source'
     LIMIT 1`
  );
  const dataType = String(Array.isArray(rows) ? rows?.[0]?.dataType : '').toLowerCase();
  if (dataType === 'enum') {
    await db.execute('ALTER TABLE projects MODIFY COLUMN source VARCHAR(100) NULL');
  }
}

async function ensureUsersSchema(db) {
  await db.execute(`
    CREATE TABLE IF NOT EXISTS users (
      id INT(10) UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      email VARCHAR(255) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL,
      role ENUM('Owner','Admin','Manager','Salesman') DEFAULT 'Salesman',
      status ENUM('Active','Inactive') DEFAULT 'Active',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME NULL ON UPDATE CURRENT_TIMESTAMP,
      agent_category VARCHAR(100) DEFAULT NULL,
      mobile VARCHAR(20) DEFAULT NULL,
      team_id INT(11) DEFAULT NULL
    )
  `);

  await ensureRoleColumnFlexible(db);

  await ensureColumnExists(db, { tableName: 'users', columnName: 'states', columnTypeSql: 'JSON DEFAULT NULL' });
  await ensureColumnExists(db, { tableName: 'users', columnName: 'cities', columnTypeSql: 'JSON DEFAULT NULL' });
}

async function ensureTeamsSchema(db) {
  await db.execute(`
    CREATE TABLE IF NOT EXISTS teams (
      id INT(10) UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(150) NOT NULL,
      city VARCHAR(100) DEFAULT NULL,
      state VARCHAR(100) DEFAULT NULL,
      is_active TINYINT(1) NOT NULL DEFAULT 1,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uq_team_name (name)
    )
  `);
}

async function ensureTeamMembersSchema(db) {
  await db.execute(`
    CREATE TABLE IF NOT EXISTS team_members (
      team_id INT(10) UNSIGNED NOT NULL,
      user_id INT(10) UNSIGNED NOT NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (team_id, user_id),
      KEY idx_team_members_user (user_id),
      CONSTRAINT fk_team_members_team FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE,
      CONSTRAINT fk_team_members_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);
}

async function ensureProjectsSchema(db) {
  await db.execute(`
    CREATE TABLE IF NOT EXISTS projects (
      id INT(10) UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      customer_name VARCHAR(150) NOT NULL,
      email VARCHAR(255) DEFAULT NULL,
      address VARCHAR(500) DEFAULT NULL,
      city VARCHAR(100) DEFAULT NULL,
      mobile VARCHAR(20) DEFAULT NULL,
      assigned_team_id INT(10) UNSIGNED DEFAULT NULL,
      source ENUM('website','referral','facebook','google','agent','other') DEFAULT NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      KEY idx_project_mobile (mobile),
      KEY idx_project_team (assigned_team_id),
      CONSTRAINT fk_projects_team FOREIGN KEY (assigned_team_id) REFERENCES teams(id) ON DELETE SET NULL
    )
  `);

  await ensureProjectSourceColumnFlexible(db);

  await ensureColumnExists(db, { tableName: 'projects', columnName: 'email', columnTypeSql: 'VARCHAR(255) DEFAULT NULL' });
  await ensureColumnExists(db, { tableName: 'projects', columnName: 'address', columnTypeSql: 'VARCHAR(500) DEFAULT NULL' });
  await ensureColumnExists(db, { tableName: 'projects', columnName: 'sales_person', columnTypeSql: 'VARCHAR(255) DEFAULT NULL' });

  await ensureColumnDropped(db, { tableName: 'projects', columnName: 'status' });
  await ensureColumnDropped(db, { tableName: 'projects', columnName: 'lead_status' });
  await ensureColumnDropped(db, { tableName: 'projects', columnName: 'notes' });
  await ensureColumnDropped(db, { tableName: 'projects', columnName: 'next_follow_up_at' });
}

async function ensureQuotationsSchema(db) {
  await db.execute(`
    CREATE TABLE IF NOT EXISTS quotations (
      id INT(10) UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      lead_id INT(10) UNSIGNED NOT NULL,
      version INT(11) DEFAULT 1,
      total_amount DECIMAL(15,2) DEFAULT 0.00,
      pdf_url VARCHAR(255) DEFAULT NULL,
      status ENUM('Draft','Shared','Accepted','Rejected') DEFAULT 'Draft',
      generated_by INT(10) UNSIGNED NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      KEY fk_quotations_lead (lead_id),
      KEY fk_quotations_user (generated_by),
      CONSTRAINT fk_quotations_lead FOREIGN KEY (lead_id) REFERENCES projects(id) ON DELETE CASCADE,
      CONSTRAINT fk_quotations_user FOREIGN KEY (generated_by) REFERENCES users(id)
    )
  `);
}

async function ensureMaterialsSchema(db) {
  await db.execute(`
    CREATE TABLE IF NOT EXISTS materials (
      id INT(10) UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(200) NOT NULL,
      category VARCHAR(80) NOT NULL,
      is_active TINYINT(1) NOT NULL DEFAULT 1,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await ensureColumnExists(db, { tableName: 'materials', columnName: 'gst', columnTypeSql: 'DECIMAL(5,2) NOT NULL DEFAULT 0' });

  await db.execute(`
    CREATE TABLE IF NOT EXISTS material_options (
      id INT(10) UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      material_id INT(10) UNSIGNED NOT NULL,
      name VARCHAR(120) NOT NULL,
      is_active TINYINT(1) NOT NULL DEFAULT 1,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      price DECIMAL(12,2) DEFAULT NULL,
      rate_per_watt DECIMAL(10,2) DEFAULT NULL,
      KEY fk_material_options_material (material_id),
      CONSTRAINT fk_material_options_material FOREIGN KEY (material_id) REFERENCES materials(id) ON DELETE CASCADE
    )
  `);
}




export {
  getDb,
  requireEnv,
  requireEnvOptional,
  ensureUsersSchema,
  ensureTeamsSchema,
  ensureTeamMembersSchema,
  ensureProjectsSchema,
  ensureQuotationsSchema,
  ensureMaterialsSchema,
  ensureColumnExists
};
