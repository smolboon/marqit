(() => {
  const page = document.body.dataset.page;

  function showToast(msg, actionLabel, onAction) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.innerHTML = "";
    const span = document.createElement("span");
    span.textContent = msg;
    el.appendChild(span);
    if (actionLabel && onAction) {
      const btn = document.createElement("button");
      btn.className = "btn btn-coral btn-sm";
      btn.textContent = actionLabel;
      btn.onclick = () => { onAction(); el.classList.add("hidden"); };
      el.appendChild(btn);
    }
    el.classList.remove("hidden");
    clearTimeout(window.__toastTimer);
    window.__toastTimer = setTimeout(() => el.classList.add("hidden"), 5500);
  }

  function esc(s) {
    return String(s ?? "").replace(/[&<>"']/g, c => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[c]));
  }

  function verdictBadge(v) {
    const u = String(v || "").toUpperCase();
    if (u === "SHIP") return `<span class="badge badge-ship">SHIP</span>`;
    if (u === "BLOCK") return `<span class="badge badge-block">BLOCK</span>`;
    if (u === "UNDECIDED") return `<span class="badge badge-neutral">UNDECIDED</span>`;
    return `<span class="badge badge-fix">FIX</span>`;
  }

  // ==================== LANDING PAGE ====================
  if (page === "landing") {
    const form = document.getElementById("instant-audit-form");
    const urlInput = document.getElementById("hero-url-input");
    const submitBtn = document.getElementById("hero-submit-btn");
    const errEl = document.getElementById("audit-error");

    async function runAudit(rawUrl) {
      errEl.classList.add("hidden");
      submitBtn.disabled = true;
      submitBtn.textContent = "Scanning in Rust...";
      try {
        const res = await fetch("/api/audit/instant", {
          method: "POST",
          headers: { "Content-Type": "application/json", "Accept": "application/json" },
          body: JSON.stringify({ url: rawUrl }),
        });
        const data = await res.json();
        if (!res.ok) {
          errEl.textContent = data.error || "Audit failed";
          errEl.classList.remove("hidden");
          return;
        }
        renderInstantAudit(data);
        showToast(`Audited ${data.domain} in ${data.elapsed_ms}ms — ${data.seeded_cards_count} action cards staged.`);
      } catch (e) {
        errEl.textContent = `Network error: ${e.message}`;
        errEl.classList.remove("hidden");
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = "Run Instant Audit \u2192";
      }
    }

    function renderInstantAudit(d) {
      document.getElementById("stage-domain").textContent = d.domain;
      document.getElementById("stage-meta").textContent =
        `${d.live_fetched ? "Live Rust Crawl" : "Baseline Mode"} \u00b7 ${d.seo.pages_crawled} page(s) \u00b7 ${d.elapsed_ms}ms`;
      document.getElementById("stage-cost-pill").textContent =
        `Receipt: ${d.thermal_receipt.total_formatted} (0% Markup)`;
      document.getElementById("stage-claim-link").href = d.claim_url;

      document.getElementById("card-model-badge").textContent = d.brand_dna.category;
      document.getElementById("card-brand-name").textContent = d.brand_dna.brand_name;
      document.getElementById("card-one-liner").textContent = d.brand_dna.one_liner;
      const stack = (d.brand_dna.detected_stack || []).slice(0, 4);
      document.getElementById("card-stack-pills").innerHTML =
        (stack.length ? stack.map(s => `<span class="badge badge-neutral">${esc(s)}</span>`).join("") : `<span class="badge badge-neutral">Clean HTML Stack</span>`)
        + `<span class="badge badge-emerald">${d.brand_dna.docs_ready} Strategy Docs Ready</span>`;

      document.getElementById("card-aeo-verdict").outerHTML =
        `<span id="card-aeo-verdict" class="badge ${d.aeo.verdict === "SHIP" ? "badge-ship" : d.aeo.verdict === "BLOCK" ? "badge-block" : "badge-fix"}">${esc(d.aeo.verdict)} \u00b7 TECH ONLY</span>`;
      document.getElementById("card-aeo-score").textContent =
        d.aeo.technical_score != null ? String(d.aeo.technical_score) : "BLOCK";
      document.getElementById("card-aeo-note").textContent =
        `Tech AEO /100 \u00b7 Composite [${d.aeo.score_interval[0]}..${d.aeo.score_interval[1]}] NOT_SCORED (Keyless)`;

      const searchBots = (d.aeo.bot_matrix || []).filter(b => b.class === "search_discovery").slice(0, 3);
      document.getElementById("card-aeo-bots").innerHTML =
        searchBots.map(b => `<span class="badge ${b.allowed ? "badge-ship" : "badge-block"}">${esc(b.bot_name)} ${b.allowed ? "\u2713" : "\u2717"}</span>`).join("")
        + `<span class="badge ${d.aeo.llms_txt_present ? "badge-ship" : "badge-amber"}">${d.aeo.llms_txt_present ? "/llms.txt Live" : "/llms.txt Generated"}</span>`;

      document.getElementById("card-seo-score").textContent = `SEO ${d.seo.seo_score} / GTM ${d.seo.gtm_score}`;
      const topFind = (d.seo.findings || [])[0];
      document.getElementById("card-seo-summary").textContent =
        topFind ? `Top finding: ${topFind.title} (${d.seo.findings.length} total)` : "Zero critical on-page SEO errors found.";
      const patchText = (d.seo.patches && d.seo.patches[0])
        ? d.seo.patches[0].after_snippet
        : d.aeo.generated_robots_patch.split("\n").slice(0, 5).join("\n");
      document.getElementById("card-seo-diff").textContent = patchText;

      const hook = (d.ugc_brief.hook_variants_3s || [])[0];
      const topCreator = (d.matched_creators || [])[0];
      document.getElementById("card-ugc-hook").textContent = hook ? `"${hook.opening_3s}"` : "";
      document.getElementById("card-ugc-meta").textContent = topCreator
        ? `Top Fit: ${topCreator.display_name} (${topCreator.channel} \u00b7 ${topCreator.icp_fit_score}% fit \u00b7 $${(topCreator.base_price_cents/100).toFixed(0)}) \u00b7 Code: ${d.ugc_brief.promo_code}`
        : "";
    }

    form?.addEventListener("submit", (e) => {
      e.preventDefault();
      if (urlInput.value.trim()) runAudit(urlInput.value.trim());
    });
    document.querySelectorAll("[data-try-url]").forEach(btn => {
      btn.addEventListener("click", () => {
        urlInput.value = btn.dataset.tryUrl;
        runAudit(btn.dataset.tryUrl);
      });
    });

    // 4-Pillar Switcher
    const PILLARS = {
      aeo: {
        title: "Answer Engine Optimization (AEO / GEO)",
        badge: "APPROVED BY YOU GATE",
        desc: "Splits live search retrieval bots (OAI-SearchBot, PerplexityBot, Claude-SearchBot) from training crawlers (GPTBot, ClaudeBot), compiles 20 buyer-intent prompts with 20% counterfactual holdouts, and refuses to fabricate scores when live probe keys are unbound.",
        code: "+ User-agent: OAI-SearchBot   # Search Discovery: ALLOWED\n+ User-agent: PerplexityBot   # Search Discovery: ALLOWED\n- User-agent: GPTBot          # Optional Training Opt-Out\n  Score Policy: 1 critical veto caps at 59 (FIX) | 2+ vetoes emit BLOCK",
        tags: ["Exact Rational Floor-Once Math", "2026 FAQPage Deprecation Advisory", "Keyless Day-1 Technical Audit"],
      },
      seo: {
        title: "Technical SEO & Anti-Thin Programmatic SEO",
        badge: "N-GRAM <= 30% GATE",
        desc: "SSRF-pinned Rust crawler validates canonicals, meta/OG tags, headings, and JSON-LD while stripping script/style tags before word counts. The pSEO factory builds Alternatives, Comparisons, Use Cases, and Glossary pages gated against thin or duplicate copy.",
        code: "PseoBatchReport { data_tier: Tier2ProductDerived, indexable: 4 }\n  - /alternatives/incumbent   (360w, 5-gram overlap: 11.2% -> INDEX)\n  - /compare/brand-vs-rival   (342w, 5-gram overlap:  9.8% -> INDEX)\n  - Thin/Scraped Tier-5 pages without synthesis -> BLOCKED",
        tags: ["SSRF IPv4/IPv6 Hop Pinning", "Concrete Before/After HTML Diffs", "Anti-Cannibalization Query Lock"],
      },
      gtm: {
        title: "Full-Funnel GTM, Community Radar & Lifecycle DAG",
        badge: "CLEAN-ROOM RUST",
        desc: "Hydrates 4 zero-config lifecycle blueprints (Welcome, 60s Activation, 21d Winback, Creator Nurture) with fail-closed DNC suppression, RFC 8058 one-click unsubscribe, BotRatioFilter (<2s scanner defense), and CopyAndOpen non-autopost locks for Reddit & HN.",
        code: "LifecycleBlueprint::bp_welcome_v1 [DNC=fail-closed | BotRatioFilter=ON]\n  T+0m  Action(Welcome + Brand DNA Quickstart)\n  T+48h Decision(Non-Bot Click OR /docs visit) -> Engaged | Founder Check-in\nCommunityLock: Reddit/HN/PH -> DispatchMode::CopyAndOpen (0 autopost bots)",
        tags: ["BotRatioFilter (<2s Scanner Block)", "<55w Proof-Backed Openers", "90/10 Value-to-Promo Ledger"],
      },
      ugc: {
        title: "Hybrid $0.67 AI-UGC Pre-Tests -> Human Creator Scale",
        badge: "0% ESCROW MARKUP",
        desc: "Mine winning AEO & review angles, pre-test 3-second hooks synthetically at ~$0.67/clip with NY GBL 396-b labels, then automatically brief steadiness-screened B2B creators with proven hooks, tracked shortlinks, Stripe promo codes, and FTC #ad release gates.",
        code: "DealStatus::try_transition(Published -> Paid):\n  [x] 48h live post verified  [x] Above-the-fold FTC #ad present\n  [x] W-9/W-8BEN + Connect OK [x] Double-entry escrow sum == 0 ($0 markup)",
        tags: ["Steadiness >= 0.60 Screen", "Single Consolidated Brand Invoice", "Omnichannel X/LI/LP Atomizer"],
      },
    };
    const stageEl = document.getElementById("pillar-stage");
    document.querySelectorAll(".pillar-tab").forEach(tab => {
      tab.addEventListener("click", () => {
        document.querySelectorAll(".pillar-tab").forEach(t => t.classList.remove("active"));
        tab.classList.add("active");
        const p = PILLARS[tab.dataset.pillar];
        stageEl.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:10px;">
            <h3 style="font-size:24px;">${esc(p.title)}</h3>
            <span class="badge badge-ship">${esc(p.badge)}</span>
          </div>
          <p style="color:var(--ink-secondary);margin-top:0;">${esc(p.desc)}</p>
          <pre class="code-diff">${esc(p.code)}</pre>
          <div style="display:flex;flex-wrap:wrap;gap:8px;">
            ${p.tags.map(t => `<span class="badge badge-neutral">${esc(t)}</span>`).join("")}
          </div>`;
      });
    });

    // Trust Ladder interactive JSON
    const POLICIES = {
      l1: {
        default_level: "co_pilot",
        require_human_approval_tier2: true,
        grace_buffer_undo_secs: 45,
        max_budget_shift_pct: 20,
        hard_bounce_breaker_pct: 2.0,
        copy_and_open_locked: ["reddit", "hackernews", "producthunt"],
        autopilot_halted: false,
      },
      l2: {
        default_level: "guarded_autopilot",
        tier1_auto_cadence: "signal_matched",
        timed_auto_approve_allowlist: ["aeo_llms_txt", "seo_meta_patch", "jsonld_schema"],
        outbound_and_spend: "explicit_human_click_required",
        max_budget_shift_pct: 20,
        kill_switch: "armed (Shift+Esc)",
      },
      l3: {
        default_level: "full_autopilot",
        earned_promotion_bar: ">=15 consecutive approvals, <10% edits, 0 vetoes",
        require_auditor_verdict: "SHIP",
        min_brand_voice_score: 85,
        daily_spend_cap_usd: 15.0,
        always_escalate: ["crisis_reply", "unverified_claim", "reddit_hn_post", "cpa_spike_25pct"],
        kill_switch: "armed (<500ms global halt)",
      },
    };
    document.querySelectorAll(".ladder-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".ladder-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        document.getElementById("ladder-policy-json").textContent =
          JSON.stringify(POLICIES[btn.dataset.ladder], null, 2);
      });
    });

    // Creator channel filter
    document.querySelectorAll(".creator-filter").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".creator-filter").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        const ch = btn.dataset.channel;
        document.querySelectorAll("[data-creator-channel]").forEach(card => {
          card.style.display = (ch === "all" || card.dataset.creatorChannel === ch) ? "" : "none";
        });
      });
    });

    // Pricing billing toggle
    document.querySelectorAll("[data-billing]").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-billing]").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        const mode = btn.dataset.billing;
        document.querySelectorAll("[data-monthly]").forEach(el => {
          el.textContent = mode === "annual" ? el.dataset.annual : el.dataset.monthly;
        });
      });
    });

    // MCP copy & live test
    document.getElementById("copy-agent-cmd")?.addEventListener("click", () => {
      const cmd = `set up autopilotgtm - ${window.location.origin}/llms.txt`;
      navigator.clipboard?.writeText(cmd);
      showToast("Copied agent setup command to clipboard.");
    });
    document.getElementById("test-mcp-btn")?.addEventListener("click", async () => {
      const res = await fetch("/mcp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }),
      });
      const json = await res.json();
      document.getElementById("mcp-preview-box").textContent = JSON.stringify(json, null, 2);
    });
  }

  // ==================== DASHBOARD COMMAND CENTER ====================
  if (page === "dashboard") {
    let state = {
      workspaces: [],
      workspaceId: null,
      overview: null,
      skills: [],
      selectedCardIndex: 0,
      selectedSkillCategory: "all",
      lastApprovedCardId: null,
    };

    async function loadWorkspaces(preferredId) {
      const res = await fetch("/api/v1/workspaces");
      state.workspaces = await res.json();
      const sel = document.getElementById("workspace-select");
      sel.innerHTML = state.workspaces
        .map(w => `<option value="${w.id}">${esc(w.brand_name)} (${esc(w.domain)})</option>`)
        .join("");

      const params = new URLSearchParams(window.location.search);
      const target = preferredId || params.get("workspace") || (state.workspaces[0] && state.workspaces[0].id);
      if (target) {
        sel.value = target;
        state.workspaceId = target;
        await loadOverview(target);
      }
    }

    async function loadSkills() {
      const res = await fetch("/api/v1/skills");
      state.skills = await res.json();
      renderSkills();
    }

    async function loadOverview(wsId) {
      const res = await fetch(`/api/v1/workspaces/${wsId}/overview`);
      state.overview = await res.json();
      renderAll();
    }

    function renderAll() {
      const o = state.overview;
      if (!o) return;

      // Top wallet & kill switch banner
      document.getElementById("dash-wallet-pill").textContent =
        `${o.wallet.available_formatted} \u00b7 0% Markup`;
      const halted = o.policy.autopilot_halted;
      document.getElementById("halted-banner").classList.toggle("hidden", !halted);
      const ksBtn = document.getElementById("kill-switch-btn");
      ksBtn.textContent = halted ? "Resume Autopilot" : "Pause Autopilot";
      ksBtn.className = halted ? "btn btn-emerald btn-sm" : "btn btn-danger btn-sm";

      renderQueue();
      renderScoreboard();
      renderBrandDna();
      renderCreators();
      renderLifecycle();
    }

    function renderQueue() {
      const cards = state.overview.action_cards || [];
      const pendingCount = cards.filter(c => c.state === "pending_review").length;
      document.getElementById("tab-queue-count").textContent = String(pendingCount);

      if (state.selectedCardIndex >= cards.length) state.selectedCardIndex = Math.max(0, cards.length - 1);

      const listEl = document.getElementById("queue-list");
      listEl.innerHTML = cards.map((c, idx) => `
        <button type="button" class="queue-item ${idx === state.selectedCardIndex ? "selected" : ""}" data-card-idx="${idx}">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px;">
            <span class="mono" style="font-size:11px;color:var(--ink-muted);text-transform:uppercase;">${esc(c.channel)} &middot; ${esc(c.state)}</span>
            ${verdictBadge(c.verdict)}
          </div>
          <div style="font-weight:700;font-size:14px;color:var(--ink-primary);margin-bottom:3px;">${esc(c.title)}</div>
          <div style="font-size:12.5px;color:var(--ink-secondary);">${esc(c.summary)}</div>
        </button>
      `).join("");

      listEl.querySelectorAll("[data-card-idx]").forEach(btn => {
        btn.addEventListener("click", () => {
          state.selectedCardIndex = Number(btn.dataset.cardIdx);
          renderQueue();
        });
      });

      const detailEl = document.getElementById("queue-detail");
      const card = cards[state.selectedCardIndex];
      if (!card) {
        detailEl.innerHTML = `<p style="color:var(--ink-muted);">Queue empty. Run a skill or scan a URL to seed actions.</p>`;
        return;
      }

      detailEl.innerHTML = `
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px;">
          <div>
            <span class="badge badge-neutral">${esc(card.skill_slug)}</span>
            <span class="badge badge-violet">${esc(card.dispatch_mode)}</span>
            ${verdictBadge(card.verdict)}
            <span class="badge badge-emerald">Voice ${card.brand_voice_score}/100</span>
            <span class="badge badge-emerald">Anti-Slop ${card.anti_slop_score}/100</span>
          </div>
          <span class="mono" style="font-size:11.5px;color:var(--ink-muted);">SHA256: ${esc(card.artifact_sha256.slice(0, 12))}</span>
        </div>
        <h2 style="font-size:24px;margin-bottom:6px;">${esc(card.title)}</h2>
        <p style="color:var(--ink-secondary);margin:0 0 14px;">${esc(card.summary)}</p>
        <label class="mono" style="font-size:11px;color:var(--ink-muted);display:block;margin-bottom:6px;">EDITABLE DELIVERABLE PREVIEW (Re-runs Rust Anti-Slop &amp; Brand Voice gates on Edit &amp; Approve)</label>
        <textarea id="card-editor" class="textarea-box">${esc(card.preview_markdown)}</textarea>
        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:14px;">
          <button type="button" class="btn btn-emerald" id="btn-approve">Approve &amp; Stage (1)</button>
          <button type="button" class="btn btn-dark" id="btn-edit-approve">Save Edit &amp; Approve</button>
          <button type="button" class="btn btn-ghost" id="btn-snooze">Snooze 48h (H)</button>
          <button type="button" class="btn btn-ghost" id="btn-reject" style="color:var(--accent-alert);">Reject (2)</button>
          ${card.state === "approved_grace_buffer" ? `<button type="button" class="btn btn-coral" id="btn-undo">Undo Grace Buffer (Z)</button>` : ""}
        </div>
        ${card.receipt_hash ? `<div class="mono" style="margin-top:12px;font-size:11.5px;color:var(--accent-aeo);">Receipt chained: ${esc(card.receipt_hash)}</div>` : ""}
      `;

      document.getElementById("btn-approve")?.addEventListener("click", () => triageCurrent("approve"));
      document.getElementById("btn-edit-approve")?.addEventListener("click", () => {
        const edited = document.getElementById("card-editor").value;
        triageCurrent("edit_approve", edited);
      });
      document.getElementById("btn-snooze")?.addEventListener("click", () => triageCurrent("snooze"));
      document.getElementById("btn-reject")?.addEventListener("click", () => triageCurrent("reject"));
      document.getElementById("btn-undo")?.addEventListener("click", () => triageCurrent("undo"));
    }

    async function triageCurrent(action, editedMarkdown) {
      const cards = state.overview?.action_cards || [];
      const card = cards[state.selectedCardIndex];
      if (!card) return;
      const res = await fetch(`/api/v1/workspaces/${state.workspaceId}/queue/${card.id}/decision`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, edited_markdown: editedMarkdown || null }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Decision blocked");
        return;
      }
      if (action === "approve" || action === "edit_approve") {
        state.lastApprovedCardId = card.id;
        showToast(`Approved "${card.title}" into 45s undo buffer.`, "Undo (Z)", () => undoCard(card.id));
      } else {
        showToast(`Card marked ${action}.`);
      }
      await loadOverview(state.workspaceId);
    }

    async function undoCard(cardId) {
      await fetch(`/api/v1/workspaces/${state.workspaceId}/queue/${cardId}/decision`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "undo" }),
      });
      showToast("Grace buffer canceled — card returned to Pending Review.");
      await loadOverview(state.workspaceId);
    }

    function renderScoreboard() {
      const audit = state.overview.latest_audit;
      const sc = audit?.scorecard;
      const kpiEl = document.getElementById("scoreboard-kpis");
      const aeoScore = sc?.aeo_technical_score != null ? `${sc.aeo_technical_score}` : "BLOCK";
      const interval = sc ? `[${sc.aeo_interval[0]}..${sc.aeo_interval[1]}]` : "[--]";
      kpiEl.innerHTML = `
        <div class="kpi-card">
          <div class="cell-kicker"><span>AEO Technical</span><span class="badge badge-amber">Partial Tech Only</span></div>
          <div class="kpi-val">${aeoScore}</div>
          <div class="mono" style="font-size:11.5px;color:var(--ink-muted);">Composite ${interval} &middot; L3 NOT_SCORED</div>
        </div>
        <div class="kpi-card">
          <div class="cell-kicker"><span>Technical SEO</span><span class="badge badge-ship">Measured</span></div>
          <div class="kpi-val">${sc?.seo_score ?? "--"}</div>
          <div class="mono" style="font-size:11.5px;color:var(--ink-muted);">${audit?.seo?.findings?.length ?? 0} findings &middot; ${audit?.seo?.pages_crawled ?? 0} pages</div>
        </div>
        <div class="kpi-card">
          <div class="cell-kicker"><span>GTM Readiness</span><span class="badge badge-ship">Measured</span></div>
          <div class="kpi-val">${sc?.gtm_score ?? "--"}</div>
          <div class="mono" style="font-size:11.5px;color:var(--ink-muted);">Revenue Outcomes: Unbound (Connect GA4/Stripe)</div>
        </div>
        <div class="kpi-card">
          <div class="cell-kicker"><span>pSEO Batch Gate</span><span class="badge badge-emerald">Anti-Thin</span></div>
          <div class="kpi-val">${audit?.pseo?.indexable_pages ?? 0}/${audit?.pseo?.total_pages ?? 0}</div>
          <div class="mono" style="font-size:11.5px;color:var(--ink-muted);">Max 5-gram overlap: ${Number(audit?.pseo?.max_category_ngram_overlap_pct ?? 0).toFixed(1)}% (&le;30%)</div>
        </div>
      `;

      const bots = audit?.aeo?.bot_matrix || [];
      document.getElementById("bot-matrix-grid").innerHTML = bots.map(b => `
        <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 10px;border-radius:10px;border:1px solid var(--line);font-family:var(--font-mono);font-size:11.5px;">
          <span>${esc(b.bot_name)}</span>
          <span class="badge ${b.allowed ? "badge-ship" : (b.class === "training_opt_out" ? "badge-neutral" : "badge-block")}">${b.allowed ? "ALLOW" : "BLOCK"}</span>
        </div>
      `).join("");

      const tr = state.overview.thermal_receipt;
      document.getElementById("receipt-total-badge").textContent = `${tr.total_formatted} (0% Markup)`;
      document.getElementById("dash-receipt-lines").innerHTML = (tr.lines || []).map(l => `
        <div class="receipt-row"><span>${esc(l.label)}</span><span>$${(l.cost_micro_usd / 1_000_000).toFixed(4)}</span></div>
      `).join("") || `<div style="color:var(--ink-muted);">No metered runs yet.</div>`;

      const recs = state.overview.receipts || [];
      document.getElementById("dash-audit-receipts").innerHTML = recs.map(r => `
        <div style="padding:7px 0;border-bottom:1px dashed var(--line);">
          <div><strong>${esc(r.approver_actor)}</strong> &middot; ${esc(r.gate_verdict)} &middot; <code>${esc(r.receipt_hash.slice(0, 16))}</code></div>
          <div style="color:var(--ink-muted);">prev: ${esc(r.prev_receipt_hash.slice(0, 16))}</div>
        </div>
      `).join("") || `<div style="color:var(--ink-muted);">Approve a card in the Queue to mint a hash-chained receipt.</div>`;
    }

    function renderBrandDna() {
      const dna = state.overview.brand_dna;
      if (!dna) return;
      document.getElementById("dna-version-badge").textContent = `v${dna.version}`;
      document.getElementById("dna-vault-body").innerHTML = `
        <h3 style="font-size:22px;margin-bottom:4px;">${esc(dna.brand_name)} <span class="mono" style="font-size:13px;color:var(--ink-muted);">(${esc(dna.domain)})</span></h3>
        <p style="margin:0 0 12px;color:var(--ink-secondary);">${esc(dna.one_liner)}</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px;">
          <span class="badge badge-violet">${esc(dna.category)}</span>
          ${dna.visual_tokens.primary_hex ? `<span class="badge badge-neutral"><span style="width:10px;height:10px;border-radius:50%;background:${esc(dna.visual_tokens.primary_hex)};display:inline-block;"></span> ${esc(dna.visual_tokens.primary_hex)}</span>` : ""}
          ${(dna.detected_stack || []).map(s => `<span class="badge badge-emerald">${esc(s)}</span>`).join("")}
        </div>
        <div style="margin-bottom:12px;">
          <strong style="font-size:13px;">ICP Summary:</strong>
          <div style="font-size:13.5px;color:var(--ink-secondary);">${esc(dna.icp_summary)}</div>
        </div>
        <div style="margin-bottom:12px;">
          <strong style="font-size:13px;">Verified Claims Registry (Ground Truth Only):</strong>
          <ul style="margin:6px 0;padding-left:18px;font-size:13px;color:var(--ink-secondary);">
            ${(dna.verified_claims || []).map(c => `<li>${esc(c.statement)}</li>`).join("") || "<li>No numeric claims added yet — copy engine will never fabricate stats.</li>"}
          </ul>
        </div>
        <div>
          <strong style="font-size:13px;">Banned Hype Lexicon:</strong>
          <div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:6px;">
            ${(dna.banned_terms || []).map(t => `<span class="badge badge-block">${esc(t)}</span>`).join("")}
          </div>
        </div>
      `;
    }

    function renderSkills() {
      const q = (document.getElementById("skill-search")?.value || "").toLowerCase();
      const cats = ["all", ...new Set(state.skills.map(s => s.category))];
      const pillsEl = document.getElementById("skill-category-pills");
      pillsEl.innerHTML = cats.map(c => `
        <button type="button" class="chip ${state.selectedSkillCategory === c ? "active" : ""}" data-sk-cat="${c}">${esc(c.replace(/_/g, " "))}</button>
      `).join("");
      pillsEl.querySelectorAll("[data-sk-cat]").forEach(b => {
        b.addEventListener("click", () => { state.selectedSkillCategory = b.dataset.skCat; renderSkills(); });
      });

      const filtered = state.skills.filter(s => {
        const catOk = state.selectedSkillCategory === "all" || s.category === state.selectedSkillCategory;
        const qOk = !q || s.name.toLowerCase().includes(q) || s.slug.toLowerCase().includes(q) || s.routing_desc.toLowerCase().includes(q);
        return catOk && qOk;
      });

      const grid = document.getElementById("skills-grid");
      grid.innerHTML = filtered.map(s => `
        <div class="card-box" style="display:flex;flex-direction:column;justify-content:space-between;padding:16px;">
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px;">
              <span class="badge badge-emerald">Keyless</span>
              <span class="mono" style="font-size:10.5px;color:var(--ink-muted);">${esc(s.default_tier)}</span>
            </div>
            <strong style="font-size:15px;">${esc(s.name)}</strong>
            <div class="mono" style="font-size:11px;color:var(--accent-violet);margin:2px 0 6px;">${esc(s.slug)}</div>
            <p style="font-size:12.5px;color:var(--ink-secondary);margin:0 0 10px;">${esc(s.routing_desc)}</p>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;padding-top:10px;border-top:1px solid var(--line);">
            <span class="mono" style="font-size:10px;color:var(--ink-muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(s.source_attribution)}</span>
            <button type="button" class="btn btn-dark btn-sm" data-run-skill="${esc(s.slug)}">Run &rarr; Queue</button>
          </div>
        </div>
      `).join("");

      grid.querySelectorAll("[data-run-skill]").forEach(btn => {
        btn.addEventListener("click", async () => {
          const slug = btn.dataset.runSkill;
          const res = await fetch(`/api/v1/workspaces/${state.workspaceId}/skills/${slug}/run`, { method: "POST" });
          const data = await res.json();
          if (!res.ok) { showToast(data.error || "Skill blocked"); return; }
          showToast(`Skill "${slug}" staged in Autopilot Queue.`);
          await loadOverview(state.workspaceId);
        });
      });
    }

    function renderCreators() {
      const o = state.overview;
      const audit = o.latest_audit;
      const escSum = o.escrow_summary;
      document.getElementById("escrow-balance-badge").textContent =
        `Locked Escrow: $${(escSum.deal_escrow_cents / 100).toFixed(0)} \u00b7 Markup: $0`;

      const creators = audit?.matched_creators || [];
      document.getElementById("dash-creators-list").innerHTML = creators.map(c => `
        <div style="border:1px solid var(--line);border-radius:14px;padding:14px;background:var(--bg-canvas);">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong>${esc(c.display_name)}</strong>
            <span class="badge badge-ship">${c.icp_fit_score}% fit</span>
          </div>
          <div class="mono" style="font-size:11.5px;color:var(--ink-muted);margin:2px 0 6px;">${esc(c.handle)} &middot; ${esc(c.channel)} &middot; Steadiness ${(c.steadiness_bps/100).toFixed(0)}%</div>
          <div style="font-size:12.5px;color:var(--ink-secondary);margin-bottom:10px;">${esc(c.deliverable_format)}</div>
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong class="mono">$${(c.base_price_cents / 100).toFixed(0)}</strong>
            <button type="button" class="btn btn-coral btn-sm" data-book-creator="${esc(c.handle)}" data-book-name="${esc(c.display_name)}" data-book-ch="${esc(c.channel)}" data-book-cents="${c.base_price_cents}">Book to 0% Escrow</button>
          </div>
        </div>
      `).join("");

      document.querySelectorAll("[data-book-creator]").forEach(btn => {
        btn.addEventListener("click", async () => {
          const res = await fetch(`/api/v1/workspaces/${state.workspaceId}/ugc/deals`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              creator_handle: btn.dataset.bookCreator,
              creator_name: btn.dataset.bookName,
              channel: btn.dataset.bookCh,
              agreed_total_cents: Number(btn.dataset.bookCents),
            }),
          });
          if (res.ok) {
            showToast(`Booked ${btn.dataset.bookName} into 0%-markup double-entry escrow.`);
            await loadOverview(state.workspaceId);
          }
        });
      });

      const deals = o.creator_deals || [];
      document.getElementById("dash-deals-list").innerHTML = deals.map(d => `
        <div style="display:flex;justify-content:space-between;align-items:center;padding:9px 0;border-bottom:1px solid var(--line);font-size:13px;">
          <div><strong>${esc(d.creator_name)}</strong> <span class="mono" style="color:var(--ink-muted);">(${esc(d.creator_handle)} &middot; code ${esc(d.promo_code)})</span></div>
          <div style="display:flex;gap:8px;align-items:center;">
            <span class="badge badge-emerald">${esc(d.status)}</span>
            <strong class="mono">$${(d.agreed_total_cents / 100).toFixed(0)}</strong>
          </div>
        </div>
      `).join("") || `<div style="font-size:13px;color:var(--ink-muted);">No active creator bookings yet — click "Book to 0% Escrow" above to test the balanced ledger.</div>`;

      const brief = audit?.ugc_brief;
      if (brief) {
        document.getElementById("dash-ugc-brief").innerHTML = `
          <div style="font-size:13.5px;margin-bottom:10px;">${esc(brief.core_why)}</div>
          <div class="mono" style="font-size:11.5px;padding:8px 10px;border-radius:8px;background:var(--bg-subtle);margin-bottom:12px;">
            Shortlink: /r/${esc(brief.short_code)} &middot; Promo: ${esc(brief.promo_code)}
          </div>
          <strong style="font-size:13px;">3-Second Hooks ($0.67/clip AI Pre-Test):</strong>
          ${(brief.hook_variants_3s || []).map(h => `
            <div style="padding:10px;margin:8px 0;border-radius:10px;border:1px solid var(--line);background:var(--bg-cream);font-size:13px;">
              <div class="mono" style="font-size:11px;color:var(--accent-coral);">${esc(h.angle)}</div>
              <div>"${esc(h.opening_3s)}"</div>
            </div>
          `).join("")}
          <div style="font-size:12px;color:var(--accent-amber);margin-top:10px;"><strong>FTC Gate:</strong> ${esc(brief.ftc_disclosure_required)}</div>
        `;
      }
    }

    function renderLifecycle() {
      const bps = state.overview.blueprints || [];
      document.getElementById("dash-blueprints-list").innerHTML = bps.map(bp => `
        <div style="padding:12px 0;border-bottom:1px solid var(--line);">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <div>
              <strong>${esc(bp.name)}</strong>
              <div style="font-size:12px;color:var(--ink-muted);">${esc(bp.trigger_summary)}</div>
            </div>
            <div style="display:flex;gap:8px;align-items:center;">
              <span class="badge ${bp.status === "armed" ? "badge-ship" : "badge-neutral"}">${esc(bp.status)}</span>
              <button type="button" class="btn btn-sm ${bp.status === "armed" ? "btn-ghost" : "btn-emerald"}" data-bp-slug="${esc(bp.slug)}" data-bp-next="${bp.status === "armed" ? "paused" : "armed"}">${bp.status === "armed" ? "Pause" : "Arm Flow"}</button>
            </div>
          </div>
        </div>
      `).join("");

      document.querySelectorAll("[data-bp-slug]").forEach(btn => {
        btn.addEventListener("click", async () => {
          await fetch(`/api/v1/workspaces/${state.workspaceId}/blueprints/${btn.dataset.bpSlug}/status`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: btn.dataset.bpNext }),
          });
          showToast(`Blueprint ${btn.dataset.bpSlug} -> ${btn.dataset.bpNext}`);
          await loadOverview(state.workspaceId);
        });
      });

      const p = state.overview.policy;
      document.getElementById("policy-controls").innerHTML = `
        <div class="mono" style="font-size:12px;line-height:1.8;">
          Default Level: <strong>${esc(p.default_level)}</strong> &middot;
          Daily Cap: <strong>$${(p.daily_spend_cap_micro_usd / 1_000_000).toFixed(2)}</strong> &middot;
          Max Budget Shift: <strong>${p.max_budget_shift_pct}%</strong> (hard max 20%) &middot;
          Undo Buffer: <strong>${p.grace_buffer_secs}s</strong>
        </div>
      `;
    }

    // Tabs
    document.querySelectorAll(".dash-tab").forEach(tab => {
      tab.addEventListener("click", () => {
        document.querySelectorAll(".dash-tab").forEach(t => t.classList.remove("active"));
        document.querySelectorAll(".dash-panel").forEach(p => p.classList.add("hidden"));
        tab.classList.add("active");
        document.getElementById(`panel-${tab.dataset.tab}`).classList.remove("hidden");
      });
    });

    // Workspace switch & scan
    document.getElementById("workspace-select")?.addEventListener("change", e => {
      state.workspaceId = e.target.value;
      loadOverview(state.workspaceId);
    });
    document.getElementById("dash-scan-form")?.addEventListener("submit", async e => {
      e.preventDefault();
      const raw = document.getElementById("dash-scan-input").value.trim();
      if (!raw) return;
      showToast(`Crawling ${raw} in Rust...`);
      const res = await fetch("/api/audit/instant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: raw }),
      });
      const data = await res.json();
      if (!res.ok) { showToast(data.error || "Scan failed"); return; }
      document.getElementById("dash-scan-input").value = "";
      await loadWorkspaces(data.workspace_id);
      showToast(`Loaded live workspace for ${data.domain}.`);
    });

    // Kill Switch, Batch Approve, Flagship Mission, Voice Sandbox, DNC, MCP
    async function toggleKillSwitch(forceState) {
      const target = forceState != null ? forceState : !state.overview.policy.autopilot_halted;
      await fetch(`/api/v1/workspaces/${state.workspaceId}/kill-switch`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ halted: target, reason: "Operator toggle" }),
      });
      showToast(target ? "GLOBAL KILL SWITCH ACTIVATED." : "Autopilot resumed.");
      await loadOverview(state.workspaceId);
    }
    document.getElementById("kill-switch-btn")?.addEventListener("click", () => toggleKillSwitch());
    document.getElementById("resume-autopilot-btn")?.addEventListener("click", () => toggleKillSwitch(false));

    document.getElementById("batch-approve-btn")?.addEventListener("click", async () => {
      const res = await fetch(`/api/v1/workspaces/${state.workspaceId}/queue/batch-approve`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) { showToast(data.error || "Batch approve blocked"); return; }
      showToast(`Batch-approved ${data.approved_count} verified SHIP card(s).`);
      await loadOverview(state.workspaceId);
    });

    document.getElementById("run-mission-btn")?.addEventListener("click", async () => {
      const res = await fetch(`/api/v1/workspaces/${state.workspaceId}/missions/flagship`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) { showToast(data.error || "Mission blocked"); return; }
      showToast(`Flagship 5-Pillar Mission staged ${data.cards.length} cards into Queue.`);
      await loadOverview(state.workspaceId);
    });

    document.getElementById("voice-sandbox-btn")?.addEventListener("click", async () => {
      const text = document.getElementById("voice-sandbox-input").value;
      const channel = document.getElementById("voice-sandbox-channel").value;
      const res = await fetch(`/api/v1/workspaces/${state.workspaceId}/lint`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, channel }),
      });
      const data = await res.json();
      document.getElementById("voice-sandbox-result").innerHTML = `
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
          ${verdictBadge(data.verdict)}
          <span class="badge badge-neutral">Voice: ${data.voice_score}/100</span>
          <span class="badge badge-neutral">Anti-Slop: ${data.anti_slop_score}/100</span>
        </div>
        <ul style="margin:0;padding-left:18px;font-size:12.5px;color:var(--accent-alert);">
          ${(data.issues || []).concat(data.hard_vetoes || []).map(i => `<li>${esc(i)}</li>`).join("") || "<li style='color:var(--accent-aeo);'>Clean copy — zero AI tells or banned terms detected!</li>"}
        </ul>`;
    });

    document.getElementById("skill-search")?.addEventListener("input", renderSkills);

    document.getElementById("dnc-form")?.addEventListener("submit", async e => {
      e.preventDefault();
      const email = document.getElementById("dnc-email-input").value.trim();
      const res = await fetch(`/api/v1/workspaces/${state.workspaceId}/dnc`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, channel: "email" }),
      });
      if (res.ok) {
        document.getElementById("dnc-email-input").value = "";
        showToast(`Suppressed ${email} in fail-closed DNC registry.`);
      }
    });

    document.getElementById("dash-test-mcp")?.addEventListener("click", async () => {
      const res = await fetch("/mcp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 42, method: "tools/list", params: {} }),
      });
      const data = await res.json();
      document.getElementById("dash-mcp-output").textContent = JSON.stringify(data, null, 2);
    });

    // Linear-speed keyboard triage shortcuts
    document.addEventListener("keydown", e => {
      if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) return;
      const cards = state.overview?.action_cards || [];
      if (e.key === "Escape" && e.shiftKey) { e.preventDefault(); toggleKillSwitch(true); return; }
      if (e.key === "A" && e.shiftKey) { e.preventDefault(); document.getElementById("batch-approve-btn")?.click(); return; }
      if (e.key === "j" || e.key === "J") { state.selectedCardIndex = Math.min(cards.length - 1, state.selectedCardIndex + 1); renderQueue(); }
      if (e.key === "k" || e.key === "K") { state.selectedCardIndex = Math.max(0, state.selectedCardIndex - 1); renderQueue(); }
      if (e.key === "1") triageCurrent("approve");
      if (e.key === "2") triageCurrent("reject");
      if (e.key === "h" || e.key === "H") triageCurrent("snooze");
      if ((e.key === "z" || e.key === "Z") && state.lastApprovedCardId) undoCard(state.lastApprovedCardId);
    });

    loadWorkspaces();
    loadSkills();
  }
})();
