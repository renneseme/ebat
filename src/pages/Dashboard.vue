<template>
  <div class="dashboard">
    <!-- 问候语和时间 -->
    <div class="header-section">
      <div class="greeting-content">
        <h1>{{ greeting }}</h1>
        <p class="date-time">{{ currentDateTime }}</p>
      </div>
      <div class="quick-actions">
        <el-button type="primary" @click="$router.push('/import')">
          <el-icon><Upload /></el-icon>
          快速导入
        </el-button>
        <el-button @click="$router.push('/config')">
          <el-icon><MessageBox /></el-icon>
          配置邮箱
        </el-button>
      </div>
    </div>

    <!-- 统计卡片 -->
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-icon primary">
          <el-icon><MessageBox /></el-icon>
        </div>
        <div class="stat-content">
          <div class="stat-label">总邮件数</div>
          <div class="stat-number">{{ stats.totalEmails }}</div>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-icon success">
          <el-icon><Check /></el-icon>
        </div>
        <div class="stat-content">
          <div class="stat-label">已发送</div>
          <div class="stat-number">{{ stats.sentEmails }}</div>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-icon warning">
          <el-icon><Clock /></el-icon>
        </div>
        <div class="stat-content">
          <div class="stat-label">待发送</div>
          <div class="stat-number">{{ stats.pendingEmails }}</div>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-icon error">
          <el-icon><Warning /></el-icon>
        </div>
        <div class="stat-content">
          <div class="stat-label">失败邮件</div>
          <div class="stat-number">{{ stats.failedEmails }}</div>
        </div>
      </div>
    </div>

    <!-- 快捷入口 -->
    <div class="section-title">
      <h2>快捷入口</h2>
    </div>
    
    <div class="entrance-grid">
      <div class="entrance-card" @click="$router.push('/config')">
        <div class="entrance-icon">
          <el-icon><MessageBox /></el-icon>
        </div>
        <div class="entrance-content">
          <h3>邮箱配置</h3>
          <p>管理您的邮箱发送配置</p>
        </div>
        <el-icon class="arrow-icon"><ArrowRight /></el-icon>
      </div>

      <div class="entrance-card" @click="$router.push('/import')">
        <div class="entrance-icon">
          <el-icon><Upload /></el-icon>
        </div>
        <div class="entrance-content">
          <h3>导入邮件</h3>
          <p>从Excel文件导入邮件数据</p>
        </div>
        <el-icon class="arrow-icon"><ArrowRight /></el-icon>
      </div>

      <div class="entrance-card" @click="$router.push('/queue')">
        <div class="entrance-icon">
          <el-icon><List /></el-icon>
        </div>
        <div class="entrance-content">
          <h3>发送队列</h3>
          <p>管理邮件发送队列</p>
        </div>
        <el-icon class="arrow-icon"><ArrowRight /></el-icon>
      </div>

      <div class="entrance-card" @click="$router.push('/history')">
        <div class="entrance-icon">
          <el-icon><Clock /></el-icon>
        </div>
        <div class="entrance-content">
          <h3>历史明细</h3>
          <p>查看发送历史记录</p>
        </div>
        <el-icon class="arrow-icon"><ArrowRight /></el-icon>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { getDashboardStats } from '@/services/db'
import { 
  Upload, 
  MessageBox, 
  List, 
  Clock, 
  Check, 
  Warning,
  ArrowRight
} from '@element-plus/icons-vue'

// 当前时间
const currentDateTime = ref('')

// 问候语
const greeting = ref('')

// 统计数据
const stats = ref({
  totalEmails: 0,
  sentEmails: 0,
  pendingEmails: 0,
  failedEmails: 0
})

// 更新时间
const updateDateTime = () => {
  const now = new Date()
  const timeString = now.toLocaleTimeString('zh-CN', { 
    hour: '2-digit', 
    minute: '2-digit' 
  })
  const dateString = now.toLocaleDateString('zh-CN', { 
    year: 'numeric',
    month: 'long', 
    day: 'numeric',
    weekday: 'long'
  })
  currentDateTime.value = `${dateString} ${timeString}`
  
  // 设置问候语
  const hour = now.getHours()
  if (hour >= 6 && hour < 12) {
    greeting.value = '早上好'
  } else if (hour >= 12 && hour < 18) {
    greeting.value = '下午好'
  } else {
    greeting.value = '晚上好'
  }
}

