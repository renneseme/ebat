import Database from '@tauri-apps/plugin-sql'

let dbPromise: Promise<Database>;

export async function getDb() {
  if (!dbPromise) {
    dbPromise = Database.load('sqlite:ebat.db')
  }
  return dbPromise
}

// 获取所有批次列表
export async function getAllBatches(): Promise<any[]> {
  const db = await getDb()
  return db.select<any[]>('SELECT id, name, source_path, created_at FROM mail_batch ORDER BY id DESC')
}

// 获取指定批次的邮件任务总数
export async function getJobsCount(batchId: number | null, status?: string) {
  const db = await getDb()
  let query: string
  let params: any[]
  
  if (batchId === null) {
    // 查询所有批次
    if (status) {
      query = 'SELECT COUNT(*) as count FROM mail_job WHERE status = $1'
      params = [status]
    } else {
      query = 'SELECT COUNT(*) as count FROM mail_job'
      params = []
    }
  } else {
    // 查询指定批次
    if (status) {
      query = 'SELECT COUNT(*) as count FROM mail_job WHERE batch_id = $1 AND status = $2'
      params = [batchId, status]
    } else {
      query = 'SELECT COUNT(*) as count FROM mail_job WHERE batch_id = $1'
      params = [batchId]
    }
  }
  
  const result = await db.select<any[]>(query, params)
  return result[0]?.count || 0
}

// 分页获取指定批次的邮件任务
export async function getJobsByBatchPaginated(batchId: number | null, status: string | undefined, pageSize: number, offset: number) {
  const db = await getDb()
  let query: string
  let params: any[]
  
  if (batchId === null) {
    // 查询所有批次
    if (status) {
      query = 'SELECT * FROM mail_job WHERE status = $1 ORDER BY id ASC LIMIT $2 OFFSET $3'
      params = [status, pageSize, offset]
    } else {
      query = 'SELECT * FROM mail_job ORDER BY id ASC LIMIT $1 OFFSET $2'
      params = [pageSize, offset]
    }
  } else {
    // 查询指定批次
    if (status) {
      query = 'SELECT * FROM mail_job WHERE batch_id = $1 AND status = $2 ORDER BY id ASC LIMIT $3 OFFSET $4'
      params = [batchId, status, pageSize, offset]
    } else {
      query = 'SELECT * FROM mail_job WHERE batch_id = $1 ORDER BY id ASC LIMIT $2 OFFSET $3'
      params = [batchId, pageSize, offset]
    }
  }
  
  return db.select<any[]>(query, params)
}

// 获取邮件任务的附件信息
export async function getJobAttachments(jobId: number) {
  const db = await getDb()
  return db.select<any[]>('SELECT * FROM mail_attachment WHERE job_id = $1', [jobId])
}

// 获取首页统计数据
export async function getDashboardStats() {
  const db = await getDb()
  const total = await db.select<{ count: number }[]>('SELECT COUNT(*) as count FROM mail_job')
  const sent = await db.select<{ count: number }[]>('SELECT COUNT(*) as count FROM mail_job WHERE status = $1', ['sent'])
  const pending = await db.select<{ count: number }[]>('SELECT COUNT(*) as count FROM mail_job WHERE status = $1', ['queued'])
  const failed = await db.select<{ count: number }[]>('SELECT COUNT(*) as count FROM mail_job WHERE status = $1', ['failed'])
  return {
    totalEmails: total[0]?.count || 0,
    sentEmails: sent[0]?.count || 0,
    pendingEmails: pending[0]?.count || 0,
    failedEmails: failed[0]?.count || 0
  }
}

// 邮箱配置相关的数据库操作
export interface EmailConfig {
  id?: number
  email_address: string
  smtp_host: string
  smtp_port: number
  protocol: 'ssl' | 'starttls' | 'plain'
  smtp_user: string
  smtp_secret_enc: string
  is_active: number
  created_at?: string
  updated_at?: string
}

// 获取所有邮箱配置
export async function getEmailConfigs(): Promise<EmailConfig[]> {
  const db = await getDb()
  return db.select<EmailConfig[]>(
    'SELECT id, email_address, smtp_host, smtp_port, protocol, smtp_user, smtp_secret_enc, is_active, created_at, updated_at FROM email_config ORDER BY id DESC'
  )
}

// 获取激活的邮箱配置
export async function getActiveEmailConfig(): Promise<EmailConfig | null> {
  const db = await getDb()
  const configs = await db.select<EmailConfig[]>(
    'SELECT id, email_address, smtp_host, smtp_port, protocol, smtp_user, smtp_secret_enc, is_active, created_at, updated_at FROM email_config WHERE is_active = 1 LIMIT 1'
  )
  return configs.length > 0 ? configs[0] : null
}

// 添加邮箱配置
export async function addEmailConfig(config: Omit<EmailConfig, 'id' | 'created_at' | 'updated_at'>): Promise<number> {
  const db = await getDb()
  const createdAt = new Date().toISOString()
  const result = await db.execute(
    'INSERT INTO email_config (email_address, smtp_host, smtp_port, protocol, smtp_user, smtp_secret_enc, is_active, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)',
    [config.email_address, config.smtp_host, config.smtp_port, config.protocol, config.smtp_user, config.smtp_secret_enc, config.is_active ? 1 : 0, createdAt, createdAt]
  )
  return (result as any).lastInsertId
}

