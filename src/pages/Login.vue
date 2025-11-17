<template>
  <div class="login-container">
    <div class="login-card">
      <div class="login-title">登录</div>
      <el-form @submit.prevent="submit">
        <el-form-item label="密码">
          <el-input v-model="password" type="password" placeholder="请输入密码" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="submit" class="login-button">进入</el-button>
        </el-form-item>
      </el-form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAppStore } from '@/stores/app'
import { getDb } from '@/services/db'
import { invoke } from '@tauri-apps/api/core'
import { ElMessage } from 'element-plus'

const router = useRouter()
const app = useAppStore()
const password = ref('')
const enabled = ref(false)
const hash = ref('')
const hint = ref('')

onMounted(async () => {
  const db = await getDb()
  const sec = await db.select<any[]>('SELECT * FROM security LIMIT 1')
  const s = sec[0]
  if (s) { enabled.value = !!s.enable_password_protect; hash.value = s.password_hash || ''; hint.value = s.password_hint || '' }
  if (!enabled.value) { app.setLoggedIn(true); router.replace('/dashboard') }
})

async function submit() {
  if (!enabled.value) { app.setLoggedIn(true); router.replace('/dashboard'); return }
  const ok = await invoke<boolean>('verify_password', { pwd: password.value, hash: hash.value })
  if (ok) { app.setLoggedIn(true); router.replace('/dashboard') }
  else { ElMessage.error('密码错误' + (hint.value ? `（提示：${hint.value}）` : '')) }
}
</script>

<style scoped>
/* 登录容器样式 - 全屏覆盖 */
.login-container {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999; /* 确保覆盖所有其他元素 */
}

/* 登录卡片样式 */
.login-card {
  background: white;
  border-radius: 12px;
  padding: 40px;
  width: 380px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
  transition: transform 0.3s ease, box-shadow 0.3s ease;
}

.login-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 15px 35px rgba(0, 0, 0, 0.25);
}

/* 登录标题 */
.login-title {
  font-size: 24px;
  font-weight: 600;
  text-align: center;
  margin-bottom: 24px;
  color: #1f2937;
}

/* 表单样式调整 */
:deep(.el-form) {
  width: 100%;
}

:deep(.el-input) {
  border-radius: 8px;
}

:deep(.el-form-item__label) {
  font-weight: 500;
  color: #374151;
}

/* 登录按钮 */
.login-button {
  width: 100%;
  height: 40px;
  font-size: 16px;
  border-radius: 8px;
  background: #4f46e5;
  border-color: #4f46e5;
  transition: all 0.3s ease;
}

.login-button:hover {
  background: #4338ca;
  border-color: #4338ca;
  transform: translateY(-1px);
}
</style>