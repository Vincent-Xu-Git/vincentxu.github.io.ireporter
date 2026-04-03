<template>
  <div class="dashboard">
    <el-row :gutter="20">
      <el-col :span="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-icon total">
              <el-icon><Document /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ stats.total }}</div>
              <div class="stat-label">总记录数</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-icon today">
              <el-icon><Calendar /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ stats.today }}</div>
              <div class="stat-label">今日点检</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-icon pending">
              <el-icon><Clock /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ stats.pending }}</div>
              <div class="stat-label">待审核</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-icon abnormal">
              <el-icon><Warning /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ stats.abnormal }}</div>
              <div class="stat-label">异常记录</div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" style="margin-top: 20px;">
      <el-col :span="12">
        <el-card>
          <template #header>
            <div class="card-header">
              <span>快捷操作</span>
            </div>
          </template>
          <div class="quick-actions">
            <el-button type="primary" size="large" @click="$router.push('/inspection/create')">
              <el-icon><DocumentAdd /></el-icon>
              新建点检
            </el-button>
            <el-button size="large" @click="$router.push('/inspection')">
              <el-icon><Document /></el-icon>
              查看记录
            </el-button>
            <el-button v-if="userStore.isAdmin" size="large" @click="$router.push('/review')">
              <el-icon><Checked /></el-icon>
              审核管理
            </el-button>
          </div>
        </el-card>
      </el-col>
      <el-col :span="12">
        <el-card>
          <template #header>
            <div class="card-header">
              <span>最近点检</span>
              <el-button text type="primary" @click="$router.push('/inspection')">查看更多</el-button>
            </div>
          </template>
          <el-table :data="recentList" stripe>
            <el-table-column prop="equipment_name" label="设备名称" />
            <el-table-column prop="inspector_name" label="点检员" width="100" />
            <el-table-column label="状态" width="80">
              <template #default="{ row }">
                <el-tag :type="getStatusType(row.status)" size="small">
                  {{ getStatusText(row.status) }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="时间" width="160">
              <template #default="{ row }">
                {{ formatDate(row.created_at) }}
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useUserStore } from '../stores/user'
import { inspectionApi } from '../api'
import dayjs from 'dayjs'

const userStore = useUserStore()
const stats = ref({ total: 0, today: 0, pending: 0, approved: 0, abnormal: 0 })
const recentList = ref([])

const loadStats = async () => {
  try {
    const res = await inspectionApi.getStats()
    const today = new Date().toISOString().split('T')[0]
    stats.value = {
      total: res.total || 0,
      today: (res.all || []).filter(i => i.createdAt?.startsWith(today)).length,
      pending: res.pending || 0,
      approved: res.approved || 0,
      abnormal: (res.all || []).filter(i => i.abnormal_description).length
    }
  } catch (err) {
    console.error(err)
  }
}

const loadRecent = async () => {
  try {
    const res = await inspectionApi.getList({})
    recentList.value = res.slice(0, 5)
  } catch (err) {
    console.error(err)
  }
}

const getStatusType = (status) => {
  const map = { pending: 'warning', approved: 'success', rejected: 'danger', abnormal: 'danger', completed: 'success' }
  return map[status] || 'info'
}

const getStatusText = (status) => {
  const map = { pending: '待审核', approved: '已通过', rejected: '已驳回', abnormal: '异常', completed: '已完成' }
  return map[status] || status
}

const formatDate = (date) => dayjs(date).format('MM-DD HH:mm')

onMounted(() => {
  loadStats()
  loadRecent()
})
</script>

<style scoped>
.stat-card {
  cursor: pointer;
  transition: transform 0.2s;
}

.stat-card:hover {
  transform: translateY(-5px);
}

.stat-content {
  display: flex;
  align-items: center;
  gap: 15px;
}

.stat-icon {
  width: 60px;
  height: 60px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28px;
  color: #fff;
}

.stat-icon.total { background: linear-gradient(135deg, #667eea, #764ba2); }
.stat-icon.today { background: linear-gradient(135deg, #f093fb, #f5576c); }
.stat-icon.pending { background: linear-gradient(135deg, #4facfe, #00f2fe); }
.stat-icon.abnormal { background: linear-gradient(135deg, #fa709a, #fee140); }

.stat-info {
  flex: 1;
}

.stat-value {
  font-size: 32px;
  font-weight: bold;
  color: #303133;
}

.stat-label {
  font-size: 14px;
  color: #909399;
  margin-top: 5px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.quick-actions {
  display: flex;
  gap: 15px;
  flex-wrap: wrap;
}

.quick-actions .el-button {
  flex: 1;
  min-width: 120px;
}
</style>