// 获取统计数据
const fetchStats = async () => {
  try {
    stats.value = await getDashboardStats()
  } catch (error) {
    console.error('获取统计数据失败:', error)
  }
}

let timeInterval: number

onMounted(() => {
  updateDateTime()
  fetchStats()
  timeInterval = setInterval(updateDateTime, 1000)
})

onUnmounted(() => {
  if (timeInterval) {
    clearInterval(timeInterval)
  }
})
</script>

<style scoped>
.dashboard {
  max-width: 1200px;
  margin: 0 auto;
  padding: 10px 0;
}

/* 头部区域 */
.header-section {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  margin-bottom: 40px;
}

.greeting-content h1 {
  font-size: 32px;
  font-weight: 700;
  color: var(--canvas-text-primary);
  margin: 0 0 8px;
  line-height: 1.2;
}

.date-time {
  font-size: 14px;
  color: var(--canvas-text-secondary);
  margin: 0;
}

.quick-actions {
  display: flex;
  gap: 12px;
}

/* 统计网格 */
.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 24px;
  margin-bottom: 48px;
}

.stat-card {
  background: var(--canvas-bg-surface);
  border: 1px solid var(--canvas-border);
  border-radius: var(--radius-lg);
  padding: 24px;
  display: flex;
  align-items: center;
  gap: 16px;
  transition: all 0.2s ease;
}

.stat-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--canvas-shadow);
  border-color: var(--primary-200);
}

.stat-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
}

.stat-icon.primary {
  background-color: var(--primary-50);
  color: var(--primary-600);
}

.stat-icon.success {
  background-color: #ecfdf5;
  color: var(--canvas-success);
}

.stat-icon.warning {
  background-color: #fffbeb;
  color: var(--canvas-warning);
}

.stat-icon.error {
  background-color: #fef2f2;
  color: var(--canvas-error);
}

.stat-content {
  flex: 1;
}

.stat-label {
  font-size: 13px;
  color: var(--canvas-text-secondary);
  margin-bottom: 4px;
  font-weight: 500;
}

.stat-number {
  font-size: 24px;
  font-weight: 700;
  color: var(--canvas-text-primary);
  line-height: 1;
}

/* 快捷入口 */
.section-title {
  margin-bottom: 24px;
}

.section-title h2 {
  font-size: 18px;
  font-weight: 600;
  color: var(--canvas-text-primary);
  margin: 0;
}

.entrance-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 24px;
}

.entrance-card {
  background: var(--canvas-bg-surface);
  border: 1px solid var(--canvas-border);
  border-radius: var(--radius-lg);
  padding: 20px;
  display: flex;
  align-items: center;
  gap: 20px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.entrance-card:hover {
  border-color: var(--canvas-primary);
  box-shadow: var(--canvas-shadow);
  transform: translateY(-2px);
}

.entrance-icon {
  width: 56px;
  height: 56px;
  border-radius: 16px;
  background-color: var(--gray-50);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  color: var(--canvas-text-secondary);
  transition: all 0.2s ease;
}

.entrance-card:hover .entrance-icon {
  background-color: var(--primary-50);
  color: var(--canvas-primary);
}

.entrance-content {
  flex: 1;
}

.entrance-content h3 {
  font-size: 16px;
  font-weight: 600;
  color: var(--canvas-text-primary);
  margin: 0 0 4px;
}

.entrance-content p {
  font-size: 13px;
  color: var(--canvas-text-secondary);
  margin: 0;
}

.arrow-icon {
  color: var(--gray-300);
  transition: all 0.2s ease;
}

.entrance-card:hover .arrow-icon {
  color: var(--canvas-primary);
  transform: translateX(4px);
}

/* 响应式设计 */
@media (max-width: 1024px) {
  .stats-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 768px) {
  .header-section {
    flex-direction: column;
    align-items: flex-start;
    gap: 16px;
  }
  
  .stats-grid {
    grid-template-columns: 1fr;
  }
  
  .entrance-grid {
    grid-template-columns: 1fr;
  }
}
</style>