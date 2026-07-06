use crate::domain::todo_file::{TodoAppFile, TODO_DATA_FILE_NAME};
use crate::fs::atomic_write::write_string_atomically;
use std::fs;
use std::path::PathBuf;
use tauri::{AppHandle, Manager};

#[tauri::command]
pub fn load_todo_data(app: AppHandle) -> Result<TodoAppFile, String> {
    let data_path = todo_data_path(&app)?;

    if !data_path.exists() {
        let data = TodoAppFile::empty();
        save_todo_file(&data_path, &data)?;
        return Ok(data);
    }

    let contents = fs::read_to_string(&data_path).map_err(|error| error.to_string())?;
    let mut data =
        serde_json::from_str::<TodoAppFile>(&contents).map_err(|error| error.to_string())?;
    data.normalize();

    Ok(data)
}

#[tauri::command]
pub fn save_todo_data(app: AppHandle, mut data: TodoAppFile) -> Result<(), String> {
    let data_path = todo_data_path(&app)?;
    data.normalize();
    save_todo_file(&data_path, &data)
}

#[tauri::command]
pub fn print_current_webview(app: AppHandle) -> Result<(), String> {
    let webview = app
        .get_webview_window("main")
        .ok_or_else(|| "Main webview was not found".to_string())?;

    webview.print().map_err(|error| error.to_string())
}

fn todo_data_path(app: &AppHandle) -> Result<PathBuf, String> {
    let app_data_dir = app
        .path()
        .app_data_dir()
        .map_err(|error| error.to_string())?;
    fs::create_dir_all(&app_data_dir).map_err(|error| error.to_string())?;
    Ok(app_data_dir.join(TODO_DATA_FILE_NAME))
}

fn save_todo_file(path: &PathBuf, data: &TodoAppFile) -> Result<(), String> {
    let contents = serde_json::to_string_pretty(data).map_err(|error| error.to_string())?;
    write_string_atomically(path, &contents).map_err(|error| error.to_string())
}
