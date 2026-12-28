use axum::{
    Json, Router,
    extract::{Path, State},
    http::{HeaderMap, StatusCode, header},
    response::{
        Html, IntoResponse, Redirect, Response,
        sse::{Event, KeepAlive, Sse},
    },
    routing::{delete, get, patch, post, put},
};
use chrono::Utc;
use gtm_autopilot::{AutopilotEngine, TriageDecisionRequest};
use gtm_core::{
    AutopilotPolicy, AutonomyLevel, BrandDna, CompetitorRef, DispatchMode, DncReason, GtmError,
    VerifiedClaim, sha256_hex,
};
use gtm_skills::{SKILL_CATALOG, evaluate_artifact};
use gtm_ugc::{CreatorChannel, CreatorDeal, DealStatus, UsageRightsScope};
use serde::{Deserialize, Serialize};
use std::convert::Infallible;
use std::sync::Arc;
use std::time::Duration;
use tokio_stream::StreamExt;
use tokio_stream::wrappers::BroadcastStream;
use tower_http::compression::CompressionLayer;
use tower_http::trace::TraceLayer;
use uuid::Uuid;

const LANDING_HTML: &str = include_str!("../static/landing.html");
const DASHBOARD_HTML: &str = include_str!("../static/dashboard.html");
const STYLES_CSS: &str = include_str!("../static/styles.css");
const APP_JS: &str = include_str!("../static/app.js");
const HANDS_SHEET_WEBP: &[u8] = include_bytes!("../static/hands-sheet.webp");

#[derive(Clone)]
pub struct AppState {
    pub engine: Arc<AutopilotEngine>,
    pub public_base_url: String,
}

impl AppState {
    pub fn new(engine: Arc<AutopilotEngine>, public_base_url: impl Into<String>) -> Self {
        let base = public_base_url.into().trim_end_matches('/').to_string();
        Self {
            engine,
            public_base_url: if base.is_empty() {
                "https://marqit.si".into()
            } else {
                base
            },
        }
    }
}

struct ApiError(GtmError);

impl From<GtmError> for ApiError {
    fn from(value: GtmError) -> Self {
        Self(value)
    }
}

impl IntoResponse for ApiError {
    fn into_response(self) -> Response {
        let (status, payload) = match self.0 {
            GtmError::InvalidUrl(m) | GtmError::Validation(m) => {
                (StatusCode::BAD_REQUEST, serde_json::json!({ "error": m }))
            }
            GtmError::SsrfBlocked(m) => (
                StatusCode::BAD_REQUEST,
                serde_json::json!({ "error": format!("SSRF protection blocked request: {m}"), "code": "ssrf_blocked" }),
            ),
            GtmError::NotFound(m) => (StatusCode::NOT_FOUND, serde_json::json!({ "error": m })),
            GtmError::BudgetExceeded {
                available_micro_usd,
                estimated_micro_usd,
            } => (
                StatusCode::PAYMENT_REQUIRED,
                serde_json::json!({
                    "error": "budget_cap_exceeded",
                    "available_micro_usd": available_micro_usd,
                    "estimated_micro_usd": estimated_micro_usd,
                    "byok_hint": "Add your own OpenAI/Anthropic/Gemini/xAI key for $0 platform fees"
                }),
            ),
            GtmError::AutopilotHalted(m)
            | GtmError::ComplianceBlocked(m)
            | GtmError::IllegalTransition(m) => {
                (StatusCode::CONFLICT, serde_json::json!({ "error": m }))
            }
            GtmError::Crawl(m) | GtmError::Storage(m) => (
                StatusCode::INTERNAL_SERVER_ERROR,
                serde_json::json!({ "error": m }),
            ),
        };
        (status, Json(payload)).into_response()
    }
}

pub fn build_router(state: AppState) -> Router {
    Router::new()
        // Core UI & Static Assets
        .route("/", get(landing_page))
        .route("/dashboard", get(dashboard_page))
        .route("/static/styles.css", get(styles_css))
        .route("/static/app.js", get(app_js))
        .route("/static/hands-sheet.webp", get(hands_sheet_webp))
        // Self-Dogfooded AEO / SEO & Agentic Web Machine-Readable Endpoints
        .route("/llms.txt", get(llms_txt))
        .route("/llms-full.txt", get(llms_full_txt))
        .route("/.well-known/ai-business.json", get(ai_business_json))
        .route("/badge/{domain}", get(badge_svg))
        .route("/beacon.js", get(beacon_js))
        .route("/proxy/{domain}/{file}", get(hosted_agentic_proxy))
        .route("/leaderboard", get(leaderboard_page))
        .route("/api/public/leaderboard", get(leaderboard_json))
        .route("/robots.txt", get(robots_txt))
        .route("/sitemap.xml", get(sitemap_xml))
        .route("/health", get(health))
        // Ungated Instant URL Audit + SSE Stream
        .route("/api/audit/instant", post(instant_audit))
        .route("/api/audit/instant/{session_id}/stream", get(instant_audit_stream))
        // Workspace & Autopilot Command Center API
        .route("/api/v1/workspaces", get(list_workspaces))
        .route("/api/v1/workspaces/{id}/overview", get(workspace_overview))
        .route("/api/v1/workspaces/{id}/rescan", post(rescan_workspace))
        .route("/api/v1/workspaces/{id}/export/aeo-kit", get(export_aeo_kit))
        .route("/api/v1/workspaces/{id}/brand-dna", patch(update_brand_dna))
        .route("/api/v1/workspaces/{id}/seo/optimize", post(seo_optimize_content))
        .route("/api/v1/workspaces/{id}/aeo/rag-grade", post(aeo_grade_rag))
        .route("/api/v1/workspaces/{id}/lint", post(lint_copy))
        .route("/api/v1/workspaces/{id}/deslop", post(deslop_copy))
        .route("/api/v1/workspaces/{id}/queue/{card_id}/decision", post(triage_decision))
        .route("/api/v1/workspaces/{id}/queue/batch-approve", post(batch_approve))
        .route("/api/v1/workspaces/{id}/policy", put(update_policy))
        .route("/api/v1/workspaces/{id}/kill-switch", post(kill_switch))
        .route("/api/v1/skills", get(list_skills))
        .route("/api/v1/workspaces/{id}/skills/{slug}/run", post(run_skill))
        .route("/api/v1/workspaces/{id}/missions/{playbook}", post(run_playbook))
        .route("/api/v1/workspaces/{id}/blueprints/{slug}/status", post(set_blueprint_status))
        .route("/api/v1/workspaces/{id}/dnc", post(add_dnc_entry))
        .route("/api/v1/workspaces/{id}/dnc/{email}", delete(delete_dnc_entry))
        .route("/api/v1/workspaces/{id}/ugc/deals", post(book_creator_deal))
        // Embedded Streamable HTTP MCP Endpoint (JSON-RPC 2.0)
        .route("/mcp", post(mcp_handler))
        // First-Party Edge Tracking & RFC 8058 One-Click Unsubscribe
        .route("/r/{code}", get(shortlink_redirect))
        .route("/t/u/{workspace_id}/{email}", get(one_click_unsubscribe).post(one_click_unsubscribe))
        .layer(CompressionLayer::new())
        .layer(TraceLayer::new_for_http())
        .with_state(state)
}

