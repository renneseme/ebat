use lettre::{transport::smtp::authentication::Credentials, SmtpTransport, Transport};
use serde::{Deserialize, Serialize};
use lettre::message::{Message, SinglePart, MultiPart};
use lettre::message::header::{ContentType, ContentDisposition};
use lettre::address::Address;
use lettre::transport::smtp::client::{Tls, TlsParameters};
use tauri::Emitter;
use std::{fs, path::Path};
use std::sync::atomic::{AtomicU32, Ordering};
use std::sync::Arc;
use chrono;
use rand::Rng;

#[derive(Deserialize, Clone)]
pub struct SmtpSettings {
    pub email_address: String,
    pub smtp_host: String,
    pub smtp_port: u16,
    pub protocol: String,
    pub smtp_user: String,
    pub smtp_secret: String,
}

#[tauri::command]
pub async fn test_smtp(settings: SmtpSettings) -> Result<(), String> {
    let creds = Credentials::new(settings.smtp_user.clone(), settings.smtp_secret.clone());
    let builder = match settings.protocol.to_lowercase().as_str() {
        "plain" => lettre::SmtpTransport::builder_dangerous(&settings.smtp_host).port(settings.smtp_port),
        "ssl" => {
            let b = lettre::SmtpTransport::relay(&settings.smtp_host).map_err(|e| e.to_string())?;
            let params = TlsParameters::new(settings.smtp_host.clone()).map_err(|e| e.to_string())?;
            b.port(settings.smtp_port).tls(Tls::Wrapper(params))
        }
        _ => {
            // STARTTLS: keep default or set opportunistic
            let b = lettre::SmtpTransport::relay(&settings.smtp_host).map_err(|e| e.to_string())?;
            let params = TlsParameters::new(settings.smtp_host.clone()).map_err(|e| e.to_string())?;
            b.port(settings.smtp_port).tls(Tls::Opportunistic(params))
        }
    };
    let transport = builder.credentials(creds).build();
    transport
        .test_connection()
        .map_err(|e| format!("{}", e))
        .map(|_| ())
}

#[derive(Deserialize)]
pub struct MailItem {
    pub recipient: String,
    pub cc: Option<String>,
    pub subject: String,
    pub body_text: String,
    pub body_is_html: bool,
    pub attachments: Vec<String>,
    pub job_id: Option<u32>, // 添加job_id字段用于跟踪状态更新
}

#[derive(Serialize)]
pub struct BulkResult {
    pub sent: u32,
    pub failed: u32,
}

#[derive(Serialize)]
pub struct BatchProgress {
    pub batch_id: u32,
    pub total_items: u32,
    pub completed_items: u32,
    pub sent_count: u32,
    pub failed_count: u32,
    pub progress_percentage: f32,
}

fn expand_paths(paths: &[String], base_dir: Option<&str>) -> Vec<String> {
    let mut out = Vec::new();
    for p in paths {
        let path = if Path::new(p).is_absolute() {
            Path::new(p).to_path_buf()
        } else if let Some(b) = base_dir {
            Path::new(b).join(p)
        } else {
            Path::new(p).to_path_buf()
        };
        if let Ok(md) = fs::metadata(&path) {
            if md.is_dir() {
                if let Ok(read) = fs::read_dir(&path) {
                    for entry in read.flatten() {
                        let fp = entry.path();
                        if let Ok(m) = fs::metadata(&fp) {
                            if m.is_file() { out.push(fp.to_string_lossy().to_string()); }
                        }
                    }
                }
            } else if md.is_file() {
                out.push(path.to_string_lossy().to_string());
            }
        }
    }
    out
}

