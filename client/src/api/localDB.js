// 本地存储数据库 - 用于 GitHub Pages 部署
// 使用 localStorage 存储所有数据

const STORAGE_KEYS = {
  USERS: 'inspection_users',
  INSPECTIONS: 'inspection_records',
  EQUIPMENTS: 'inspection_equipments',
  CURRENT_USER: 'inspection_current_user'
}

// 默认用户数据
const DEFAULT_USERS = [
  { id: 1, username: 'admin', password: 'admin123', name: '系统管理员', role: 'admin', department: 'IT 部', createdAt: new Date().toISOString() },
  { id: 2, username: 'user001', password: 'user123', name: '张三', role: 'inspector', department: '生产一部', createdAt: new Date().toISOString() },
  { id: 3, username: 'reviewer01', password: 'review123', name: '李四', role: 'reviewer', department: '质检部', createdAt: new Date().toISOString() }
]

// 默认设备数据
const DEFAULT_EQUIPMENTS = [
  { id: 1, equipmentId: 'EQ001', name: '数控机床 A', location: '车间 1F-A 区', type: '加工设备', status: 'active', createdAt: new Date().toISOString() },
  { id: 2, equipmentId: 'EQ002', name: '注塑机 B', location: '车间 1F-B 区', type: '成型设备', status: 'active', createdAt: new Date().toISOString() },
  { id: 3, equipmentId: 'EQ003', name: '冲压机 C', location: '车间 2F-A 区', type: '冲压设备', status: 'active', createdAt: new Date().toISOString() },
  { id: 4, equipmentId: 'EQ004', name: '焊接机器人 D', location: '车间 2F-B 区', type: '焊接设备', status: 'active', createdAt: new Date().toISOString() },
  { id: 5, equipmentId: 'EQ005', name: '装配线 E', location: '车间 3F', type: '装配设备', status: 'active', createdAt: new Date().toISOString() }
]

// 工具函数
function getData(key) {
  try {
    const data = localStorage.getItem(key)
    return data ? JSON.parse(data) : null
  } catch (e) {
    console.error('Error reading from localStorage:', e)
    return null
  }
}

function setData(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data))
    return true
  } catch (e) {
    console.error('Error writing to localStorage:', e)
    return false
  }
}

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2)
}

// 初始化数据库
export function initDB() {
  if (!getData(STORAGE_KEYS.USERS)) {
    setData(STORAGE_KEYS.USERS, DEFAULT_USERS)
  }
  if (!getData(STORAGE_KEYS.EQUIPMENTS)) {
    setData(STORAGE_KEYS.EQUIPMENTS, DEFAULT_EQUIPMENTS)
  }
  if (!getData(STORAGE_KEYS.INSPECTIONS)) {
    setData(STORAGE_KEYS.INSPECTIONS, [])
  }
  console.log('✅ 本地数据库初始化完成')
}

// 用户相关 API
export const userAPI = {
  login: async ({ username, password }) => {
    const users = getData(STORAGE_KEYS.USERS) || []
    const user = users.find(u => u.username === username && u.password === password)
    if (user) {
      const { password: _, ...userWithoutPassword } = user
      setData(STORAGE_KEYS.CURRENT_USER, userWithoutPassword)
      return { user: userWithoutPassword, token: 'local-' + generateId() }
    }
    throw new Error('用户名或密码错误')
  },

  logout: async () => {
    setData(STORAGE_KEYS.CURRENT_USER, null)
  },

  getCurrentUser: async () => {
    return getData(STORAGE_KEYS.CURRENT_USER)
  },

  getUsers: async () => {
    const users = getData(STORAGE_KEYS.USERS) || []
    return users.map(({ password: _, ...u }) => u)
  },

  createUser: async (userData) => {
    const users = getData(STORAGE_KEYS.USERS) || []
    const exists = users.find(u => u.username === userData.username)
    if (exists) {
      throw new Error('用户名已存在')
    }
    const newUser = {
      id: generateId(),
      ...userData,
      createdAt: new Date().toISOString()
    }
    users.push(newUser)
    setData(STORAGE_KEYS.USERS, users)
    return { id: newUser.id }
  },

  deleteUser: async (id) => {
    const users = getData(STORAGE_KEYS.USERS) || []
    const filtered = users.filter(u => u.id !== id)
    setData(STORAGE_KEYS.USERS, filtered)
  }
}

