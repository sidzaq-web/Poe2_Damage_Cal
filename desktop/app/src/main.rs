// No console window behind the app on Windows.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use poe2_core::{files, links};
use serde::Serialize;

#[derive(Serialize)]
struct Saved {
    name: String,
    folder: String,
    in_game: bool,
}

/// Loads the code behind a build link. Runs off the main thread so the window stays responsive.
#[tauri::command]
async fn load_link(link: String) -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(move || links::load(&link)).await.map_err(|_| "The build could not be loaded.".to_string())?
}

#[tauri::command]
async fn save_build(name: String, text: String, json: bool) -> Result<Saved, String> {
    if text.len() > 2_000_000 {
        return Err("That build is too big to save.".into());
    }
    let s = files::save(&name, &text, json)?;
    let part = |p: Option<&std::ffi::OsStr>| p.map(|x| x.to_string_lossy().into_owned()).unwrap_or_default();
    Ok(Saved { name: part(s.path.file_name()), folder: part(s.path.parent().map(|p| p.as_os_str())), in_game: s.in_game })
}

/// Opens poe.ninja in the normal browser. No other address is allowed.
#[tauri::command]
fn open_link(url: String) -> Result<(), String> {
    if !url.starts_with("https://poe.ninja/") || url.len() > 300 || url.chars().any(|c| c.is_whitespace() || c.is_control() || "\"'`^&|<>".contains(c)) {
        return Err("That link cannot be opened from here.".into());
    }
    open::that_detached(url).map_err(|_| "Your browser could not be opened.".into())
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![load_link, save_build, open_link])
        .run(tauri::generate_context!())
        .expect("the window could not be opened");
}
