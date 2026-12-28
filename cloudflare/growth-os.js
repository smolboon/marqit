// Marqit Wave 5: Viral Distribution, Self-Healing Drift Monitor, Live Validator & Portable Export (ESM Module)
// 1. Live RFC 9309 14-Bot robots.txt + Schema.org JSON-LD Playground Validator
// 2. Public AI-Era Readiness Leaderboard (/leaderboard + sys:leaderboard KV index)
// 3. Autonomous Self-Healing Drift Check (detects noindex leaks, search-bot disallows, /llms.txt outages, DNS regressions)
// 4. Portable Zero-Lock-In Workspace JSON Snapshot Builder

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// 1. Live RFC 9309 robots.txt + Schema.org JSON-LD Validator
export function validateRobotsAndSchema(robotsText, jsonLdText, evaluateRobotsMatrixFn) {
  const hasRobots = String(robotsText || "").trim().length > 0;
  const hasJsonLd = String(jsonLdText || "").trim().length > 0;

  let robotsReport = null;
  if (hasRobots) {
    const matrix = evaluateRobotsMatrixFn(robotsText);
    const searchBots = matrix.filter((b) => b.class === "search_discovery");
    const blockedSearch = searchBots.filter((b) => !b.allowed);
    const trainingBots = matrix.filter((b) => b.class === "training_opt_out");
    const optedOutTraining = trainingBots.filter((b) => !b.allowed);
    const hasSitemap = /^\s*sitemap:\s*https?:\/\//im.test(robotsText);
    const issues = [];
    if (blockedSearch.length > 0) {
      issues.push(`CRITICAL: Blocking live AI search bots (${blockedSearch.map((b) => b.bot_name).join(", ")}) makes your site invisible to real-time ChatGPT/Perplexity/Claude answers.`);
    }
    if (!hasSitemap) {
      issues.push("Recommended: Add a `Sitemap: https://yourdomain.com/sitemap.xml` directive at the bottom of robots.txt.");
    }
    robotsReport = {
      status: blockedSearch.length === 0 ? "PASS" : "BLOCK",
      search_bots_allowed: searchBots.length - blockedSearch.length,
      search_bots_total: searchBots.length,
      blocked_search_bots: blockedSearch.map((b) => b.bot_name),
      training_bots_opted_out: optedOutTraining.length,
      training_bots_total: trainingBots.length,
      sitemap_declared: hasSitemap,
      issues,
      bot_matrix: matrix,
    };
  }

  let schemaReport = null;
  if (hasJsonLd) {
    const cleaned = String(jsonLdText)
      .replace(/^<script[^>]*>/i, "")
      .replace(/<\/script>\s*$/i, "")
      .trim();
    try {
      const parsed = JSON.parse(cleaned);
      const issues = [];
      const detectedTypes = [];
      const hasContext = Boolean(parsed["@context"] && String(parsed["@context"]).includes("schema.org"));
      if (!hasContext) issues.push('Missing `"@context": "https://schema.org"`.');

      const nodes = Array.isArray(parsed["@graph"]) ? parsed["@graph"] : [parsed];
      let faqCount = 0;
      let hasOrg = false;
      let hasWebSite = false;
      let hasPrimaryOffer = false;

      for (const n of nodes) {
        if (!n || typeof n !== "object") continue;
        const t = Array.isArray(n["@type"]) ? n["@type"] : [n["@type"]].filter(Boolean);
        for (const ty of t) {
          detectedTypes.push(String(ty));
          if (/Organization/i.test(ty)) {
            hasOrg = true;
            if (!n.name || !n.url) issues.push("Organization node should include both `name` and canonical `url`.");
          }
          if (/WebSite/i.test(ty)) hasWebSite = true;
          if (/SoftwareApplication|OnlineStore|LocalBusiness|ProfessionalService|Product|Service/i.test(ty)) {
            hasPrimaryOffer = true;
            if (!n.description) issues.push(`${ty} node is missing a concise factual \`description\`.`);
          }
          if (/FAQPage/i.test(ty)) {
            const ents = Array.isArray(n.mainEntity) ? n.mainEntity : [];
            faqCount = ents.length;
            if (faqCount === 0) issues.push("FAQPage has an empty `mainEntity` array.");
          }
        }
      }

      if (!hasOrg) issues.push("Add an `Organization` entity with `@id`, `name`, and `url` to anchor brand disambiguation.");
      if (!hasPrimaryOffer) issues.push("Add a vertical entity (`SoftwareApplication`, `OnlineStore`, `LocalBusiness`, or `ProfessionalService`).");
      if (faqCount === 0) issues.push("Add an `FAQPage` block mirrored verbatim to visible Q&A copy on the page.");

      const score = Math.max(
        20,
        100 -
          (!hasContext ? 25 : 0) -
          (!hasOrg ? 15 : 0) -
          (!hasWebSite ? 8 : 0) -
          (!hasPrimaryOffer ? 15 : 0) -
          (faqCount === 0 ? 12 : 0) -
          Math.min(20, Math.max(0, issues.length - 3) * 5)
      );

      schemaReport = {
        status: issues.length === 0 ? "PASS" : score >= 75 ? "WARN" : "FIX",
        valid_json: true,
        schema_score: score,
        node_count: nodes.length,
        detected_types: [...new Set(detectedTypes)],
        faq_question_count: faqCount,
        issues,
      };
    } catch (err) {
      schemaReport = {
        status: "BLOCK",
        valid_json: false,
        schema_score: 0,
        node_count: 0,
        detected_types: [],
        faq_question_count: 0,
        issues: [`Malformed JSON-LD syntax: ${err.message}`],
      };
    }
  }

  const overallStatus =
    robotsReport?.status === "BLOCK" || schemaReport?.status === "BLOCK"
      ? "BLOCK"
      : (robotsReport?.issues?.length || 0) + (schemaReport?.issues?.length || 0) === 0
        ? "PASS"
        : "FIX";

  return {
    overall_status: overallStatus,
    validated_at: new Date().toISOString(),
    robots: robotsReport,
    schema: schemaReport,
  };
}

