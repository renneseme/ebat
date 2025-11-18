<template>
  <div class="config-page">
    <div class="page-header">
      <h2>邮箱配置</h2>
      <p>管理多个邮箱配置，但只能启用一个</p>
    </div>

    <el-card class="content-card">
      <template #header>
        <div class="card-header">
          <span>邮箱配置列表</span>
          <el-button @click="showAddDialog = true" type="primary">
            <el-icon><Plus /></el-icon>
            添加配置
          </el-button>
        </div>
      </template>

      <el-table
        :data="configs"
        style="width: 100%"
        class="flat-table"
        stripe
        v-loading="loading"
      >
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column
          prop="email_address"
          label="邮箱地址"
          min-width="230"
        />
        <el-table-column prop="smtp_host" label="SMTP服务器" min-width="150" />
        <el-table-column prop="smtp_port" label="端口" width="100" />
        <el-table-column prop="protocol" label="协议" width="100">
          <template #default="{ row }">
            <el-tag size="small" :type="getProtocolType(row.protocol)">
              {{ getProtocolText(row.protocol) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="smtp_user" label="用户名" min-width="230" />
        <el-table-column prop="is_active" label="状态" width="120">
          <template #default="{ row }">
            <el-switch
              v-model="row.is_active"
              @click="handleToggleActive(row)"
              inline-prompt
              :active-value="1"
              :inactive-value="0"
              active-text="已启用"
              inactive-text="已禁用"
              active-color="#13ce66"
              inactive-color="#bfbfbf"
            />
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="创建时间" width="230">
          <template #default="{ row }">
            {{ new Date(row.created_at).toLocaleString() }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="300" fixed="right">
          <template #default="{ row }">
            <div style="display: flex; gap: 5px">
              <el-button size="small" @click="editConfig(row)">
                <el-icon><Edit /></el-icon>
                编辑
              </el-button>
              <el-button size="small" @click="testConfig(row)" type="primary">
                <el-icon><Connection /></el-icon>
                测试
              </el-button>
              <el-button size="small" @click="deleteConfig(row)" type="danger">
                <el-icon><Delete /></el-icon>
                删除
              </el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 添加/编辑配置对话框 -->
    <el-dialog
      v-model="showAddDialog"
      :title="editingConfig ? '编辑配置' : '添加配置'"
      width="600px"
      @close="resetForm"
    >
      <el-form
        ref="configFormRef"
        :model="configForm"
        :rules="configRules"
        label-width="120px"
        class="config-form"
      >
        <el-form-item label="邮箱地址" prop="email_address">
          <el-input
            v-model="configForm.email_address"
            placeholder="请输入邮箱地址"
          />
        </el-form-item>
        <el-form-item label="SMTP服务器" prop="smtp_host">
          <el-input
            v-model="configForm.smtp_host"
            placeholder="请输入SMTP服务器地址"
          />
        </el-form-item>
        <el-form-item label="端口" prop="smtp_port">
          <el-input-number
            v-model="configForm.smtp_port"
            :min="1"
            :max="65535"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="协议" prop="protocol">
          <el-select v-model="configForm.protocol" style="width: 100%">
            <el-option label="SSL/TLS" value="ssl" />
            <el-option label="STARTTLS" value="starttls" />
            <el-option label="明文" value="plain" />
          </el-select>
        </el-form-item>
        <el-form-item label="用户名" prop="smtp_user">
          <el-input v-model="configForm.smtp_user" placeholder="请输入用户名" />
        </el-form-item>
        <el-form-item label="授权码/密码" prop="smtp_secret">
          <el-input
            v-model="configForm.smtp_secret"
            type="password"
            placeholder="请输入授权码或密码"
            show-password
          />
        </el-form-item>
        <el-form-item label="是否启用" v-if="configForm.id">
          <el-switch
            v-model="configForm.is_active"
            :active-value="1"
            :inactive-value="0"
          />
        </el-form-item>
      </el-form>

      <template #footer>
        <div class="dialog-footer">
          <el-button @click="showAddDialog = false">取消</el-button>
          <el-button type="primary" @click="saveConfig" :loading="saving"
            >保存</el-button
          >
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import {
  Plus,
  Edit,
  Connection,
  MoreFilled,
  Delete,
} from "@element-plus/icons-vue";
import { useAppStore } from "@/stores/app";
import {
  getEmailConfigs,
  getActiveEmailConfig,
  addEmailConfig,
  updateEmailConfig,
  deleteEmailConfig,
  setActiveEmailConfig,
  type EmailConfig,
} from "@/services/db";
import { invoke } from "@tauri-apps/api/core";
import { decrypt, encrypt } from "@/utils/crypto";

const app = useAppStore();

// 数据
const configs = ref<EmailConfig[]>([]);
const loading = ref(false);
const saving = ref(false);
const showAddDialog = ref(false);
const editingConfig = ref<EmailConfig | null>(null);
const configFormRef = ref();

const configForm = ref<EmailConfig & { smtp_secret: string }>({
  id: undefined,
  email_address: "",
  smtp_host: "",
  smtp_port: 587,
  protocol: "starttls",
  smtp_user: "",
  smtp_secret_enc: "",
  smtp_secret: "",
  is_active: 0,
  created_at: undefined,
  updated_at: undefined,
});

const configRules = {
  email_address: [
    { required: true, message: "请输入邮箱地址", trigger: "blur" },
    { type: "email", message: "请输入正确的邮箱地址", trigger: "blur" },
  ],
  smtp_host: [
    { required: true, message: "请输入SMTP服务器地址", trigger: "blur" },
  ],
  smtp_port: [{ required: true, message: "请输入端口号", trigger: "blur" }],
  smtp_user: [{ required: true, message: "请输入用户名", trigger: "blur" }],
  smtp_secret: [
    { required: true, message: "请输入授权码或密码", trigger: "blur" },
  ],
  protocol: [{ required: true, message: "请选择协议", trigger: "change" }],
};

// 加载配置列表
const loadConfigs = async () => {
  try {
    loading.value = true;
    configs.value = await getEmailConfigs();
    console.log('loadConfigs', configs.value)
  } catch (error) {
    ElMessage.error("加载配置列表失败");
  } finally {
    loading.value = false;
  }
};

// 编辑配置
const editConfig = (config: EmailConfig) => {
  editingConfig.value = config;
  Object.assign(configForm.value, {
    ...config,
    smtp_secret: "", // 不显示存储的密码
  });
  showAddDialog.value = true;
};

// 切换启用状态（只能启用一个）
const toggleActive = async (config: EmailConfig) => {
  try {
    if (!config.id) return;

    console.log('toggleActive', config.is_active)
    await setActiveEmailConfig(config.id);

    // 重新加载配置列表以确保数据一致性
    await loadConfigs();

    // 获取激活配置的SMTP设置
    const activeConfig = configs.value.find(item => item.is_active);
    if (activeConfig) {
      try {
        // 解密密码
        const decryptedPassword = await decrypt(activeConfig.smtp_secret_enc);

        app.setSmtpSettings({
          email_address: activeConfig.email_address,
          smtp_host: activeConfig.smtp_host,
          smtp_port: activeConfig.smtp_port,
          protocol: activeConfig.protocol,
          smtp_user: activeConfig.smtp_user,
          smtp_secret: decryptedPassword,
        });
      } catch (error) {
        console.error("获取SMTP设置失败:", error);
        ElMessage.error("获取SMTP设置失败，请重新配置");
      }
    }

    ElMessage.success(`已启用 ${config.email_address}`);
  } catch (error) {
    ElMessage.error("切换状态失败");
  }
};

// 处理状态列的开关切换
const handleToggleActive = async (config: EmailConfig) => {
  try {
    await toggleActive(config);
  } catch (error) {
    ElMessage.error("切换状态失败");
    // 重新加载配置以恢复正确状态
    await loadConfigs();
  }
};

// 测试配置
const testConfig = async (config: EmailConfig) => {
  try {
    // 如果是已存储的配置，使用真实的密码
    let password = config.smtp_secret_enc;
    if (!password) {
      // 如果是新配置且未加密，尝试从当前表单获取
      return;
    }

    // 解密密码
    const decryptedPassword = await decrypt(password);

    await invoke("test_smtp", {
      settings: {
        email_address: config.email_address,
        smtp_host: config.smtp_host,
        smtp_port: config.smtp_port,
        protocol: config.protocol,
        smtp_user: config.smtp_user,
        smtp_secret: decryptedPassword,
      },
    });
    ElMessage.success(`连接 ${config.email_address} 成功`);
  } catch (e: any) {
    ElMessage.error(`连接失败：${e?.toString?.() ?? e}`);
  }
};

// 删除配置
const deleteConfig = async (config: EmailConfig) => {
  try {
    if (!config.id) return;

    await ElMessageBox.confirm(
      `确定要删除配置 "${config.email_address}" 吗？`,
      "确认删除",
      {
        confirmButtonText: "删除",
        cancelButtonText: "取消",
        type: "warning",
      }
    );

    await deleteEmailConfig(config.id);

    // 重新加载配置列表以确保数据一致性
    await loadConfigs();

    // ElMessage.success("删除成功");
  } catch {
    // 用户取消删除
  }
};

// 保存配置
const saveConfig = async () => {
  try {
    if (!configFormRef.value) return;

    await configFormRef.value.validate();
    saving.value = true;

    if (editingConfig.value && editingConfig.value.id) {
      // 编辑模式
      const configData: EmailConfig = {
        id: editingConfig.value.id,
        email_address: configForm.value.email_address,
        smtp_host: configForm.value.smtp_host,
        smtp_port: configForm.value.smtp_port,
        protocol: configForm.value.protocol,
        smtp_user: configForm.value.smtp_user,
        smtp_secret_enc: configForm.value.smtp_secret
          ? await encrypt(configForm.value.smtp_secret)
          : editingConfig.value.smtp_secret_enc,
        is_active: configForm.value.is_active,
        created_at: editingConfig.value.created_at,
        updated_at: new Date().toISOString(),
      };

      await updateEmailConfig(configData);

      // ElMessage.success("更新成功");
    } else {
      // 新增模式
      const configData: EmailConfig = {
        email_address: configForm.value.email_address,
        smtp_host: configForm.value.smtp_host,
        smtp_port: configForm.value.smtp_port,
        protocol: configForm.value.protocol,
        smtp_user: configForm.value.smtp_user,
        smtp_secret_enc: await encrypt(configForm.value.smtp_secret),
        is_active: configForm.value.is_active,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      await addEmailConfig(configData);

      // ElMessage.success("添加成功");
    }

    // 重新加载配置列表以确保数据一致性
    await loadConfigs();

    showAddDialog.value = false;
    resetForm();
  } catch (error) {
    ElMessage.error("保存失败");
  } finally {
    saving.value = false;
  }
};

// 重置表单
const resetForm = () => {
  editingConfig.value = null;
  configForm.value = {
    id: undefined,
    email_address: "",
    smtp_host: "",
    smtp_port: 587,
    protocol: "starttls",
    smtp_user: "",
    smtp_secret_enc: "",
    smtp_secret: "",
    is_active: 0,
    created_at: undefined,
    updated_at: undefined,
  };
  configFormRef.value?.clearValidate();
};

// 获取协议类型
const getProtocolType = (protocol: string) => {
  switch (protocol) {
    case "ssl":
      return "success";
    case "starttls":
      return "warning";
    case "plain":
      return "info";
    default:
      return "info";
  }
};

// 获取协议文本
const getProtocolText = (protocol: string) => {
  switch (protocol) {
    case "ssl":
      return "SSL/TLS";
    case "starttls":
      return "STARTTLS";
    case "plain":
      return "明文";
    default:
      return protocol;
  }
};

// 加载激活的配置
const loadActiveConfig = async () => {
  try {
    const activeConfig = await getActiveEmailConfig();
    if (activeConfig) {
      app.setSmtpSettings({
        email_address: activeConfig.email_address,
        smtp_host: activeConfig.smtp_host,
        smtp_port: activeConfig.smtp_port,
        protocol: activeConfig.protocol,
        smtp_user: activeConfig.smtp_user,
        smtp_secret: "stored",
      });
    }
  } catch (error) {
    console.error("Failed to load active config:", error);
  }
};


onMounted(() => {
  loadConfigs();
  loadActiveConfig();
});

onUnmounted(() => {
});
</script>

<style scoped>
/* Canvas风格配置页面样式 */
.config-page {
  max-width: 1400px;
  margin: 0 auto;
  padding: 0;
}

/* Canvas风格页面头部 */
.page-header {
  margin-bottom: 32px;
  position: relative;
  padding-left: 16px;
}

.page-header::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 4px;
  background: linear-gradient(135deg, var(--canvas-primary) 0%, var(--canvas-primary-light) 100%);
  border-radius: 2px;
}

.page-header h2 {
  font-size: 32px;
  font-weight: 800;
  color: var(--canvas-text-primary);
  margin: 0 0 12px;
  letter-spacing: -0.025em;
  line-height: 1.2;
}

.page-header p {
  color: var(--canvas-text-secondary);
  font-size: 16px;
  margin: 0;
  font-weight: 500;
}

/* Canvas风格卡片容器 */
.content-card {
  background: var(--canvas-bg-primary);
  border: 1px solid var(--canvas-border-light);
  border-radius: 20px;
  box-shadow: var(--canvas-shadow-sm);
  overflow: hidden;
  transition: all 0.3s ease;
}

.content-card:hover {
  box-shadow: var(--canvas-shadow-lg);
  border-color: var(--canvas-primary-light);
}

.content-card :deep(.el-card__header) {
  background: var(--canvas-bg-secondary);
  border-bottom: 1px solid var(--canvas-border-light);
  padding: 24px 28px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 18px;
  font-weight: 700;
  color: var(--canvas-text-primary);
}

.content-card :deep(.el-card__body) {
  padding: 0;
}

/* Canvas风格表格 */
.flat-table {
  overflow: hidden;
}

.flat-table :deep(.el-table__header) {
  background: var(--canvas-bg-secondary);
  border-bottom: 2px solid var(--canvas-border-light);
}

.flat-table :deep(.el-table__header th) {
  background: var(--canvas-bg-secondary);
  border-bottom: none;
  color: var(--canvas-text-primary);
  font-weight: 600;
  font-size: 14px;
  padding: 20px 16px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.flat-table :deep(.el-table__body tr) {
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  border-bottom: 1px solid var(--canvas-border-subtle);
}

.flat-table :deep(.el-table__body tr:hover) {
  background: var(--canvas-bg-secondary);
  transform: translateX(2px);
  box-shadow: var(--canvas-shadow-sm);
}

.flat-table :deep(.el-table__body tr:last-child) {
  border-bottom: none;
}

.flat-table :deep(.el-table__body td) {
  padding: 20px 16px;
  border-bottom: none;
  font-size: 15px;
  color: var(--canvas-text-primary);
  vertical-align: middle;
}

.flat-table
  :deep(.el-table--striped .el-table__body tr.el-table__row--striped td) {
  background: var(--canvas-bg-subtle);
}

.flat-table :deep(.el-table--striped .el-table__body tr.el-table__row--striped:hover td) {
  background: var(--canvas-bg-secondary);
}

/* 协议标签样式 */
.flat-table :deep(.el-tag) {
  border-radius: 8px;
  font-weight: 600;
  padding: 6px 12px;
  font-size: 12px;
  border: none;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  box-shadow: var(--canvas-shadow-sm);
}

/* 状态开关样式 */
.flat-table :deep(.el-switch) {
  --el-switch-on-color: var(--canvas-success);
  --el-switch-off-color: var(--canvas-text-secondary);
}

/* 操作按钮样式 */
.flat-table :deep(.el-button) {
  border-radius: 8px;
  font-weight: 500;
  padding: 8px 16px;
  transition: all 0.3s ease;
  border: 1px solid transparent;
}

.flat-table :deep(.el-button:hover) {
  transform: translateY(-1px);
  box-shadow: var(--canvas-shadow-sm);
}

/* 对话框样式 */
.el-dialog {
  border-radius: 20px;
  overflow: hidden;
}

.el-dialog :deep(.el-dialog__header) {
  background: var(--canvas-bg-primary);
  padding: 28px 32px 24px;
  border-bottom: 1px solid var(--canvas-border-light);
}

.el-dialog :deep(.el-dialog__title) {
  color: var(--canvas-text-primary);
  font-size: 20px;
  font-weight: 700;
}

.el-dialog :deep(.el-dialog__body) {
  padding: 32px;
  background: var(--canvas-bg-primary);
}

.el-dialog :deep(.el-dialog__footer) {
  padding: 0 32px 28px;
  background: var(--canvas-bg-primary);
}

/* 表单样式 */
.config-form {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.config-form :deep(.el-form-item) {
  margin-bottom: 0;
}

.config-form :deep(.el-form-item__label) {
  color: var(--canvas-text-primary);
  font-weight: 600;
  font-size: 15px;
}

.config-form :deep(.el-input__wrapper) {
  border-radius: 12px;
  border: 1px solid var(--canvas-border-light);
  background: var(--canvas-bg-secondary);
  box-shadow: none;
  transition: all 0.3s ease;
}

.config-form :deep(.el-input__wrapper:hover) {
  border-color: var(--canvas-primary-light);
}

.config-form :deep(.el-input__wrapper.is-focus) {
  border-color: var(--canvas-primary);
  box-shadow: 0 0 0 2px var(--canvas-primary-subtle);
}

.config-form :deep(.el-input__inner) {
  color: var(--canvas-text-primary);
  font-size: 15px;
}

.config-form :deep(.el-input-number) {
  width: 100%;
}

.config-form :deep(.el-input-number__decrease),
.config-form :deep(.el-input-number__increase) {
  border-radius: 12px;
  background: var(--canvas-bg-secondary);
  border: 1px solid var(--canvas-border-light);
}

.config-form :deep(.el-select) {
  width: 100%;
}

.config-form :deep(.el-select .el-input__wrapper) {
  padding-right: 40px;
}

.config-form :deep(.el-switch) {
  --el-switch-on-color: var(--canvas-primary);
  --el-switch-off-color: var(--canvas-text-secondary);
}

/* 对话框底部按钮 */
.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding-top: 24px;
  border-top: 1px solid var(--canvas-border-light);
}

.dialog-footer :deep(.el-button) {
  padding: 12px 24px;
  border-radius: 12px;
  font-weight: 600;
  font-size: 14px;
  transition: all 0.3s ease;
}

.dialog-footer :deep(.el-button--primary) {
  background: var(--canvas-primary);
  border-color: var(--canvas-primary);
}

.dialog-footer :deep(.el-button--primary:hover) {
  background: var(--canvas-primary-dark);
  border-color: var(--canvas-primary-dark);
  transform: translateY(-1px);
  box-shadow: var(--canvas-shadow-md);
}

.dialog-footer :deep(.el-button:not(.el-button--primary)) {
  background: var(--canvas-bg-secondary);
  border-color: var(--canvas-border-light);
  color: var(--canvas-text-secondary);
}

.dialog-footer :deep(.el-button:not(.el-button--primary):hover) {
  background: var(--canvas-bg-primary);
  color: var(--canvas-text-primary);
  border-color: var(--canvas-primary-light);
}

/* 添加按钮样式 */
.el-button {
  border-radius: 12px;
  padding: 12px 20px;
  font-weight: 600;
  transition: all 0.3s ease;
  border: 1px solid transparent;
}

.el-button:hover {
  transform: translateY(-1px);
  box-shadow: var(--canvas-shadow-md);
}

.el-button--primary {
  background: var(--canvas-primary);
  border-color: var(--canvas-primary);
}

.el-button--primary:hover {
  background: var(--canvas-primary-dark);
  border-color: var(--canvas-primary-dark);
}

/* 动画效果 */
@keyframes slideInRight {
  from {
    opacity: 0;
    transform: translateX(30px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}

.flat-table :deep(.el-table__body tr) {
  animation: slideInRight 0.5s ease forwards;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .config-page {
    padding: 0 16px;
  }

  .page-header h2 {
    font-size: 24px;
  }

  .card-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 16px;
  }

  .el-dialog {
    margin: 20px;
    width: calc(100% - 40px) !important;
  }

  .el-dialog :deep(.el-dialog__body) {
    padding: 24px;
  }

  .config-form :deep(.el-form-item__label) {
    font-size: 14px;
  }

  .flat-table :deep(.el-table__header th),
  .flat-table :deep(.el-table__body td) {
    padding: 16px 12px;
    font-size: 14px;
  }
}

/* 高对比度支持 */
@media (prefers-contrast: high) {
  .content-card {
    border-width: 2px;
  }

  .config-form :deep(.el-input__wrapper) {
    border-width: 2px;
  }
}

/* 暗色主题适配 */
@media (prefers-color-scheme: dark) {
  .flat-table :deep(.el-table__body tr:hover) {
    background: var(--canvas-bg-primary);
  }
}
</style>
