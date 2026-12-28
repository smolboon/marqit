use anyhow::Result;
use gtm_autopilot::AutopilotEngine;
use gtm_core::SsrfPolicy;
use gtm_db::DbPool;
use gtm_server::{AppState, build_router};
use std::net::SocketAddr;
use std::sync::Arc;
use tracing_subscriber::EnvFilter;

#[tokio::main]
async fn main() -> Result<()> {
    tracing_subscriber::fmt()
        .with_env_filter(
            EnvFilter::try_from_default_env().unwrap_or_else(|_| EnvFilter::new("info,tower_http=info")),
        )
        .init();

    let db_path = std::env::var("GTM_DB_PATH").unwrap_or_else(|_| "./data/gtm.sqlite3".into());
    let bind_addr: SocketAddr = std::env::var("GTM_BIND")
        .unwrap_or_else(|_| "127.0.0.1:3000".into())
        .parse()?;

    let db = DbPool::open_file(&db_path)?;
    let engine = Arc::new(AutopilotEngine::new(db, SsrfPolicy::default()));
    let default_ws = engine.ensure_default_workspace()?;

    tracing::info!(
        workspace_id = %default_ws.id,
        domain = %default_ws.domain,
        db = %db_path,
        "AutopilotGTM workspace ready"
    );

    let app = build_router(AppState { engine });
    let listener = tokio::net::TcpListener::bind(bind_addr).await?;
    tracing::info!("AutopilotGTM Rust server listening on http://{bind_addr}");
    tracing::info!("  Landing Page:    http://{bind_addr}/");
    tracing::info!("  Command Center:  http://{bind_addr}/dashboard");
    tracing::info!("  MCP Endpoint:    http://{bind_addr}/mcp");
    tracing::info!("  Agent Manifest:  http://{bind_addr}/llms.txt");

    axum::serve(listener, app).await?;
    Ok(())
}
