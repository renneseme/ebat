import { defineStore } from 'pinia'
import { getActiveEmailConfig, type EmailConfig } from '@/services/db'
import { decrypt } from '@/utils/crypto'

export const useAppStore = defineStore('app', {
  state: () => ({
    loggedIn: false,
    smtpSettings: {
      email_address: '',
      smtp_host: '',
      smtp_port: 587,
      protocol: 'starttls',
      smtp_user: '',
      smtp_secret: ''
    },
    // 添加一个新的标识，用于检查SMTP设置是否已加载
    smtpSettingsLoaded: false
  }),
  actions: {
    setLoggedIn(v: boolean) { this.loggedIn = v },
    setSmtpSettings(s: any) { this.smtpSettings = s },
    
    /**
     * 从数据库获取最新的SMTP设置
     * 如果数据库中没有配置，返回默认配置
     */
    async loadSmtpSettings() {
      try {
        // 如果已经加载过，不需要重复加载
        if (this.smtpSettingsLoaded && 
            this.smtpSettings.email_address && 
            this.smtpSettings.smtp_user) {
          return this.smtpSettings
        }

        // 从数据库获取激活的邮箱配置
        const activeConfig: EmailConfig | null = await getActiveEmailConfig()
        
        // 如果没有激活的配置，返回默认配置
        if (!activeConfig) {
          return {
            email_address: '',
            smtp_host: '',
            smtp_port: 587,
            protocol: 'starttls',
            smtp_user: '',
            smtp_secret: ''
          }
        }
        
        // 解密密码
        const secret = activeConfig.smtp_secret_enc ? await decrypt(activeConfig.smtp_secret_enc) : ''
        
        // 构建SMTP设置对象
        const settings = {
          email_address: activeConfig.email_address,
          smtp_host: activeConfig.smtp_host,
          smtp_port: activeConfig.smtp_port,
          protocol: activeConfig.protocol,
          smtp_user: activeConfig.smtp_user,
          smtp_secret: secret
        }
        
        // 更新store中的SMTP设置
        this.setSmtpSettings(settings)
        
        // 标记已加载
        this.smtpSettingsLoaded = true
        
        return settings
      } catch (error) {
        console.error('获取SMTP设置失败:', error)
        return {
          email_address: '',
          smtp_host: '',
          smtp_port: 587,
          protocol: 'starttls',
          smtp_user: '',
          smtp_secret: ''
        }
      }
    }
  }
})