const jwt = require('jsonwebtoken');

const JWT_SECRET = 'factory-inspection-secret-key-2026';

function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: '未授权，请登录' });
  }

  const token = authHeader.split(' ')[1];
  
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Token 无效或已过期' });
  }
}

function adminMiddleware(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: '需要管理员权限' });
  }
  next();
}

function reviewerMiddleware(req, res, next) {
  if (!req.user || !['admin', 'reviewer'].includes(req.user.role)) {
    return res.status(403).json({ error: '需要审核权限' });
  }
  next();
}

module.exports = { authMiddleware, adminMiddleware, reviewerMiddleware, JWT_SECRET };
