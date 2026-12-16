# RESTful API Explorer

A responsive desktop application built with **Rust**, **Tauri v2**, **React**, **TypeScript**, and **Tailwind CSS** to explore and interact with [`https://api.restful-api.dev`](https://restful-api.dev/).

---

## Download (Windows x64)

| Artifact | Platform | Size | SHA-256 |
| :--- | :--- | :--- | :--- |
| [RESTful-API-Explorer-v0.1.0-win-x64.exe](./releases/RESTful-API-Explorer-v0.1.0-win-x64.exe) | Windows 10/11 (x64) | 11.35 MB | `A803F99E570E05B0612918CB37295215849C86DC4CC9A7DEAE04CC903C1A3D1C` |

> **Requirement:** Microsoft Edge WebView2 Runtime (pre-installed on Windows 10/11).

---

## Features

- **Public Sandbox & Authenticated Collections**: Browse `/objects` or manage private `/collections` using your `x-api-key` header.
- **Full CRUD Support**: Create (`POST`), Inspect (`GET`), Replace (`PUT`), Partial Update (`PATCH`), and Delete (`DELETE`) objects using either a structured key-value form or a raw JSON editor.
- **Live Telemetry**: Displays HTTP method, target URL, status code badge, and Rust-measured response latency (`ms`) for every request.
- **HTTP Status Simulator**: Test error handling (`401`, `404`, `500`) via the `?status=` query parameter.
- **Connection-Pooled Rust Backend**: Uses a shared `reqwest::Client` inside `tauri::State` for fast TLS & HTTP connection reuse.

---

## Architecture

```text
Frontend (React + TypeScript + Tailwind CSS)
   │  invoke("command_name", args)
   ▼
Tauri IPC Bridge (JSON via serde)
   │
   ▼
Rust Backend (src-tauri/src/)
   ├── models.rs    # AppState, ApiObject, ApiTelemetry, AppError
   ├── api.rs       # Async reqwest HTTP client + x-api-key + latency timer
   └── commands.rs  # #[tauri::command] handlers
```

---

## Development & Build

### Prerequisites
- **Rust & Cargo** (`rustc`, `cargo`)
- **Node.js & npm**
- **Microsoft Visual Studio Build Tools** ("Desktop development with C++")
- **Microsoft Edge WebView2 Runtime**

### Run in Development Mode
```powershell
npm install
npm run tauri dev
```

### Run Rust Unit Tests
```powershell
cd src-tauri
cargo test
```

### Build Production Executable (`.exe`)
```powershell
npm run tauri build -- --no-bundle
```
The compiled binary is output to `src-tauri/target/release/rustapp-restfulapi-dev.exe` (packaged in `releases/`).
