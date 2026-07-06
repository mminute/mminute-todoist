mod commands;
mod domain;
mod fs;

use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            if let (Some(window), Some(icon)) = (
                app.get_webview_window("main"),
                app.default_window_icon().cloned(),
            ) {
                window.set_icon(icon)?;
            }

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::todos::load_todo_data,
            commands::todos::print_current_webview,
            commands::todos::save_todo_data
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