// 设备相关 API
export const equipmentAPI = {
  getAll: async () => {
    return getData(STORAGE_KEYS.EQUIPMENTS) || []
  },

  create: async (equipmentData) => {
    const equipments = getData(STORAGE_KEYS.EQUIPMENTS) || []
    const exists = equipments.find(e => e.equipmentId === equipmentData.equipmentId)
    if (exists) {
      throw new Error('设备编号已存在')
    }
    const newEquipment = {
      id: generateId(),
      ...equipmentData,
      status: 'active',
      createdAt: new Date().toISOString()
    }
    equipments.push(newEquipment)
    setData(STORAGE_KEYS.EQUIPMENTS, equipments)
    return { id: newEquipment.id }
  },

  update: async (id, equipmentData) => {
    const equipments = getData(STORAGE_KEYS.EQUIPMENTS) || []
    const index = equipments.findIndex(e => e.id === id)
    if (index === -1) {
      throw new Error('设备不存在')
    }
    equipments[index] = { ...equipments[index], ...equipmentData }
    setData(STORAGE_KEYS.EQUIPMENTS, equipments)
  },

  delete: async (id) => {
    const equipments = getData(STORAGE_KEYS.EQUIPMENTS) || []
    const filtered = equipments.filter(e => e.id !== id)
    setData(STORAGE_KEYS.EQUIPMENTS, filtered)
  }
}

// 点检记录相关 API
export const inspectionAPI = {
  create: async (inspectionData) => {
    const inspections = getData(STORAGE_KEYS.INSPECTIONS) || []
    const newInspection = {
      id: generateId(),
      ...inspectionData,
      status: 'pending',
      createdAt: new Date().toISOString()
    }
    inspections.unshift(newInspection)
    setData(STORAGE_KEYS.INSPECTIONS, inspections)
    return { id: newInspection.id }
  },

  getList: async (params = {}) => {
    let inspections = getData(STORAGE_KEYS.INSPECTIONS) || []

    // 筛选
    if (params.status) {
      inspections = inspections.filter(i => i.status === params.status)
    }
    if (params.inspectorId) {
      inspections = inspections.filter(i => i.inspectorId === params.inspectorId)
    }
    if (params.keyword) {
      const keyword = params.keyword.toLowerCase()
      inspections = inspections.filter(i =>
        i.equipmentName?.toLowerCase().includes(keyword) ||
        i.inspectorName?.toLowerCase().includes(keyword) ||
        i.equipmentId?.toLowerCase().includes(keyword)
      )
    }

    // 按日期筛选
    if (params.startDate) {
      const startDate = new Date(params.startDate)
      inspections = inspections.filter(i => new Date(i.createdAt) >= startDate)
    }
    if (params.endDate) {
      const endDate = new Date(params.endDate)
      inspections = inspections.filter(i => new Date(i.createdAt) <= endDate)
    }

    return inspections
  },

  getDetail: async (id) => {
    const inspections = getData(STORAGE_KEYS.INSPECTIONS) || []
    return inspections.find(i => i.id === id)
  },

  submitReview: async (id, reviewData) => {
    const inspections = getData(STORAGE_KEYS.INSPECTIONS) || []
    const index = inspections.findIndex(i => i.id === id)
    if (index === -1) {
      throw new Error('记录不存在')
    }
    inspections[index] = {
      ...inspections[index],
      ...reviewData,
      status: reviewData.approved ? 'approved' : 'rejected',
      reviewedAt: new Date().toISOString()
    }
    setData(STORAGE_KEYS.INSPECTIONS, inspections)
  },

  delete: async (id) => {
    const inspections = getData(STORAGE_KEYS.INSPECTIONS) || []
    const filtered = inspections.filter(i => i.id !== id)
    setData(STORAGE_KEYS.INSPECTIONS, filtered)
  },

  getStats: async () => {
    const inspections = getData(STORAGE_KEYS.INSPECTIONS) || []
    const total = inspections.length
    const pending = inspections.filter(i => i.status === 'pending').length
    const approved = inspections.filter(i => i.status === 'approved').length
    const rejected = inspections.filter(i => i.status === 'rejected').length
    return { total, pending, approved, rejected }
  }
}

export default { initDB, userAPI, equipmentAPI, inspectionAPI }
