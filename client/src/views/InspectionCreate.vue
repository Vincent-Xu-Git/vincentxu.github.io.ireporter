<template>
  <div class="inspection-create">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>新建点检记录</span>
          <el-button @click="$router.back()">返回</el-button>
        </div>
      </template>

      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="设备选择" prop="equipment_id">
              <el-select v-model="form.equipment_id" placeholder="请选择设备" style="width: 100%" @change="onEquipmentChange">
                <el-option
                  v-for="eq in equipments"
                  :key="eq.id"
                  :label="`${eq.name} (${eq.equipment_id})`"
                  :value="eq.equipment_id"
                />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="设备位置">
              <el-input v-model="form.location" disabled />
            </el-form-item>
          </el-col>
        </el-row>

        <el-form-item label="点检项目">
          <el-checkbox-group v-model="form.items">
            <el-row :gutter="20">
              <el-col :span="8" v-for="item in checkItems" :key="item">
                <el-checkbox :label="item" />
              </el-col>
            </el-row>
          </el-checkbox-group>
        </el-form-item>

        <el-form-item label="现场拍照">
          <el-upload
            ref="uploadRef"
            list-type="picture-card"
            :auto-upload="false"
            :on-change="handleFileChange"
            :on-remove="handleRemove"
            :limit="5"
          >
            <el-icon><Plus /></el-icon>
          </el-upload>
          <div class="upload-tip">最多上传 5 张照片，支持 jpg/png 格式（本地存储）</div>
        </el-form-item>

        <el-form-item label="异常上报">
          <el-radio-group v-model="form.hasAbnormal">
            <el-radio :label="false">正常</el-radio>
            <el-radio :label="true">有异常</el-radio>
          </el-radio-group>
        </el-form-item>

        <template v-if="form.hasAbnormal">
          <el-form-item label="异常描述" prop="abnormal_description">
            <el-input
              v-model="form.abnormal_description"
              type="textarea"
              :rows="3"
              placeholder="请详细描述异常情况"
            />
          </el-form-item>
          <el-form-item label="异常等级" prop="abnormal_level">
            <el-select v-model="form.abnormal_level" placeholder="请选择等级" style="width: 200px">
              <el-option label="低" value="低" />
              <el-option label="中" value="中" />
              <el-option label="高" value="高" />
            </el-select>
          </el-form-item>
        </template>

        <el-form-item label="电子签名">
          <div class="signature-pad">
            <canvas ref="signatureCanvas" width="400" height="150"></canvas>
          </div>
          <div class="signature-actions">
            <el-button size="small" @click="clearSignature">清除签名</el-button>
            <span class="tip">请在上方空白区域签名</span>
          </div>
        </el-form-item>

        <el-form-item>
          <el-button type="primary" :loading="submitting" @click="handleSubmit">提交点检记录</el-button>
          <el-button @click="$router.back()">取消</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { inspectionApi } from '../api'
import { ElMessage } from 'element-plus'

const router = useRouter()
const formRef = ref()
const uploadRef = ref()
const signatureCanvas = ref()
const submitting = ref(false)

const form = reactive({
  equipment_id: '',
  equipment_name: '',
  location: '',
  items: [],
  photos: [],
  hasAbnormal: false,
  abnormal_description: '',
  abnormal_level: '',
  signature: ''
})

const rules = {
  equipment_id: [{ required: true, message: '请选择设备', trigger: 'change' }],
  abnormal_description: [{ required: true, message: '请填写异常描述', trigger: 'blur' }],
  abnormal_level: [{ required: true, message: '请选择异常等级', trigger: 'change' }]
}

const equipments = ref([])
const checkItems = ['外观检查', '运行状态', '润滑情况', '紧固件检查', '电气系统', '安全防护', '清洁度', '其他']

let ctx = null
let isDrawing = false

onMounted(async () => {
  try {
    const res = await inspectionApi.getEquipments()
    equipments.value = res.equipments
  } catch (err) {
    console.error(err)
  }
  initSignature()
})

const onEquipmentChange = (id) => {
  const eq = equipments.value.find(e => e.equipment_id === id)
  if (eq) {
    form.equipment_name = eq.name
    form.location = eq.location
  }
}

