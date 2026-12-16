use std::time::Instant;

use reqwest::Method;
use serde::de::DeserializeOwned;
use serde::Serialize;

use crate::models::{
    ApiObject, ApiTelemetry, AppError, AppState, CollectionSummary, DeleteResponse, ObjectPayload,
};

/// Builds the full endpoint URL, targeting either `/objects` (public)
/// or `/collections/{collection}/objects` (authenticated), with optional `?status=` simulation.
pub fn build_objects_url(
    base_url: &str,
    collection: Option<&str>,
    object_id: Option<&str>,
    simulate_status: Option<u16>,
) -> String {
    let base = base_url.trim_end_matches('/');
    let mut url = match collection {
        Some(col) if !col.trim().is_empty() => {
            format!("{}/collections/{}/objects", base, col.trim())
        }
        _ => format!("{}/objects", base),
    };

    if let Some(id) = object_id {
        if !id.trim().is_empty() {
            url.push('/');
            url.push_str(id.trim());
        }
    }

    if let Some(code) = simulate_status {
        url.push_str(&format!("?status={}", code));
    }

    url
}

/// Core HTTP helper that executes an async request with `reqwest::Client`,
/// attaches `x-api-key` when requested, measures latency, and maps errors cleanly.
async fn execute_json<T, B>(
    state: &AppState,
    method: Method,
    url: String,
    use_api_key: bool,
    body: Option<&B>,
) -> Result<ApiTelemetry<T>, AppError>
where
    T: DeserializeOwned,
    B: Serialize + ?Sized,
{
    let method_str = method.to_string();
    let mut req = state.client.request(method, &url);

    if use_api_key {
        let key = state.api_key.read().await;
        if !key.trim().is_empty() {
            req = req.header("x-api-key", key.trim());
        }
    }

    if let Some(payload) = body {
        req = req.json(payload);
    }

    let started = Instant::now();
    let resp = req
        .send()
        .await
        .map_err(|e| AppError::network(&url, format!("Request failed: {}", e)))?;

    let status = resp.status().as_u16();
    let elapsed_ms = started.elapsed().as_millis();

    let raw_text = resp
        .text()
        .await
        .map_err(|e| AppError::network(&url, format!("Failed to read response body: {}", e)))?;

    if !(200..300).contains(&status) {
        // Extract a friendly error message if the server returned JSON `{ "error": "..." }`
        let parsed_msg = serde_json::from_str::<serde_json::Value>(&raw_text)
            .ok()
            .and_then(|v| {
                v.get("error")
                    .or_else(|| v.get("message"))
                    .and_then(|m| m.as_str())
                    .map(|s| s.to_string())
            })
            .unwrap_or_else(|| {
                if raw_text.trim().is_empty() {
                    format!("HTTP {} error", status)
                } else {
                    raw_text.clone()
                }
            });

        return Err(AppError::http(&url, status, parsed_msg));
    }

    let data = serde_json::from_str::<T>(&raw_text)
        .map_err(|e| AppError::parse(&url, format!("Invalid JSON response: {}", e)))?;

    Ok(ApiTelemetry {
        data,
        status,
        elapsed_ms,
        method: method_str,
        url,
    })
}

pub async fn list_collections(
    state: &AppState,
    simulate_status: Option<u16>,
) -> Result<ApiTelemetry<Vec<CollectionSummary>>, AppError> {
    let mut url = format!("{}/collections", state.base_url.trim_end_matches('/'));
    if let Some(code) = simulate_status {
        url.push_str(&format!("?status={}", code));
    }
    execute_json::<Vec<CollectionSummary>, ()>(state, Method::GET, url, true, None).await
}

pub async fn list_objects(
    state: &AppState,
    collection: Option<&str>,
    simulate_status: Option<u16>,
) -> Result<ApiTelemetry<Vec<ApiObject>>, AppError> {
    let url = build_objects_url(&state.base_url, collection, None, simulate_status);
    let use_key = collection.map(|c| !c.trim().is_empty()).unwrap_or(false);
    execute_json::<Vec<ApiObject>, ()>(state, Method::GET, url, use_key, None).await
}

