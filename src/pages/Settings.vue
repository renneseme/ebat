<template>
  <el-dialog
    v-model="dialogVisible"
    title="系统设置"
    width="70%"
    :close-on-click-modal="false"
    :destroy-on-close="true"
  >
    <div class="settings-container">
      <!-- 左侧菜单 -->
      <div class="settings-menu">
        <el-menu
          v-model:active="activeMenu"
          class="settings-menu-list"
          @select="handleMenuSelect"
        >
          <el-menu-item index="password">
            <el-icon><Lock /></el-icon>
            <span>密码保护</span>
          </el-menu-item>
          <el-menu-item index="about">
            <el-icon><InfoFilled /></el-icon>
            <span>关于</span>
          </el-menu-item>
        </el-menu>
      </div>

      <!-- 右侧内容区 -->
      <div class="settings-content">
        <!-- 密码保护设置 -->
        <div v-if="activeMenu === 'password'" class="settings-section">
          <h3>密码保护</h3>
          <el-form :model="passwordForm" label-width="120px">
            <el-form-item label="启用">
              <el-switch v-model="passwordForm.enabled" />
            </el-form-item>
            
            <el-form-item label="密码" v-if="passwordForm.enabled">
              <el-input
                v-model="passwordForm.password"
                type="password"
                placeholder="请输入密码"
                show-password
              />
            </el-form-item>
            
            <el-form-item>
              <el-button type="primary" @click="savePasswordSettings">
                保存设置
              </el-button>
            </el-form-item>
          </el-form>
        </div>

        <!-- 关于信息 -->
        <div v-if="activeMenu === 'about'" class="settings-section">
          <h3>关于 EBAT</h3>
          <div class="about-content">
            <p><strong>EBAT 邮件批量发送工具</strong></p>
            <p>作者：R（微信号：renneseme）</p>
            <p>版本：v0.0.1</p>
            <p>构建时间：2025-11-18</p>
            <p>功能特性：</p>
            <ul>
              <li>支持多种邮件服务器配置</li>
              <li>批量发送邮件功能</li>
              <li>发送队列管理</li>
              <li>历史记录查询</li>
              <li>安全密码保护</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, watch, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Lock, InfoFilled } from '@element-plus/icons-vue'
import { getPasswordSettings, updatePasswordSettings } from '../services/db'

// 定义props和emit
interface Props {
  modelValue: boolean
}

interface Emits {
  (e: 'update:modelValue', value: boolean): void
}

const props = defineProps<Props>()
const emit = defineEmits<Emits>()

// 响应式数据
const activeMenu = ref('password')
const passwordForm = ref({
  enabled: false,
  password: ''
})

// 组件挂载时从数据库加载密码保护设置
const loadPasswordSettings = async () => {
  try {
    const settings = await getPasswordSettings()
    passwordForm.value.enabled = settings.enabled
    passwordForm.value.password = settings.password // 这里会是空字符串，因为安全考虑不返回实际密码
  } catch (error) {
    console.error('加载密码保护设置失败:', error)
    ElMessage.error('加载设置失败')
  }
}

onMounted(() => {
  loadPasswordSettings()
})

// 计算属性：弹窗显示状态
const dialogVisible = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

// 监听弹窗关闭，重置状态
watch(dialogVisible, (newVal) => {
  if (!newVal) {
    // 弹窗关闭时重置到默认状态
    activeMenu.value = 'password'
  }
})

// 菜单选择处理
const handleMenuSelect = (key: string) => {
  activeMenu.value = key
}

// 保存密码设置
const savePasswordSettings = async () => {
  try {
    if (passwordForm.value.enabled && !passwordForm.value.password) {
      ElMessage.warning('启用密码保护时必须设置密码')
      return
    }
    
    await updatePasswordSettings({
      enabled: passwordForm.value.enabled,
      password: passwordForm.value.password
    })
    
    ElMessage.success('密码设置已保存')
  } catch (error) {
    ElMessage.error('保存失败')
    console.error(error)
  }
}
</script>

<style scoped>
.settings-container {
  display: flex;
  height: 500px;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  overflow: hidden;
}

/* 左侧菜单 */
.settings-menu {
  width: 200px;
  background-color: #fafafa;
  border-right: 1px solid #e4e7ed;
}

.settings-menu-list {
  border: none;
  height: 100%;
}

.settings-menu-list .el-menu-item {
  height: 48px;
  line-height: 48px;
  display: flex;
  align-items: center;
  padding-left: 20px !important;
}

.settings-menu-list .el-menu-item:hover {
  background-color: #f0f9ff;
  color: #409eff;
}

.settings-menu-list .el-menu-item.is-active {
  background-color: #ecf5ff;
  color: #409eff;
  border-right: 3px solid #409eff;
}

.settings-menu-list .el-icon {
  margin-right: 12px;
}

/* 右侧内容区 */
.settings-content {
  flex: 1;
  padding: 24px;
  overflow-y: auto;
}

.settings-section h3 {
  margin: 0 0 24px 0;
  font-size: 18px;
  font-weight: 600;
  color: #303133;
  border-bottom: 1px solid #e4e7ed;
  padding-bottom: 12px;
}

.about-content {
  line-height: 1.8;
  color: #606266;
}

.about-content ul {
  margin: 12px 0;
  padding-left: 20px;
}

.about-content li {
  margin: 8px 0;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .settings-container {
    flex-direction: column;
    height: auto;
    min-height: 400px;
  }
  
  .settings-menu {
    width: 100%;
    border-right: none;
    border-bottom: 1px solid #e4e7ed;
  }
  
  .settings-menu-list {
    display: flex;
  }
  
  .settings-menu-list .el-menu-item {
    flex: 1;
    text-align: center;
    justify-content: center;
  }
  
  .settings-content {
    padding: 16px;
  }
}
</style>