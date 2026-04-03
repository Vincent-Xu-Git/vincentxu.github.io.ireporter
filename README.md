# 工厂点检上报系统 (Factory Inspection System)

仿照 i-reporter 创建的完整工厂点检上报系统，基于 Vue3 + localStorage。**无需后端服务器**，可直接部署到 GitHub Pages。

## 系统功能

- **用户登录**: 本地验证，支持三种角色（管理员/检验员/审核员）
- **点检表单**: 设备选择、点检项目勾选、现场拍照上传
- **拍照上传**: 最多 5 张照片，转换为 Base64 本地存储
- **电子签名**: Canvas 手写签名，支持触摸设备
- **异常上报**: 异常描述、等级选择（低/中/高）
- **审核流程**: 待审核/通过/驳回，支持审核意见
- **数据列表**: 分页查询、状态筛选、关键词搜索
- **导出 CSV**: 支持按日期范围、状态导出

## 技术栈

| 前端 | 存储 |
|------|------|
| Vue 3 + Vite | localStorage |
| Element Plus UI | Base64 图片存储 |
| Pinia 状态管理 | 纯前端架构 |
| Vue Router | 无需后端 |

## 访问地址

- **GitHub Pages**: https://vincent-xu-git.github.io/vincentxu.github.io.ireporter/
- **本地开发**: http://localhost:5173

## 默认账户

| 角色 | 用户名 | 密码 | 权限 |
|------|--------|------|------|
| 管理员 | admin | admin123 | 全部权限 |
| 检验员 | user001 | user123 | 创建点检、查看自己的记录 |
| 审核员 | reviewer01 | review123 | 审核点检记录 |

## 项目结构

```
factory-inspection-system/
├── client/
│   ├── src/
│   │   ├── api/
│   │   │   ├── index.js          # API 封装（本地存储版本）
│   │   │   └── localDB.js        # localStorage 数据库
│   │   ├── stores/user.js        # Pinia 用户状态
│   │   ├── router/index.js       # 路由配置
│   │   ├── layouts/MainLayout.vue
│   │   └── views/
│   │       ├── Login.vue             # 登录页
│   │       ├── Dashboard.vue         # 仪表盘
│   │       ├── InspectionCreate.vue  # 创建点检
│   │       ├── InspectionList.vue    # 点检列表
│   │       ├── InspectionDetail.vue  # 点检详情
│   │       ├── ReviewList.vue        # 审核列表
│   │       └── UserManage.vue        # 用户管理
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── .github/workflows/deploy.yml  # GitHub Actions 部署
└── package.json
```

## 开发指南

### 安装依赖

```bash
npm install
cd client && npm install
```

### 本地开发

```bash
npm run dev
```

### 构建生产版本

```bash
npm run build
```

### 部署到 GitHub Pages

```bash
npm run deploy
```

## 注意事项

- 所有数据存储在浏览器 localStorage，清除浏览器数据会丢失所有记录
- 图片以 Base64 格式存储，建议拍摄小尺寸图片以节省存储空间
- localStorage 容量有限（约 5-10MB），大量数据后可能需要清理

## 许可证

MIT
