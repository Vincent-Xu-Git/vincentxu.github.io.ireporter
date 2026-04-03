const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { initDatabase, query, run } = require('../database');
const { JWT_SECRET } = require('../middleware/auth');

const router = express.Router();

// 登录
router.post('/login', async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: '用户名和密码不能为空' });
  }

  const users = query('SELECT * FROM users WHERE username = ?', [username]);
  const user = users[0];
  
  if (!user) {
    return res.status(401).json({ error: '用户名或密码错误' });
  }

  if (!bcrypt.compareSync(password, user.password)) {
    return res.status(401).json({ error: '用户名或密码错误' });
  }

  const token = jwt.sign(
    { id: user.id, username: user.username, name: user.name, role: user.role },
    JWT_SECRET,
    { expiresIn: '24h' }
  );

  res.json({
    token,
    user: {
      id: user.id,
      username: user.username,
      name: user.name,
      role: user.role,
      department: user.department
    }
  });
});

// 获取当前用户信息
router.get('/me', require('../middleware/auth').authMiddleware, (req, res) => {
  const users = query('SELECT id, username, name, role, department, created_at FROM users WHERE id = ?', [req.user.id]);
  res.json({ user: users[0] });
});

// 获取用户列表（管理员）
router.get('/users', require('../middleware/auth').adminMiddleware, (req, res) => {
  const users = query('SELECT id, username, name, role, department, created_at FROM users');
  res.json({ users });
});

// 创建用户（管理员）
router.post('/users', require('../middleware/auth').adminMiddleware, (req, res) => {
  const { username, password, name, role, department } = req.body;

  if (!username || !password || !name) {
    return res.status(400).json({ error: '必填字段不能为空' });
  }

  const existing = query('SELECT id FROM users WHERE username = ?', [username]);
  if (existing && existing.length > 0) {
    return res.status(400).json({ error: '用户名已存在' });
  }

  const hashedPassword = bcrypt.hashSync(password, 10);
  const userRole = role || 'inspector';
  const userDept = department || '';
  
  try {
    const result = run(
      'INSERT INTO users (username, password, name, role, department) VALUES (?, ?, ?, ?, ?)',
      [username, hashedPassword, name, userRole, userDept]
    );
    res.json({ id: result.lastInsertRowid, username, name, role: userRole, department: userDept });
  } catch (err) {
    console.error('创建用户失败:', err);
    res.status(500).json({ error: '创建失败：' + err.message });
  }
});

module.exports = router;
