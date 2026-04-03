<template>
  <div class="review-list">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>审核管理</span>
          <el-badge :value="stats.pending" :hidden="stats.pending === 0" type="danger">
            <span>待审核</span>
          </el-badge>
        </div>
      </template>

      <el-tabs v-model="activeTab" @tab-change="loadList">
        <el-tab-pane label="待审核" name="pending" />
        <el-tab-pane label="已通过" name="approved" />
        <el-tab-pane label="已驳回" name="rejected" />
        <el-tab-pane label="全部" name="" />
      </el-tabs>

      <el-table :data="list" stripe v-loading="loading" style="margin-top: 15px">
        <el-table-column prop="id" label="ID" width="60" />
        <el-table-column prop="equipment_id" label="设备编号" width="100" />
        <el-table-column prop="equipment_name" label="设备名称" width="180" />
        <el-table-column prop="inspector_name" label="点检员" width="100" />
        <el-table-column label="异常" width="80">
          <template #default="{ row }">
            <el-tag v-if="row.abnormal_description" type="danger" size="small">有异常</el-tag>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column label="点检时间" width="160">
          <template #default="{ row }">
            {{ formatDate(row.created_at) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" fixed="right" width="180">
          <template #default="{ row }">
            <el-button text type="primary" @click="viewDetail(row)">详情</el-button>
            <el-button
              v-if="row.status === 'pending'"
              text
              type="success"
              @click="quickReview(row, true)"
            >
              通过
            </el-button>
            <el-button
              v-if="row.status === 'pending'"
              text
              type="danger"
              @click="quickReview(row, false)"
            >
              驳回
            </el-button>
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

    <!-- 快速审核对话框 -->
    <el-dialog v-model="showReviewDialog" title="审核确认" width="400px">
      <p>确定要{{ reviewAction ? '通过' : '驳回' }}这条点检记录吗？</p>
      <el-input
        v-model="reviewComment"
        type="textarea"
        :rows="3"
        placeholder="请填写审核意见（可选）"
        style="margin-top: 15px"
      />
      <template #footer>
        <el-button @click="showReviewDialog = false">取消</el-button>
        <el-button :type="reviewAction ? 'success' : 'danger'" :loading="reviewing" @click="confirmReview">
          确认
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { inspectionApi } from '../api'
import { ElMessage, ElMessageBox } from 'element-plus'
import dayjs from 'dayjs'

const router = useRouter()
const loading = ref(false)
const reviewing = ref(false)
const list = ref([])
const stats = ref({ pending: 0 })
const pagination = reactive({ page: 1, limit: 20, total: 0 })
const activeTab = ref('pending')

const showReviewDialog = ref(false)
const currentReviewId = ref(null)
const reviewAction = ref(true)
const reviewComment = ref('')

const loadList = async () => {
  loading.value = true
  try {
    const res = await inspectionApi.getList({
      status: activeTab.value
    })
    // 本地分页
    const start = (pagination.page - 1) * pagination.limit
    const end = start + pagination.limit
    list.value = res.slice(start, end)
    pagination.total = res.length

    if (activeTab.value === 'pending') {
      stats.value.pending = res.filter(i => i.status === 'pending').length
    }
  } catch (err) {
    console.error(err)
  } finally {
    loading.value = false
  }
}

const viewDetail = (row) => {
  router.push(`/inspection/${row.id}`)
}

const quickReview = (row, approved) => {
  currentReviewId.value = row.id
  reviewAction.value = approved
  reviewComment.value = ''
  showReviewDialog.value = true
}

const confirmReview = async () => {
  reviewing.value = true
  try {
    const userData = JSON.parse(localStorage.getItem('userInfo') || 'null')
    await inspectionApi.submitReview(currentReviewId.value, {
      approved: reviewAction.value,
      review_comment: reviewComment.value,
      reviewer_id: userData?.id,
      reviewer_name: userData?.name || 'Unknown'
    })
    ElMessage.success('审核完成')
    showReviewDialog.value = false
    loadList()
  } catch (err) {
    console.error(err)
  } finally {
    reviewing.value = false
  }
}

const formatDate = (date) => dayjs(date).format('YYYY-MM-DD HH:mm')

onMounted(() => loadList())
</script>

<style scoped>
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
</style>