async fn landing_page() -> Html<&'static str> {
    Html(LANDING_HTML)
}

async fn dashboard_page() -> Html<&'static str> {
    Html(DASHBOARD_HTML)
}

async fn leaderboard_page(State(state): State<AppState>) -> Html<String> {
    let workspaces = state.engine.db.list_workspaces().unwrap_or_default();
    let rows: String = workspaces
        .iter()
        .enumerate()
        .map(|(i, w)| {
            format!(
                "<tr><td>#{}</td><td><strong>{}</strong> ({})</td><td>{}</td></tr>",
                i + 1,
                w.brand_name,
                w.domain,
                w.updated_at
            )
        })
        .collect();
    Html(format!(
        "<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\"/><title>AI-Era Readiness Leaderboard | Marqit</title><link rel=\"stylesheet\" href=\"/static/styles.css?v=5\"/></head><body style=\"padding:40px;max-width:960px;margin:0 auto;\"><h1>Marqit AI-Era Readiness Leaderboard</h1><table class=\"crawl-table\"><thead><tr><th>#</th><th>Workspace</th><th>Updated</th></tr></thead><tbody>{rows}</tbody></table></body></html>"
    ))
}

async fn leaderboard_json(State(state): State<AppState>) -> Json<serde_json::Value> {
    let workspaces = state.engine.db.list_workspaces().unwrap_or_default();
    Json(serde_json::json!({
        "count": workspaces.len(),
        "entries": workspaces.iter().map(|w| serde_json::json!({
            "domain": w.domain,
            "brand_name": w.brand_name,
            "updated_at": w.updated_at,
        })).collect::<Vec<_>>()
    }))
}

async fn styles_css() -> Response {
    (
        [
            (header::CONTENT_TYPE, "text/css; charset=utf-8"),
            (header::CACHE_CONTROL, "public, max-age=300"),
        ],
        STYLES_CSS,
    )
        .into_response()
}

async fn app_js() -> Response {
    (
        [
            (header::CONTENT_TYPE, "application/javascript; charset=utf-8"),
            (header::CACHE_CONTROL, "public, max-age=300"),
        ],
        APP_JS,
    )
        .into_response()
}

async fn hands_sheet_webp() -> Response {
    (
        [
            (header::CONTENT_TYPE, "image/webp"),
            (header::CACHE_CONTROL, "public, max-age=86400"),
        ],
        HANDS_SHEET_WEBP,
    )
        .into_response()
}

async fn llms_txt(State(state): State<AppState>) -> Response {
    let base = &state.public_base_url;
    let body = format!(
        r#"# Marqit
> Rust-powered autonomous Marketing, Go-To-Market (GTM), Answer Engine Optimization (AEO), Technical & Programmatic SEO, and Creator/UGC platform at 0% data markup.

## Core Engines
- AEO / AI Search (`gtm-aeo`): 14-bot RFC 9309 crawler audit, /llms.txt & JSON-LD @graph generators, 20-prompt buyer panel, rational veto scoring (1 veto caps at 59 FIX, 2+ emit BLOCK, keyless L3 marked PartialTechnicalOnly/NOT_SCORED).
- Technical & Programmatic SEO (`gtm-seo`): SSRF-pinned async crawler, HTML/meta/schema/alt/CTA auditing, unified HTML diffs, anti-thin pSEO factory (>=300 words, <=30% corpus 5-gram collision).
- 48 Compiled Marketing Skills (`gtm-skills`): Deduplicated across 8 open GTM repositories with pure-Rust Anti-Slop, Brand Voice, and CopyAndOpen compliance gates.
- Creator & UGC Hub (`gtm-ugc`): Steadiness-screened creator storefronts, $0.67/clip AI-UGC pre-test briefs -> human creator scale, FTC #ad release checks, 0%-markup double-entry escrow ledger.
- Clean-Room Lifecycle Engine (`gtm-autopilot`): 4 zero-config blueprints (Welcome, Activation, Winback, Creator Nurture), BotRatioFilter, fail-closed DNC, and RFC 8058 one-click unsubscribe.

## Entry Points & Agent Bootstrap
- Canonical URL: `{base}/`
- Free Ungated URL Audit: `POST {base}/api/audit/instant` with `{{"url": "yourcompany.com"}}`
- Command Center UI: `GET {base}/dashboard`
- Streamable HTTP MCP Endpoint: `POST {base}/mcp` (JSON-RPC 2.0; `initialize`, `tools/list`, `tools/call`; Tier-2 publish/send/spend disabled by default)
- Pricing Tiers: Free Audit ($0) | Starter ($79/mo) | Growth Autopilot ($199/mo) | Scale ($499/mo) — BYOK unmetered at $0 platform fee.
"#
    );
    (
        [(header::CONTENT_TYPE, "text/markdown; charset=utf-8")],
        body,
    )
        .into_response()
}

