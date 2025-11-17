<template>
  <div class="queue-page">
    <div class="page-header">
      <h2>发送队列</h2>
      <p>最新批次（ID：{{ qs.currentBatchId || "暂无数据" }}）</p>
      <div v-if="qs.syncInProgress" class="sync-status">
        <el-icon class="loading-icon"><Loading /></el-icon>
        正在同步状态...
        <span v-if="qs.lastSyncTime"
          >最后同步：{{ formatTime(qs.lastSyncTime) }}</span
        >
      </div>
    </div>

    <!-- 进度显示区域 -->
    <div v-if="qs.batchProgress.total > 0" class="progress-card">
      <div class="progress-header">
        <h3>批次进度</h3>
        <span class="progress-percentage"
          >{{
            Math.round(
              ((qs.batchProgress.sent + qs.batchProgress.failed) /
                qs.batchProgress.total) *
                100
            )
          }}%</span
        >
      </div>
      <div class="progress-stats">
        <div class="stat-item">
          <span class="stat-label">总邮件</span>
          <span class="stat-value">{{ qs.batchProgress.total }}</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">已发送</span>
          <span class="stat-value sent">{{ qs.batchProgress.sent }}</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">发送失败</span>
          <span class="stat-value failed">{{ qs.batchProgress.failed }}</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">等待发送</span>
          <span class="stat-value waiting">{{
            qs.batchProgress.total -
            qs.batchProgress.sent -
            qs.batchProgress.failed
          }}</span>
        </div>
      </div>
      <el-progress
        :percentage="
          Math.round(
            ((qs.batchProgress.sent + qs.batchProgress.failed) /
              qs.batchProgress.total) *
              100
          )
        "
        :status="
          qs.batchProgress.failed > 0
            ? 'exception'
            : qs.batchProgress.sent === qs.batchProgress.total
            ? 'success'
            : undefined
        "
        :show-text="false"
        :stroke-width="8"
        class="progress-bar"
      />
    </div>

    <el-card class="content-card">
      <template #header>
        <div class="card-header">
          <span>邮件发送队列</span>
          <div class="action-section">
            <el-button
              @click="forceResync"
              :loading="qs.syncInProgress"
              type="info"
            >
              <el-icon><Refresh /></el-icon>
              强制同步
            </el-button>
            <el-button
              @click="retrySelected"
              :disabled="selectedRows.length === 0"
              type="warning"
            >
              <el-icon><Refresh /></el-icon>
              重发选中项
            </el-button>
            <el-button @click="reload" type="primary">
              <el-icon><Refresh /></el-icon>
              刷新
            </el-button>
          </div>
        </div>
      </template>

      <el-table
        :data="qs.jobs"
        height="500"
        v-loading="!qs.currentBatchId"
        class="flat-table"
        stripe
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="55" />
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="recipient" label="收件人" min-width="200" />
        <el-table-column
          prop="subject"
          label="标题"
          min-width="250"
          show-overflow-tooltip
        />
        <el-table-column prop="status" label="状态" width="120">
          <template #default="{ row }">
            <el-tag :type="getStatusType(row.status)" size="small">
              {{ getStatusText(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column
          prop="error_msg"
          label="错误信息"
          min-width="200"
          show-overflow-tooltip
        />
        <el-table-column prop="sent_at" label="发送时间" width="180" >
          <template #default="{ row }">
            {{ formatTime(row.sent_at) }}
          </template>
        </el-table-column>
        <el-table-column prop="updated_at" label="更新时间" width="180" >
          <template #default="{ row }">
            {{ formatTime(row.updated_at) }}
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref } from "vue";
import { Refresh, Loading } from "@element-plus/icons-vue";
import { useQueueStore } from "@/stores/queue";
import { useAppStore } from "@/stores/app";
import { invoke } from "@tauri-apps/api/core";
import { getAttachments } from "@/services/db";
import { ElMessage } from "element-plus";

const qs = useQueueStore();
const app = useAppStore();
const selectedRows = ref<any[]>([]);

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

async function reload() {
  await qs.loadLatestBatch();
}

/**
 * 强制重新同步状态
 */
async function forceResync() {
  try {
    await qs.forceResync();
    ElMessage.success("状态同步完成");
  } catch (error) {
    console.error("同步失败:", error);
    ElMessage.error("同步失败，请检查网络连接");
  }
}

// 处理选中行变化
function handleSelectionChange(rows: any[]) {
  selectedRows.value = rows;
}

// 重发选中的邮件
async function retrySelected() {
  if (selectedRows.value.length === 0) return;

  // 提取需要重发的邮件数据
  const items = [] as any[];
  for (const row of selectedRows.value) {
    // 允许重发已发送、发送失败或排队中的数据
    if (!["sent", "failed", "queued"].includes(row.status)) {
      continue;
    }

    const atts = await getAttachments(row.id);
    items.push({
      recipient: String(row.recipient || ""),
      cc: String(row.cc || ""),
      subject: String(row.subject || ""),
      body_text: String(row.body_text || ""),
      body_is_html: !!row.body_is_html,
      attachments: atts,
    });
  }

  if (!items.length) {
    ElMessage.warning("没有符合条件的邮件可以重发");
    return;
  }

  try {
    // 先加载最新的SMTP设置，确保使用最新配置
    await app.loadSmtpSettings();

    await invoke("send_bulk", {
      settings: app.smtpSettings,
      items,
      concurrency: 3,
      rateLimitPerMin: 60,
    });
    ElMessage.success(`成功提交 ${items.length} 封邮件进行重发`);

    // 延迟一下再刷新，确保后端已经开始处理
    setTimeout(async () => {
      await qs.loadLatestBatch();
    }, 1000);
  } catch (error) {
    console.error("重发失败:", error);
    ElMessage.error("重发失败，请检查日志");
  }
}

// 获取状态类型
function getStatusType(status: string) {
  switch (status) {
    case "sent":
      return "success";
    case "failed":
      return "danger";
    case "queued":
      return "warning";
    case "sending":
      return "primary";
    default:
      return "info";
  }
}

// 获取状态文本
function getStatusText(status: string) {
  switch (status) {
    case "sent":
      return "已发送";
    case "failed":
      return "发送失败";
    case "queued":
      return "排队中";
    case "sending":
      return "发送中";
    default:
      return "未知";
  }
}

onMounted(async () => {
  // 初始化队列状态
  await qs.initialize();

  // 定期同步状态（每30秒）
  qs.startPeriodicSync();

  // 加载最新批次
  await qs.loadLatestBatch();
});

onUnmounted(() => {
  // 清理资源
  qs.cleanup();
});
</script>

<style scoped>
.queue-page {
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

.sync-status {
  margin-top: 12px;
  padding: 8px 16px;
  background: #f0f9ff;
  border: 1px solid #0ea5e9;
  border-radius: 6px;
  font-size: 14px;
  color: #0369a1;
  display: flex;
  align-items: center;
  gap: 8px;
}

.loading-icon {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

.progress-card {
  margin-bottom: 24px;
  padding: 20px;
  background: #ffffff;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  border: 1px solid #e5e7eb;
}

.progress-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.progress-header h3 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  color: #1f2937;
}

.progress-percentage {
  font-size: 24px;
  font-weight: 700;
  color: #3b82f6;
}

.progress-stats {
  display: flex;
  gap: 24px;
  margin-bottom: 20px;
  flex-wrap: wrap;
}

.stat-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: 80px;
}

.stat-label {
  font-size: 12px;
  color: #6b7280;
  margin-bottom: 4px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.stat-value {
  font-size: 20px;
  font-weight: 600;
  color: #1f2937;
}

.stat-value.sent {
  color: #10b981;
}

.stat-value.failed {
  color: #ef4444;
}

.stat-value.waiting {
  color: #f59e0b;
}

.progress-bar {
  margin-top: 8px;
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
}

.action-section {
  display: flex;
  gap: 12px;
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
  padding: 16px 12px;
  border-bottom: 1px solid #f3f4f6;
  font-size: 14px;
  color: #1f2937;
}

.flat-table
  :deep(.el-table--striped .el-table__body tr.el-table__row--striped td) {
  background: #fafbfc;
}

.flat-table :deep(.el-tag) {
  border-radius: 6px;
  font-weight: 500;
  padding: 2px 8px;
  font-size: 12px;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .queue-page {
    padding: 0 16px;
  }

  .card-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }

  .action-section {
    width: 100%;
    justify-content: flex-start;
  }

  .progress-stats {
    gap: 16px;
  }

  .stat-item {
    min-width: 60px;
  }
}

@media (max-width: 480px) {
  .progress-stats {
    gap: 12px;
  }

  .stat-item {
    min-width: 50px;
  }

  .stat-value {
    font-size: 16px;
  }

  .action-section {
    flex-direction: column;
    width: 100%;
  }

  .action-section .el-button {
    width: 100%;
  }
}
</style>