const initSignature = () => {
  nextTick(() => {
    const canvas = signatureCanvas.value
    if (!canvas) return
    ctx = canvas.getContext('2d')
    ctx.strokeStyle = '#000'
    ctx.lineWidth = 2
    ctx.lineCap = 'round'

    canvas.addEventListener('mousedown', startDrawing)
    canvas.addEventListener('mousemove', draw)
    canvas.addEventListener('mouseup', stopDrawing)
    canvas.addEventListener('mouseout', stopDrawing)

    // 触摸支持
    canvas.addEventListener('touchstart', (e) => {
      e.preventDefault()
      const touch = e.touches[0]
      const mouseEvent = new MouseEvent('mousedown', {
        clientX: touch.clientX,
        clientY: touch.clientY
      })
      canvas.dispatchEvent(mouseEvent)
    })
    canvas.addEventListener('touchmove', (e) => {
      e.preventDefault()
      const touch = e.touches[0]
      const mouseEvent = new MouseEvent('mousemove', {
        clientX: touch.clientX,
        clientY: touch.clientY
      })
      canvas.dispatchEvent(mouseEvent)
    })
    canvas.addEventListener('touchend', () => {
      const mouseEvent = new MouseEvent('mouseup', {})
      canvas.dispatchEvent(mouseEvent)
    })
  })
}

const getPos = (e) => {
  const canvas = signatureCanvas.value
  const rect = canvas.getBoundingClientRect()
  return {
    x: e.clientX - rect.left,
    y: e.clientY - rect.top
  }
}

const startDrawing = (e) => {
  isDrawing = true
  const pos = getPos(e)
  ctx.beginPath()
  ctx.moveTo(pos.x, pos.y)
}

const draw = (e) => {
  if (!isDrawing) return
  const pos = getPos(e)
  ctx.lineTo(pos.x, pos.y)
  ctx.stroke()
}

const stopDrawing = () => {
  isDrawing = false
  // 保存签名为 Base64
  form.signature = signatureCanvas.value.toDataURL('image/png')
}

const clearSignature = () => {
  ctx.clearRect(0, 0, 400, 150)
  form.signature = ''
}

const handleFileChange = async (file, files) => {
  // 将图片转换为 Base64 存储
  const base64Photos = await Promise.all(
    files.map(f => {
      return new Promise((resolve) => {
        const reader = new FileReader()
        reader.onload = (e) => resolve(e.target.result)
        reader.readAsDataURL(f.raw)
      })
    })
  )
  form.photos = base64Photos
}

const handleRemove = async (file, files) => {
  const base64Photos = await Promise.all(
    files.map(f => {
      return new Promise((resolve) => {
        const reader = new FileReader()
        reader.onload = (e) => resolve(e.target.result)
        reader.readAsDataURL(f.raw)
      })
    })
  )
  form.photos = base64Photos
}

const handleSubmit = async () => {
  try {
    await formRef.value.validate()

    if (!form.equipment_id) {
      ElMessage.warning('请选择设备')
      return
    }

    if (form.items.length === 0) {
      ElMessage.warning('请至少选择一个点检项目')
      return
    }

    if (!form.signature) {
      ElMessage.warning('请签名')
      return
    }

    submitting.value = true

    const userData = JSON.parse(localStorage.getItem('userInfo') || 'null')

    const inspectionData = {
      equipment_id: form.equipment_id,
      equipment_name: form.equipment_name,
      location: form.location,
      items: JSON.stringify(form.items),
      photos: JSON.stringify(form.photos),
      signature: form.signature,
      inspector_id: userData?.id,
      inspector_name: userData?.name || 'Unknown',
      abnormal_description: form.hasAbnormal ? form.abnormal_description : '',
      abnormal_level: form.hasAbnormal ? form.abnormal_level : ''
    }

    await inspectionApi.createInspection(inspectionData)
    ElMessage.success('点检记录提交成功')
    router.push('/inspection')
  } catch (err) {
    console.error(err)
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.upload-tip {
  font-size: 12px;
  color: #909399;
  margin-top: 5px;
}

.signature-pad {
  border: 2px dashed #dcdfe6;
  border-radius: 5px;
  display: inline-block;
  background: #fff;
}

.signature-pad canvas {
  cursor: crosshair;
}

.signature-actions {
  margin-top: 10px;
  display: flex;
  align-items: center;
  gap: 15px;
}

.signature-actions .tip {
  font-size: 12px;
  color: #909399;
}
</style>
