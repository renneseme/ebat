<template>
  <div style="display:flex;align-items:center;justify-content:center;height:100%">
    <el-card style="width:360px">
      <div style="font-size:18px;margin-bottom:12px">登录</div>
      <el-form @submit.prevent="submit">
        <el-form-item label="密码">
          <el-input v-model="password" type="password" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="submit">进入</el-button>
        </el-form-item>
      </el-form>
    </el-card>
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