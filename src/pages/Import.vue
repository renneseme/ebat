<template>
  <div class="import-page">
    <div class="page-header">
      <div class="header-content">
        <h2>导入邮件</h2>
        <p>批量导入邮件数据并进行发送</p>
      </div>
      <div class="header-actions">
        <el-button @click="downloadTemplate">
          下载导入模板
        </el-button>
        <el-upload :auto-upload="false" :on-change="onFile" accept=".xlsx,.xls" :show-file-list="false">
          <el-button type="primary">
            <el-icon><Upload /></el-icon>
            选择 Excel 文件
          </el-button>
        </el-upload>
      </div>
    </div>

    <el-card class="content-card" shadow="never">
      <div class="card-header-info">
        <el-alert
          title="模板列说明"
          type="info"
          :closable="false"
          show-icon
        >
          <template #default>
            包含以下列：收件人地址、邮件标题、邮件正文、附件、抄送人地址、备注
          </template>
        </el-alert>
      </div>

      <div v-if="rows.length" class="table-container">
        <el-table 
          :data="rows" 
          height="400"
          style="width: 100%"
          class="modern-table"
        >
          <el-table-column 
            prop="recipient" 
            label="收件人地址" 
            min-width="200"
          >
            <template #default="{ row }">
              <span class="email-text">{{ row.recipient }}</span>
            </template>
          </el-table-column>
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
        
        <div class="action-footer">
          <el-checkbox v-model="bodyIsHtml">正文为HTML</el-checkbox>
          <div class="footer-buttons">
            <el-button @click="goToQueue" v-if="qs.currentBatchId">
              查看队列
            </el-button>
            <el-button type="primary" @click="startSend" :loading="sending">
              开始发送
            </el-button>
          </div>
        </div>
      </div>
      
      <div v-else class="empty-state">
        <el-empty description="暂无数据，请先导入Excel文件" />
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
import { Upload } from '@element-plus/icons-vue'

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
  max-width: 1200px;
  margin: 0 auto;
  padding: 10px 0;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.header-content h2 {
  margin: 0 0 8px 0;
  font-size: 24px;
  font-weight: 600;
  color: var(--canvas-text-primary);
}

.header-content p {
  margin: 0;
  color: var(--canvas-text-secondary);
  font-size: 14px;
}

.header-actions {
  display: flex;
  gap: 12px;
}

.content-card {
  border-radius: var(--radius-lg);
  border: 1px solid var(--canvas-border);
  background: var(--canvas-bg-surface);
}

.card-header-info {
  margin-bottom: 20px;
}

.modern-table {
  width: 100%;
}

.email-text {
  font-weight: 500;
  color: var(--canvas-text-primary);
}

.action-footer {
  margin-top: 24px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 20px;
  border-top: 1px solid var(--canvas-border-light);
}

.footer-buttons {
  display: flex;
  gap: 12px;
}

.empty-state {
  padding: 40px 0;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .page-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 16px;
  }
  
  .header-actions {
    width: 100%;
  }
  
  .header-actions .el-button {
    flex: 1;
  }
  
  .action-footer {
    flex-direction: column;
    gap: 16px;
    align-items: flex-start;
  }
  
  .footer-buttons {
    width: 100%;
  }
  
  .footer-buttons .el-button {
    flex: 1;
  }
}
</style>