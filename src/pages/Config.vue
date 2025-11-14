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
          min-width="200"
        />
        <el-table-column prop="smtp_host" label="SMTP服务器" min-width="150" />
        <el-table-column prop="smtp_port" label="端口" width="80" />
        <el-table-column prop="protocol" label="协议" width="100">
          <template #default="{ row }">
            <el-tag size="small" :type="getProtocolType(row.protocol)">
              {{ getProtocolText(row.protocol) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="smtp_user" label="用户名" min-width="200" />
        <el-table-column prop="is_active" label="状态" width="120">
          <template #default="{ row }">
            <el-tag :type="row.is_active ? 'success' : 'info'" size="small">
              {{ row.is_active ? "已启用" : "已禁用" }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="创建时间" width="180">
          <template #default="{ row }">
            {{ new Date(row.created_at).toLocaleString() }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="250" fixed="right">
          <template #default="{ row }">
            <el-button
              size="small"
              @click="editConfig(row)"
              :disabled="row.is_active"
            >
              <el-icon><Edit /></el-icon>
              编辑
            </el-button>
            <el-button
              size="small"
              @click="testConfig(row)"
              type="primary"
              plain
            >
              <el-icon><Connection /></el-icon>
              测试
            </el-button>
            <el-dropdown style="margin: 0 0 0 8px;">
              <el-button size="small">
                <el-icon><MoreFilled /></el-icon>
              </el-button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item
                    @click="toggleActive(row)"
                    :disabled="row.is_active"
                  >
                    {{ row.is_active ? "已启用" : "启用" }}
                  </el-dropdown-item>
                  <el-dropdown-item @click="deleteConfig(row)" divided>
                    <el-icon><Delete /></el-icon>
                    删除
                  </el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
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
          <el-switch v-model="configForm.is_active" />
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
import { ref, onMounted } from "vue";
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
  is_active: false,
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

    await setActiveEmailConfig(config.id);

    // 更新本地状态
    configs.value.forEach((item) => {
      item.is_active = false;
    });
    config.is_active = true;

    // 获取激活配置的SMTP设置
    if (config.is_active) {
      try {
        // 解密密码
        const decryptedPassword = await decrypt(config.smtp_secret_enc);
        
        app.setSmtpSettings({
          email_address: config.email_address,
          smtp_host: config.smtp_host,
          smtp_port: config.smtp_port,
          protocol: config.protocol,
          smtp_user: config.smtp_user,
          smtp_secret: decryptedPassword,
        });
      } catch (error) {
        console.error('获取SMTP设置失败:', error);
        ElMessage.error('获取SMTP设置失败，请重新配置');
      }
    }

    ElMessage.success(`已启用 ${config.email_address}`);
  } catch (error) {
    ElMessage.error("切换状态失败");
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

    // 删除本地状态
    const index = configs.value.findIndex((item) => item.id === config.id);
    if (index > -1) {
      configs.value.splice(index, 1);
    }

    ElMessage.success("删除成功");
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

      // 更新本地状态
      const index = configs.value.findIndex(
        (item) => item.id === editingConfig.value!.id
      );
      if (index > -1) {
        configs.value[index] = configData;
      }

      ElMessage.success("更新成功");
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

      const id = await addEmailConfig(configData);
      configData.id = id;

      configs.value.unshift(configData);
      ElMessage.success("添加成功");
    }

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
    is_active: false,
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
</script>

<style scoped>
.config-page {
  max-width: 1200px;
  margin: 0 auto;
}

.page-header {
  margin-bottom: 24px;
}

.page-header h2 {
  margin: 0 0 8px 0;
  font-size: 24px;
  font-weight: 600;
  color: #1f2937;
}

.page-header p {
  margin: 0;
  color: #6b7280;
  font-size: 14px;
}

.content-card {
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  border: none;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: 600;
  color: #1f2937;
}

.flat-table {
  border-radius: 8px;
  overflow: hidden;
}

.flat-table :deep(.el-table__header) {
  background: #f8fafc;
}

.flat-table :deep(.el-table__header th) {
  background: #f8fafc;
  border-bottom: 1px solid #e5e7eb;
  color: #374151;
  font-weight: 600;
  font-size: 14px;
  padding: 16px 12px;
}

.flat-table :deep(.el-table__body tr) {
  transition: all 0.3s ease;
}

.flat-table :deep(.el-table__body tr:hover) {
  background: #f8fafc;
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.flat-table :deep(.el-table__body td) {
  padding: 16px 12px;
  border-bottom: 1px solid #f3f4f6;
  font-size: 14px;
  color: #1f2937;
}

.flat-table
  :deep(.el-table--striped .el-table__body tr.el-table__row--striped td) {
  background: #fafbfc;
}

.flat-table :deep(.el-tag) {
  border-radius: 6px;
  font-weight: 500;
  padding: 2px 8px;
  font-size: 12px;
}

.dialog-footer {
  text-align: right;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .config-page {
    padding: 0 16px;
  }

  .card-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }
}
</style>
