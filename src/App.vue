<template>
  <div id="app">
    <el-container style="height: 100vh">
      <!-- 左侧边栏 -->
      <el-aside width="240px" class="sidebar">
        <div class="logo">
          <h2>EBAT</h2>
          <p>邮件批量发送工具</p>
        </div>
        
        <el-menu
          router
          class="sidebar-menu"
          :default-active="$route.path"
          background-color="transparent"
          text-color="#e8eaed"
          active-text-color="#ffffff"
        >
          <el-menu-item index="/dashboard">
            <el-icon><HomeFilled /></el-icon>
            <span>首页</span>
          </el-menu-item>
          
          <el-menu-item index="/config">
            <el-icon><MessageBox /></el-icon>
            <span>邮箱配置</span>
          </el-menu-item>
          
          <el-menu-item index="/import">
            <el-icon><Upload /></el-icon>
            <span>导入邮件</span>
          </el-menu-item>
          
          <el-menu-item index="/queue">
            <el-icon><List /></el-icon>
            <span>发送队列</span>
          </el-menu-item>
          
          <el-menu-item index="/history">
            <el-icon><Clock /></el-icon>
            <span>历史明细</span>
          </el-menu-item>
        </el-menu>
        
        <!-- 底部设置 -->
        <div class="sidebar-footer">
          <el-menu
            router
            class="sidebar-menu-footer"
            background-color="transparent"
            text-color="#e8eaed"
          >
            <el-menu-item index="/settings">
              <el-icon><Setting /></el-icon>
              <span>设置</span>
            </el-menu-item>
          </el-menu>
        </div>
      </el-aside>
      
      <!-- 主内容区 -->
      <el-container>
        <el-header class="main-header">
          <div class="header-left">
            <h1>{{ pageTitle }}</h1>
          </div>
          <div class="header-right">
            <el-button type="primary" @click="refreshData">
              <el-icon><Refresh /></el-icon>
              刷新
            </el-button>
          </div>
        </el-header>
        
        <el-main class="main-content">
          <router-view />
        </el-main>
      </el-container>
    </el-container>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { 
  HomeFilled, 
  MessageBox, 
  Upload, 
  List, 
  Clock, 
  Setting,
  Refresh
} from '@element-plus/icons-vue'
import { useAppStore } from '@/stores/app'
import { getActiveEmailConfig } from '@/services/db'
import { decrypt } from '@/utils/crypto'

const route = useRoute()
const app = useAppStore()

// 应用初始化函数
async function initializeApp() {
  try {
    // 获取激活的邮箱配置
    const activeConfig = await getActiveEmailConfig()
    
    if (activeConfig) {
      // 解密密码并设置SMTP配置
      const decryptedPassword = await decrypt(activeConfig.smtp_secret_enc)
      
      app.setSmtpSettings({
        email_address: activeConfig.email_address,
        smtp_host: activeConfig.smtp_host,
        smtp_port: activeConfig.smtp_port,
        protocol: activeConfig.protocol,
        smtp_user: activeConfig.smtp_user,
        smtp_secret: decryptedPassword,
      })
      
      console.log('已加载SMTP配置:', activeConfig.email_address)
    } else {
      console.log('未找到激活的邮箱配置')
    }
  } catch (error) {
    console.error('应用初始化失败:', error)
  }
}

// 在组件挂载后初始化应用
onMounted(() => {
  initializeApp()
})

// 计算页面标题
const pageTitle = computed(() => {
  const titles: Record<string, string> = {
    '/dashboard': '首页',
    '/config': '邮箱配置',
    '/import': '导入邮件',
    '/queue': '发送队列',
    '/history': '历史明细',
    '/settings': '设置',
    '/login': '登录'
  }
  return titles[route.path] || 'EBAT'
})

// 刷新数据
const refreshData = () => {
  // 触发数据刷新事件
  window.location.reload()
}
</script>

<style scoped>
/* 全局样式重置 */
html, body, #app {
  height: 100%;
  margin: 0;
  padding: 0;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}

/* 侧边栏样式 */
.sidebar {
  background: linear-gradient(180deg, #1e3a8a 0%, #3730a3 100%);
  display: flex;
  flex-direction: column;
  position: relative;
  box-shadow: 2px 0 8px rgba(0, 0, 0, 0.1);
}

.logo {
  text-align: center;
  padding: 32px 20px 24px;
  color: white;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.logo h2 {
  margin: 0;
  font-size: 24px;
  font-weight: 700;
  letter-spacing: 2px;
}

.logo p {
  margin: 8px 0 0;
  font-size: 12px;
  opacity: 0.8;
}

/* 侧边栏菜单 */
.sidebar-menu {
  flex: 1;
  border: none;
  padding-top: 16px;
}

.sidebar-menu .el-menu-item {
  height: 48px;
  line-height: 48px;
  margin: 2px 16px;
  border-radius: 8px;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
}

.sidebar-menu .el-menu-item:hover {
  background-color: rgba(255, 255, 255, 0.1) !important;
}

.sidebar-menu .el-menu-item.is-active {
  background-color: rgba(255, 255, 255, 0.2) !important;
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2);
}

.sidebar-menu .el-icon {
  margin-right: 12px;
  font-size: 16px;
}

/* 底部菜单 */
.sidebar-footer {
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  padding: 16px 0;
}

.sidebar-menu-footer .el-menu-item {
  height: 44px;
  line-height: 44px;
  margin: 2px 16px;
  border-radius: 8px;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
}

.sidebar-menu-footer .el-menu-item:hover {
  background-color: rgba(255, 255, 255, 0.1) !important;
}

.sidebar-menu-footer .el-icon {
  margin-right: 12px;
  font-size: 16px;
}

/* 主内容区 */
.main-header {
  background: white;
  border-bottom: 1px solid #e8eaed;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 32px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.1);
}

.header-left h1 {
  margin: 0;
  font-size: 24px;
  font-weight: 600;
  color: #1f2937;
}

.main-content {
  background: #f8fafc;
  padding: 32px;
  overflow-y: auto;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .sidebar {
    width: 200px !important;
  }
  
  .main-content {
    padding: 16px;
  }
  
  .main-header {
    padding: 0 16px;
  }
}
</style>