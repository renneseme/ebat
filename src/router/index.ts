import { createRouter, createWebHashHistory } from 'vue-router'
import Login from '../pages/Login.vue'
import Dashboard from '../pages/Dashboard.vue'
import Config from '../pages/Config.vue'
import Import from '../pages/Import.vue'
import Queue from '../pages/Queue.vue'
import History from '../pages/History.vue'
import Settings from '../pages/Settings.vue'

const routes = [
  { path: '/', redirect: '/dashboard' },
  { path: '/login', component: Login },
  { path: '/dashboard', component: Dashboard },
  { path: '/config', component: Config },
  { path: '/import', component: Import },
  { path: '/queue', component: Queue },
  { path: '/history', component: History },
  { path: '/settings', component: Settings }
]

const router = createRouter({ history: createWebHashHistory(), routes })
export default router