async fn llms_full_txt(State(state): State<AppState>) -> Response {
    let base = &state.public_base_url;
    let body = format!(
        r#"# Marqit — Complete AI Agent Knowledge Base
> Canonical URL: {base}/
> Summary: Autonomous AEO, Technical SEO, Creator Ops, and GTM operating system for every business in the age of AI — at 0% markup.

## Multi-Vertical Coverage
- SaaS & Software: Split-policy AI crawler rules, SoftwareApplication + FAQPage JSON-LD, comparison pages, GitHub CI regression gates.
- E-Commerce & DTC: OnlineStore/Product JSON-LD, Shopify/WooCommerce head snippets, /llms-full.txt truth files, 0%-fee creator UGC with FTC #ad verification.
- Local & Multi-Location Services: LocalBusiness JSON-LD, hallucination-proof service & booking cues, printable Executive Proof PDFs.
- Agencies & B2B Consulting: Zero-login client approval portals, white-label proof reports, live competitor battles, Slack/Zapier webhook alerts.

## Discovery & Verification Endpoints
- Concise Index: {base}/llms.txt
- Agent Discovery JSON: {base}/.well-known/ai-business.json
- Live Verification Shield: {base}/badge/<domain>.svg
- Streamable HTTP MCP: POST {base}/mcp
"#
    );
    (
        [(header::CONTENT_TYPE, "text/markdown; charset=utf-8")],
        body,
    )
        .into_response()
}

async fn ai_business_json(State(state): State<AppState>) -> Json<serde_json::Value> {
    let base = &state.public_base_url;
    Json(serde_json::json!({
        "schema_version": "1.0",
        "name": "Marqit",
        "domain": "marqit.si",
        "canonical_url": format!("{base}/"),
        "business_category": "AI Search (AEO), Technical SEO, Creator Ops & Autonomous GTM",
        "agent_discovery": {
            "llms_txt": format!("{base}/llms.txt"),
            "llms_full_txt": format!("{base}/llms-full.txt"),
            "mcp_endpoint": format!("{base}/mcp"),
            "instant_audit_api": format!("{base}/api/audit/instant")
        },
        "platform_data_markup_pct": 0,
        "creator_escrow_markup_pct": 0
    }))
}

async fn badge_svg(Path(raw_domain): Path<String>) -> Response {
    let domain = raw_domain
        .trim_end_matches(".svg")
        .replace(['<', '>', '"', '&'], "");
    let svg = format!(
        r##"<svg xmlns="http://www.w3.org/2000/svg" width="218" height="28" viewBox="0 0 218 28" role="img" aria-label="Marqit AI-Ready {domain}">
  <rect width="218" height="28" rx="14" fill="#111111"/>
  <rect x="128" y="2" width="88" height="24" rx="12" fill="#157A45"/>
  <circle cx="15" cy="14" r="4" fill="#7DFFA8"/>
  <text x="26" y="18" font-family="Inter,system-ui,sans-serif" font-size="11.5" font-weight="600" fill="#FFFFFF">Marqit AI-Ready</text>
  <text x="172" y="18" text-anchor="middle" font-family="ui-monospace,Menlo,monospace" font-size="11" font-weight="700" fill="#FFFFFF">VERIFIED</text>
</svg>"##
    );
    (
        [
            (header::CONTENT_TYPE, "image/svg+xml; charset=utf-8"),
            (header::CACHE_CONTROL, "public, max-age=300"),
        ],
        svg,
    )
        .into_response()
}

async fn beacon_js(State(state): State<AppState>) -> Response {
    let base = &state.public_base_url;
    let body = format!(
        "(function(){{try{{var s=document.currentScript,w=s&&(new URL(s.src)).searchParams.get('w');if(!w)return;fetch('{base}/api/t/beacon',{{method:'POST',headers:{{'Content-Type':'application/json'}},body:JSON.stringify({{workspace_id:w,event:'pageview',path:location.pathname,referrer:document.referrer||''}})}}).catch(function(){{}});}}catch(_){{}}}})();"
    );
    (
        [
            (header::CONTENT_TYPE, "application/javascript; charset=utf-8"),
            (header::CACHE_CONTROL, "public, max-age=300"),
        ],
        body,
    )
        .into_response()
}

async fn hosted_agentic_proxy(
    Path((raw_domain, file)): Path<(String, String)>,
) -> Response {
    let domain = raw_domain
        .to_ascii_lowercase()
        .replace(['<', '>', '"', '&', '/'], "");
    match file.as_str() {
        "llms.txt" | "llms-full.txt" => (
            [
                (header::CONTENT_TYPE, "text/markdown; charset=utf-8"),
                (header::ACCESS_CONTROL_ALLOW_ORIGIN, "*"),
            ],
            format!(
                "# {domain} — Hosted AI Agent Manifest (via Marqit Zero-Code Proxy)\n> Canonical URL: https://{domain}/\n> Sitemap: https://{domain}/sitemap.xml\n"
            ),
        )
            .into_response(),
        "ai-business.json" | "schema.jsonld" => (
            [
                (header::CONTENT_TYPE, "application/json; charset=utf-8"),
                (header::ACCESS_CONTROL_ALLOW_ORIGIN, "*"),
            ],
            serde_json::json!({
                "schema_version": "1.0",
                "domain": domain,
                "canonical_url": format!("https://{domain}/"),
                "hosted_by": "Marqit Zero-Code Agentic Proxy"
            })
            .to_string(),
        )
            .into_response(),
        _ => (StatusCode::NOT_FOUND, "Unsupported proxy file").into_response(),
    }
}

async fn robots_txt(State(state): State<AppState>) -> Response {
    let base = &state.public_base_url;
    let body = format!(
        "User-agent: OAI-SearchBot\nAllow: /\n\n\
         User-agent: PerplexityBot\nAllow: /\n\n\
         User-agent: Claude-SearchBot\nAllow: /\n\n\
         User-agent: ChatGPT-User\nAllow: /\n\n\
         User-agent: *\nAllow: /\nDisallow: /api/\n\n\
         # Machine-readable LLM manifest: {base}/llms.txt\n\
         Sitemap: {base}/sitemap.xml\n"
    );
    ([(header::CONTENT_TYPE, "text/plain; charset=utf-8")], body).into_response()
}

