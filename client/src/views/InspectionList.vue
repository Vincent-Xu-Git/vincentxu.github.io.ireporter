<template>
  <div class="inspection-list">
    <el-card>
      <div class="filter-bar">
        <el-input
          v-model="filters.keyword"
          placeholder="搜索设备名称/点检员"
          style="width: 250px"
          clearable
          @clear="loadList"
        >
          <template #prefix><el-icon><Search /></el-icon></template>
        </el-input>
        <el-select v-model="filters.status" placeholder="状态" clearable style="width: 120px" @change="loadList">
          <el-option label="待审核" value="pending" />
          <el-option label="已通过" value="approved" />
          <el-option label="已驳回" value="rejected" />
          <el-option label="异常" value="abnormal" />
          <el-option label="已完成" value="completed" />
        </el-select>
        <el-button type="primary" @click="loadList">查询</el-button>
        <el-button @click="handleExport">导出 Excel</el-button>
        <el-button type="success" @click="$router.push('/inspection/create')">
          <el-icon><Plus /></el-icon>
          新建点检
        </el-button>
      </div>

      <el-table :data="list" stripe v-loading="loading" style="margin-top: 15px">
        <el-table-column prop="id" label="ID" width="60" />
        <el-table-column prop="equipment_id" label="设备编号" width="100" />
        <el-table-column prop="equipment_name" label="设备名称" width="180" />
        <el-table-column prop="location" label="位置" width="120" />
        <el-table-column prop="inspector_name" label="点检员" width="100" />
        <el-table-column label="状态" width="80">
          <template #default="{ row }">
            <el-tag :type="getStatusType(row.status)" size="small">
              {{ getStatusText(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="异常等级" width="80">
          <template #default="{ row }">
            <el-tag v-if="row.abnormal_level" :type="getLevelType(row.abnormal_level)" size="small">
              {{ row.abnormal_level }}
            </el-tag>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column label="点检时间" width="160">
          <template #default="{ row }">
            {{ formatDate(row.created_at) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" fixed="right" width="120">
          <template #default="{ row }">
            <el-button text type="primary" @click="viewDetail(row)">详情</el-button>
          </template>
        </el-table-column>
      </el-table>

      <el-pagination
        v-model:current-page="pagination.page"
        v-model:page-size="pagination.limit"
        :total="pagination.total"
        :page-sizes="[10, 20, 50, 100]"
        layout="total, sizes, prev, pager, next"
        @current-change="loadList"
        @size-change="loadList"
        style="margin-top: 20px; justify-content: flex-end"
      />
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { inspectionApi } from '../api'
import { ElMessage } from 'element-plus'
import dayjs from 'dayjs'

const router = useRouter()
const loading = ref(false)
const list = ref([])
const pagination = reactive({ page: 1, limit: 20, total: 0 })
const filters = reactive({ keyword: '', status: '' })

const loadList = async () => {
  loading.value = true
  try {
    const res = await inspectionApi.getList({
      keyword: filters.keyword,
      status: filters.status
    })
    // 本地分页
    const start = (pagination.page - 1) * pagination.limit
    const end = start + pagination.limit
    list.value = res.slice(start, end)
    pagination.total = res.length
  } catch (err) {
    console.error(err)
  } finally {
    loading.value = false
  }
}

const handleExport = async () => {
  try {
    const res = await inspectionApi.exportExcel({ status: filters.status })
    if (res.type === 'local') {
      // 本地导出为 CSV
      const inspections = res.data
      const headers = ['ID', '设备编号', '设备名称', '位置', '点检员', '状态', '异常等级', '点检时间']
      const rows = inspections.map(i => [
        i.id,
        i.equipment_id,
        i.equipment_name,
        i.location,
        i.inspector_name,
        i.status,
        i.abnormal_level || '-',
        i.createdAt
      ])
      const csv = [headers, ...rows].map(row => row.join(',')).join('\n')
      const blob = new Blob(['\ufeff' + csv], { type: 'text/csv' })
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `点检记录_${dayjs().format('YYYYMMDD')}.csv`
      a.click()
      window.URL.revokeObjectURL(url)
      ElMessage.success('导出成功')
    }
  } catch (err) {
    console.error(err)
  }
}

const viewDetail = (row) => {
  router.push(`/inspection/${row.id}`)
}

const getStatusType = (status) => {
  const map = { pending: 'warning', approved: 'success', rejected: 'danger', abnormal: 'danger', completed: 'success' }
  return map[status] || 'info'
}

const getStatusText = (status) => {
  const map = { pending: '待审核', approved: '已通过', rejected: '已驳回', abnormal: '异常', completed: '已完成' }
  return map[status] || status
}

const getLevelType = (level) => {
  const map = { '低': 'info', '中': 'warning', '高': 'danger' }
  return map[level] || 'info'
}

const formatDate = (date) => dayjs(date).format('YYYY-MM-DD HH:mm')

onMounted(() => loadList())
</script>

<style scoped>
.filter-bar {
  display: flex;
  gap: 10px;
  align-items: center;
}
</style>
