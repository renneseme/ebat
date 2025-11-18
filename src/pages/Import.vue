<template>
  <div class="import-page">
    <div class="page-header">
      <h2>导入邮件</h2>
      <p>批量导入邮件数据并进行发送</p>
    </div>

    <el-card class="content-card">
      <template #header>
        <div class="card-header">
          <span>导入邮件</span>
          <div class="toolbar">
            <el-button @click="downloadTemplate">
              下载导入模板
            </el-button>
            <el-upload :auto-upload="false" :on-change="onFile" accept=".xlsx,.xls">
              <el-button type="primary">选择 Excel 文件</el-button>
            </el-upload>
          </div>
        </div>
      </template>

      <div style="margin-bottom:16px;color:#888;">
        <span>模板列：收件人地址、邮件标题、邮件正文、附件、抄送人地址、备注</span>
      </div>

      <div v-if="rows.length" class="table-container">
        <el-table 
          :data="rows" 
          height="400"
          style="width: 100%"
          class="flat-table"
          stripe
        >
          <el-table-column 
            prop="recipient" 
            label="收件人地址" 
            min-width="200"
          />
          <el-table-column 
            prop="subject" 
            label="邮件标题" 
            show-overflow-tooltip
            min-width="180"
          />
          <el-table-column 
            prop="body" 
            label="邮件正文" 
            show-overflow-tooltip
            min-width="300"
          />
          <el-table-column 
            prop="attachments" 
            label="附件" 
            show-overflow-tooltip
            min-width="150"
          />
          <el-table-column 
            prop="cc" 
            label="抄送人地址" 
            min-width="200"
          />
          <el-table-column 
            prop="remark" 
            label="备注" 
            min-width="150"
          />
        </el-table>
        <div style="margin-top:16px;display:flex;align-items:center;">
          <el-checkbox v-model="bodyIsHtml">正文为HTML</el-checkbox>
          <el-button type="success" style="margin-left:16px" @click="startSend" :loading="sending">
            开始发送
          </el-button>
          <el-button @click="goToQueue" v-if="qs.currentBatchId" type="primary" style="margin-left:8px">
            查看队列
          </el-button>
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { downloadTemplateXlsx, parseExcelFile } from '@/utils/excel'
import { invoke } from '@tauri-apps/api/core'
import { ElMessage } from 'element-plus'
import { useAppStore } from '@/stores/app'
import { saveBatchAndJobs } from '@/services/db'
import { useQueueStore } from '@/stores/queue'

const router = useRouter()
const rows = ref<any[]>([])
const sourcePath = ref<string>('')
const bodyIsHtml = ref(false)
const sending = ref(false)
const app = useAppStore()
const qs = useQueueStore()

function downloadTemplate() {
  downloadTemplateXlsx()
}

async function onFile(file: any) {
  const f = file.raw as File
  rows.value = await parseExcelFile(f)
  sourcePath.value = (file?.raw?.path || '') as string
}

/**
 * 导航到队列页面
 */
function goToQueue() {
  router.push('/queue')
}

/**
 * 开始发送邮件，发送完成后自动跳转到队列页面
 */
async function startSend() {
  if (!rows.value.length) return
  sending.value = true
  
  const items = rows.value.map(r => ({
    recipient: String(r.recipient || ''),
    cc: String(r.cc || ''),
    subject: String(r.subject || ''),
    body_text: String(r.body || ''),
    body_is_html: bodyIsHtml.value,
    attachments: String(r.attachments || '').split(';').map((s: string) => s.trim()).filter((s: string) => s.length)
  }))
  
  try {
    // 保存批次和任务到数据库
    await saveBatchAndJobs('导入批次', sourcePath.value, items)
    
    // 初始化队列状态管理
    await qs.initialize()
    
    // 先加载最新的SMTP设置，确保使用最新配置
    await app.loadSmtpSettings()
    
    // 开始批量发送
    await invoke('send_bulk', {
      settings: app.smtpSettings,
      items,
      baseDir: undefined,
      concurrency: 3,
      rateLimitPerMin: 60
    })
    
    ElMessage.success('已开始发送，正在跳转到队列页面查看进度...')
    
    // 延迟一下再刷新并跳转，确保后端已经开始处理
    setTimeout(async () => {
      await qs.loadLatestBatch()
      // 自动跳转到队列页面
      router.push('/queue')
    }, 1000)
    
  } catch (e: any) {
    ElMessage.error('发送失败：' + (e?.toString?.() ?? e))
    sending.value = false
  }
}

onMounted(async () => {
  // 页面加载时初始化队列状态
  try {
    await qs.initialize()
  } catch (error) {
    console.error('初始化队列状态失败:', error)
  }
})
</script>

<style scoped>
.import-page {
  max-width: 1500px;
  margin: 0 auto;
}

.page-header {
  margin-bottom: 24px;
}

.page-header h2 {
  margin: 0 0 8px 0;
  font-size: 24px;
  font-weight: 600;
  color: #1f2937;
}

.page-header p {
  margin: 0;
  color: #6b7280;
  font-size: 14px;
}

.content-card {
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  border: none;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: 600;
  color: #1f2937;
}

.toolbar {
  display: flex;
  gap: 12px;
}

.table-container {
  margin-top: 8px;
}

.flat-table {
  border-radius: 8px;
  overflow: hidden;
}

.flat-table :deep(.el-table__header) {
  background: #f8fafc;
}

.flat-table :deep(.el-table__header th) {
  background: #f8fafc;
  border-bottom: 1px solid #e5e7eb;
  color: #374151;
  font-weight: 600;
  font-size: 14px;
  padding: 16px 12px;
}

.flat-table :deep(.el-table__body tr) {
  transition: all 0.3s ease;
}

.flat-table :deep(.el-table__body tr:hover) {
  background: #f8fafc;
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.flat-table :deep(.el-table__body td) {
  padding: 12px;
  border-bottom: 1px solid #f3f4f6;
  font-size: 14px;
  color: #1f2937;
}

.flat-table
  :deep(.el-table--striped .el-table__body tr.el-table__row--striped td) {
  background: #fafbfc;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .import-page {
    padding: 0 16px;
  }

  .card-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }

  .toolbar {
    flex-direction: column;
    width: 100%;
  }

  .toolbar .el-button {
    width: 100%;
  }
}
</style>