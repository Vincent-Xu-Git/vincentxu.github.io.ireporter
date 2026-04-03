const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const { initDatabase } = require('./database');
const authRoutes = require('./routes/auth');
const inspectionRoutes = require('./routes/inspection');

const app = express();
const PORT = 3001;

// 中间件
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 上传目录
const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}
app.use('/uploads', express.static(uploadDir));

// 路由
app.use('/api/auth', authRoutes);
app.use('/api/inspection', inspectionRoutes);

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// 启动服务器
async function start() {
  await initDatabase();
  
  app.listen(PORT, () => {
    console.log(`🦞 工厂点检系统服务器运行在 http://localhost:${PORT}`);
    console.log(`📁 上传目录：${uploadDir}`);
    console.log(`📊 数据库：${path.join(__dirname, '../data/inspection.db')}`);
  });
}

start();
