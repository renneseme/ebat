<template>
  <div id="app">
    <!-- 条件渲染：当不是登录页面时显示侧边栏和顶部导航 -->
    <div v-if="route.path !== '/login'" class="canvas-app">
      <el-container style="height: 100vh">
        <!-- 左侧边栏 -->
        <el-aside width="240px" class="sidebar">
          <div class="logo">
            <div class="logo-icon">
              <el-icon><Promotion /></el-icon>
            </div>
            <div class="logo-text">
              <h2>EBAT</h2>
              <p>邮件批量发送工具</p>
            </div>
          </div>
          
          <el-menu
            router
            class="sidebar-menu"
            :default-active="$route.path"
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
            <el-menu class="sidebar-menu">
              <el-menu-item @click="showSettings = true">
                <el-icon><Setting /></el-icon>
                <span>设置</span>
              </el-menu-item>
            </el-menu>
          </div>
        </el-aside>
        
        <!-- 主内容区 -->
        <el-container class="main-container">
          <el-header class="main-header" data-tauri-drag-region>
            <div class="header-left" @mousedown="handleDragStart">
              <!-- <h1>{{ pageTitle }}</h1> -->
            </div>
            <div class="header-right no-drag">
              <div class="window-controls">
                <button @click="minimize" class="wc-btn">
                  <el-icon><Minus /></el-icon>
                </button>
                <button @click="toggleMaximize" class="wc-btn">
                  <el-icon><FullScreen /></el-icon>
                </button>
                <button @click="closeWindow" class="wc-btn close">
                  <el-icon><Close /></el-icon>
                </button>
              </div>
            </div>
          </el-header>
          
          <el-main class="main-content">
            <router-view v-slot="{ Component }">
              <transition name="fade" mode="out-in">
                <component :is="Component" />
              </transition>
            </router-view>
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
  background-color: var(--canvas-bg-body);
  height: calc(100vh - 16px);
  overflow: hidden;
}

/* 侧边栏专用样式 */
.sidebar {
  background-color: var(--canvas-bg-sidebar);
  border-right: 1px solid var(--canvas-border-light);
  display: flex;
  flex-direction: column;
  z-index: 10;
}

.logo {
  padding: 32px 24px;
  display: flex;
  align-items: center;
  gap: 12px;
}

.logo-icon {
  width: 40px;
  height: 40px;
  background: linear-gradient(135deg, var(--primary-600), var(--primary-500));
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 20px;
  box-shadow: var(--canvas-shadow);
}

.logo-text h2 {
  color: var(--canvas-text-primary);
  font-weight: 700;
  font-size: 20px;
  margin: 0;
  line-height: 1.2;
}

.logo-text p {
  color: var(--canvas-text-secondary);
  font-size: 12px;
  margin: 2px 0 0;
}

/* 菜单样式优化 */
.sidebar-menu {
  flex: 1;
  padding: 0 12px;
}

/* 侧边栏底部 */
.sidebar-footer {
  padding: 16px 0;
  border-top: 1px solid var(--canvas-border-light);
}

/* 主内容区样式 */
.main-container {
  background-color: var(--canvas-bg-body);
  display: flex;
  flex-direction: column;
  height: 100vh;
}

.main-header {
  height: 40px;
  padding: 0 10px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  background-color: transparent;
}

.header-left h1 {
  color: var(--canvas-text-primary);
  font-weight: 600;
  font-size: 24px;
  margin: 0;
}

.header-right .window-controls {
  display: flex;
  gap: 8px;
}

.wc-btn {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  background: transparent;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--canvas-text-secondary);
  cursor: pointer;
  transition: all 0.2s ease;
}

.wc-btn:hover {
  background-color: var(--gray-200);
  color: var(--canvas-text-primary);
}

.wc-btn.close:hover {
  background-color: var(--canvas-error);
  color: white;
}

.main-content {
  padding: 32px;
  overflow-y: auto;
  height: calc(100vh - 64px);
}

/* 路由过渡动画 */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* 禁止拖拽区域 */
.no-drag {
  -webkit-app-region: no-drag;
}

[data-tauri-drag-region] {
  -webkit-app-region: drag;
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
  Close,
  Promotion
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