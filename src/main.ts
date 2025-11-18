import { createApp } from 'vue'
import { createPinia } from 'pinia'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import './assets/canvas-theme.css'
import App from './App.vue'
import router from './router'
import { useAppStore } from './stores/app'
import { getDb } from './services/db'

const app = createApp(App)
app.use(createPinia())
app.use(router)
app.use(ElementPlus)

// 添加路由导航守卫，检查密码保护状态
router.beforeEach(async (to, from, next) => {
  const appStore = useAppStore()
  
  // 如果是登录页面，直接放行
  if (to.path === '/login') {
    next()
    return
  }
  
  // 检查是否已登录
  if (!appStore.loggedIn) {
    try {
      // 获取数据库连接
      const db = await getDb()
      // 查询密码保护设置
      const securitySettings = await db.select<any[]>('SELECT * FROM security LIMIT 1')
      
      // 如果密码保护已启用，重定向到登录页面
      if (securitySettings.length > 0 && securitySettings[0].enable_password_protect) {
        next('/login')
        return
      }
      
      // 如果密码保护未启用，自动设置为已登录
      appStore.setLoggedIn(true)
    } catch (error) {
      console.error('检查密码保护设置失败:', error)
      // 出错时默认允许访问
      next()
      return
    }
  }
  
  // 已登录或无需登录时，继续导航
  next()
})

// 初始化检查登录状态
async function initializeApp() {
  try {
    const appStore = useAppStore()
    const db = await getDb()
    const securitySettings = await db.select<any[]>('SELECT * FROM security LIMIT 1')
    
    // 如果密码保护未启用，自动设置为已登录
    if (securitySettings.length === 0 || !securitySettings[0].enable_password_protect) {
      appStore.setLoggedIn(true)
    }
  } catch (error) {
    console.error('初始化应用失败:', error)
  }
}

// 初始化应用
initializeApp().then(() => {
  // 挂载应用
  app.mount('#app')
})