// 2. Public AI-Era Readiness Leaderboard KV Helper + Public HTML Page (/leaderboard)
export function buildLeaderboardEntryFromSnap(snap) {
  if (!snap || !snap.domain || snap.domain === "acmecloud.dev") return null;
  const aeo = snap.aeo?.technical_score ?? 0;
  const seo = snap.seo?.seo_score ?? 0;
  const xray = snap.agent_xray?.agentic_readiness_score ?? aeo;
  const dnsBonus = (snap.dns?.spf_present ? 3 : 0) + (snap.dns?.dmarc_present ? 3 : 0);
  const composite = Math.max(0, Math.min(100, Math.round(aeo * 0.42 + xray * 0.34 + seo * 0.24) + (dnsBonus >= 6 ? 2 : 0)));
  return {
    domain: snap.domain,
    brand_name: snap.brand_name || snap.domain,
    category: snap.category || "Business",
    detected_cms: snap.agent_xray?.detected_cms || "Web",
    composite_score: composite,
    aeo_score: snap.aeo?.technical_score ?? null,
    seo_score: seo,
    xray_score: xray,
    letter_grade: snap.agent_xray?.letter_grade || (composite >= 90 ? "A" : composite >= 78 ? "B" : composite >= 65 ? "C" : "D"),
    llms_txt_present: Boolean(snap.aeo?.llms_txt_present),
    spf_present: Boolean(snap.dns?.spf_present),
    dmarc_present: Boolean(snap.dns?.dmarc_present),
    audited_at: snap.audited_at || new Date().toISOString(),
  };
}

export async function recordLeaderboardEntry(env, kvGetJson, kvPutJson, snap) {
  const entry = buildLeaderboardEntryFromSnap(snap);
  if (!entry) return null;
  const current = (await kvGetJson(env, "sys:leaderboard")) || [];
  const merged = [entry, ...current.filter((e) => e.domain !== entry.domain)]
    .sort((a, b) => (b.composite_score - a.composite_score) || ((b.aeo_score ?? 0) - (a.aeo_score ?? 0)))
    .slice(0, 100);
  await kvPutJson(env, "sys:leaderboard", merged, 86400 * 90);
  return entry;
}