fn build_message(item: &MailItem, settings: &SmtpSettings, base_dir: Option<&str>) -> Result<Message, String> {
    let from_addr: Address = settings.email_address.parse::<Address>().map_err(|e| e.to_string())?;
    let from_mailbox = lettre::message::Mailbox::new(None, from_addr);
    let mut builder = Message::builder()
        .from(from_mailbox)
        .subject(&item.subject);

    // recipients
    for rcpt in item.recipient.split(';').map(|s| s.trim()).filter(|s| !s.is_empty()) {
            let addr: Address = rcpt.parse::<Address>().map_err(|e| e.to_string())?;
            let mb = lettre::message::Mailbox::new(None, addr);
        builder = builder.to(mb);
    }
    if let Some(ccs) = &item.cc {
        for cc in ccs.split(';').map(|s| s.trim()).filter(|s| !s.is_empty()) {
            let addr: Address = cc.parse::<Address>().map_err(|e| e.to_string())?;
            let mb = lettre::message::Mailbox::new(None, addr);
            builder = builder.cc(mb);
        }
    }

    // body part
    let body_part = if item.body_is_html {
        SinglePart::builder()
            .header(ContentType::parse("text/html; charset=utf-8").unwrap())
            .body(item.body_text.clone())
    } else {
        SinglePart::builder()
            .header(ContentType::parse("text/plain; charset=utf-8").unwrap())
            .body(item.body_text.clone())
    };

    // attachments
    let files = expand_paths(&item.attachments, base_dir);
    if files.is_empty() {
        builder
            .multipart(MultiPart::mixed().singlepart(body_part))
            .map_err(|e| e.to_string())
    } else {
        let mut mixed = MultiPart::mixed().singlepart(body_part);
        for fp in files {
            if let Ok(bytes) = fs::read(&fp) {
                let filename: &str = Path::new(&fp).file_name().and_then(|s| s.to_str()).unwrap_or("attachment");
                let part = SinglePart::builder()
                    .header(ContentType::parse("application/octet-stream").unwrap())
                    .header(ContentDisposition::attachment(filename))
                    .body(bytes);
                mixed = mixed.singlepart(part);
            }
        }
        builder.multipart(mixed).map_err(|e| e.to_string())
    }
}

