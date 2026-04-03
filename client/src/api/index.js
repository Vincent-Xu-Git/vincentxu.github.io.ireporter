import axios from 'axios'
import { ElMessage } from 'element-plus'
import { useUserStore } from '../stores/user'

const api = axios.create({
  baseURL: '/api',
  timeout: 30000
})

// 请求拦截器
api.interceptors.request.use(
  config => {
    const userStore = useUserStore()
    if (userStore.token) {
      config.headers.Authorization = `Bearer ${userStore.token}`
    }
    return config
  },
  error => Promise.reject(error)
)

// 响应拦截器
api.interceptors.response.use(
  response => response.data,
  error => {
    if (error.response?.status === 401) {
      const userStore = useUserStore()
      userStore.logout()
      ElMessage.error('登录已过期，请重新登录')
      window.location.href = '/login'
    } else {
      ElMessage.error(error.response?.data?.error || '请求失败')
    }
    return Promise.reject(error)
  }
)

// API 方法
export const authApi = {
  login: (data) => api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
  getUsers: () => api.get('/auth/users'),
  createUser: (data) => api.post('/auth/users', data)
}

export const inspectionApi = {
  getEquipments: () => api.get('/inspection/equipments'),
  createInspection: (data) => api.post('/inspection', data, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  getList: (params) => api.get('/inspection', { params }),
  getDetail: (id) => api.get(`/inspection/${id}`),
  submitReview: (id, data) => api.post(`/inspection/${id}/review`, data),
  exportExcel: (params) => api.get('/inspection/export/excel', {
    params,
    responseType: 'blob'
  }),
  getStats: () => api.get('/inspection/stats/overview')
}

export default api