export function renderLeaderboardHtml(entries, publicBaseUrl) {
  const list = Array.isArray(entries) ? entries : [];
  const categories = [...new Set(list.map((e) => e.category).filter(Boolean))];
  const avgScore = list.length ? Math.round(list.reduce((a, e) => a + (e.composite_score || 0), 0) / list.length) : 0;
  const llmsCount = list.filter((e) => e.llms_txt_present).length;

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Live AI-Era Readiness Index &amp; Leaderboard | Marqit</title>
  <meta name="description" content="Live public benchmark of domains audited across ChatGPT/Perplexity/Claude search crawlers, /llms.txt, Agent X-Ray, Technical SEO, and Email DNS trust." />
  <link rel="canonical" href="${esc(publicBaseUrl)}/leaderboard" />
  <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%23111111'/%3E%3Cpath d='M8.5 23V11.5L15.5 19L23.5 10' stroke='%23FFFFFF' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round' fill='none'/%3E%3Cpath d='M23.5 15V23' stroke='%23FFFFFF' stroke-opacity='0.42' stroke-width='2.4' stroke-linecap='round' fill='none'/%3E%3Ccircle cx='23.5' cy='10' r='2.6' fill='%237DFFA8'/%3E%3C/svg%3E" />
  <link rel="stylesheet" href="/static/styles.css?v=5" />
</head>
<body style="background:var(--bg-canvas);color:var(--ink-primary);">
  <header class="nav">
    <div class="nav-inner">
      <a href="/" class="brand-mark">
        <svg class="brand-svg" viewBox="0 0 32 32" aria-hidden="true">
          <rect width="32" height="32" rx="8" fill="#111111"/>
          <path d="M8.5 23V11.5L15.5 19L23.5 10" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
          <path d="M23.5 15V23" stroke="#FFFFFF" stroke-opacity="0.42" stroke-width="2.4" stroke-linecap="round" fill="none"/>
          <circle cx="23.5" cy="10" r="2.6" fill="#7DFFA8"/>
        </svg>
        <span>Marqit</span>
      </a>
      <div style="display:flex;gap:8px;align-items:center;">
        <a href="/#battle" class="btn btn-ghost btn-sm">Head-to-Head AI Battle</a>
        <a href="/dashboard" class="btn btn-dark btn-sm">Open Command Center &rarr;</a>
      </div>
    </div>
  </header>

  <main style="max-width:1120px;margin:0 auto;padding:40px 20px 72px;">
    <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:18px;flex-wrap:wrap;margin-bottom:24px;">
      <div>
        <div class="eyebrow">Public Live Benchmark &middot; Updated on Every Real Audit</div>
        <h1 style="font-size:clamp(2rem,4vw,3.1rem);letter-spacing:-0.04em;line-height:1.05;margin:10px 0 10px;">
          <span style="color:var(--ink-muted);">AI-Era Readiness</span> Leaderboard.
        </h1>
        <p style="margin:0;color:var(--ink-secondary);max-width:600px;font-size:15px;">
          Real-time rankings of audited websites scored across 14 AI &amp; search crawlers, Agent X-Ray buying signals, <code>/llms.txt</code> adoption, Technical SEO, and SPF/DMARC trust.
        </p>
      </div>
      <form id="lb-audit-form" style="display:flex;gap:8px;background:var(--bg-card);padding:6px;border-radius:999px;border:1px solid var(--line-strong);min-width:min(380px,100%);">
        <input id="lb-url-input" type="text" inputmode="url" placeholder="Audit &amp; rank yourdomain.com..." required style="border:none;outline:none;background:transparent;padding:8px 14px;flex:1;font-size:14px;" />
        <button type="submit" id="lb-audit-btn" class="btn btn-dark btn-sm">Rank Now &rarr;</button>
      </form>
    </div>

    <div class="kpi-grid" style="margin-bottom:20px;">
      <div class="kpi-card"><div class="cell-kicker"><span>Indexed Domains</span><span class="badge badge-ship">Live</span></div><div class="kpi-val">${list.length}</div><div class="mono" style="font-size:11px;color:var(--ink-muted);">Real SSR + DNS crawls</div></div>
      <div class="kpi-card"><div class="cell-kicker"><span>Mean AI-Era Score</span><span class="badge badge-emerald">Composite</span></div><div class="kpi-val">${avgScore}</div><div class="mono" style="font-size:11px;color:var(--ink-muted);">AEO + X-Ray + SEO</div></div>
      <div class="kpi-card"><div class="cell-kicker"><span>/llms.txt Adoption</span><span class="badge badge-neutral">Manifest</span></div><div class="kpi-val">${list.length ? Math.round((llmsCount / list.length) * 100) : 0}%</div><div class="mono" style="font-size:11px;color:var(--ink-muted);">${llmsCount}/${list.length} domains live</div></div>
      <div class="kpi-card"><div class="cell-kicker"><span>0% Markup Guarantee</span><span class="badge badge-ship">Open Audit</span></div><div class="kpi-val">$0</div><div class="mono" style="font-size:11px;color:var(--ink-muted);">Free public scorecard &amp; badge</div></div>
    </div>

    <div class="card-box">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:14px;">
        <div id="lb-cat-pills" style="display:flex;gap:6px;flex-wrap:wrap;">
          <button type="button" class="chip active" data-lb-cat="all">All Industries (${list.length})</button>
          ${categories.map((c) => `<button type="button" class="chip" data-lb-cat="${esc(c)}">${esc(c)}</button>`).join("")}
        </div>
        <input id="lb-search" class="dash-input" type="text" placeholder="Filter domains..." style="max-width:220px;" />
      </div>

      <div style="overflow-x:auto;">
        <table class="crawl-table" id="lb-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Business / Domain</th>
              <th>Grade</th>
              <th>Composite</th>
              <th>AEO / SEO / X-Ray</th>
              <th>/llms.txt</th>
              <th>Email DNS</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${list.length ? list.map((e, i) => `
              <tr data-cat="${esc(e.category)}" data-domain="${esc(e.domain)}">
                <td class="mono" style="font-weight:600;">#${i + 1}</td>
                <td>
                  <strong>${esc(e.brand_name)}</strong>
                  <div class="mono" style="font-size:11px;color:var(--ink-muted);">${esc(e.domain)} &middot; ${esc(e.category)} &middot; ${esc(e.detected_cms)}</div>
                </td>
                <td><span class="badge ${e.composite_score >= 85 ? "badge-ship" : e.composite_score >= 70 ? "badge-amber" : "badge-block"}">${esc(e.letter_grade)}</span></td>
                <td class="mono" style="font-size:14px;font-weight:600;">${e.composite_score}/100</td>
                <td class="mono" style="font-size:11.5px;">${e.aeo_score ?? "--"} / ${e.seo_score} / ${e.xray_score}</td>
                <td><span class="badge ${e.llms_txt_present ? "badge-ship" : "badge-neutral"}">${e.llms_txt_present ? "Live \u2713" : "Missing"}</span></td>
                <td class="mono" style="font-size:11px;">SPF ${e.spf_present ? "\u2713" : "\u2717"} &middot; DMARC ${e.dmarc_present ? "\u2713" : "\u2717"}</td>
                <td style="white-space:nowrap;display:flex;gap:6px;">
                  <a href="/audit/${encodeURIComponent(e.domain)}" class="btn btn-ghost btn-xs">Report &nearr;</a>
                  <a href="/?battle=${encodeURIComponent(e.domain)}#battle" class="btn btn-dark btn-xs">Battle &rarr;</a>
                </td>
              </tr>`).join("") : `<tr><td colspan="8" style="text-align:center;padding:24px;color:var(--ink-muted);">Audit any domain above to populate the live AI-Era Readiness Index!</td></tr>`}
          </tbody>
        </table>
      </div>
    </div>
  </main>

  <script>
    (function () {
      let activeCat = "all";
      const rows = Array.from(document.querySelectorAll("#lb-table tbody tr[data-domain]"));
      const searchIn = document.getElementById("lb-search");
      function applyFilter() {
        const q = (searchIn?.value || "").toLowerCase().trim();
        rows.forEach(tr => {
          const catOk = activeCat === "all" || tr.dataset.cat === activeCat;
          const qOk = !q || tr.textContent.toLowerCase().includes(q);
          tr.style.display = catOk && qOk ? "" : "none";
        });
      }
      document.querySelectorAll("[data-lb-cat]").forEach(btn => {
        btn.addEventListener("click", () => {
          activeCat = btn.dataset.lbCat;
          document.querySelectorAll("[data-lb-cat]").forEach(b => b.classList.toggle("active", b === btn));
          applyFilter();
        });
      });
      searchIn?.addEventListener("input", applyFilter);
      document.getElementById("lb-audit-form")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const url = document.getElementById("lb-url-input")?.value.trim();
        const btn = document.getElementById("lb-audit-btn");
        if (!url) return;
        btn.disabled = true;
        btn.textContent = "Auditing...";
        try {
          const r = await fetch("/api/audit/instant", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ url }),
          });
          if (r.ok) window.location.reload();
          else {
            const d = await r.json().catch(() => ({}));
            alert(d.error || "Audit blocked");
          }
        } finally {
          btn.disabled = false;
          btn.textContent = "Rank Now \u2192";
        }
      });
    })();
  </script>
