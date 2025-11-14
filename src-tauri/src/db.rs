use tauri_plugin_sql::{Migration, MigrationKind};

pub fn migrations() -> Vec<Migration> {
    vec![
        Migration { version: 1, description: "initial", kind: MigrationKind::Up, sql: r#"
CREATE TABLE IF NOT EXISTS app_settings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email_address TEXT,
  smtp_host TEXT,
  smtp_port INTEGER,
  protocol TEXT,
  smtp_user TEXT,
  smtp_secret_enc TEXT,
  rate_limit_per_min INTEGER DEFAULT 60,
  concurrency INTEGER DEFAULT 3,
  max_retries INTEGER DEFAULT 3,
  last_updated TEXT
);

CREATE TABLE IF NOT EXISTS security (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  enable_password_protect INTEGER DEFAULT 0,
  password_hash TEXT,
  password_hint TEXT
);

CREATE TABLE IF NOT EXISTS mail_batch (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT,
  source_path TEXT,
  created_at TEXT
);

CREATE TABLE IF NOT EXISTS mail_job (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  batch_id INTEGER,
  recipient TEXT,
  cc TEXT,
  subject TEXT,
  body_text TEXT,
  body_is_html INTEGER DEFAULT 0,
  status TEXT,
  error_msg TEXT,
  attempt_count INTEGER DEFAULT 0,
  remark TEXT,
  created_at TEXT,
  sent_at TEXT
);

CREATE TABLE IF NOT EXISTS mail_attachment (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  job_id INTEGER,
  file_path TEXT,
  file_size INTEGER
);
        "# },
        Migration { version: 2, description: "multiple_email_configs", kind: MigrationKind::Up, sql: r#"
-- 创建新的邮箱配置表，支持多个配置
CREATE TABLE IF NOT EXISTS email_config (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email_address TEXT NOT NULL,
  smtp_host TEXT NOT NULL,
  smtp_port INTEGER NOT NULL,
  protocol TEXT NOT NULL,
  smtp_user TEXT NOT NULL,
  smtp_secret_enc TEXT NOT NULL,
  is_active INTEGER DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT
);

-- 创建索引，确保只有一个激活的配置
CREATE UNIQUE INDEX IF NOT EXISTS idx_email_config_active ON email_config(is_active) WHERE is_active = 1;

-- 将现有的配置数据迁移到新表
INSERT INTO email_config (email_address, smtp_host, smtp_port, protocol, smtp_user, smtp_secret_enc, is_active, created_at, updated_at)
SELECT email_address, smtp_host, smtp_port, protocol, smtp_user, smtp_secret_enc, 1, datetime('now'), datetime('now')
FROM app_settings WHERE email_address IS NOT NULL AND email_address != '';

-- 删除旧的app_settings表
DROP TABLE IF EXISTS app_settings;

-- 创建系统设置表
CREATE TABLE IF NOT EXISTS system_settings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  rate_limit_per_min INTEGER DEFAULT 60,
  concurrency INTEGER DEFAULT 3,
  max_retries INTEGER DEFAULT 3,
  last_updated TEXT
);

-- 插入默认设置
INSERT OR IGNORE INTO system_settings (id, rate_limit_per_min, concurrency, max_retries, last_updated) 
VALUES (1, 60, 3, 3, datetime('now'));
        "# },
    ]
}