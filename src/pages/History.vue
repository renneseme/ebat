<template>
  <div class="history-page">
    <div class="page-header">
      <div class="header-content">
        <h2>历史明细</h2>
        <p>查看邮件发送历史记录</p>
      </div>
    </div>

    <el-card class="content-card" shadow="never">
      <template #header>
        <div class="card-header">
          <div class="filter-section">
            <el-select v-model="batchId" placeholder="选择批次" style="width: 240px">
              <el-option label="全部批次" :value="0" />
              <el-option 
                v-for="batch in batches" 
                :key="batch.id" 
                :label="`批次 ${batch.id} - ${batch.name}`" 
                :value="batch.id" 
              />
            </el-select>
            <el-select v-model="status" placeholder="选择状态" style="width: 160px">
              <el-option label="全部状态" value="" />
              <el-option label="排队中" value="queued" />
              <el-option label="已发送" value="sent" />
              <el-option label="发送失败" value="failed" />
            </el-select>
            <div class="page-size-wrapper">
              <el-input-number v-model="pageSize" :min="1" :max="100" :step="5" style="width: 100px" :controls="false" />
              <span class="page-size-label">条/页</span>
            </div>
            <el-button @click="load" type="primary" :icon="Search">
              查询
            </el-button>
          </div>
          <div class="action-section">
            <el-button @click="retrySelected" :disabled="selectedRows.length === 0" type="warning" :icon="Refresh">
              重发选中项
            </el-button>
            <el-button type="warning" @click="retryFailed" :icon="Refresh">
              重发失败项（最新批次）
            </el-button>
          </div>
        </div>
      </template>

      <el-table 
        :data="rows" 
        height="500"
        class="modern-table"
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="55" />
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="batch_id" label="批次" width="90" />
        <el-table-column prop="recipient" label="收件人" min-width="200">
          <template #default="{ row }">
            <span class="email-text">{{ row.recipient }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="subject" label="标题" min-width="250" show-overflow-tooltip />
        <el-table-column prop="status" label="状态" width="120">
          <template #default="{ row }">
            <el-tag :type="getStatusType(row.status)" size="small" effect="light" round>
              {{ getStatusText(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="error_msg" label="错误信息" min-width="200" show-overflow-tooltip>
          <template #default="{ row }">
            <span class="error-text">{{ row.error_msg }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="sent_at" label="发送时间" width="180" >
          <template #default="{ row }">
            <span class="date-text">{{ formatTime(row.sent_at) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="85" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link size="small" @click="showDetails(row)">
              <el-icon><InfoFilled /></el-icon>
              详情
            </el-button>
          </template>
        </el-table-column>
      </el-table>
      
      <div class="pagination-container">
        <el-pagination
          v-model:current-page="currentPage"
          :page-size="pageSize"
          layout="prev, pager, next, jumper"
          :total="total"
          @current-change="handlePageChange"
          background
        />
      </div>
    </el-card>
    
    <!-- 详情对话框 -->
    <el-dialog
      v-model="detailDialogVisible"
      title="邮件详情"
      width="800px"
      class="modern-dialog"
    >
      <el-descriptions :column="2" border class="detail-descriptions">
        <el-descriptions-item label="ID">{{ currentRow?.id }}</el-descriptions-item>
        <el-descriptions-item label="批次">{{ currentRow?.batch_id }}</el-descriptions-item>
        <el-descriptions-item label="收件人">{{ currentRow?.recipient }}</el-descriptions-item>
        <el-descriptions-item label="抄送">{{ currentRow?.cc }}</el-descriptions-item>
        <el-descriptions-item label="主题">{{ currentRow?.subject }}</el-descriptions-item>
        <el-descriptions-item label="状态">
          <el-tag :type="getStatusType(currentRow?.status)" size="small" effect="light" round>
            {{ getStatusText(currentRow?.status) }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="创建时间">{{ formatTime(currentRow?.created_at) }}</el-descriptions-item>
        <el-descriptions-item label="发送时间">{{ formatTime(currentRow?.sent_at) }}</el-descriptions-item>
        <el-descriptions-item label="备注" span="2">{{ currentRow?.remark || '无' }}</el-descriptions-item>
        <el-descriptions-item label="错误信息" span="2">
          <div class="error-detail">{{ currentRow?.error_msg || '无' }}</div>
        </el-descriptions-item>
        <el-descriptions-item label="邮件正文" span="2">
          <div class="body-content" v-if="currentRow?.body_is_html" v-html="currentRow?.body_text"></div>
          <div class="body-content" v-else>{{ currentRow?.body_text }}</div>
        </el-descriptions-item>
        <el-descriptions-item label="附件" span="2">
          <div v-if="rowAttachments.length === 0" class="no-attachments">无附件</div>
          <ul v-else class="attachment-list">
            <li v-for="(attachment, index) in rowAttachments" :key="index">
              <el-icon><Document /></el-icon>
              {{ attachment.file_path }}
            </li>
          </ul>
        </el-descriptions-item>
      </el-descriptions>
      
      <template #footer>
        <div class="dialog-footer">
          <el-button @click="detailDialogVisible = false">关闭</el-button>
          <el-button type="primary" @click="closeAndResend" v-if="currentRow?.status === 'failed'">重新发送</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { Search, Refresh, InfoFilled, Document } from '@element-plus/icons-vue'
import { getDb } from '@/services/db'
import { invoke } from '@tauri-apps/api/core'
import { useAppStore } from '@/stores/app'
import { ElMessage } from 'element-plus'

// 现有变量
const app = useAppStore()
const status = ref('')
const selectedRows = ref<any[]>([])

// 新增变量
const batches = ref<any[]>([])
const batchId = ref(0)
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)
const detailDialogVisible = ref(false)
const currentRow = ref<any>(null)
const rowAttachments = ref<any[]>([])
const rows = ref<any[]>([])

/**
 * 格式化时间显示
 * @param time 时间戳或ISO时间字符串
 * @returns 格式化后的时间字符串
 */
function formatTime(time: number | string | null): string {
  if (!time) return '';
  
  try {
    const date = new Date(time);
    return date.toLocaleString("zh-CN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  } catch (error) {
    console.error('时间格式化失败:', error);
    return '';
  }
}

// 加载批次列表
const loadBatches = async () => {
  try {
    const db = await getDb()
    batches.value = await db.select<any[]>('SELECT id, name, source_path, created_at FROM mail_batch ORDER BY id DESC')
  } catch (error) {
    console.error('加载批次列表失败:', error)
    ElMessage.error('加载批次列表失败')
  }
}



// 加载数据（支持分页和批次过滤）
const load = async () => {
  try {
    const db = await getDb()
    
    // 构建查询条件
    const batchIdParam = batchId.value === 0 ? null : batchId.value
    let countQuery = 'SELECT COUNT(*) as count FROM mail_job'
    let dataQuery = 'SELECT * FROM mail_job'
    let countParams: any[] = []
    let dataParams: any[] = []
    
    // 添加批次过滤条件
    if (batchIdParam !== null) {
      countQuery += ' WHERE batch_id = $1'
      dataQuery += ' WHERE batch_id = $1'
      countParams = [batchIdParam]
      dataParams = [batchIdParam]
      
      // 添加状态过滤条件
      if (status.value) {
        countQuery += ' AND status = $2'
        dataQuery += ' AND status = $2'
        countParams.push(status.value)
        dataParams.push(status.value)
      }
    } else if (status.value) {
      // 仅状态过滤
      countQuery += ' WHERE status = $1'
      dataQuery += ' WHERE status = $1'
      countParams = [status.value]
      dataParams = [status.value]
    }
    
    // 获取总数
    const countResult = await db.select<any[]>(countQuery, countParams)
    total.value = countResult[0]?.count || 0
    
    // 添加排序和分页
    dataQuery += ' ORDER BY id DESC'
    
    // 计算偏移量
    const offset = (currentPage.value - 1) * pageSize.value
    dataQuery += ` LIMIT $${dataParams.length + 1} OFFSET $${dataParams.length + 2}`
    dataParams.push(pageSize.value, offset)
    
    // 获取分页数据
    rows.value = await db.select<any[]>(dataQuery, dataParams)
  } catch (error) {
    console.error('加载数据失败:', error)
    ElMessage.error('加载数据失败')
  }
}

// 处理分页变化
const handlePageChange = (page: number) => {
  currentPage.value = page
  load()
}

// 处理选择变化
const handleSelectionChange = (selection: any[]) => {
  selectedRows.value = selection
}

// 状态相关方法
const getStatusType = (status: string) => {
  switch (status) {
    case 'queued': return 'info'
    case 'sent': return 'success'
    case 'failed': return 'danger'
    default: return ''
  }
}

const getStatusText = (status: string) => {
  switch (status) {
    case 'queued': return '排队中'
    case 'sent': return '已发送'
    case 'failed': return '发送失败'
    default: return status
  }
}

// 详情相关方法
const showDetails = async (row: any) => {
  currentRow.value = row
  
  try {
    // 获取附件信息
    const db = await getDb()
    rowAttachments.value = await db.select<any[]>('SELECT * FROM mail_attachment WHERE job_id = $1', [row.id])
  } catch (error) {
    console.error('获取附件信息失败:', error)
    rowAttachments.value = []
  }
  
  detailDialogVisible.value = true
}

const closeAndResend = async () => {
  detailDialogVisible.value = false
  // 将当前行添加到选中行并执行重发
  if (currentRow.value) {
    selectedRows.value = [currentRow.value]
    try {
      await retrySelected()
    } catch (error) {
      console.error('重发失败:', error)
      ElMessage.error('重发失败，请稍后重试')
    }
  }
}

// 重发选中项
const retrySelected = async () => {
  if (selectedRows.value.length === 0) return
  
  try {
    await app.loadSmtpSettings()
    
    const db = await getDb()
    const items = [] as any[]
    
    for (const row of selectedRows.value) {
      // 允许重发已发送、发送失败或排队中的数据
      if (!['sent', 'failed', 'queued'].includes(row.status)) {
        continue
      }
      
      const attachments = await db.select<{ file_path: string }[]>('SELECT file_path FROM mail_attachment WHERE job_id = $1', [row.id])
      const atts = attachments.map(a => a.file_path)
      
      items.push({
        recipient: String(row.recipient || ''),
        cc: String(row.cc || ''),
        subject: String(row.subject || ''),
        body_text: String(row.body_text || ''),
        body_is_html: !!row.body_is_html,
        attachments: atts
      })
    }
    
    if (!items.length) {
      ElMessage.warning('没有符合条件的邮件可以重发')
      return
    }
    
    await invoke('send_bulk', {
      settings: app.smtpSettings,
      items,
      concurrency: 3,
      rateLimitPerMin: 60
    })
    
    ElMessage.success(`成功提交 ${items.length} 封邮件进行重发`)
    await load()
  } catch (error) {
    console.error('重发失败:', error)
    ElMessage.error('重发失败，请检查日志')
  }
}

// 重发失败项（最新批次）
const retryFailed = async () => {
  try {
    await app.loadSmtpSettings()
    
    const db = await getDb()
    const batch = await db.select<{ id: number }[]>('SELECT id FROM mail_batch ORDER BY id DESC LIMIT 1')
    const bid = batch[0]?.id || 0
    
    if (!bid) {
      ElMessage.warning('没有找到批次数据')
      return
    }
    
    const failedJobs = await db.select<any[]>('SELECT * FROM mail_job WHERE batch_id = $1 AND status = $2 ORDER BY id ASC', [bid, 'failed'])
    
    if (failedJobs.length === 0) {
      ElMessage.warning('当前批次没有发送失败的邮件')
      return
    }
    
    const items = [] as any[]
    for (const job of failedJobs) {
      const attachments = await db.select<{ file_path: string }[]>('SELECT file_path FROM mail_attachment WHERE job_id = $1', [job.id])
      const atts = attachments.map(a => a.file_path)
      
      items.push({
        recipient: String(job.recipient || ''),
        cc: String(job.cc || ''),
        subject: String(job.subject || ''),
        body_text: String(job.body_text || ''),
        body_is_html: !!job.body_is_html,
        attachments: atts
      })
    }
    
    await invoke('send_bulk', {
      settings: app.smtpSettings,
      items,
      concurrency: 3,
      rateLimitPerMin: 60
    })
    
    ElMessage.success(`成功提交 ${items.length} 封邮件进行重发`)
    await load()
  } catch (error) {
    console.error('重发失败:', error)
    ElMessage.error('重发失败，请检查日志')
  }
}

// 组件挂载时加载数据
onMounted(async () => {
  await app.loadSmtpSettings()
  await loadBatches()
  await load()
})
</script>

<style scoped>
.history-page {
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

.content-card {
  border-radius: var(--radius-lg);
  border: 1px solid var(--canvas-border);
  background: var(--canvas-bg-surface);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 16px;
}

.filter-section {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.page-size-wrapper {
  display: flex;
  align-items: center;
  gap: 8px;
}

.page-size-label {
  font-size: 14px;
  color: var(--canvas-text-secondary);
}

.action-section {
  display: flex;
  align-items: center;
  gap: 12px;
}

.modern-table {
  width: 100%;
}

.email-text {
  font-weight: 500;
  color: var(--canvas-text-primary);
}

.error-text {
  color: var(--canvas-error);
  font-size: 13px;
}

.date-text {
  color: var(--canvas-text-secondary);
  font-size: 13px;
}

.pagination-container {
  display: flex;
  justify-content: center;
  margin-top: 24px;
}

.error-detail {
  color: var(--canvas-error);
  white-space: pre-wrap;
  background: var(--canvas-bg-light);
  padding: 8px;
  border-radius: 4px;
}

.body-content {
  max-height: 200px;
  overflow: auto;
  white-space: pre-wrap;
  background: var(--canvas-bg-light);
  padding: 12px;
  border-radius: 4px;
  border: 1px solid var(--canvas-border-light);
}

.attachment-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

.attachment-list li {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 0;
  color: var(--canvas-text-primary);
}

.no-attachments {
  color: var(--canvas-text-secondary);
  font-style: italic;
}

/* 响应式设计 */
@media (max-width: 1024px) {
  .card-header {
    flex-direction: column;
    align-items: flex-start;
  }
  
  .filter-section {
    width: 100%;
  }
  
  .action-section {
    width: 100%;
    justify-content: flex-start;
  }
}

@media (max-width: 768px) {
  .history-page {
    padding: 0 16px;
  }
  
  .filter-section {
    flex-direction: column;
    align-items: flex-start;
  }
  
  .filter-section .el-select,
  .filter-section .el-button {
    width: 100%;
  }
  
  .page-size-wrapper {
    width: 100%;
  }
}
</style>