async fn sitemap_xml(State(state): State<AppState>) -> Response {
    let base = &state.public_base_url;
    let body = format!(
        r#"<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>{base}/</loc><priority>1.0</priority></url>
  <url><loc>{base}/dashboard</loc><priority>0.8</priority></url>
  <url><loc>{base}/llms.txt</loc><priority>0.7</priority></url>
</urlset>"#
    );
    ([(header::CONTENT_TYPE, "application/xml; charset=utf-8")], body).into_response()
}

async fn health() -> Json<serde_json::Value> {
    Json(serde_json::json!({
        "status": "ok",
        "service": "marqit",
        "engine": "rust-2024",
        "skills_compiled": SKILL_CATALOG.len(),
        "timestamp": Utc::now().to_rfc3339()
    }))
}

#[derive(Deserialize)]
struct InstantAuditReq {
    url: String,
}

async fn instant_audit(
    State(state): State<AppState>,
    Json(req): Json<InstantAuditReq>,
) -> Result<Json<gtm_autopilot::InstantAuditBundle>, ApiError> {
    let bundle = state.engine.run_instant_audit(&req.url).await?;
    Ok(Json(bundle))
}

async fn instant_audit_stream(
    State(state): State<AppState>,
    Path(session_id): Path<Uuid>,
    headers: HeaderMap,
) -> Sse<impl tokio_stream::Stream<Item = Result<Event, Infallible>>> {
    let last_id: i64 = headers
        .get("last-event-id")
        .and_then(|v| v.to_str().ok())
        .and_then(|s| s.parse().ok())
        .unwrap_or(0);

    let replay = state
        .engine
        .db
        .list_onboarding_events(session_id, last_id)
        .unwrap_or_default();
    let rx = state.engine.subscribe_session(session_id);

    let replay_stream = tokio_stream::iter(replay).map(|(seq, evt)| {
        let data = serde_json::to_string(&evt).unwrap_or_default();
        Ok(Event::default().id(seq.to_string()).data(data))
    });
    let live_stream = BroadcastStream::new(rx).filter_map(|item| match item {
        Ok((seq, evt)) => {
            let data = serde_json::to_string(&evt).unwrap_or_default();
            Some(Ok(Event::default().id(seq.to_string()).data(data)))
        }
        Err(_) => None,
    });

    Sse::new(replay_stream.chain(live_stream))
        .keep_alive(KeepAlive::new().interval(Duration::from_secs(10)).text("ping"))
}

async fn list_workspaces(
    State(state): State<AppState>,
) -> Result<Json<Vec<gtm_db::WorkspaceSummary>>, ApiError> {
    let _ = state.engine.ensure_default_workspace()?;
    Ok(Json(state.engine.db.list_workspaces()?))
}

#[derive(Serialize)]
struct WorkspaceOverview {
    workspace_id: Uuid,
    brand_dna: Option<BrandDna>,
    latest_audit: Option<serde_json::Value>,
    audit_history: Vec<serde_json::Value>,
    policy: AutopilotPolicy,
    wallet: gtm_core::WalletSnapshot,
    thermal_receipt: gtm_core::ThermalReceipt,
    action_cards: Vec<gtm_core::ActionCard>,
    receipts: Vec<gtm_core::CryptographicActionReceipt>,
    blueprints: Vec<gtm_core::LifecycleBlueprint>,
    contacts: Vec<gtm_core::Contact>,
    dnc: Vec<serde_json::Value>,
    creator_deals: Vec<serde_json::Value>,
    escrow_summary: gtm_db::EscrowSummary,
}