// 更新邮箱配置
export async function updateEmailConfig(config: EmailConfig): Promise<void> {
  const db = await getDb()
  const updatedAt = new Date().toISOString()
  await db.execute(
    'UPDATE email_config SET email_address = $1, smtp_host = $2, smtp_port = $3, protocol = $4, smtp_user = $5, smtp_secret_enc = $6, is_active = $7, updated_at = $8 WHERE id = $9',
    [config.email_address, config.smtp_host, config.smtp_port, config.protocol, config.smtp_user, config.smtp_secret_enc, config.is_active ? 1 : 0, updatedAt, config.id]
  )
}

// 删除邮箱配置
export async function deleteEmailConfig(id: number): Promise<void> {
  const db = await getDb()
  await db.execute('DELETE FROM email_config WHERE id = $1', [id])
}

// 设置激活的邮箱配置（只能有一个激活，传入null表示禁用所有）
export async function setActiveEmailConfig(id: number | null): Promise<void> {
  const db = await getDb()
  const updatedAt = new Date().toISOString()
  
  // 首先禁用所有其他配置
  await db.execute('UPDATE email_config SET is_active = 0, updated_at = $1 WHERE is_active = 1', [updatedAt])
  
  // 如果传入了有效的id，则激活指定的配置
  if (id !== null) {
    await db.execute('UPDATE email_config SET is_active = 1, updated_at = $1 WHERE id = $2', [updatedAt, id])
  }
}

// 获取系统设置
export async function getSystemSettings(): Promise<any> {
  const db = await getDb()
  const settings = await db.select<any[]>('SELECT * FROM system_settings WHERE id = 1')
  return settings.length > 0 ? settings[0] : null
}

// 获取密码保护设置
export async function getPasswordSettings(): Promise<any> {
  const db = await getDb()
  const settings = await db.select<any[]>('SELECT * FROM security WHERE id = 1')
  if (settings.length > 0) {
    return {
      enabled: settings[0].enable_password_protect === 1,
      password: '' // 不返回实际密码，安全性考虑
    }
  } else {
    // 如果没有设置记录，创建默认记录
    await db.execute(
      'INSERT INTO security (id, enable_password_protect, password_hash, password_hint) VALUES (1, 0, null, null)'
    )
    return {
      enabled: false,
      password: ''
    }
  }
}

// 更新密码保护设置
export async function updatePasswordSettings(settings: { enabled: boolean; password: string }): Promise<void> {
  const db = await getDb()
  if (settings.enabled && settings.password) {
    // 如果启用且有密码，需要哈希密码
    const { hashPassword } = await import('../utils/crypto')
    const passwordHash = await hashPassword(settings.password)
    await db.execute(
      'INSERT OR REPLACE INTO security (id, enable_password_protect, password_hash, password_hint) VALUES (1, 1, $1, $2)',
      [passwordHash, null]
    )
  } else if (settings.enabled && !settings.password) {
    // 启用但没有密码
    await db.execute(
      'INSERT OR REPLACE INTO security (id, enable_password_protect, password_hash, password_hint) VALUES (1, 1, $1, $2)',
      [null, null]
    )
  } else {
    // 禁用密码保护
    await db.execute(
      'INSERT OR REPLACE INTO security (id, enable_password_protect, password_hash, password_hint) VALUES (1, 0, $1, $2)',
      [null, null]
    )
  }
}

// 更新系统设置
export async function updateSystemSettings(settings: any): Promise<void> {
  const db = await getDb()
  const updatedAt = new Date().toISOString()
  await db.execute(
    'UPDATE system_settings SET rate_limit_per_min = $1, concurrency = $2, max_retries = $3, last_updated = $4 WHERE id = 1',
    [settings.rate_limit_per_min || 60, settings.concurrency || 3, settings.max_retries || 3, updatedAt]
  )
}

export async function saveBatchAndJobs(name: string, sourcePath: string | undefined, items: Array<any>) {
  const db = await getDb()
  const createdAt = new Date().toISOString()
  await db.execute('INSERT INTO mail_batch (name, source_path, created_at) VALUES ($1, $2, $3)', [name, sourcePath || '', createdAt])
  const batches = await db.select<{ id: number }[]>('SELECT id FROM mail_batch ORDER BY id DESC LIMIT 1')
  const batchId = batches[0]?.id
  for (const it of items) {
    const res = await db.execute(
      'INSERT INTO mail_job (batch_id, recipient, cc, subject, body_text, body_is_html, status, remark, created_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)',
      [
        batchId,
        String(it.recipient || ''),
        String(it.cc || ''),
        String(it.subject || ''),
        String(it.body_text || ''),
        it.body_is_html ? 1 : 0,
        'queued',
        String(it.remark || ''),
        createdAt
      ]
    )
    const jobId = (res as any)?.lastInsertId
    const atts: string[] = Array.isArray(it.attachments) ? it.attachments : []
    for (const fp of atts) {
      await db.execute('INSERT INTO mail_attachment (job_id, file_path, file_size) VALUES ($1,$2,$3)', [jobId, fp, 0])
    }
  }
  return batchId
}

export async function getAttachments(jobId: number) {
  const db = await getDb()
  const rows = await db.select<{ file_path: string }[]>('SELECT file_path FROM mail_attachment WHERE job_id = $1', [jobId])
  return rows.map(r => r.file_path)
}

export async function getJobsByBatchAndStatus(batchId: number, status: string) {
  const db = await getDb()
  return db.select<any[]>('SELECT * FROM mail_job WHERE batch_id = $1 AND status = $2 ORDER BY id ASC', [batchId, status])
}