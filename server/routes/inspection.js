const express = require('express');
const multer = require('multer');
const path = require('path');
const { query, run } = require('../database');
const { authMiddleware, reviewerMiddleware } = require('../middleware/auth');
const ExcelJS = require('exceljs');

const router = express.Router();

// 文件上传配置
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../../uploads'));
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});

const upload = multer({ 
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png|gif/;
    const ext = allowed.test(path.extname(file.originalname).toLowerCase());
    const mime = allowed.test(file.mimetype);
    cb(null, ext && mime);
  }
});

// 获取设备列表
router.get('/equipments', authMiddleware, (req, res) => {
  const equipments = query("SELECT * FROM equipments WHERE status = 'active' ORDER BY name");
  res.json({ equipments });
});

// 创建点检记录
router.post('/', authMiddleware, upload.array('photos', 5), (req, res) => {
  const { equipment_id, equipment_name, location, items, abnormal_description, abnormal_level } = req.body;

  if (!equipment_id || !equipment_name) {
    return res.status(400).json({ error: '设备信息不能为空' });
  }

  const photos = req.files ? req.files.map(f => `/uploads/${f.filename}`) : [];
  const signature = req.body.signature || '';
  const status = abnormal_description ? 'abnormal' : 'completed';

  const result = run(
    `INSERT INTO inspections (
      equipment_id, equipment_name, location, inspector_id, inspector_name,
      items, photos, signature, abnormal_description, abnormal_level, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      equipment_id,
      equipment_name,
      location || '',
      req.user.id,
      req.user.name,
      items || '[]',
      JSON.stringify(photos),
      signature,
      abnormal_description || '',
      abnormal_level || '',
      status
    ]
  );

  res.json({
    id: result.lastInsertRowid,
    message: '点检记录创建成功',
    status
  });
});

// 获取点检列表
router.get('/', authMiddleware, (req, res) => {
  const { status, page = 1, limit = 20, keyword } = req.query;
  const offset = (page - 1) * limit;

  let where = '1=1';
  const params = [];

  if (status) {
    where += ` AND status = '${status}'`;
  }

  if (keyword) {
    where += ` AND (equipment_name LIKE '%${keyword}%' OR inspector_name LIKE '%${keyword}%')`;
  }

  if (req.user.role !== 'admin') {
    where += ` AND inspector_id = ${req.user.id}`;
  }

  const totalResult = query(`SELECT COUNT(*) as count FROM inspections WHERE ${where}`);
  const total = totalResult[0]?.count || 0;
  
  const inspections = query(
    `SELECT * FROM inspections WHERE ${where} ORDER BY created_at DESC LIMIT ${limit} OFFSET ${offset}`
  );

  res.json({
    inspections,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      pages: Math.ceil(total / limit)
    }
  });
});

// 获取点检详情
router.get('/:id', authMiddleware, (req, res) => {
  const inspections = query('SELECT * FROM inspections WHERE id = ?', [parseInt(req.params.id)]);
  const inspection = inspections[0];
  
  if (!inspection) {
    return res.status(404).json({ error: '记录不存在' });
  }

  if (req.user.role !== 'admin' && inspection.inspector_id !== req.user.id) {
    return res.status(403).json({ error: '无权查看' });
  }

  try {
    inspection.items = JSON.parse(inspection.items || '[]');
    inspection.photos = JSON.parse(inspection.photos || '[]');
  } catch (e) {
    inspection.items = [];
    inspection.photos = [];
  }
  
  res.json({ inspection });
});

// 提交审核
router.post('/:id/review', authMiddleware, reviewerMiddleware, (req, res) => {
  const { approved, comment } = req.body;
  const id = parseInt(req.params.id);
  
  const inspections = query('SELECT * FROM inspections WHERE id = ?', [id]);
  const inspection = inspections[0];
  
  if (!inspection) {
    return res.status(404).json({ error: '记录不存在' });
  }

  run(
    `UPDATE inspections 
     SET status = ?, reviewer_id = ?, reviewer_name = ?, review_comment = ?, reviewed_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [approved ? 'approved' : 'rejected', req.user.id, req.user.name, comment || '', id]
  );

  res.json({ message: `审核${approved ? '通过' : '驳回'}` });
});

// 导出 Excel
router.get('/export/excel', authMiddleware, async (req, res) => {
  const { status, startDate, endDate } = req.query;

  let where = '1=1';

  if (status) {
    where += ` AND status = '${status}'`;
  }

  if (startDate) {
    where += ` AND date(created_at) >= date('${startDate}')`;
  }

  if (endDate) {
    where += ` AND date(created_at) <= date('${endDate}')`;
  }

  if (req.user.role !== 'admin') {
    where += ` AND inspector_id = ${req.user.id}`;
  }

  const inspections = query(`SELECT * FROM inspections WHERE ${where} ORDER BY created_at DESC`);

  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet('点检记录');

  worksheet.columns = [
    { header: 'ID', key: 'id', width: 10 },
    { header: '设备编号', key: 'equipment_id', width: 15 },
    { header: '设备名称', key: 'equipment_name', width: 20 },
    { header: '位置', key: 'location', width: 20 },
    { header: '点检员', key: 'inspector_name', width: 15 },
    { header: '状态', key: 'status', width: 12 },
    { header: '异常描述', key: 'abnormal_description', width: 30 },
    { header: '异常等级', key: 'abnormal_level', width: 12 },
    { header: '点检时间', key: 'created_at', width: 20 },
    { header: '审核人', key: 'reviewer_name', width: 15 },
    { header: '审核意见', key: 'review_comment', width: 25 },
    { header: '审核时间', key: 'reviewed_at', width: 20 }
  ];

  const statusMap = { pending: '待审核', approved: '已通过', rejected: '已驳回', abnormal: '异常', completed: '已完成' };

  inspections.forEach(item => {
    worksheet.addRow({
      id: item.id,
      equipment_id: item.equipment_id,
      equipment_name: item.equipment_name,
      location: item.location,
      inspector_name: item.inspector_name,
      status: statusMap[item.status] || item.status,
      abnormal_description: item.abnormal_description || '-',
      abnormal_level: item.abnormal_level || '-',
      created_at: item.created_at,
      reviewer_name: item.reviewer_name || '-',
      review_comment: item.review_comment || '-',
      reviewed_at: item.reviewed_at || '-'
    });
  });

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename=点检记录_${new Date().toISOString().split('T')[0]}.xlsx`);

  await workbook.xlsx.write(res);
  res.end();
});

// 获取统计数据
router.get('/stats/overview', authMiddleware, (req, res) => {
  let where = '1=1';

  if (req.user.role !== 'admin') {
    where += ` AND inspector_id = ${req.user.id}`;
  }

  const totalResult = query(`SELECT COUNT(*) as count FROM inspections WHERE ${where}`);
  const pendingResult = query(`SELECT COUNT(*) as count FROM inspections WHERE ${where} AND status = 'pending'`);
  const approvedResult = query(`SELECT COUNT(*) as count FROM inspections WHERE ${where} AND status = 'approved'`);
  const abnormalResult = query(`SELECT COUNT(*) as count FROM inspections WHERE ${where} AND status = 'abnormal'`);
  const todayResult = query(`SELECT COUNT(*) as count FROM inspections WHERE ${where} AND date(created_at) = date('now')`);

  res.json({
    stats: {
      total: totalResult[0]?.count || 0,
      pending: pendingResult[0]?.count || 0,
      approved: approvedResult[0]?.count || 0,
      abnormal: abnormalResult[0]?.count || 0,
      today: todayResult[0]?.count || 0
    }
  });
});

module.exports = router;
