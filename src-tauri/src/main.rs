#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod mail;
mod sec;
mod db;

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_sql::Builder::default().add_migrations(
            "sqlite:ebat.db", db::migrations()
        ).build())
        .invoke_handler(tauri::generate_handler![mail::test_smtp, mail::send_bulk, sec::hash_password, sec::verify_password])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}