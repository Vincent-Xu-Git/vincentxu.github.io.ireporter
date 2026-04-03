# 工厂点检上报系统 (Factory Inspection System)

仿照 i-reporter 创建的完整工厂点检上报系统，基于 Vue3 + Node.js + SQLite。

## 系统功能

- **用户登录**: JWT 认证，支持三种角色（管理员/检验员/审核员）
- **点检表单**: 设备选择、点检项目勾选、现场拍照上传
- **拍照上传**: 支持最多 5 张照片，jpg/png 格式
- **电子签名**: Canvas 手写签名，支持触摸设备
- **异常上报**: 异常描述、等级选择（低/中/高）
- **审核流程**: 待审核/通过/驳回，支持审核意见
- **数据列表**: 分页查询、状态筛选、关键词搜索
- **导出 Excel**: 支持按日期范围、状态导出

## 技术栈

| 后端 | 前端 |
|------|------|
| Node.js + Express | Vue 3 + Vite |
| SQLite (sql.js) | Element Plus UI |
| JWT 认证 | Pinia 状态管理 |
| Multer 文件上传 | Vue Router |
| ExcelJS 导出 | Axios |

## 访问地址

- 前端：http://localhost:5175
- 后端 API: http://localhost:3001/api

## 默认账户

| 角色 | 用户名 | 密码 | 权限 |
|------|--------|------|------|
| 管理员 | admin | admin123 | 全部权限 |
| 检验员 | user001 | user123 | 创建点检、查看自己的记录 |
| 审核员 | reviewer01 | review123 | 审核点检记录 |

## 项目结构

```
factory-inspection-system/
├── server/
│   ├── index.js              # Express 服务器入口
│   ├── database.js           # SQLite 数据库初始化
│   ├── middleware/auth.js    # JWT 认证中间件
│   └── routes/
│       ├── auth.js           # 登录认证路由
│       └── inspection.js     # 点检业务路由
├── client/
│   ├── src/
│   │   ├── api/index.js      # API 封装
│   │   ├── stores/user.js    # Pinia 用户状态
│   │   ├── router/index.js   # 路由配置
│   │   ├── layouts/MainLayout.vue
│   │   └── views/
│   │       ├── Login.vue             # 登录页
│   │       ├── Dashboard.vue         # 仪表盘
│   │       ├── InspectionCreate.vue  # 创建点检
│   │       ├── InspectionList.vue    # 点检列表
│   │       ├── InspectionDetail.vue  # 点检详情
│   │       ├── ReviewList.vue        # 审核列表
│   │       └── UserManage.vue        # 用户管理
├── data/inspection.db        # SQLite 数据库
├── uploads/                  # 上传文件目录
└── package.json
```
