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
/* Canvas风格Dashboard样式 */
.dashboard {
  max-width: 1200px;
  margin: 60px auto;
  padding: 0;
}

/* 问候区域 - Canvas风格渐变 */
.greeting-section {
  background: linear-gradient(135deg, var(--canvas-primary) 0%, var(--canvas-primary-light) 100%);
  border-radius: 24px;
  padding: 40px;
  color: var(--canvas-text-inverse);
  margin-bottom: 32px;
  box-shadow: var(--canvas-shadow-lg);
  display: flex;
  justify-content: space-between;
  align-items: center;
  position: relative;
  overflow: hidden;
}

.greeting-section::before {
  content: '';
  position: absolute;
  top: 0;
  right: 0;
  width: 200px;
  height: 200px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 50%;
  transform: translate(50%, -50%);
}

.greeting-content {
  position: relative;
  z-index: 1;
}

.greeting-content h1 {
  font-size: 32px;
  font-weight: 700;
  margin: 0 0 12px;
  letter-spacing: -0.025em;
  line-height: 1.1;
}

.date-time {
  font-size: 16px;
  opacity: 0.9;
  margin: 0;
  font-weight: 500;
}

.quick-actions {
  position: relative;
  z-index: 1;
  display: flex;
  gap: 12px;
}

.quick-actions .el-button {
  padding: 12px 24px;
  border-radius: 12px;
  font-weight: 500;
  transition: all 0.3s ease;
}

.quick-actions .el-button--primary {
  background: rgba(255, 255, 255, 0.2);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.3);
  color: white;
}

.quick-actions .el-button--primary:hover {
  background: rgba(255, 255, 255, 0.3);
  transform: translateY(-2px);
}

.quick-actions .el-button:not(.el-button--primary) {
  background: transparent;
  border: 1px solid rgba(255, 255, 255, 0.4);
  color: white;
}

.quick-actions .el-button:not(.el-button--primary):hover {
  background: rgba(255, 255, 255, 0.1);
  transform: translateY(-2px);
}

/* 统计网格 */
.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 24px;
  margin-bottom: 40px;
}

/* Canvas风格统计卡片 */
.stat-card {
  background: var(--canvas-bg-primary);
  border: 1px solid var(--canvas-border-light);
  border-radius: 16px;
  padding: 24px;
  box-shadow: var(--canvas-shadow);
  transition: all 0.3s ease;
  position: relative;
  overflow: hidden;
}

.stat-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 4px;
  background: var(--canvas-primary);
  transform: scaleX(0);
  transition: transform 0.3s ease;
}

.stat-card:nth-child(2)::before {
  background: var(--canvas-success);
}

.stat-card:nth-child(3)::before {
  background: var(--canvas-warning);
}

.stat-card:nth-child(4)::before {
  background: var(--canvas-error);
}

.stat-card:hover {
  transform: translateY(-4px);
  box-shadow: var(--canvas-shadow-lg);
  border-color: var(--canvas-primary);
}

.stat-card:hover::before {
  transform: scaleX(1);
}

.stat-icon {
  width: 56px;
  height: 56px;
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--canvas-bg-secondary);
  font-size: 24px;
  transition: all 0.3s ease;
}

.stat-card:hover .stat-icon {
  transform: scale(1.1);
  background: var(--canvas-primary);
  color: white;
}

.stat-content {
  flex: 1;
}

.stat-number {
  font-size: 36px;
  font-weight: 800;
  color: var(--canvas-text-primary);
  line-height: 1;
  margin-bottom: 4px;
  letter-spacing: -0.025em;
}

.stat-label {
  font-size: 14px;
  color: var(--canvas-text-secondary);
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

/* 快捷入口区域 */
.quick-entrance {
  margin-top: 40px;
}

.quick-entrance h2 {
  color: var(--canvas-text-primary);
  font-size: 24px;
  font-weight: 700;
  margin: 0 0 24px;
  position: relative;
  padding-left: 16px;
}

.quick-entrance h2::before {
  content: '';
  position: absolute;
  left: 0;
  top: 50%;
  transform: translateY(-50%);
  width: 4px;
  height: 24px;
  background: var(--canvas-primary);
  border-radius: 2px;
}

/* 快捷入口网格 */
.entrance-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 24px;
}

/* Canvas风格入口卡片 */
.entrance-card {
  background: var(--canvas-bg-primary);
  border: 1px solid var(--canvas-border-light);
  border-radius: 20px;
  padding: 32px;
  text-align: center;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  box-shadow: var(--canvas-shadow-sm);
  position: relative;
  overflow: hidden;
}

.entrance-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: linear-gradient(135deg, var(--canvas-primary) 0%, var(--canvas-primary-light) 100%);
  opacity: 0;
  transition: opacity 0.3s ease;
  z-index: 0;
}

.entrance-card:hover {
  transform: translateY(-6px);
  box-shadow: var(--canvas-shadow-xl);
  border-color: var(--canvas-primary);
}

.entrance-card:hover::before {
  opacity: 0.05;
}

.entrance-icon {
  width: 72px;
  height: 72px;
  border-radius: 20px;
  background: linear-gradient(135deg, var(--canvas-primary) 0%, var(--canvas-primary-light) 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 20px;
  color: white;
  font-size: 28px;
  transition: all 0.3s ease;
  position: relative;
  z-index: 1;
}

.entrance-card:hover .entrance-icon {
  transform: scale(1.1) rotate(5deg);
  box-shadow: var(--canvas-shadow-lg);
}

.entrance-card h3 {
  color: var(--canvas-text-primary);
  font-size: 20px;
  font-weight: 600;
  margin: 0 0 12px;
  position: relative;
  z-index: 1;
  transition: color 0.3s ease;
}

.entrance-card:hover h3 {
  color: var(--canvas-primary);
}

.entrance-card p {
  color: var(--canvas-text-secondary);
  font-size: 15px;
  margin: 0;
  line-height: 1.6;
  position: relative;
  z-index: 1;
  transition: color 0.3s ease;
}

.entrance-card:hover p {
  color: var(--canvas-text-primary);
}

/* 响应式设计 */
@media (max-width: 768px) {
  .greeting-section {
    flex-direction: column;
    gap: 24px;
    text-align: center;
    padding: 32px 24px;
  }
  
  .greeting-content h1 {
    font-size: 32px;
  }
  
  .date-time {
    font-size: 16px;
  }
  
  .stats-grid {
    grid-template-columns: 1fr;
    gap: 16px;
  }
  
  .entrance-grid {
    grid-template-columns: 1fr;
    gap: 16px;
  }
  
  .stat-card,
  .entrance-card {
    padding: 24px 20px;
  }
  
  .stat-icon {
    width: 48px;
    height: 48px;
    font-size: 20px;
  }
  
  .stat-number {
    font-size: 28px;
  }
  
  .entrance-icon {
    width: 64px;
    height: 64px;
    font-size: 24px;
  }
}

/* 动画效果 */
@keyframes fadeInUp {
  from {
    opacity: 0;
    transform: translateY(30px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.stat-card,
.entrance-card {
  animation: fadeInUp 0.6s ease forwards;
}

.stat-card:nth-child(2) {
  animation-delay: 0.1s;
}

.stat-card:nth-child(3) {
  animation-delay: 0.2s;
}

.stat-card:nth-child(4) {
  animation-delay: 0.3s;
}

.entrance-card:nth-child(2) {
  animation-delay: 0.1s;
}

.entrance-card:nth-child(3) {
  animation-delay: 0.2s;
}

.entrance-card:nth-child(4) {
  animation-delay: 0.3s;
}
</style>