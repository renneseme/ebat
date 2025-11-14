<template>
  <el-card>
    <div style="font-weight:600;margin-bottom:8px">密码保护</div>
    <el-form label-width="120px">
      <el-form-item label="启用密码保护">
        <el-switch v-model="enabled" />
      </el-form-item>
      <el-form-item label="新密码">
        <el-input v-model="pwd" type="password" />
      </el-form-item>
      <el-form-item label="提示语">
        <el-input v-model="hint" />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="save">保存</el-button>
      </el-form-item>
    </el-form>
  </el-card>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { getDb } from '@/services/db'
import { invoke } from '@tauri-apps/api/core'
import { ElMessage } from 'element-plus'

const enabled = ref(false)
const pwd = ref('')
const hint = ref('')

onMounted(async () => {
  const db = await getDb()
  const sec = await db.select<any[]>('SELECT * FROM security LIMIT 1')
  const s = sec[0]
  if (s) { enabled.value = !!s.enable_password_protect; hint.value = s.password_hint || '' }
})

async function save() {
  const db = await getDb()
  let hash = ''
  if (pwd.value) { hash = await invoke<string>('hash_password', { pwd: pwd.value }) }
  const sec = await db.select<any[]>('SELECT id FROM security LIMIT 1')
  if (sec.length) {
    await db.execute('UPDATE security SET enable_password_protect = $1, password_hash = $2, password_hint = $3 WHERE id = $4', [enabled.value ? 1 : 0, hash, hint.value, sec[0].id])
  } else {
    await db.execute('INSERT INTO security (enable_password_protect, password_hash, password_hint) VALUES ($1,$2,$3)', [enabled.value ? 1 : 0, hash, hint.value])
  }
  ElMessage.success('已保存')
}
</script>