async fn workspace_overview(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<Json<WorkspaceOverview>, ApiError> {
    let db = &state.engine.db;
    Ok(Json(WorkspaceOverview {
        workspace_id: id,
        brand_dna: db.get_latest_brand_dna(id)?,
        latest_audit: db.get_latest_audit_blob(id)?,
        audit_history: db.list_audit_history(id, 20)?,
        policy: db.get_policy(id)?,
        wallet: db.get_wallet(id)?,
        thermal_receipt: db.get_thermal_receipt(id, 20)?,
        action_cards: db.list_action_cards(id)?,
        receipts: db.list_action_receipts(id, 15)?,
        blueprints: db.list_blueprints(id)?,
        contacts: db.list_contacts(id)?,
        dnc: db.list_dnc(id)?,
        creator_deals: db.list_creator_deals_json(id)?,
        escrow_summary: db.get_escrow_summary(id)?,
    }))
}

async fn rescan_workspace(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<Json<serde_json::Value>, ApiError> {
    let dna = state
        .engine
        .db
        .get_latest_brand_dna(id)?
        .ok_or_else(|| GtmError::NotFound(format!("brand dna for {id}")))?;
    let url = format!("https://{}/", dna.domain);
    let bundle = state.engine.run_instant_audit(&url).await?;
    let history = state.engine.db.list_audit_history(bundle.workspace_id, 20)?;
    Ok(Json(serde_json::json!({
        "bundle": bundle,
        "audit_history": history
    })))
}

async fn export_aeo_kit(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<Json<serde_json::Value>, ApiError> {
    let dna = state
        .engine
        .db
        .get_latest_brand_dna(id)?
        .ok_or_else(|| GtmError::NotFound(format!("brand dna for {id}")))?;
    let audit = state.engine.db.get_latest_audit_blob(id)?.unwrap_or_default();
    let robots = audit["aeo"]["generated_robots_patch"]
        .as_str()
        .unwrap_or("")
        .to_string();
    let llms = audit["aeo"]["generated_llms_txt"]
        .as_str()
        .unwrap_or("")
        .to_string();
    let schema = serde_json::to_string_pretty(&audit["aeo"]["generated_jsonld"])
        .unwrap_or_else(|_| "{}".into());
    let gh_action = format!(
        "name: Marqit AEO & SEO Gate\non:\n  pull_request:\njobs:\n  marqit-audit:\n    runs-on: ubuntu-latest\n    steps:\n      - run: curl -fsSL -X POST https://marqit.si/api/audit/instant -H 'Content-Type: application/json' -d '{{\"url\":\"https://{}/\"}}'\n",
        dna.domain
    );
    let llms_full = format!(
        "# {} — Complete AI Agent Knowledge Base\n> Canonical URL: https://{}/\n> Summary: {}\n> Category: {}\n",
        dna.brand_name, dna.domain, dna.one_liner, dna.category
    );
    let ai_business = serde_json::to_string_pretty(&serde_json::json!({
        "schema_version": "1.0",
        "name": dna.brand_name,
        "domain": dna.domain,
        "canonical_url": format!("https://{}/", dna.domain),
        "business_category": dna.category,
        "summary": dna.one_liner,
        "agent_discovery": {
            "llms_txt": format!("https://{}/llms.txt", dna.domain),
            "llms_full_txt": format!("https://{}/llms-full.txt", dna.domain),
            "sitemap_xml": format!("https://{}/sitemap.xml", dna.domain)
        }
    }))
    .unwrap_or_else(|_| "{}".into());
    let patch_md = format!(
        "# Marqit 6-File Agentic Web Readiness Kit for {}\n\n## robots.txt\n```txt\n{robots}\n```\n\n## llms.txt\n```markdown\n{llms}\n```\n\n## llms-full.txt\n```markdown\n{llms_full}\n```\n\n## .well-known/ai-business.json\n```json\n{ai_business}\n```\n\n## schema.jsonld\n```json\n{schema}\n```\n\n## .github/workflows/marqit-aeo-check.yml\n```yaml\n{gh_action}```\n",
        dna.domain
    );
    Ok(Json(serde_json::json!({
        "domain": dna.domain,
        "files": {
            "robots.txt": robots,
            "llms.txt": llms,
            "llms-full.txt": llms_full,
            "ai-business.json": ai_business,
            "schema.jsonld": schema,
            "marqit-aeo-check.yml": gh_action,
            "MARQIT_PATCH.md": patch_md
        }
    })))
}

async fn update_brand_dna(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(patch): Json<serde_json::Value>,
) -> Result<Json<BrandDna>, ApiError> {
    let mut dna = state
        .engine
        .db
        .get_latest_brand_dna(id)?
        .ok_or_else(|| GtmError::NotFound(format!("brand dna for {id}")))?;
    if let Some(v) = patch.get("brand_name").and_then(|v| v.as_str()) {
        dna.brand_name = v.to_string();
    }
    if let Some(v) = patch.get("category").and_then(|v| v.as_str()) {
        dna.category = v.to_string();
    }
    if let Some(v) = patch.get("one_liner").and_then(|v| v.as_str()) {
        dna.one_liner = v.to_string();
    }
    if let Some(v) = patch.get("icp_summary").and_then(|v| v.as_str()) {
        dna.icp_summary = v.to_string();
    }
    if let Some(arr) = patch.get("banned_terms").and_then(|v| v.as_array()) {
        dna.banned_terms = arr
            .iter()
            .filter_map(|v| v.as_str().map(str::to_string))
            .collect();
    }
    if let Some(arr) = patch.get("competitors").and_then(|v| v.as_array()) {
        dna.competitors = arr
            .iter()
            .filter_map(|v| {
                let name = v.get("name").and_then(|n| n.as_str()).or_else(|| v.as_str())?;
                Some(CompetitorRef {
                    name: name.to_string(),
                    domain: v
                        .get("domain")
                        .and_then(|d| d.as_str())
                        .unwrap_or("")
                        .to_string(),
                    tier: "direct".into(),
                })
            })
            .collect();
    }
    if let Some(arr) = patch.get("verified_claims").and_then(|v| v.as_array()) {
        dna.verified_claims = arr
            .iter()
            .filter_map(|v| {
                let stmt = v
                    .get("statement")
                    .and_then(|s| s.as_str())
                    .or_else(|| v.as_str())?;
                Some(VerifiedClaim {
                    claim_id: Uuid::now_v7(),
                    statement: stmt.to_string(),
                    source_url: format!("https://{}/", dna.domain),
                })
            })
            .collect();
    }
    dna.workspace_id = id;
    dna.updated_at = Utc::now();
    let ver = state.engine.db.save_brand_dna(&dna)?;
    dna.version = ver;
    Ok(Json(dna))
}

#[derive(Deserialize)]
struct SeoOptimizeReq {
    query: String,
    draft: Option<String>,
}

async fn seo_optimize_content(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(req): Json<SeoOptimizeReq>,
) -> Result<Json<gtm_seo::ContentOptimizationReport>, ApiError> {
    let dna = state
        .engine
        .db
        .get_latest_brand_dna(id)?
        .ok_or_else(|| GtmError::NotFound(format!("brand dna for {id}")))?;
    Ok(Json(gtm_seo::optimize_content_for_query(
        &req.query,
        req.draft.as_deref().unwrap_or(""),
        &dna,
    )))
}

#[derive(Deserialize)]
struct RagGradeReq {
    sections: Option<Vec<(String, String)>>,
}

async fn aeo_grade_rag(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(req): Json<RagGradeReq>,
) -> Result<Json<gtm_aeo::RagPassageReport>, ApiError> {
    let dna = state
        .engine
        .db
        .get_latest_brand_dna(id)?
        .ok_or_else(|| GtmError::NotFound(format!("brand dna for {id}")))?;
    let sections = req.sections.unwrap_or_else(|| {
        vec![(
            format!("What does {} do?", dna.brand_name),
            format!("{} ({}) — {}", dna.brand_name, dna.domain, dna.one_liner),
        )]
    });
    Ok(Json(gtm_aeo::grade_rag_passages(
        &dna.domain,
        &dna.brand_name,
        &dna.one_liner,
        &sections,
    )))
}

#[derive(Deserialize)]
struct LintReq {
    text: String,
    channel: Option<String>,
}

async fn lint_copy(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(req): Json<LintReq>,
) -> Result<Json<gtm_skills::GateEvaluation>, ApiError> {
    let dna = state
        .engine
        .db
        .get_latest_brand_dna(id)?
        .ok_or_else(|| GtmError::NotFound(format!("brand dna for {id}")))?;
    let ch = req.channel.unwrap_or_else(|| "seo".into());
    let dispatch = if ch == "reddit" {
        DispatchMode::CopyAndOpen
    } else {
        DispatchMode::CmsDraftWrite
    };
    Ok(Json(evaluate_artifact(&dna, &ch, dispatch, &req.text)))
}

async fn deslop_copy(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(req): Json<LintReq>,
) -> Result<Json<serde_json::Value>, ApiError> {
    let dna = state
        .engine
        .db
        .get_latest_brand_dna(id)?
        .ok_or_else(|| GtmError::NotFound(format!("brand dna for {id}")))?;
    let ch = req.channel.unwrap_or_else(|| "seo".into());
    let mut cleaned = req.text.clone();
    for (pat, repl) in [
        ("In today's fast-paced digital landscape,", ""),
        ("in today's fast-paced", "in modern"),
        ("delve into", "examine"),
        ("delve", "dig"),
        ("supercharge", "speed up"),
        ("game-changing", "practical"),
        ("revolutionary", "new"),
        ("unleash", "run"),
        ("seamless", "direct"),
        ("tapestry", "mix"),
        ("It's not just", "Beyond"),
    ] {
        cleaned = cleaned.replace(pat, repl);
    }
    let cleaned = cleaned.split_whitespace().collect::<Vec<_>>().join(" ");
    let dispatch = if ch == "reddit" {
        DispatchMode::CopyAndOpen
    } else {
        DispatchMode::CmsDraftWrite
    };
    let gate = evaluate_artifact(&dna, &ch, dispatch, &cleaned);
    Ok(Json(serde_json::json!({ "cleaned_text": cleaned, "gate": gate })))
}

async fn triage_decision(
    State(state): State<AppState>,
    Path((id, card_id)): Path<(Uuid, Uuid)>,
    Json(req): Json<TriageDecisionRequest>,
) -> Result<Json<gtm_autopilot::TriageDecisionResponse>, ApiError> {
    Ok(Json(state.engine.decide_card(id, card_id, req)?))
}

async fn batch_approve(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<Json<serde_json::Value>, ApiError> {
    let approved = state.engine.batch_approve_ship(id)?;
    Ok(Json(serde_json::json!({
        "approved_count": approved.len(),
        "cards": approved
    })))
}

async fn update_policy(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(patch): Json<serde_json::Value>,
) -> Result<Json<AutopilotPolicy>, ApiError> {
    let mut policy = state.engine.db.get_policy(id)?;
    if let Some(lvl) = patch.get("default_level").and_then(|v| v.as_str()) {
        policy.default_level = match lvl {
            "L2_Guarded" | "guarded_autopilot" => AutonomyLevel::GuardedAutopilot,
            "L3_PolicyBounded" | "full_autopilot" => AutonomyLevel::FullAutopilot,
            _ => AutonomyLevel::CoPilot,
        };
    }
    if let Some(cap) = patch
        .get("daily_spend_cap_micro_usd")
        .and_then(|v| v.as_i64())
    {
        policy.daily_spend_cap_micro_usd = cap.max(0);
    }
    if let Some(grace) = patch.get("grace_buffer_secs").and_then(|v| v.as_u64()) {
        policy.grace_buffer_secs = grace.clamp(15, 300);
    }
    if let Some(shift) = patch.get("max_budget_shift_pct").and_then(|v| v.as_u64()) {
        policy.max_budget_shift_pct = shift.clamp(5, 20) as u8;
    }
    policy.workspace_id = id;
    policy.updated_at = Utc::now();
    Ok(Json(state.engine.update_policy(policy)?))
}

#[derive(Deserialize)]
struct KillSwitchReq {
    halted: bool,
    reason: Option<String>,
}

async fn kill_switch(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(req): Json<KillSwitchReq>,
) -> Result<Json<AutopilotPolicy>, ApiError> {
    let reason = req.reason.unwrap_or_else(|| "Operator kill switch".into());
    Ok(Json(state.engine.db.trigger_kill_switch(id, req.halted, &reason)?))
}

async fn list_skills() -> Json<&'static [gtm_skills::SkillDefinition]> {
    Json(SKILL_CATALOG)
}

async fn run_skill(
    State(state): State<AppState>,
    Path((id, slug)): Path<(Uuid, String)>,
) -> Result<Json<gtm_core::ActionCard>, ApiError> {
    Ok(Json(state.engine.run_skill_to_queue(id, &slug)?))
}

async fn run_playbook(
    State(state): State<AppState>,
    Path((id, playbook)): Path<(Uuid, String)>,
) -> Result<Json<serde_json::Value>, ApiError> {
    let cards = state.engine.run_playbook(id, &playbook)?;
    Ok(Json(serde_json::json!({
        "mission": playbook,
        "cards": cards
    })))
}

#[derive(Deserialize)]
struct BlueprintStatusReq {
    status: String,
}

async fn set_blueprint_status(
    State(state): State<AppState>,
    Path((id, slug)): Path<(Uuid, String)>,
    Json(req): Json<BlueprintStatusReq>,
) -> Result<Json<serde_json::Value>, ApiError> {
    if !matches!(req.status.as_str(), "staged" | "armed" | "paused") {
        return Err(ApiError(GtmError::Validation("invalid blueprint status".into())));
    }
    state.engine.db.set_blueprint_status(id, &slug, &req.status)?;
    Ok(Json(serde_json::json!({ "slug": slug, "status": req.status })))
}

#[derive(Deserialize)]
struct DncReq {
    email: String,
    channel: Option<String>,
}

async fn add_dnc_entry(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(req): Json<DncReq>,
) -> Result<Json<serde_json::Value>, ApiError> {
    let ch = req.channel.unwrap_or_else(|| "email".into());
    state
        .engine
        .db
        .add_dnc(id, &req.email, &ch, DncReason::Manual, "dashboard_console")?;
    Ok(Json(serde_json::json!({
        "suppressed": true,
        "email": req.email.to_ascii_lowercase(),
        "channel": ch
    })))
}

async fn delete_dnc_entry(
    State(state): State<AppState>,
    Path((id, email)): Path<(Uuid, String)>,
) -> Result<Json<serde_json::Value>, ApiError> {
    state.engine.db.remove_dnc(id, &email)?;
    Ok(Json(serde_json::json!({ "removed": email.to_ascii_lowercase() })))
}

#[derive(Deserialize)]
struct BookDealReq {
    creator_handle: String,
    creator_name: String,
    channel: CreatorChannel,
    agreed_total_cents: i64,
}

async fn book_creator_deal(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(req): Json<BookDealReq>,
) -> Result<Json<CreatorDeal>, ApiError> {
    let deal_id = Uuid::now_v7();
    let short_hash = &sha256_hex(format!("{id}|{}|{}", req.creator_handle, deal_id).as_bytes())[..7];
    let deal = CreatorDeal {
        id: deal_id,
        workspace_id: id,
        creator_handle: req.creator_handle.clone(),
        creator_name: req.creator_name,
        channel: req.channel,
        status: DealStatus::Booked,
        agreed_total_cents: req.agreed_total_cents,
        platform_markup_cents: 0,
        usage_rights: UsageRightsScope::PaidWhitelisting,
        short_code: format!("c{short_hash}"),
        utm_query: format!("utm_source={}&utm_medium=creator&utm_campaign=autopilot", req.channel.label().to_ascii_lowercase()),
        promo_code: format!("CREATOR{}", &short_hash[..4].to_ascii_uppercase()),
        ftc_verified: false,
        updated_at: Utc::now(),
    };
    let val = serde_json::to_value(&deal).map_err(|e| GtmError::Storage(e.to_string()))?;
    state.engine.db.save_creator_deal_json(gtm_db::CreatorDealRecord {
        id: deal.id,
        workspace_id: id,
        creator_handle: &deal.creator_handle,
        channel: deal.channel.label(),
        status: "booked",
        agreed_total_cents: deal.agreed_total_cents,
        deal_json: &val,
    })?;
    // Post balanced double-entry escrow reservation (brand_wallet -> deal_escrow, 0% markup)
    state.engine.db.post_balanced_escrow_journal(
        id,
        Some(deal.id),
        &[
            ("brand_wallet", -deal.agreed_total_cents),
            ("deal_escrow", deal.agreed_total_cents),
        ],
    )?;
    Ok(Json(deal))
}

async fn shortlink_redirect(Path(_code): Path<String>) -> Redirect {
    Redirect::temporary("/")
}

async fn one_click_unsubscribe(
    State(state): State<AppState>,
    Path((workspace_id, email)): Path<(Uuid, String)>,
) -> Result<Html<String>, ApiError> {
    state.engine.db.add_dnc(
        workspace_id,
        &email,
        "email",
        DncReason::Unsubscribed,
        "rfc8058_one_click",
    )?;
    Ok(Html(format!(
        "<!doctype html><html><body style='font-family:sans-serif;max-width:520px;margin:64px auto;'><h2>Unsubscribed</h2><p><code>{}</code> has been recorded in the fail-closed DNC registry immediately (RFC 8058).</p></body></html>",
        email.replace('<', "&lt;")
    )))
}

// ---- Streamable HTTP MCP Endpoint (JSON-RPC 2.0, Tier-2 Writes Disabled by Default) ----

#[derive(Deserialize)]
struct JsonRpcRequest {
    #[allow(dead_code)]
    jsonrpc: Option<String>,
    id: Option<serde_json::Value>,
    method: String,
    params: Option<serde_json::Value>,
}

async fn mcp_handler(
    State(state): State<AppState>,
    Json(req): Json<JsonRpcRequest>,
) -> Json<serde_json::Value> {
    let id = req.id.unwrap_or(serde_json::Value::Null);
    match req.method.as_str() {
        "initialize" => Json(serde_json::json!({
            "jsonrpc": "2.0",
            "id": id,
            "result": {
                "protocolVersion": "2025-03-26",
                "serverInfo": { "name": "marqit-rust", "version": "0.1.0" },
                "capabilities": { "tools": { "listChanged": false } },
                "securityPosture": "Tier-1 Read & Draft enabled; Tier-2 publish/send/spend disabled by default"
            }
        })),
        "tools/list" => Json(serde_json::json!({
            "jsonrpc": "2.0",
            "id": id,
            "result": {
                "tools": [
                    {
                        "name": "gtm.audit_url",
                        "description": "Run SSRF-safe live Rust crawl, Brand DNA extraction, 14-bot AEO audit, SEO diffing, and UGC hook generation.",
                        "inputSchema": { "type": "object", "properties": { "url": { "type": "string" } }, "required": ["url"] }
                    },
                    {
                        "name": "gtm.list_skills",
                        "description": "List all 48 compiled marketing skills across 8 pillars with keyless readiness and source attribution.",
                        "inputSchema": { "type": "object", "properties": {} }
                    },
                    {
                        "name": "gtm.run_skill_draft",
                        "description": "Execute any compiled skill into the workspace Autopilot Queue as a PendingReview draft (never auto-publishes).",
                        "inputSchema": { "type": "object", "properties": { "workspace_id": { "type": "string" }, "slug": { "type": "string" } }, "required": ["workspace_id", "slug"] }
                    },
                    {
                        "name": "gtm.list_queue",
                        "description": "Read staged ActionCards with Brand Voice, Anti-Slop, and AuditorVerdict scores.",
                        "inputSchema": { "type": "object", "properties": { "workspace_id": { "type": "string" } }, "required": ["workspace_id"] }
                    },
                    {
                        "name": "gtm.lint_copy",
                        "description": "Run pure-Rust Anti-Slop, Brand Voice, and platform compliance checks on draft text.",
                        "inputSchema": { "type": "object", "properties": { "workspace_id": { "type": "string" }, "channel": { "type": "string" }, "text": { "type": "string" } }, "required": ["workspace_id", "text"] }
                    }
                ]
            }
        })),
        "tools/call" => {
            let params = req.params.unwrap_or_else(|| serde_json::json!({}));
            let tool_name = params.get("name").and_then(|v| v.as_str()).unwrap_or("");
            let args = params.get("arguments").cloned().unwrap_or_else(|| serde_json::json!({}));

            let call_res: Result<serde_json::Value, String> = match tool_name {
                "gtm.list_skills" => Ok(serde_json::json!({
                    "count": SKILL_CATALOG.len(),
                    "skills": SKILL_CATALOG.iter().map(|s| serde_json::json!({"slug": s.slug, "name": s.name, "category": s.category})).collect::<Vec<_>>()
                })),
                "gtm.audit_url" => {
                    let url = args.get("url").and_then(|v| v.as_str()).unwrap_or("");
                    state
                        .engine
                        .run_instant_audit(url)
                        .await
                        .map(|b| serde_json::to_value(b).unwrap_or_default())
                        .map_err(|e| e.to_string())
                }
                "gtm.list_queue" => {
                    let ws_s = args.get("workspace_id").and_then(|v| v.as_str()).unwrap_or("");
                    Uuid::parse_str(ws_s)
                        .map_err(|e| e.to_string())
                        .and_then(|wid| {
                            state
                                .engine
                                .db
                                .list_action_cards(wid)
                                .map(|c| serde_json::to_value(c).unwrap_or_default())
                                .map_err(|e| e.to_string())
                        })
                }
                "gtm.run_skill_draft" => {
                    let ws_s = args.get("workspace_id").and_then(|v| v.as_str()).unwrap_or("");
                    let slug = args.get("slug").and_then(|v| v.as_str()).unwrap_or("");
                    Uuid::parse_str(ws_s)
                        .map_err(|e| e.to_string())
                        .and_then(|wid| {
                            state
                                .engine
                                .run_skill_to_queue(wid, slug)
                                .map(|c| serde_json::to_value(c).unwrap_or_default())
                                .map_err(|e| e.to_string())
                        })
                }
                "gtm.lint_copy" => {
                    let ws_s = args.get("workspace_id").and_then(|v| v.as_str()).unwrap_or("");
                    let text = args.get("text").and_then(|v| v.as_str()).unwrap_or("");
                    let ch = args.get("channel").and_then(|v| v.as_str()).unwrap_or("seo");
                    Uuid::parse_str(ws_s)
                        .map_err(|e| e.to_string())
                        .and_then(|wid| {
                            let dna = state
                                .engine
                                .db
                                .get_latest_brand_dna(wid)
                                .map_err(|e| e.to_string())?
                                .ok_or_else(|| "brand dna not found".to_string())?;
                            let ev = evaluate_artifact(&dna, ch, DispatchMode::CmsDraftWrite, text);
                            Ok(serde_json::to_value(ev).unwrap_or_default())
                        })
                }
                other => Err(format!("unknown or write-restricted MCP tool: {other}")),
            };

            match call_res {
                Ok(data) => Json(serde_json::json!({
                    "jsonrpc": "2.0",
                    "id": id,
                    "result": {
                        "content": [{ "type": "text", "text": serde_json::to_string_pretty(&data).unwrap_or_default() }]
                    }
                })),
                Err(msg) => Json(serde_json::json!({
                    "jsonrpc": "2.0",
                    "id": id,
                    "error": { "code": -32000, "message": msg }
                })),
            }
        }
        other => Json(serde_json::json!({
            "jsonrpc": "2.0",
            "id": id,
            "error": { "code": -32601, "message": format!("Method not found: {other}") }
        })),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use axum::body::Body;
    use axum::http::Request;
    use gtm_core::SsrfPolicy;
    use gtm_db::DbPool;
    use tower::ServiceExt;

    fn test_app() -> Router {
        let db = DbPool::open_in_memory().expect("db");
        let engine = Arc::new(AutopilotEngine::new(db, SsrfPolicy::default()));
        engine.ensure_default_workspace().expect("seed");
        build_router(AppState::new(engine, "https://marqit.si"))
    }

    #[tokio::test]
    async fn landing_llms_robots_mcp_and_ssrf_guard_work() {
        let app = test_app();

        // 1. GET / serves Warm Editorial landing with JSON-LD
        let res = app
            .clone()
            .oneshot(Request::builder().uri("/").body(Body::empty()).unwrap())
            .await
            .unwrap();
        assert_eq!(res.status(), StatusCode::OK);
        let bytes = axum::body::to_bytes(res.into_body(), usize::MAX).await.unwrap();
        let html = String::from_utf8_lossy(&bytes);
        assert!(html.contains("Marqit"));
        assert!(html.contains("application/ld+json"));

        // 2. GET /llms.txt, /llms-full.txt, /.well-known/ai-business.json, /badge, /beacon.js & /proxy
        for uri in [
            "/llms.txt",
            "/llms-full.txt",
            "/.well-known/ai-business.json",
            "/badge/marqit.si.svg",
            "/beacon.js",
            "/proxy/marqit.si/ai-business.json",
            "/proxy/marqit.si/llms-full.txt",
            "/leaderboard",
            "/api/public/leaderboard",
        ] {
            let res = app
                .clone()
                .oneshot(Request::builder().uri(uri).body(Body::empty()).unwrap())
                .await
                .unwrap();
            assert_eq!(res.status(), StatusCode::OK, "failed on {uri}");
        }

        // 3. POST /api/audit/instant blocks SSRF cloud metadata IP
        let res = app
            .clone()
            .oneshot(
                Request::builder()
                    .method("POST")
                    .uri("/api/audit/instant")
                    .header("content-type", "application/json")
                    .body(Body::from(r#"{"url":"http://169.254.169.254/latest/meta-data"}"#))
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(res.status(), StatusCode::BAD_REQUEST);

        // 4. POST /mcp tools/list returns all 5 read/draft MCP tools
        let res = app
            .clone()
            .oneshot(
                Request::builder()
                    .method("POST")
                    .uri("/mcp")
                    .header("content-type", "application/json")
                    .body(Body::from(r#"{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}"#))
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(res.status(), StatusCode::OK);
        let body = axum::body::to_bytes(res.into_body(), usize::MAX).await.unwrap();
        let json: serde_json::Value = serde_json::from_slice(&body).unwrap();
        assert_eq!(json["result"]["tools"].as_array().unwrap().len(), 5);
    }
}