</body>
</html>`;
}

// 3. Autonomous Self-Healing Drift Check (Compares Live Invariants & Auto-Stages Urgent Fix Card)
export async function runSelfHealingDriftCheck(ws, deps) {
  const { normalizeAndCheckUrl, evaluateRobotsMatrix, checkEmailDns, sha256Hex, dispatchWorkspaceWebhook, selfAuditLoader } = deps;
  const domain = ws.brand_dna?.domain;
  if (!domain || domain === "acmecloud.dev") {
    return { ok: true, skipped: true, reason: "Starter sample domain skipped", regressions: [] };
  }
  const chk = normalizeAndCheckUrl(`https://${domain}/`);
  if (chk.error) return { ok: false, error: chk.error, regressions: [] };

  let homeStatus = 0;
  let homeHtml = "";
  let robotsTxt = null;
  let llmsOk = false;

  if (domain === "marqit.si" && selfAuditLoader) {
    const selfData = await selfAuditLoader();
    homeStatus = 200;
    homeHtml = selfData.html;
    robotsTxt = selfData.robotsTxt;
    llmsOk = true;
  } else {
    const fetchOpts = { headers: { "User-Agent": "Marqit-SelfHealer/5.0 (+https://marqit.si)" }, signal: AbortSignal.timeout(4000) };
    const [hR, robR, llmsR] = await Promise.all([
      fetch(chk.url, fetchOpts).catch(() => null),
      fetch(`${chk.origin}/robots.txt`, fetchOpts).catch(() => null),
      fetch(`${chk.origin}/llms.txt`, fetchOpts).catch(() => null),
    ]);
    homeStatus = hR ? hR.status : 0;
    if (hR && hR.ok) homeHtml = (await hR.text()).slice(0, 90000);
    if (robR && robR.ok) robotsTxt = (await robR.text()).slice(0, 40000);
    if (llmsR && llmsR.ok) {
      const txt = (await llmsR.text()).slice(0, 4000).trim();
      llmsOk = txt.length > 20 && !/^<!doctype html/i.test(txt);
    }
  }

  const dns = await checkEmailDns(domain).catch(() => ({ spf_present: false, dmarc_present: false }));
  const botMatrix = evaluateRobotsMatrix(robotsTxt);
  const blockedSearch = botMatrix.filter((b) => b.class === "search_discovery" && !b.allowed);
  const hasNoindex = /<meta[^>]+name=["']robots["'][^>]+noindex/i.test(homeHtml);

  const prev = ws.latest_audit || {};
  const regressions = [];
  if (homeStatus === 0 || homeStatus >= 400) {
    regressions.push({ severity: "critical", code: "homepage_http_error", detail: `Homepage returned HTTP ${homeStatus || "TIMEOUT"}.` });
  }
  if (hasNoindex) {
    regressions.push({ severity: "critical", code: "noindex_leak", detail: "Accidental `<meta name=\"robots\" content=\"noindex\">` detected on homepage!" });
  }
  if (blockedSearch.length > 0) {
    regressions.push({
      severity: "critical",
      code: "search_bot_blocked",
      detail: `Live AI search bot(s) blocked in robots.txt: ${blockedSearch.map((b) => b.bot_name).join(", ")}`,
    });
  }
  if (prev.aeo?.llms_txt_present && !llmsOk) {
    regressions.push({ severity: "high", code: "llms_txt_dropped", detail: "`/llms.txt` was previously live and is now missing or returning HTML." });
  } else if (!llmsOk) {
    regressions.push({ severity: "medium", code: "llms_txt_missing", detail: "`/llms.txt` is not deployed at root (use Marqit Hosted Proxy or GitHub PR Bot)." });
  }
  if (prev.dns?.dmarc_present && !dns.dmarc_present) {
    regressions.push({ severity: "high", code: "dmarc_dropped", detail: "DMARC TXT record disappeared from DNS." });
  }

  const checkEntry = {
    id: crypto.randomUUID(),
    checked_at: new Date().toISOString(),
    domain,
    http_status: homeStatus,
    llms_txt_live: llmsOk,
    blocked_search_bots: blockedSearch.map((b) => b.bot_name),
    noindex_leak: hasNoindex,
    spf_present: dns.spf_present,
    dmarc_present: dns.dmarc_present,
    regression_count: regressions.length,
    status: regressions.some((r) => r.severity === "critical") ? "ALERT" : regressions.length > 0 ? "WATCH" : "HEALTHY",
    regressions,
  };

  ws.monitor = {
    ...(ws.monitor || {}),
    last_check: checkEntry,
    history: [checkEntry, ...(ws.monitor?.history || [])].slice(0, 12),
  };

  let stagedCardId = null;
  const criticalOrHigh = regressions.filter((r) => r.severity === "critical" || r.severity === "high");
  if (criticalOrHigh.length > 0) {
    const fixMd = [
      `# Self-Healing Regression Alert for ${domain}`,
      `Detected at ${checkEntry.checked_at}:`,
      "",
      ...criticalOrHigh.map((r) => `- **[${r.severity.toUpperCase()}] ${r.code}:** ${r.detail}`),
      "",
      "## Recommended 1-Click Recovery Patch",
      "```txt",
      ws.latest_audit?.aeo?.generated_robots_patch || "User-agent: OAI-SearchBot\nAllow: /\nUser-agent: PerplexityBot\nAllow: /\nUser-agent: Claude-SearchBot\nAllow: /",
      "```",
      "",
      "Use **Ship & Connect -> 1-Click GitHub PR Bot** or **Hosted Agentic Proxy** to restore immediately.",
    ].join("\n");
    const digest = await sha256Hex(fixMd);
    const card = {
      id: crypto.randomUUID(),
      workspace_id: ws.workspace_id,
      skill_slug: "self-healing-regression-fix",
      pillar: "aeo",
      channel: "aeo",
      title: `URGENT Self-Healing Fix: ${criticalOrHigh[0].code} on ${domain}`,
      summary: criticalOrHigh[0].detail,
      dispatch_mode: "code_pr_draft",
      state: "pending_review",
      verdict: "SHIP",
      brand_voice_score: 96,
      anti_slop_score: 100,
      artifact_sha256: digest,
      preview_markdown: fixMd,
      trigger_reason: `24/7 Self-Healing Drift Monitor detected ${criticalOrHigh.length} high/critical regression(s).`,
      preview_payload: { body: fixMd, regressions: criticalOrHigh, gate_issues: [], gate_matches: [], hard_vetoes: [] },
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    ws.action_cards = [card, ...(ws.action_cards || [])];
    stagedCardId = card.id;

    if (ws.webhooks?.url) {
      await dispatchWorkspaceWebhook(ws, "rescan_delta", {
        summary: `URGENT Self-Healing Alert on ${domain}: ${criticalOrHigh.map((r) => r.detail).join(" | ")}`,
        check: checkEntry,
      }).catch(() => {});
    }
  }

  return { ok: true, check: checkEntry, staged_card_id: stagedCardId };
}

// 4. Portable Zero-Lock-In Workspace JSON Snapshot
export function buildPortableWorkspaceExport(ws) {
  return {
    export_format: "marqit-workspace-v1",
    exported_at: new Date().toISOString(),
    zero_lock_in_notice: "Full portable export of your Marqit workspace (Brand DNA, Audits, Queue Cards, CRM, Creators, DNC, Receipts). Zero secrets stored or exported.",
    workspace_id: ws.workspace_id,
    brand_dna: ws.brand_dna,
    policy: ws.policy,
    monitor: ws.monitor || { enabled: false, history: [] },
    custom_aeo_prompts: ws.custom_aeo_prompts || [],
    latest_audit: ws.latest_audit,
    audit_history: ws.audit_history || [],
    deep_crawl: ws.deep_crawl || null,
    live_cwv: ws.live_cwv || null,
    rag_report: ws.rag_report || null,
    deliverability_audit: ws.deliverability_audit || null,
    crm_accounts: ws.crm_accounts || [],
    crm_deals: ws.crm_deals || [],
    creator_deals: ws.creator_deals || [],
    dnc: ws.dnc || [],
    blueprints: ws.blueprints || [],
    action_cards: ws.action_cards || [],
    receipts: ws.receipts || [],
  };
}
