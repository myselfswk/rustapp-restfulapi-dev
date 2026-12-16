use tauri::State;

use crate::api;
use crate::models::{
    ApiObject, ApiTelemetry, AppError, AppState, CollectionSummary, DeleteResponse, ObjectPayload,
};

#[tauri::command]
pub async fn list_collections(
    state: State<'_, AppState>,
    simulate_status: Option<u16>,
) -> Result<ApiTelemetry<Vec<CollectionSummary>>, AppError> {
    api::list_collections(&state, simulate_status).await
}

#[tauri::command]
pub async fn list_objects(
    state: State<'_, AppState>,
    collection: Option<String>,
    simulate_status: Option<u16>,
) -> Result<ApiTelemetry<Vec<ApiObject>>, AppError> {
    api::list_objects(&state, collection.as_deref(), simulate_status).await
}

#[tauri::command]
pub async fn get_object(
    state: State<'_, AppState>,
    collection: Option<String>,
    id: String,
    simulate_status: Option<u16>,
) -> Result<ApiTelemetry<ApiObject>, AppError> {
    api::get_object(&state, collection.as_deref(), &id, simulate_status).await
}

#[tauri::command]
pub async fn create_object(
    state: State<'_, AppState>,
    collection: Option<String>,
    payload: ObjectPayload,
    simulate_status: Option<u16>,
) -> Result<ApiTelemetry<ApiObject>, AppError> {
    api::create_object(&state, collection.as_deref(), &payload, simulate_status).await
}

#[tauri::command]
pub async fn update_object(
    state: State<'_, AppState>,
    collection: Option<String>,
    id: String,
    payload: ObjectPayload,
    simulate_status: Option<u16>,
) -> Result<ApiTelemetry<ApiObject>, AppError> {
    api::update_object(&state, collection.as_deref(), &id, &payload, simulate_status).await
}

#[tauri::command]
pub async fn patch_object(
    state: State<'_, AppState>,
    collection: Option<String>,
    id: String,
    payload: ObjectPayload,
    simulate_status: Option<u16>,
) -> Result<ApiTelemetry<ApiObject>, AppError> {
    api::patch_object(&state, collection.as_deref(), &id, &payload, simulate_status).await
}

#[tauri::command]
pub async fn delete_object(
    state: State<'_, AppState>,
    collection: Option<String>,
    id: String,
    simulate_status: Option<u16>,
) -> Result<ApiTelemetry<DeleteResponse>, AppError> {
    api::delete_object(&state, collection.as_deref(), &id, simulate_status).await
}

#[tauri::command]
pub async fn get_api_key_masked(state: State<'_, AppState>) -> Result<String, AppError> {
    let key = state.api_key.read().await;
    let trimmed = key.trim();
    if trimmed.len() <= 8 {
        return Ok("••••••••".to_string());
    }
    let prefix = &trimmed[..4];
    let suffix = &trimmed[trimmed.len() - 4..];
    Ok(format!("{}••••{}", prefix, suffix))
}

#[tauri::command]
pub async fn set_api_key(state: State<'_, AppState>, api_key: String) -> Result<String, AppError> {
    let mut guard = state.api_key.write().await;
    *guard = api_key.trim().to_string();
    drop(guard);
    get_api_key_masked(state).await
}
