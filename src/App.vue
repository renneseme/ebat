<template>
  <div id="app">
    <!-- 条件渲染：当不是登录页面时显示侧边栏和顶部导航 -->
    <div v-if="route.path !== '/login'" class="canvas-app">
      <el-container style="height: calc(100vh - 16px)">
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
              class="sidebar-menu-footer"
              background-color="transparent"
              text-color="#e8eaed"
            >
              <el-menu-item @click="showSettings = true">
                <el-icon><Setting /></el-icon>
                <span>设置</span>
              </el-menu-item>
            </el-menu>
          </div>
        </el-aside>
        
        <!-- 主内容区 -->
        <el-container>
          <el-header class="main-header" data-tauri-drag-region>
            <div class="header-left" @mousedown="handleDragStart">
              <h1>{{ pageTitle }}</h1>
            </div>
            <div class="header-right no-drag">
              <div class="window-controls">
                <el-button text @click="minimize" class="wc-btn">
                  <el-icon><Minus /></el-icon>
                </el-button>
                <el-button text @click="toggleMaximize" class="wc-btn">
                  <el-icon><FullScreen /></el-icon>
                </el-button>
                <el-button text @click="closeWindow" class="wc-btn close">
                  <el-icon><Close /></el-icon>
                </el-button>
              </div>
            </div>
          </el-header>
          
          <el-main class="main-content">
            <router-view />
          </el-main>
        </el-container>
      </el-container>
      
      <!-- 全局设置弹窗 -->
      <Settings v-model="showSettings" />
    </div>
    
    <!-- 当是登录页面时，直接渲染路由视图 -->
    <router-view v-else />
  </div>
</template>

<style scoped>
/* Canvas应用容器 */
.canvas-app {
  background: var(--canvas-bg-secondary);
  min-height: calc(100vh - 16px);
}

/* 侧边栏专用样式 */
.sidebar {
  background: linear-gradient(180deg, var(--canvas-bg-sidebar) 0%, #111827 100%) !important;
  border-right: 1px solid var(--canvas-border-medium);
  box-shadow: 2px 0 10px rgba(0, 0, 0, 0.1);
}

.logo {
  padding: 24px 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  margin-bottom: 8px;
}

.logo h2 {
  color: var(--canvas-text-inverse);
  font-weight: 700;
  font-size: 28px;
  margin: 0 0 4px;
  letter-spacing: -0.025em;
}

.logo p {
  color: var(--canvas-gray-400);
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.15em;
  margin: 0;
}

/* 菜单样式优化 */
.sidebar-menu {
  background: transparent !important;
  border: none !important;
  padding: 0 8px;
}

.sidebar-menu-footer {
  background: transparent !important;
  border: none !important;
  padding: 0 8px;
}

/* 主内容区样式 */
.main-content {
  background: var(--canvas-bg-secondary);
  padding: 24px;
  overflow-y: auto;
}

.main-header {
  background: rgba(255, 255, 255, 0.95) !important;
  backdrop-filter: blur(20px);
  border-bottom: 1px solid var(--canvas-border-light);
  padding: 0 24px;
  height: 64px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.header-left h1 {
  color: var(--canvas-text-primary);
  font-weight: 600;
  font-size: 20px;
  margin: 0;
}

.header-right .window-controls {
  display: flex;
  gap: 4px;
}

.wc-btn {
  width: 40px !important;
  height: 40px !important;
  border-radius: 8px !important;
  background: transparent !important;
  border: none !important;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease !important;
  font-size: 16px;
}

.wc-btn:hover {
  background-color: var(--canvas-gray-100) !important;
  transform: scale(1.05);
}

.wc-btn.close:hover {
  background-color: var(--canvas-error) !important;
  color: white !important;
}

/* 侧边栏底部 */
.sidebar-footer {
  position: absolute;
  bottom: 16px;
  left: 0;
  right: 0;
  padding: 0 8px;
}
</style>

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
  Minus,
  FullScreen,
  Close
} from '@element-plus/icons-vue'
import { useAppStore } from '@/stores/app'
import { getActiveEmailConfig } from '@/services/db'
import { decrypt } from '@/utils/crypto'
import { getCurrentWindow } from '@tauri-apps/api/window'
import Settings from './pages/Settings.vue'

const route = useRoute()
const app = useAppStore()

// 设置弹窗显示状态
const showSettings = ref(false)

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
  
  // 为拖动区域添加事件监听器
  const dragRegion = document.querySelector('[data-tauri-drag-region]')
  if (dragRegion) {
    dragRegion.addEventListener('dblclick', () => {
      // 双击标题栏区域最大化/还原窗口
      win.isMaximized().then(isMaximized => {
        if (isMaximized) {
          win.unmaximize()
        } else {
          win.maximize()
        }
      })
    })
  }
})

// 拖动处理函数
const handleDragStart = async (e: MouseEvent) => {
  // 只在标题栏区域启用拖动
  if (e.button === 0) { // 左键点击
    try {
      // 尝试使用正确的拖动方式
      await win.startDragging()
    } catch (error) {
      console.error('拖动窗口失败:', error)
    }
  }
}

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

const win = getCurrentWindow()
const minimize = () => { win.minimize() }
const toggleMaximize = async () => {
  if (await win.isMaximized()) 
    await win.unmaximize()
  else 
    await win.maximize()
}
const closeWindow = () => { win.close() }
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

.sidebar-menu-footer {
  border: none;
}

.sidebar-menu-footer .el-menu-item {
  height: 44px;
  line-height: 44px;
  margin: 0 16px;
  border-radius: 6px;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
}

.sidebar-menu-footer .el-menu-item:hover {
  background-color: rgba(255, 255, 255, 0.1) !important;
}

.sidebar-menu-footer .el-icon {
  margin-right: 10px;
  font-size: 16px;
}

/* 主内容区 */
.main-header {
  background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
  border-bottom: 1px solid #e2e8f0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.header-left h1 {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  color: #1e293b;
  letter-spacing: 0.5px;
}

.header-right {
  display: flex;
  align-items: center;
}

.window-controls {
  display: flex;
  gap: 8px;
}

.wc-btn {
  width: 32px;
  height: 32px;
  border-radius: 6px;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  justify-content: center;
}

.wc-btn:hover {
  background-color: rgba(0, 0, 0, 0.05);
}

.wc-btn.close:hover {
  background-color: #ef4444;
  color: white;
}

.main-content {
  background: #f8fafc;
  padding: 24px;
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
  
  .header-left h1 {
    font-size: 18px;
  }
}

@media (max-width: 576px) {
  .sidebar {
    width: 180px !important;
  }
  
  .logo {
    padding: 24px 16px 16px;
  }
  
  .logo h2 {
    font-size: 20px;
  }
  
  .window-controls {
    gap: 4px;
  }
  
  .wc-btn {
    width: 28px;
    height: 28px;
  }
}

/* 禁止拖拽区域 */
.no-drag {
  -webkit-app-region: no-drag;
}

[data-tauri-drag-region] {
  -webkit-app-region: drag;
}
</style>