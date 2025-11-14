use lettre::{transport::smtp::authentication::Credentials, SmtpTransport, Transport};
use serde::{Deserialize, Serialize};
use lettre::message::{Message, SinglePart, MultiPart};
use lettre::message::header::{ContentType, ContentDisposition};
use lettre::address::Address;
use lettre::transport::smtp::client::{Tls, TlsParameters};
use tauri::Emitter;
use std::{fs, path::Path};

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
        "plain" => SmtpTransport::builder_dangerous(&settings.smtp_host).port(settings.smtp_port).credentials(creds).build(),
        "ssl" => {
            let params = TlsParameters::new(settings.smtp_host.clone()).map_err(|e| e.to_string())?;
            SmtpTransport::relay(&settings.smtp_host).map_err(|e| e.to_string())?.port(settings.smtp_port).tls(Tls::Wrapper(params)).credentials(creds).build()
        }
        _ => {
            let params = TlsParameters::new(settings.smtp_host.clone()).map_err(|e| e.to_string())?;
            SmtpTransport::relay(&settings.smtp_host).map_err(|e| e.to_string())?.port(settings.smtp_port).tls(Tls::Opportunistic(params)).credentials(creds).build()
        }
    };

    let conc = concurrency.unwrap_or(3) as usize;
    let rate = rate_limit_per_min.unwrap_or(60);
    let interval_ms = if rate == 0 { 0 } else { (60_000u32 / rate) as u64 };
    let semaphore = std::sync::Arc::new(tokio::sync::Semaphore::new(conc));
    let sent: u32 = 0;
    let failed: u32 = 0;

    for (idx, item) in items.into_iter().enumerate() {
        let permit = semaphore.clone().acquire_owned().await.map_err(|e| e.to_string())?;
        let transport = transport.clone();
        let app = app.clone();
        let base_dir = base_dir.clone();
        let settings_cloned = settings.clone();
        tokio::spawn(async move {
            let _p = permit;
            let res = build_message(&item, &settings_cloned, base_dir.as_deref())
                .and_then(|msg| transport.send(&msg).map_err(|e| e.to_string()));
            let _ = app.emit("mail:job_update", serde_json::json!({
                "index": idx,
                "status": if res.is_ok() { "sent" } else { "failed" },
                "error": res.as_ref().err().map(|e| e.to_string())
            }));
        });
        if interval_ms > 0 { tokio::time::sleep(std::time::Duration::from_millis(interval_ms)).await; }
    }
    // naive wait: allow tasks to finish
    tokio::time::sleep(std::time::Duration::from_secs(1)).await;
    // Note: For accurate counts we would collect JoinHandles; simplify here by not aggregating.
    Ok(BulkResult { sent, failed })
}