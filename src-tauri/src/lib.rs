mod api;
mod commands;
mod models;

use models::AppState;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(AppState::default())
        .invoke_handler(tauri::generate_handler![
            commands::list_collections,
            commands::list_objects,
            commands::get_object,
            commands::create_object,
            commands::update_object,
            commands::patch_object,
            commands::delete_object,
            commands::get_api_key_masked,
            commands::set_api_key,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
