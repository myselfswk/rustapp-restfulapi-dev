use serde::{Deserialize, Serialize};
use serde_json::Value;
use tokio::sync::RwLock;

/// Default API key provided by the user for restful-api.dev.
pub const DEFAULT_API_KEY: &str = "b8b77e6b-2b47-4fec-b1e5-a279a5da367e";
pub const BASE_URL: &str = "https://api.restful-api.dev";

/// Shared application state managed by Tauri.
/// Reusing a single `reqwest::Client` enables HTTP connection pooling and TLS session reuse.
pub struct AppState {
    pub client: reqwest::Client,
    pub api_key: RwLock<String>,
    pub base_url: String,
}

impl Default for AppState {
    fn default() -> Self {
        let client = reqwest::Client::builder()
            .timeout(std::time::Duration::from_secs(15))
            .build()
            .expect("failed to build reqwest client");

        Self {
            client,
            api_key: RwLock::new(DEFAULT_API_KEY.to_string()),
            base_url: BASE_URL.to_string(),
        }
    }
}

/// Structured error returned to the frontend over Tauri IPC.
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AppError {
    pub kind: String,
    pub message: String,
    pub status: Option<u16>,
    pub url: Option<String>,
}

impl AppError {
    pub fn network(url: &str, message: impl Into<String>) -> Self {
        Self {
            kind: "network".to_string(),
            message: message.into(),
            status: None,
            url: Some(url.to_string()),
        }
    }

    pub fn http(url: &str, status: u16, message: impl Into<String>) -> Self {
        Self {
            kind: "http".to_string(),
            message: message.into(),
            status: Some(status),
            url: Some(url.to_string()),
        }
    }

    pub fn parse(url: &str, message: impl Into<String>) -> Self {
        Self {
            kind: "parse".to_string(),
            message: message.into(),
            status: None,
            url: Some(url.to_string()),
        }
    }
}

/// Telemetry-enriched response returned to the UI so users can inspect
/// HTTP status, response latency, and endpoint details.
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ApiTelemetry<T> {
    pub data: T,
    pub status: u16,
    pub elapsed_ms: u128,
    pub method: String,
    pub url: String,
}

/// Summary item returned by `GET /collections`.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CollectionSummary {
    #[serde(alias = "name")]
    pub collection_name: String,
    #[serde(default)]
    pub object_count: Option<u64>,
}

/// Standard object returned by `/objects` and `/collections/{name}/objects`.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct ApiObject {
    pub id: String,
    #[serde(default)]
    pub name: Option<String>,
    #[serde(default)]
    pub data: Option<Value>,
    #[serde(default)]
    pub created_at: Option<String>,
    #[serde(default)]
    pub updated_at: Option<String>,
}

/// Request body for creating or updating an object.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ObjectPayload {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub name: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub data: Option<Value>,
}

/// Response returned by `DELETE` endpoints.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DeleteResponse {
    pub message: Option<String>,
}
