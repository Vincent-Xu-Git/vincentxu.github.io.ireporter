import { ElMessage } from 'element-plus'
import { userAPI, equipmentAPI, inspectionAPI } from './localDB'

// API 方法 - 本地存储版本
export const authApi = {
  login: async (data) => {
    try {
      return await userAPI.login(data)
    } catch (error) {
      throw new Error(error.message || '登录失败')
    }
  },
  logout: async () => {
    return await userAPI.logout()
  },
  getMe: async () => {
    return await userAPI.getCurrentUser()
  },
  getUsers: async () => {
    return await userAPI.getUsers()
  },
  createUser: async (data) => {
    try {
      return await userAPI.createUser(data)
    } catch (error) {
      throw new Error(error.message || '创建用户失败')
    }
  },
  deleteUser: async (id) => {
    return await userAPI.deleteUser(id)
  }
}

export const inspectionApi = {
  getEquipments: async () => {
    return await equipmentAPI.getAll()
  },
  createInspection: async (data) => {
    try {
      return await inspectionAPI.create(data)
    } catch (error) {
      throw new Error(error.message || '创建点检记录失败')
    }
  },
  getList: async (params) => {
    return await inspectionAPI.getList(params)
  },
  getDetail: async (id) => {
    return await inspectionAPI.getDetail(id)
  },
  submitReview: async (id, data) => {
    try {
      return await inspectionAPI.submitReview(id, data)
    } catch (error) {
      throw new Error(error.message || '提交审核失败')
    }
  },
  delete: async (id) => {
    return await inspectionAPI.delete(id)
  },
  getStats: async () => {
    return await inspectionAPI.getStats()
  },
  // 导出 Excel - 本地版本
  exportExcel: async (params) => {
    // 在浏览器端生成 Excel
    const inspections = await inspectionAPI.getList(params)
    return { data: inspections, type: 'local' }
  }
}

export default { authApi, inspectionApi }