pub async fn get_object(
    state: &AppState,
    collection: Option<&str>,
    id: &str,
    simulate_status: Option<u16>,
) -> Result<ApiTelemetry<ApiObject>, AppError> {
    let url = build_objects_url(&state.base_url, collection, Some(id), simulate_status);
    let use_key = collection.map(|c| !c.trim().is_empty()).unwrap_or(false);
    execute_json::<ApiObject, ()>(state, Method::GET, url, use_key, None).await
}

pub async fn create_object(
    state: &AppState,
    collection: Option<&str>,
    payload: &ObjectPayload,
    simulate_status: Option<u16>,
) -> Result<ApiTelemetry<ApiObject>, AppError> {
    let url = build_objects_url(&state.base_url, collection, None, simulate_status);
    let use_key = collection.map(|c| !c.trim().is_empty()).unwrap_or(false);
    execute_json::<ApiObject, ObjectPayload>(state, Method::POST, url, use_key, Some(payload)).await
}

pub async fn update_object(
    state: &AppState,
    collection: Option<&str>,
    id: &str,
    payload: &ObjectPayload,
    simulate_status: Option<u16>,
) -> Result<ApiTelemetry<ApiObject>, AppError> {
    let url = build_objects_url(&state.base_url, collection, Some(id), simulate_status);
    let use_key = collection.map(|c| !c.trim().is_empty()).unwrap_or(false);
    execute_json::<ApiObject, ObjectPayload>(state, Method::PUT, url, use_key, Some(payload)).await
}

pub async fn patch_object(
    state: &AppState,
    collection: Option<&str>,
    id: &str,
    payload: &ObjectPayload,
    simulate_status: Option<u16>,
) -> Result<ApiTelemetry<ApiObject>, AppError> {
    let url = build_objects_url(&state.base_url, collection, Some(id), simulate_status);
    let use_key = collection.map(|c| !c.trim().is_empty()).unwrap_or(false);
    execute_json::<ApiObject, ObjectPayload>(state, Method::PATCH, url, use_key, Some(payload))
        .await
}

pub async fn delete_object(
    state: &AppState,
    collection: Option<&str>,
    id: &str,
    simulate_status: Option<u16>,
) -> Result<ApiTelemetry<DeleteResponse>, AppError> {
    let url = build_objects_url(&state.base_url, collection, Some(id), simulate_status);
    let use_key = collection.map(|c| !c.trim().is_empty()).unwrap_or(false);
    execute_json::<DeleteResponse, ()>(state, Method::DELETE, url, use_key, None).await
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn builds_public_and_collection_urls() {
        assert_eq!(
            build_objects_url("https://api.restful-api.dev", None, None, None),
            "https://api.restful-api.dev/objects"
        );
        assert_eq!(
            build_objects_url("https://api.restful-api.dev/", Some("devices"), Some("42"), Some(404)),
            "https://api.restful-api.dev/collections/devices/objects/42?status=404"
        );
    }

    #[test]
    fn deserializes_api_object_with_nullable_data() {
        let raw = r#"{"id":"2","name":"Apple iPhone 12 Mini","data":null}"#;
        let obj: ApiObject = serde_json::from_str(raw).expect("valid json");
        assert_eq!(obj.id, "2");
        assert_eq!(obj.name.as_deref(), Some("Apple iPhone 12 Mini"));
        assert_eq!(obj.data, None);

        let payload = ObjectPayload {
            name: Some("Test Device".to_string()),
            data: Some(json!({ "price": 199.99, "color": "Black" })),
        };
        let serialized = serde_json::to_string(&payload).expect("serialize");
        assert!(serialized.contains("Test Device"));
        assert!(serialized.contains("199.99"));
    }
}
