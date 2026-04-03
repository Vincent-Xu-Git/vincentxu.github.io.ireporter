<template>
  <div class="inspection-detail">
    <el-card v-loading="loading">
      <template #header>
        <div class="card-header">
          <span>点检记录详情</span>
          <div>
            <el-button @click="$router.back()">返回</el-button>
            <el-button v-if="canReview && detail?.status === 'pending'" type="primary" @click="showReviewDialog = true">
              审核
            </el-button>
          </div>
        </div>
      </template>

      <el-descriptions :column="2" border>
        <el-descriptions-item label="记录 ID">{{ detail?.id }}</el-descriptions-item>
        <el-descriptions-item label="状态">
          <el-tag :type="getStatusType(detail?.status)">{{ getStatusText(detail?.status) }}</el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="设备编号">{{ detail?.equipment_id }}</el-descriptions-item>
        <el-descriptions-item label="设备名称">{{ detail?.equipment_name }}</el-descriptions-item>
        <el-descriptions-item label="位置">{{ detail?.location }}</el-descriptions-item>
        <el-descriptions-item label="点检员">{{ detail?.inspector_name }}</el-descriptions-item>
        <el-descriptions-item label="点检时间">{{ formatDate(detail?.created_at) }}</el-descriptions-item>
        <el-descriptions-item label="异常等级" v-if="detail?.abnormal_level">
          <el-tag :type="getLevelType(detail?.abnormal_level)">{{ detail?.abnormal_level }}</el-tag>
        </el-descriptions-item>
      </el-descriptions>

      <el-divider>点检项目</el-divider>
      <el-checkbox-group v-model="checkedItems" disabled>
        <el-row :gutter="20">
          <el-col :span="8" v-for="item in (detail?.items || [])" :key="item">
            <el-checkbox :label="item" />
          </el-col>
        </el-row>
      </el-checkbox-group>

      <el-divider v-if="detail?.photos?.length">现场照片</el-divider>
      <div v-if="detail?.photos?.length" class="photo-gallery">
        <el-image
          v-for="(photo, idx) in detail.photos"
          :key="idx"
          :src="photo"
          :preview-src-list="detail.photos"
          :initial-index="idx"
          fit="cover"
          style="width: 150px; height: 150px; margin: 5px"
        />
      </div>

      <el-divider v-if="detail?.abnormal_description">异常描述</el-divider>
      <el-alert
        v-if="detail?.abnormal_description"
        :title="detail.abnormal_description"
        :type="detail.abnormal_level === '高' ? 'error' : detail.abnormal_level === '中' ? 'warning' : 'info'"
        :closable="false"
        show-icon
      />

      <el-divider v-if="detail?.reviewer_name">审核信息</el-divider>
      <el-descriptions v-if="detail?.reviewer_name" :column="2" border>
        <el-descriptions-item label="审核人">{{ detail.reviewer_name }}</el-descriptions-item>
        <el-descriptions-item label="审核时间">{{ formatDate(detail?.reviewed_at) }}</el-descriptions-item>
        <el-descriptions-item label="审核意见" :span="2">{{ detail?.review_comment || '-' }}</el-descriptions-item>
      </el-descriptions>
    </el-card>

    <!-- 审核对话框 -->
    <el-dialog v-model="showReviewDialog" title="审核点检记录" width="400px">
      <el-form :model="reviewForm" label-width="80px">
        <el-form-item label="审核结果">
          <el-radio-group v-model="reviewForm.approved">
            <el-radio :label="true">通过</el-radio>
            <el-radio :label="false">驳回</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="审核意见">
          <el-input v-model="reviewForm.comment" type="textarea" :rows="3" placeholder="请填写审核意见" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showReviewDialog = false">取消</el-button>
        <el-button type="primary" :loading="reviewing" @click="submitReview">提交</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '../stores/user'
import { inspectionApi } from '../api'
import { ElMessage } from 'element-plus'
import dayjs from 'dayjs'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const loading = ref(false)
const reviewing = ref(false)
const detail = ref(null)
const checkedItems = ref([])
const showReviewDialog = ref(false)

const reviewForm = ref({
  approved: true,
  comment: ''
})

const canReview = computed(() => {
  return ['admin', 'reviewer'].includes(userStore.userInfo?.role)
})

const loadDetail = async () => {
  loading.value = true
  try {
    const res = await inspectionApi.getDetail(route.params.id)
    detail.value = res
    // 解析 JSON 字符串
    if (typeof detail.value.items === 'string') {
      detail.value.items = JSON.parse(detail.value.items)
    }
    if (typeof detail.value.photos === 'string') {
      detail.value.photos = JSON.parse(detail.value.photos)
    }
    checkedItems.value = detail.value.items || []
  } catch (err) {
    console.error(err)
  } finally {
    loading.value = false
  }
}

const submitReview = async () => {
  reviewing.value = true
  try {
    const userData = JSON.parse(localStorage.getItem('userInfo') || 'null')
    await inspectionApi.submitReview(route.params.id, {
      approved: reviewForm.value.approved,
      review_comment: reviewForm.value.comment,
      reviewer_id: userData?.id,
      reviewer_name: userData?.name || 'Unknown'
    })
    ElMessage.success('审核完成')
    showReviewDialog.value = false
    loadDetail()
  } catch (err) {
    console.error(err)
  } finally {
    reviewing.value = false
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

const getLevelType = (level) => {
  const map = { '低': 'info', '中': 'warning', '高': 'danger' }
  return map[level] || 'info'
}

const formatDate = (date) => dayjs(date).format('YYYY-MM-DD HH:mm')

onMounted(() => loadDetail())
</script>

<style scoped>
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.photo-gallery {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
</style>
