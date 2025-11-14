## 概述
- 目标：基于 Tauri 的跨平台桌面应用，实现本地数据库的邮件批量发送、历史明细与安全登录保护，无需后台服务。
- 技术栈：Tauri 2、Vue 3 + Vite + TypeScript、Pinia、Element Plus、SQLite（`tauri-plugin-sql`）、Excel 解析与模板生成（`xlsx`）、文件系统（Tauri fs）、邮件发送（Rust/lettre）。
- 邮件发送：采用 Rust `lettre` 实现 SMTP 发送，支持 SSL/TLS、STARTTLS；不使用 Node 邮件发送。

## Excel 模板与导入
- 模板列（表头，按列顺序）：
  1. 收件人地址（必填，支持多个以分号分隔）
  2. 邮件标题（必填）
  3. 邮件正文（必填，默认文本；导入时可选择“当作 HTML 正文”开关）
  4. 附件（可选；支持：绝对路径/相对路径/文件夹路径；多个以分号分隔）
  5. 抄送人地址（可选，多个以分号分隔）
  6. 备注（可选）
- 路径解析规则：
  - 相对路径以 Excel 文件所在目录为基准。
  - 若为文件夹路径：枚举其下所有文件作为附件；可配置扩展名白名单与大小上限。
  - 空值或不存在的路径会在导入预检阶段提示并可修正或忽略。
- 导入页支持“下载模板”按钮：前端使用 `xlsx` 动态生成 `.xlsx` 文件（包含表头与一行示例）。
- 导入流程：选择文件→解析预览（可编辑单行）→保存为批次与作业→可立即开始发送。

## 数据库模型
- `app_settings`
  - `id`、`email_address`、`smtp_host`、`smtp_port`、`protocol`（ssl/starttls/plain）、`smtp_user`、`smtp_secret_enc`、`rate_limit_per_min`、`concurrency`、`max_retries`、`last_updated`。
- `security`
  - `id`、`enable_password_protect`（bool）、`password_hash`（Argon2）、`password_hint`（可选）。
- `mail_batch`
  - `id`、`name`、`source_path`（Excel 路径）、`created_at`。
- `mail_job`
  - `id`、`batch_id`、`recipient`（字符串，多个以分号分隔）、`cc`（字符串，可空）、`subject`、`body_text`、`body_is_html`（bool）、`status`（queued/sending/sent/failed/cancelled）、`error_msg`、`attempt_count`、`remark`、`created_at`、`sent_at`。
- `mail_attachment`
  - `id`、`job_id`、`file_path`、`file_size`。

## 关键功能
- 邮箱配置
  - 保存邮箱、授权码/密码、SMTP 域名、端口、协议；敏感字段使用 AES‑GCM 加密（密钥由应用主密码派生）。
  - 连接测试：后端通过 `lettre` 进行握手校验并返回详细错误信息。
- 批量发送与队列
  - 并发与限速可配置（默认并发 3、每分钟 60 封）。
  - 失败重试（指数退避）、暂停/继续/取消批次；实时进度事件推送。
- 邮件明细与重发
  - 历史查询（批次/日期/状态），查看错误原因。
  - 单条或批量重发失败项（新建重发批次，复用原内容与附件）。
  - 导出明细（CSV/Excel）。
- 登录与密码保护
  - 启用后启动需输入应用密码；Argon2 哈希存储。
  - 忘记密码：提供“清除敏感数据并重置”的安全流程。

## 发送策略与兼容性
- 协议支持：SSL/TLS（465）、STARTTLS（587）、明文（不推荐，仅测试）。
- 附件策略：单封大小上限（默认 20MB，可配置）、扩展名白名单；文件不存在或超限标记失败并记录错误。
- 内容策略：默认文本正文；导入时可勾选“当作 HTML 正文”，或在设置中设为默认。

## 后端命令与事件
- 命令：`test_smtp(settings)`、`create_batch_from_import(rows, source_path)`、`start_batch(batch_id)`、`pause_batch(batch_id)`、`resume_batch(batch_id)`、`cancel_batch(batch_id)`、`retry_failed(batch_id)`、`list_jobs(filter)`、`set_app_password(pwd)`、`verify_password(pwd)`、`reset_password(clear_sensitive)`。
- 事件：`mail:progress`（批次进度）、`mail:job_update`（单条状态）、`mail:error`（全局错误）。

## 前端页面
- 登录页：密码输入/提示，忘记密码流程。
- 仪表盘：概要统计与最近批次进度。
- 邮箱配置页：表单与连接测试。
- 导入页：选择 Excel、预览与修正、下载模板、生成批次。
- 队列页：批次控制（暂停/继续/取消）、实时进度。
- 历史页：筛选、失败原因、重发、导出。
- 设置页：并发/限速/重试、附件策略、隐私与日志。

## 安全与隐私
- 授权码加密存储（AES‑GCM），密钥由主密码通过 KDF 派生；日志脱敏。
- 本地数据位于用户目录专用文件夹；提供数据清理入口。

## 里程碑
- 阶段 1：项目初始化与 UI 框架搭建。
- 阶段 2：SQLite 集成与表结构落地，数据访问封装。
- 阶段 3：邮箱配置与连接测试、加密存储完成。
- 阶段 4：Excel 导入、模板下载、附件路径枚举与预检。
- 阶段 5：发送器与队列（并发/限速/重试/事件）。
- 阶段 6：历史、筛选、重发与导出。
- 阶段 7：登录与密码保护、忘记密码重置流程。
- 阶段 8：打包与发布、性能优化与质量保障。