#[tauri::command]
pub async fn send_bulk(
    app: tauri::AppHandle,
    settings: SmtpSettings,
    items: Vec<MailItem>,
    base_dir: Option<String>,
    concurrency: Option<u32>,
    rate_limit_per_min: Option<u32>,
) -> Result<BulkResult, String> {
    let creds = Credentials::new(settings.smtp_user.clone(), settings.smtp_secret.clone());
    let transport = match settings.protocol.to_lowercase().as_str() {
        "plain" => SmtpTransport::builder_dangerous(&settings.smtp_host).port(settings.smtp_port).credentials(creds.clone()).build(),
        "ssl" => {
            let params = TlsParameters::new(settings.smtp_host.clone()).map_err(|e| e.to_string())?;
            SmtpTransport::relay(&settings.smtp_host).map_err(|e| e.to_string())?.port(settings.smtp_port).tls(Tls::Wrapper(params)).credentials(creds.clone()).build()
        }
        _ => {
            let params = TlsParameters::new(settings.smtp_host.clone()).map_err(|e| e.to_string())?;
            SmtpTransport::relay(&settings.smtp_host).map_err(|e| e.to_string())?.port(settings.smtp_port).tls(Tls::Opportunistic(params)).credentials(creds.clone()).build()
        }
    };

    let conc = concurrency.unwrap_or(3) as usize;
    let rate = rate_limit_per_min.unwrap_or(60);
    let base_interval_ms = if rate == 0 { 0 } else { (60_000u32 / rate) as u64 };
    let semaphore = std::sync::Arc::new(tokio::sync::Semaphore::new(conc));
    
    // 原子计数器用于准确统计
    let sent_count = Arc::new(AtomicU32::new(0));
    let failed_count = Arc::new(AtomicU32::new(0));
    let completed_count = Arc::new(AtomicU32::new(0));
    
    let total_items = items.len() as u32;
    let started_at = chrono::Utc::now().to_rfc3339();
    
    // 发送批次开始事件
    let batch_id = chrono::Utc::now().timestamp() as u32;
    app.emit("mail:batch_started", serde_json::json!({
        "batch_id": batch_id,
        "total_items": total_items,
        "started_at": started_at,
        "concurrency": conc,
        "rate_limit": rate
    })).ok();

    // 收集所有任务句柄用于等待完成
    let mut handles = Vec::new();

    for (idx, item) in items.into_iter().enumerate() {
        let permit = semaphore.clone().acquire_owned().await.map_err(|e| e.to_string())?;
        let transport = transport.clone();
        let app = app.clone();
        let base_dir = base_dir.clone();
        let settings_cloned = settings.clone();
        let base_interval_ms = base_interval_ms;
        
        let sent_count_clone = sent_count.clone();
        let failed_count_clone = failed_count.clone();
        let completed_count_clone = completed_count.clone();
        
        let handle = tokio::spawn(async move {
            let _p = permit;
            
            // 发送任务开始事件
            app.emit("mail:job_started", serde_json::json!({
                "index": idx,
                "job_id": item.job_id,
                "started_at": chrono::Utc::now().to_rfc3339(),
                "recipient": item.recipient
            })).ok();
            
            let res = build_message(&item, &settings_cloned, base_dir.as_deref())
                .and_then(|msg| transport.send(&msg).map_err(|e| e.to_string()));
            
            // 如果配置了时间限制，则在发送后添加动态抖动间隔
            if base_interval_ms > 0 { 
                // 添加动态抖动时间间隔，防止被误认为攻击
                let jitter = {
                    // 为每个任务创建独立的随机数生成器
                    let mut rng = rand::thread_rng();
                    // 抖动范围为基础时间间隔的±30%，最小为100ms
                    let jitter_range = (base_interval_ms as f64 * 0.3) as u64;
                    if jitter_range > 0 {
                        rng.gen_range(0..=jitter_range)
                    } else {
                        0
                    }
                };
                
                let total_interval = if base_interval_ms + jitter < 100 {
                    // 确保最小间隔为100ms
                    100
                } else {
                    base_interval_ms + jitter
                };
                
                tokio::time::sleep(std::time::Duration::from_millis(total_interval)).await; 
            }
            
            let (status, error_msg) = match &res {
                Ok(_) => ("sent", None),
                Err(e) => ("failed", Some(e.to_string()))
            };
            
            // 更新计数器
            if status == "sent" {
                sent_count_clone.fetch_add(1, Ordering::SeqCst);
            } else {
                failed_count_clone.fetch_add(1, Ordering::SeqCst);
            }
            completed_count_clone.fetch_add(1, Ordering::SeqCst);
            
            let current_sent = sent_count_clone.load(Ordering::SeqCst);
            let current_failed = failed_count_clone.load(Ordering::SeqCst);
            let current_completed = completed_count_clone.load(Ordering::SeqCst);
            let progress_percentage = (current_completed as f32 / total_items as f32) * 100.0;
            
            // 发送详细的任务更新事件
            app.emit("mail:job_update", serde_json::json!({
                "index": idx,
                "job_id": item.job_id,
                "batch_id": batch_id,
                "status": status,
                "error": error_msg,
                "completed_at": chrono::Utc::now().to_rfc3339(),
                "progress": format!("{}/{}", current_completed, total_items),
                "progress_percentage": progress_percentage,
                "total_sent": current_sent,
                "total_failed": current_failed,
                "total_completed": current_completed
            })).ok();
            
            // 发送批次进度更新
            if current_completed % 10 == 0 || current_completed == total_items {
                let progress = BatchProgress {
                    batch_id,
                    total_items,
                    completed_items: current_completed,
                    sent_count: current_sent,
                    failed_count: current_failed,
                    progress_percentage,
                };
                app.emit("mail:batch_progress", serde_json::to_value(&progress).unwrap()).ok();
            }
            
            res
        });
        
        handles.push(handle);
        
        // 在循环中添加小延迟，避免过快地创建过多任务
        if base_interval_ms == 0 {
            tokio::time::sleep(std::time::Duration::from_millis(10)).await;
        }
    }

    // 等待所有任务完成
    let mut sent_total = 0u32;
    let mut failed_total = 0u32;
    
    for handle in handles {
        match handle.await {
            Ok(Ok(_)) => sent_total += 1,
            Ok(Err(_)) => failed_total += 1,
            Err(_) => failed_total += 1,
        }
    }

    let completed_at = chrono::Utc::now().to_rfc3339();
    
    // 发送批次完成事件
    let duration_seconds = match chrono::DateTime::parse_from_rfc3339(&started_at) {
        Ok(start_time) => chrono::Utc::now()
            .signed_duration_since(start_time)
            .num_seconds(),
        Err(_) => chrono::Utc::now()
            .signed_duration_since(chrono::Utc::now())
            .num_seconds()
    };
    
    app.emit("mail:batch_complete", serde_json::json!({
        "batch_id": batch_id,
        "completed_at": completed_at,
        "total_sent": sent_total,
        "total_failed": failed_total,
        "total_items": total_items,
        "success_rate": if total_items > 0 { (sent_total as f32 / total_items as f32) * 100.0 } else { 0.0 },
        "duration_seconds": duration_seconds
    })).ok();

    Ok(BulkResult { 
        sent: sent_total, 
        failed: failed_total 
    })
}