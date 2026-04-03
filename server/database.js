const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const dbPath = path.join(__dirname, '../data/inspection.db');
const dataDir = path.dirname(dbPath);

let db = null;

// 确保数据目录存在
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

async function initDatabase() {
  const SQL = await initSqlJs();
  
  // 加载或创建数据库
  if (fs.existsSync(dbPath)) {
    const fileBuffer = fs.readFileSync(dbPath);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }

  // 创建表
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT DEFAULT 'inspector',
      department TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS inspections (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      equipment_id TEXT NOT NULL,
      equipment_name TEXT NOT NULL,
      location TEXT,
      inspector_id INTEGER,
      inspector_name TEXT,
      status TEXT DEFAULT 'pending',
      items TEXT,
      photos TEXT,
      signature TEXT,
      abnormal_description TEXT,
      abnormal_level TEXT,
      reviewer_id INTEGER,
      reviewer_name TEXT,
      review_comment TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      reviewed_at DATETIME,
      FOREIGN KEY (inspector_id) REFERENCES users(id),
      FOREIGN KEY (reviewer_id) REFERENCES users(id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS equipments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      equipment_id TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      location TEXT,
      type TEXT,
      status TEXT DEFAULT 'active',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // 创建默认管理员账户
  const adminExists = db.exec('SELECT id FROM users WHERE username = "admin"');
  if (!adminExists || adminExists.length === 0 || adminExists[0].values.length === 0) {
    const hashedPassword = bcrypt.hashSync('admin123', 10);
    db.run(`INSERT INTO users (username, password, name, role, department) VALUES ('admin', '${hashedPassword}', '系统管理员', 'admin', 'IT 部')`);
  }

  // 创建默认检验员账户
  const userExists = db.exec('SELECT id FROM users WHERE username = "user001"');
  if (!userExists || userExists.length === 0 || userExists[0].values.length === 0) {
    const hashedPassword = bcrypt.hashSync('user123', 10);
    db.run(`INSERT INTO users (username, password, name, role, department) VALUES ('user001', '${hashedPassword}', '张三', 'inspector', '生产一部')`);
  }

  // 创建示例设备
  const equipExists = db.exec('SELECT id FROM equipments WHERE equipment_id = "EQ001"');
  if (!equipExists || equipExists.length === 0 || equipExists[0].values.length === 0) {
    db.run(`INSERT INTO equipments (equipment_id, name, location, type) VALUES ('EQ001', '数控机床 A', '车间 1F-A 区', '加工设备')`);
    db.run(`INSERT INTO equipments (equipment_id, name, location, type) VALUES ('EQ002', '注塑机 B', '车间 1F-B 区', '成型设备')`);
    db.run(`INSERT INTO equipments (equipment_id, name, location, type) VALUES ('EQ003', '冲压机 C', '车间 2F-A 区', '冲压设备')`);
    db.run(`INSERT INTO equipments (equipment_id, name, location, type) VALUES ('EQ004', '焊接机器人 D', '车间 2F-B 区', '焊接设备')`);
    db.run(`INSERT INTO equipments (equipment_id, name, location, type) VALUES ('EQ005', '装配线 E', '车间 3F', '装配设备')`);
  }

  // 保存数据库
  saveDatabase();
  
  console.log('✅ 数据库初始化完成');
  return db;
}

function saveDatabase() {
  if (db) {
    const data = db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(dbPath, buffer);
  }
}

function getDb() {
  return db;
}

// 辅助函数 - 执行查询并返回结果
function query(sql, params = []) {
  if (!db) return [];
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const results = [];
  while (stmt.step()) {
    results.push(stmt.getAsObject());
  }
  stmt.free();
  return results;
}

function run(sql, params = []) {
  if (!db) return { lastInsertRowid: 0, changes: 0 };
  db.run(sql, params);
  saveDatabase();
  const result = db.exec('SELECT last_insert_rowid() as id');
  return {
    lastInsertRowid: result && result[0] && result[0].values[0] ? result[0].values[0][0] : 0,
    changes: db.getRowsModified()
  };
}

module.exports = { initDatabase, getDb, query, run, saveDatabase };
