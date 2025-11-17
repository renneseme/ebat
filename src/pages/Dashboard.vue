<template>
  <div class="dashboard">
    <!-- 问候语和时间 -->
    <div class="greeting-section">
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
        <div class="stat-icon">
          <el-icon color="#409EFF"><MessageBox /></el-icon>
        </div>
        <div class="stat-content">
          <div class="stat-number">{{ stats.totalEmails }}</div>
          <div class="stat-label">总邮件数</div>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-icon">
          <el-icon color="#67C23A"><Check /></el-icon>
        </div>
        <div class="stat-content">
          <div class="stat-number">{{ stats.sentEmails }}</div>
          <div class="stat-label">已发送</div>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-icon">
          <el-icon color="#E6A23C"><Clock /></el-icon>
        </div>
        <div class="stat-content">
          <div class="stat-number">{{ stats.pendingEmails }}</div>
          <div class="stat-label">待发送</div>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-icon">
          <el-icon color="#F56C6C"><Warning /></el-icon>
        </div>
        <div class="stat-content">
          <div class="stat-number">{{ stats.failedEmails }}</div>
          <div class="stat-label">失败邮件</div>
        </div>
      </div>
    </div>

    <!-- 快捷入口 -->
    <div class="quick-entrance">
      <h2>快捷入口</h2>
      <div class="entrance-grid">
        <div class="entrance-card" @click="$router.push('/config')">
          <div class="entrance-icon">
            <el-icon><MessageBox /></el-icon>
          </div>
          <h3>邮箱配置</h3>
          <p>管理您的邮箱发送配置</p>
        </div>

        <div class="entrance-card" @click="$router.push('/import')">
          <div class="entrance-icon">
            <el-icon><Upload /></el-icon>
          </div>
          <h3>导入邮件</h3>
          <p>从Excel文件导入邮件数据</p>
        </div>

        <div class="entrance-card" @click="$router.push('/queue')">
          <div class="entrance-icon">
            <el-icon><List /></el-icon>
          </div>
          <h3>发送队列</h3>
          <p>管理邮件发送队列</p>
        </div>

        <div class="entrance-card" @click="$router.push('/history')">
          <div class="entrance-icon">
            <el-icon><Clock /></el-icon>
          </div>
          <h3>历史明细</h3>
          <p>查看发送历史记录</p>
        </div>
      </div>
    </div>

    <!-- 最近活动 -->
    <!-- <div class="recent-activity">
      <h2>最近活动</h2>
      <div class="activity-list">
        <div class="activity-item" v-for="activity in recentActivities" :key="activity.id">
          <div class="activity-icon">
            <el-icon :color="activity.color">
              <component :is="activity.icon" />
            </el-icon>
          </div>
          <div class="activity-content">
            <div class="activity-title">{{ activity.title }}</div>
            <div class="activity-time">{{ activity.time }}</div>
          </div>
        </div>
      </div>
    </div> -->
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
  Plus,
  Edit,
  Delete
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

// 最近活动
const recentActivities = ref([
  {
    id: 1,
    title: '系统启动完成',
    time: '2分钟前',
    icon: Check,
    color: '#67C23A'
  },
  {
    id: 2,
    title: '新增邮箱配置',
    time: '5分钟前',
    icon: Plus,
    color: '#409EFF'
  },
  {
    id: 3,
    title: '邮件导入完成',
    time: '10分钟前',
    icon: Upload,
    color: '#E6A23C'
  }
])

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
  max-width: 1500px;
  margin: 0 auto;
}

/* 问候语区域 */
.greeting-section {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 16px;
  padding: 32px;
  margin-bottom: 24px;
  color: white;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.greeting-content h1 {
  margin: 0 0 8px 0;
  font-size: 32px;
  font-weight: 700;
}

.greeting-content .date-time {
  margin: 0;
  font-size: 16px;
  opacity: 0.9;
}

.quick-actions {
  display: flex;
  gap: 12px;
}

.quick-actions .el-button {
  background: rgba(255, 255, 255, 0.2);
  border: 1px solid rgba(255, 255, 255, 0.3);
  color: white;
}

.quick-actions .el-button:hover {
  background: rgba(255, 255, 255, 0.3);
}

/* 统计卡片 */
.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 16px;
  margin-bottom: 32px;
}

.stat-card {
  background: white;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  display: flex;
  align-items: center;
  transition: all 0.3s ease;
}

.stat-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
}

.stat-icon {
  width: 56px;
  height: 56px;
  border-radius: 12px;
  background: #f0f9ff;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 16px;
}

.stat-content {
  flex: 1;
}

.stat-number {
  font-size: 28px;
  font-weight: 700;
  color: #1f2937;
  margin-bottom: 4px;
}

.stat-label {
  color: #6b7280;
  font-size: 14px;
}

/* 快捷入口 */
.quick-entrance {
  margin-bottom: 32px;
}

.quick-entrance h2 {
  margin: 0 0 20px 0;
  font-size: 24px;
  font-weight: 600;
  color: #1f2937;
}

.entrance-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 16px;
}

.entrance-card {
  background: white;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  cursor: pointer;
  transition: all 0.3s ease;
  text-align: center;
}

.entrance-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
}

.entrance-icon {
  width: 64px;
  height: 64px;
  border-radius: 16px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 16px;
  color: white;
  font-size: 24px;
}

.entrance-card h3 {
  margin: 0 0 8px 0;
  font-size: 18px;
  font-weight: 600;
  color: #1f2937;
}

.entrance-card p {
  margin: 0;
  color: #6b7280;
  font-size: 14px;
}

/* 最近活动 */
.recent-activity {
  background: white;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.recent-activity h2 {
  margin: 0 0 20px 0;
  font-size: 24px;
  font-weight: 600;
  color: #1f2937;
}

.activity-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.activity-item {
  display: flex;
  align-items: center;
  padding: 12px;
  border-radius: 8px;
  transition: background 0.3s ease;
}

.activity-item:hover {
  background: #f8fafc;
}

.activity-icon {
  width: 40px;
  height: 40px;
  border-radius: 8px;
  background: #f0f9ff;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 16px;
}

.activity-content {
  flex: 1;
}

.activity-title {
  font-weight: 500;
  color: #1f2937;
  margin-bottom: 4px;
}

.activity-time {
  font-size: 14px;
  color: #6b7280;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .greeting-section {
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