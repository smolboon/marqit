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
      btn.className = "btn btn-light btn-sm";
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

  function stateBadge(st) {
    const s = String(st || "").toLowerCase();
    if (s === "approved_grace_buffer" || s === "executed") return `<span class="badge badge-ship">APPROVED</span>`;
    if (s === "snoozed") return `<span class="badge badge-amber">SNOOZED</span>`;
    if (s === "rejected") return `<span class="badge badge-block">REJECTED</span>`;
    return `<span class="badge badge-neutral">PENDING</span>`;
  }

  // Sticky navbar elevation + post-hero reveal on landing page
  const navEl = document.getElementById("site-nav");
  if (navEl) {
    const heroTop = document.getElementById("hero-top");
    const onScroll = () => {
      navEl.classList.toggle("scrolled", window.scrollY > 10);
      if (heroTop && navEl.classList.contains("nav-post-hero")) {
        const threshold = Math.max(420, heroTop.offsetHeight - 120);
        navEl.classList.toggle("revealed", window.scrollY > threshold);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  // ==================== LANDING PAGE ====================
  if (page === "landing") {
    // Kindred LED-Halftone Dot-Matrix Hero Canvas
    const dotsCanvas = document.getElementById("dots");
    if (dotsCanvas) {
      (() => {
        const SHEET = "/static/hands-sheet.webp";
        const SRC = {
          LA: [0, 0.06, 0.47, 0.40],
          RA: [0.53, 0.06, 0.47, 0.40],
          LB: [0, 0.55, 0.47, 0.40],
          RB: [0.53, 0.55, 0.47, 0.40],
        };
        const LOOP = 20;
        const LEVELS = [0, 0.26, 0.52, 0.78, 1];
        const ctx = dotsCanvas.getContext("2d");
        const fA = document.createElement("canvas");
        const fB = document.createElement("canvas");
        const cA = fA.getContext("2d", { willReadFrequently: true });
        const cB = fB.getContext("2d", { willReadFrequently: true });
        const tiles = {};
        let W = 0, H = 0, DPR = 1, step = 6, rowStep = 12, cols = 1, rows = 1, seeds = new Float32Array(1);
        let heroVisible = true;
        let ready = false;
        const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        const hash = (a, b) => {
          const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
          return s - Math.floor(s);
        };
        const sm = (a, b, x) => {
          x = Math.min(1, Math.max(0, (x - a) / (b - a)));
          return x * x * (3 - 2 * x);
        };
        const mixAt = (t, on, off, dur) => sm(on, on + dur, t) * (1 - sm(off, off + dur, t));

        function resize() {
          DPR = Math.min(2, window.devicePixelRatio || 1);
          W = dotsCanvas.clientWidth || window.innerWidth;
          H = dotsCanvas.clientHeight || window.innerHeight;
          dotsCanvas.width = Math.max(1, Math.round(W * DPR));
          dotsCanvas.height = Math.max(1, Math.round(H * DPR));
          step = Math.max(5, W / 205);
          rowStep = step * 2.05;
          cols = Math.max(1, Math.ceil(W / step));
          rows = Math.max(1, Math.ceil(H / rowStep));
          fA.width = fB.width = cols;
          fA.height = fB.height = rows;
          seeds = new Float32Array(cols * rows);
          for (let j = 0; j < rows; j++) {
            for (let i = 0; i < cols; i++) {
              seeds[j * cols + i] = 0.55 * hash(i, j) + 0.45 * hash(j * 3.1, 7.7);
            }
          }
          if (ready && reducedMotion) render(0.6);
        }

        function layout() {
          const portrait = H > W;
          const hw = portrait ? W * 0.66 : W * 0.53;
          const hh = hw * (0.40 * 1520) / (0.47 * 2688);
          const cy = portrait ? H * 0.66 : H * 0.54;
          return { hw, hh, cy };
        }

        function drawHand(c, key, side, t, L) {
          const img = tiles[key];
          if (!img) return;
          const ph = side ? Math.PI : 0;
          const a = (2 * Math.PI * t) / LOOP;
          const reach = (0.035 * Math.sin(a + ph) + 0.012 * Math.sin(2 * a + 1.3 + ph)) * W;
          const sc = 1 + 0.07 * Math.sin(a + 0.9 + ph);
          const rot = (side ? -1 : 1) * 0.045 * Math.sin(a + 2.1 + ph);
          const x = side ? W - L.hw + W * 0.045 - reach : reach - W * 0.045;
          c.save();
          c.scale(cols / W, rows / H);
          c.translate(side ? W : 0, L.cy);
          c.rotate(rot);
          c.scale(sc, sc);
          c.translate(-(side ? W : 0), -L.cy);
          c.drawImage(img, x, L.cy - L.hh / 2, L.hw, L.hh);
          c.restore();
        }

        function render(t) {
          if (!ready) return;
          t = ((t % LOOP) + LOOP) % LOOP;
          const L = layout();
          for (const [c, l, r] of [[cA, "LA", "RA"], [cB, "LB", "RB"]]) {
            c.fillStyle = "#fff";
            c.fillRect(0, 0, cols, rows);
            c.imageSmoothingQuality = "high";
            drawHand(c, l, 0, t, L);
            drawHand(c, r, 1, t, L);
          }
          const dA = cA.getImageData(0, 0, cols, rows).data;
          const dB = cB.getImageData(0, 0, cols, rows).data;
          const mL = mixAt(t, 6.2, 14.6, 1.6);
          const mR = mixAt(t, 2.4, 10.4, 1.6);

          ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
          ctx.clearRect(0, 0, W, H);
          ctx.fillStyle = "#0d0d0d";
          const R = step * 0.46;
          const tick = Math.floor(t * 7);
          const portrait = H > W;

          for (let j = 0; j < rows; j++) {
            const g = hash(j, tick);
            const shift = g > 0.965 ? Math.round((hash(tick, j) - 0.5) * 8) : 0;
            const y = (j + 0.5) * rowStep;
            for (let i = 0; i < cols; i++) {
              const si = Math.min(cols - 1, Math.max(0, i - shift));
              const k = j * cols + si;
              const p = k * 4;
              const m = i < cols / 2 ? mL : mR;
              const s = seeds[k];
              const useB = s < m;
              const lum = (useB ? dB[p] : dA[p]) / 255;
              let v = Math.min(1, Math.max(0, (1 - lum - 0.16) / 0.42));
              const edge = Math.abs(s - m);
              if (m > 0.001 && m < 0.999 && edge < 0.12) {
                v *= (edge / 0.12) * (hash(i + tick, j) > 0.4 ? 1 : 0.3);
              }
              v *= 0.86 + 0.14 * Math.sin(t * 3.2 + s * 40);
              const cx = Math.abs((i + 0.5) / cols - 0.5);
              v *= sm(0.035, 0.11, cx);
              const ex = cx / (portrait ? 0.44 : 0.2);
              const ey = (((j + 0.5) * rowStep) / H - (portrait ? 0.33 : 0.385)) / 0.085;
              v *= sm(0.85, 1.25, Math.hypot(ex, ey));
              let q = 0;
              for (let n = LEVELS.length - 1; n >= 0; n--) {
                if (v >= LEVELS[n] - 0.13) { q = LEVELS[n]; break; }
              }
              if (q <= 0) continue;
              const r = R * (q < 0.3 ? 0.38 : q);
              ctx.beginPath();
              ctx.arc((i + 0.5) * step, y, r, 0, 6.2832);
              ctx.fill();
            }
          }
        }

        const img = new Image();
        img.onload = () => {
          for (const k in SRC) {
            const [x, y, w, h] = SRC[k];
            const sw = img.width * w;
            const shh = img.height * h;
            const c = document.createElement("canvas");
            c.width = 420;
            c.height = Math.round((420 * shh) / sw);
            const g = c.getContext("2d");
            g.imageSmoothingQuality = "high";
            g.drawImage(img, img.width * x, img.height * y, sw, shh, 0, 0, c.width, c.height);
            tiles[k] = c;
          }
          ready = true;
          render(0.6);
        };
        img.src = SHEET;

        resize();
        window.addEventListener("resize", resize);
        if ("IntersectionObserver" in window) {
          const heroObs = new IntersectionObserver((entries) => {
            heroVisible = entries[0]?.isIntersecting ?? true;
          }, { threshold: 0.01 });
          heroObs.observe(dotsCanvas);
        }
        const t0 = performance.now();
        window.__render = render;
        if (!reducedMotion) {
          (function loop(now) {
            if (heroVisible) render((now - t0) / 1000);
            requestAnimationFrame(loop);
          })(t0);
        }
      })();
    }

    // Hero mobile drawer toggle
    const heroMobBtn = document.getElementById("hero-mobile-btn");
    const heroMobDrawer = document.getElementById("hero-mobile-drawer");
    heroMobBtn?.addEventListener("click", () => {
      const open = heroMobDrawer.classList.toggle("hidden") === false;
      heroMobBtn.setAttribute("aria-expanded", String(open));
    });
    heroMobDrawer?.querySelectorAll("a").forEach(a => {
      a.addEventListener("click", () => {
        heroMobDrawer.classList.add("hidden");
        heroMobBtn?.setAttribute("aria-expanded", "false");
      });
    });

    // Scroll-reveal micro-animation
    const rvNodes = document.querySelectorAll(".rv");
    if ("IntersectionObserver" in window && rvNodes.length) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            io.unobserve(entry.target);
          }
        });
      }, { threshold: 0.08 });
      rvNodes.forEach(n => io.observe(n));
    } else {
      rvNodes.forEach(n => n.classList.add("in"));
    }

    // Scroll-spy for top navigation links
    const navLinks = Array.from(document.querySelectorAll(".nav-links a[href^='#']"));
    const trackedSections = navLinks
      .map(a => ({ link: a, target: document.querySelector(a.getAttribute("href")) }))
      .filter(x => x.target);
    if ("IntersectionObserver" in window && trackedSections.length) {
      const spy = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            navLinks.forEach(a => a.classList.remove("active"));
            const match = trackedSections.find(s => s.target === entry.target);
            match?.link.classList.add("active");
          }
        });
      }, { rootMargin: "-30% 0px -60% 0px" });
      trackedSections.forEach(s => spy.observe(s.target));
    }

    // Mobile drawer toggle
    const mobBtn = document.getElementById("mobile-nav-btn");
    const mobDrawer = document.getElementById("mobile-nav-drawer");
    mobBtn?.addEventListener("click", () => {
      const open = mobDrawer.classList.toggle("hidden") === false;
      mobBtn.setAttribute("aria-expanded", String(open));
    });
    mobDrawer?.querySelectorAll("a").forEach(a => {
      a.addEventListener("click", () => {
        mobDrawer.classList.add("hidden");
        mobBtn?.setAttribute("aria-expanded", "false");
      });
    });

    // Dynamic domain initial badge inside hero URL bar
    const form = document.getElementById("instant-audit-form");
    const urlInput = document.getElementById("hero-url-input");
    const submitBtn = document.getElementById("hero-submit-btn");
    const errEl = document.getElementById("audit-error");
    const badgeSlot = document.getElementById("domain-badge-slot");
    const defaultGlobeSvg = badgeSlot ? badgeSlot.innerHTML : "";

    function updateDomainGlyph(raw) {
      if (!badgeSlot) return;
      const cleaned = raw.trim().replace(/^https?:\/\//i, "").replace(/^www\./i, "");
      if (cleaned.length >= 2 && /[a-z0-9]/i.test(cleaned[0])) {
        badgeSlot.textContent = cleaned[0].toUpperCase();
        badgeSlot.classList.add("active");
      } else {
        badgeSlot.innerHTML = defaultGlobeSvg;
        badgeSlot.classList.remove("active");
      }
    }
    urlInput?.addEventListener("input", () => updateDomainGlyph(urlInput.value));

    // Focus-hero shortcuts
    document.querySelectorAll("[data-focus-hero]").forEach(el => {
      el.addEventListener("click", () => {
        setTimeout(() => urlInput?.focus(), 250);
      });
    });

    // Animated 4-step progress strip during instant scan
    function setScanStep(activeIdx) {
      const bar = document.getElementById("scan-progress");
      if (!bar) return;
      if (activeIdx === 0) {
        bar.classList.add("hidden");
        return;
      }
      bar.classList.remove("hidden");
      bar.querySelectorAll(".scan-step").forEach(s => {
        const idx = Number(s.dataset.step);
        s.classList.toggle("done", idx < activeIdx);
        s.classList.toggle("running", idx === activeIdx);
      });
    }

    async function runAudit(rawUrl) {
      errEl.classList.add("hidden");
      submitBtn.disabled = true;
      submitBtn.textContent = "Scanning in Rust...";
      setScanStep(1);
      const t1 = setTimeout(() => setScanStep(2), 180);
      const t2 = setTimeout(() => setScanStep(3), 420);
      try {
        const res = await fetch("/api/audit/instant", {
          method: "POST",
          headers: { "Content-Type": "application/json", "Accept": "application/json" },
          body: JSON.stringify({ url: rawUrl }),
        });
        const data = await res.json();
        if (!res.ok) {
          setScanStep(0);
          errEl.textContent = data.error || "Audit failed";
          errEl.classList.remove("hidden");
          return;
        }
        setScanStep(5);
        renderInstantAudit(data);
        showToast(`Audited ${data.domain} in ${data.elapsed_ms}ms — ${data.seeded_cards_count} action cards staged.`);
        setTimeout(() => setScanStep(0), 2200);
      } catch (e) {
        setScanStep(0);
        errEl.textContent = `Network error: ${e.message}`;
        errEl.classList.remove("hidden");
      } finally {
        clearTimeout(t1);
        clearTimeout(t2);
        submitBtn.disabled = false;
        submitBtn.innerHTML = `Run Instant Audit <span class="arrow">&rarr;</span>`;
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
        + `<span class="badge ${d.aeo.llms_txt_present ? "badge-ship" : "badge-amber"}">${d.aeo.llms_txt_present ? "/llms.txt Live" : "/llms.txt Staged"}</span>`;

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
        ? `Top Match: ${topCreator.display_name} (${topCreator.channel} \u00b7 ${topCreator.icp_fit_score}% fit \u00b7 $${(topCreator.base_price_cents / 100).toFixed(0)}) \u00b7 Code: ${d.ugc_brief.promo_code}`
        : "";
    }

    form?.addEventListener("submit", (e) => {
      e.preventDefault();
      if (urlInput.value.trim()) runAudit(urlInput.value.trim());
    });
    document.getElementById("footer-audit-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const val = document.getElementById("footer-url-input").value.trim();
      if (!val) return;
      urlInput.value = val;
      updateDomainGlyph(val);
      document.getElementById("instant-audit-stage")?.scrollIntoView({ behavior: "smooth", block: "center" });
      runAudit(val);
    });
    document.querySelectorAll("[data-try-url]").forEach(btn => {
      btn.addEventListener("click", () => {
        urlInput.value = btn.dataset.tryUrl;
        updateDomainGlyph(btn.dataset.tryUrl);
        runAudit(btn.dataset.tryUrl);
      });
    });

    // 4-Pillar Interactive Switcher
    const PILLARS = {
      aeo: {
        title: "Answer Engine Optimization (AEO / GEO)",
        badge: "APPROVED BY YOU GATE",
        desc: "Most SaaS sites accidentally block the exact search crawlers ChatGPT and Perplexity use to build live buyer answers. Marqit separates retrieval bots from training bots, generates your /llms.txt and Schema.org @graph, and refuses to invent citation scores when live keys are unbound.",
        bullets: [
          "Audits 14 crawler directives so you keep discovery open while optionally opting out of model training.",
          "Compiles 20 buyer-intent prompts (including 20% holdouts) to measure real citation lift.",
          "Applies deterministic veto caps: 1 critical blocker caps technical AEO at 59 (FIX); 2+ emit BLOCK.",
        ],
        code: "+ User-agent: OAI-SearchBot   # Live Search Discovery: ALLOWED\n+ User-agent: PerplexityBot   # Live Search Discovery: ALLOWED\n- User-agent: GPTBot          # Optional Training Opt-Out\n  Gate Policy: 1 veto caps at 59 (FIX) | 2+ vetoes emit BLOCK",
        tags: ["Exact Rational Veto Math", "Keyless Technical Audit"],
      },
      seo: {
        title: "Technical SEO & Anti-Thin Programmatic Pages",
        badge: "N-GRAM <= 30% GATE",
        desc: "Crawl your site safely in Rust to catch broken canonicals, missing schema, and weak headings, then compile high-intent Alternatives, Comparisons, and Use Case pages that pass strict uniqueness gates before they ever reach your CMS.",
        bullets: [
          "Strips scripts, styles, and hidden markup before measuring true visible word counts.",
          "Enforces >=300 unique words and <=30% 5-gram overlap across sibling pages to prevent thin-content penalties.",
          "Generates exact copy-paste HTML patches and canonical fixes staged directly in your triage queue.",
        ],
        code: "PseoBatchReport { data_tier: Tier2ProductDerived, indexable: 4 }\n  - /alternatives/incumbent   (360w, 5-gram overlap: 11.2% -> INDEX)\n  - /compare/brand-vs-rival   (342w, 5-gram overlap:  9.8% -> INDEX)\n  - Unsynthesized scraped rows -> AUTOMATICALLY BLOCKED",
        tags: ["SSRF-Pinned Redirect Guard", "Concrete Before/After Diffs"],
      },
      gtm: {
        title: "Full-Funnel Lifecycle & Safe Community Pipeline",
        badge: "CLEAN-ROOM RUST",
        desc: "Launch 4 proven lifecycle email sequences on day one with fail-closed suppression and scanner-click defense, paired with value-first Reddit, HN, and X replies that never risk account bans.",
        bullets: [
          "Ships 4 ready-to-arm blueprints: Welcome, 60s Activation, 21-Day Winback, and Creator Nurture.",
          "Filters sub-2-second security-scanner clicks so automated triggers never fire on fake opens.",
          "Hard-locks Reddit, Hacker News, and Product Hunt to CopyAndOpen so zero posting bots ever run.",
        ],
        code: "LifecycleBlueprint::welcome_v1 [DNC=fail-closed | ScannerFilter=ON]\n  T+0m  Send Welcome + Brand DNA Quickstart (RFC 8058 Unsubscribe)\n  T+48h Branch(Human Click OR /docs visit) -> Engaged | Founder Note\nCommunityLock: Reddit/HN/PH -> CopyAndOpen (0 autopost bots)",
        tags: ["Fail-Closed DNC Registry", "90/10 Value-to-Promo Rule"],
      },
      ugc: {
        title: "Hybrid $0.67 AI-UGC Pre-Tests to Human Creator Scale",
        badge: "0% ESCROW MARKUP",
        desc: "Stop guessing which creator angle converts. Pre-test 3-second hooks synthetically at ~$0.67/clip, hand the winners to consistent B2B creators, verify FTC #ad compliance automatically, and pay out at 0% platform markup.",
        bullets: [
          "Screens creators for steady median views rather than one-hit viral spikes.",
          "Bundles tracked shortlinks, Stripe promo codes, and mandatory FTC disclosure into every brief.",
          "Reconciles every dollar in a balanced double-entry escrow ledger with $0 marketplace take-rate.",
        ],
        code: "DealStatus::try_transition(Published -> Paid):\n  [x] 48h live post verified   [x] Above-the-fold FTC #ad present\n  [x] Tax & payout check OK    [x] Double-entry sum == 0 ($0 markup)",
        tags: ["Consistency >= 60% Screen", "Single Consolidated Invoice"],
      },
    };
    const stageEl = document.getElementById("pillar-stage");
    document.querySelectorAll(".pillar-tab").forEach(tab => {
      tab.addEventListener("click", () => {
        document.querySelectorAll(".pillar-tab").forEach(t => {
          t.classList.remove("active");
          t.setAttribute("aria-selected", "false");
        });
        tab.classList.add("active");
        tab.setAttribute("aria-selected", "true");
        const p = PILLARS[tab.dataset.pillar];
        stageEl.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:10px;">
            <h3 style="font-size:25px;">${esc(p.title)}</h3>
            <span class="badge badge-ship">${esc(p.badge)}</span>
          </div>
          <p style="color:var(--ink-secondary);margin:0;">${esc(p.desc)}</p>
          <ul class="pillar-bullets">${p.bullets.map(b => `<li>${esc(b)}</li>`).join("")}</ul>
          <pre class="code-diff">${esc(p.code)}</pre>
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
            <div style="display:flex;flex-wrap:wrap;gap:8px;">
              ${p.tags.map(t => `<span class="badge badge-neutral">${esc(t)}</span>`).join("")}
            </div>
            <a href="#hero-url" class="btn btn-ghost btn-sm" id="pillar-try-link">Test this on your URL &uarr;</a>
          </div>`;
        document.getElementById("pillar-try-link")?.addEventListener("click", () => {
          setTimeout(() => urlInput?.focus(), 250);
        });
      });
    });

    // Before / After Benchmark View Toggle
    document.querySelectorAll("[data-bench-view]").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-bench-view]").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        const v = btn.dataset.benchView;
        const before = document.getElementById("bench-before");
        const after = document.getElementById("bench-after");
        const split = document.getElementById("benchmark-split");
        before.classList.toggle("hidden", v === "day30");
        after.classList.toggle("hidden", v === "day1");
        split.style.gridTemplateColumns = v === "compare" ? "" : "1fr";
      });
    });

    // Interactive Thermal Receipt Mode Toggle
    const RECEIPT_MODES = {
      growth: {
        subtotal: "$2.8800",
        rows: [
          ["SSRF-Safe Site Crawl (Keyless)", "$0.0000"],
          ["14-Bot AEO + JSON-LD Audit (Keyless)", "$0.0000"],
          ["Brand DNA & 48 Skills (BYOK)", "$0.0000"],
          ["20-Prompt Live AEO Probe (Pooled)", "$0.2000"],
          ["4x AI-UGC Pre-Test Hooks (Pooled)", "$2.6800"],
          ["Human Creator Escrow Fee (0% Markup)", "$0.0000"],
        ],
      },
      keyless: {
        subtotal: "$0.0000",
        rows: [
          ["SSRF-Safe Site Crawl (Keyless)", "$0.0000"],
          ["14-Bot AEO + /llms.txt Generator", "$0.0000"],
          ["Technical SEO & HTML Diff Audit", "$0.0000"],
          ["Anti-Thin pSEO 5-Gram Verification", "$0.0000"],
          ["48 Compiled Marketing Skills (Local)", "$0.0000"],
          ["4 Lifecycle Blueprints & DNC Vault", "$0.0000"],
        ],
      },
    };
    document.querySelectorAll("[data-receipt-mode]").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-receipt-mode]").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        const m = RECEIPT_MODES[btn.dataset.receiptMode];
        document.getElementById("landing-receipt-lines").innerHTML = m.rows
          .map(([k, v]) => `<div class="receipt-row"><span>${esc(k)}</span><span>${esc(v)}</span></div>`)
          .join("");
        document.getElementById("landing-receipt-subtotal").textContent = m.subtotal;
      });
    });

    // Trust Ladder interactive JSON + simulated Kill Switch preview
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
        autopilot_halted: false,
      },
      l3: {
        default_level: "full_autopilot",
        earned_promotion_bar: ">=15 consecutive approvals, <10% edits, 0 vetoes",
        require_auditor_verdict: "SHIP",
        min_brand_voice_score: 85,
        daily_spend_cap_usd: 15.0,
        always_escalate: ["crisis_reply", "unverified_claim", "reddit_hn_post", "cpa_spike_25pct"],
        autopilot_halted: false,
      },
    };
    let activeLadder = "l1";
    let simHalted = false;
    function renderLadderPolicy() {
      const obj = Object.assign({}, POLICIES[activeLadder], {
        autopilot_halted: simHalted,
        circuit_breaker: simHalted ? "OPEN (all grace buffers returned to pending_review)" : "CLOSED",
      });
      document.getElementById("ladder-policy-json").textContent = JSON.stringify(obj, null, 2);
      const ksBtn = document.getElementById("sim-kill-btn");
      if (ksBtn) {
        ksBtn.textContent = simHalted ? "HALTED (0 WRITES) \u00b7 Reset" : "KILL SWITCH ARMED \u00b7 Test";
        ksBtn.style.background = simHalted ? "rgba(201,48,34,0.28)" : "rgba(61,220,151,0.16)";
        ksBtn.style.color = simHalted ? "#FF8B82" : "#3DDC97";
      }
    }
    document.querySelectorAll(".ladder-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".ladder-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        activeLadder = btn.dataset.ladder;
        renderLadderPolicy();
      });
    });
    document.getElementById("sim-kill-btn")?.addEventListener("click", () => {
      simHalted = !simHalted;
      renderLadderPolicy();
      showToast(simHalted ? "Simulated Kill Switch: all autonomous execution frozen." : "Kill Switch preview reset.");
    });

    // Creator channel filter (all 5 channels populated!)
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

    // Interactive Creator Brief Modal
    const BRIEF_DATA = {
      maya: {
        name: "Maya Lin (@maya.builds)",
        sub: "LinkedIn 84k \u00b7 Visual Carousel + Teardown \u00b7 $450 flat \u00b7 $0 platform markup",
        angle: "Before/After AI Search Audit Walkthrough",
        hooks: [
          "We dropped our URL into an automated AEO audit and found 3 lines in robots.txt hiding us from ChatGPT.",
          "Most B2B teams spend $4k/mo on SEO tools and still miss the single /llms.txt file coding agents read first.",
        ],
        escrow: "$450 Brand Wallet \u2192 $450 Deal Escrow \u2192 $450 Creator Payout ($0.00 platform fee)",
      },
      devon: {
        name: "Devon Brooks (@devonships)",
        sub: "YouTube 112k \u00b7 60s Mid-Roll Integration \u00b7 $850 flat \u00b7 $0 platform markup",
        angle: "Live 30-Second Rust Crawl + Diff Merge Demo",
        hooks: [
          "I tested a Rust marketing autopilot on a live repo and let it open a single schema PR with zero fluff.",
          "Here is how we replaced 5 SaaS growth subscriptions with one self-hosted binary and a kill switch.",
        ],
        escrow: "$850 Brand Wallet \u2192 $850 Deal Escrow \u2192 $850 Creator Payout ($0.00 platform fee)",
      },
      claire: {
        name: "Claire Novak (@clairegrowth)",
        sub: "TikTok UGC 31.5k \u00b7 3x 30s Raw Hook Variations \u00b7 $300 + optional $120 90d Spark",
        angle: "Scaling AI-Validated Winning Hooks with Real Human Delivery",
        hooks: [
          "POV: your founder asks why competitors show up in ChatGPT answers and you fix it before lunch.",
          "Stop guessing creator hooks. Pre-test 4 angles for $2.68, then hand the winner to a real creator.",
        ],
        escrow: "$300 Brand Wallet \u2192 $300 Deal Escrow \u2192 $300 Creator Payout ($0.00 platform fee)",
      },
      samir: {
        name: "Samir Rao (ScaleStack Weekly)",
        sub: "Newsletter 46k subs \u00b7 Primary Sponsor Teardown \u00b7 $620 flat \u00b7 $0 platform markup",
        angle: "Micro-USD Cost Receipt & 0%-Markup Economics Breakdown",
        hooks: [
          "Why per-seat GTM stacks quietly eat $17k/mo, and what a 0%-markup thermal cost receipt looks like.",
          "How one Rust Brand DNA vault keeps AEO, SEO, lifecycle email, and creator briefs aligned.",
        ],
        escrow: "$620 Brand Wallet \u2192 $620 Deal Escrow \u2192 $620 Creator Payout ($0.00 platform fee)",
      },
      elena: {
        name: "Elena Park (@elenaships)",
        sub: "X 62k \u00b7 6-Post Technical Breakdown Thread \u00b7 $380 flat \u00b7 $0 platform markup",
        angle: "Architecture Deep-Dive: MCP + SSRF-Safe Crawler + Rational Veto Math",
        hooks: [
          "We audited 14 AI crawlers in 40ms from one Rust binary. Here is the split robots.txt pattern that works.",
          "Never ship an AI marketing agent without a Shift+Esc kill switch and SHA-256 action receipts.",
        ],
        escrow: "$380 Brand Wallet \u2192 $380 Deal Escrow \u2192 $380 Creator Payout ($0.00 platform fee)",
      },
      jordan: {
        name: "Jordan Torres (@jordangtm)",
        sub: "LinkedIn 51k \u00b7 Founder Case Study + Template \u00b7 $400 flat \u00b7 $0 platform markup",
        angle: "Linear-Speed 90-Second Daily Marketing Triage Workflow",
        hooks: [
          "Founders hate marketing dashboards because they turn into homework. This queue clears 15 tasks in 90 seconds.",
          "How we moved from Level 1 Co-Pilot to Level 2 Guarded Autopilot without a single off-brand post.",
        ],
        escrow: "$400 Brand Wallet \u2192 $400 Deal Escrow \u2192 $400 Creator Payout ($0.00 platform fee)",
      },
    };
    const briefModal = document.getElementById("brief-modal");
    function closeBriefModal() { briefModal?.classList.add("hidden"); }
    document.querySelectorAll("[data-inspect-brief]").forEach(btn => {
      btn.addEventListener("click", () => {
        const b = BRIEF_DATA[btn.dataset.inspectBrief];
        if (!b || !briefModal) return;
        document.getElementById("brief-modal-title").textContent = b.name;
        document.getElementById("brief-modal-sub").textContent = b.sub;
        document.getElementById("brief-modal-body").innerHTML = `
          <div style="margin-bottom:12px;"><strong style="font-size:13.5px;">Campaign Angle:</strong> <span style="color:var(--ink-secondary);">${esc(b.angle)}</span></div>
          <div style="margin-bottom:12px;">
            <strong style="font-size:13.5px;">Pre-Tested 3-Second Hook Options (Creator Voice Preserved):</strong>
            ${b.hooks.map((h, i) => `
              <div style="padding:11px 13px;margin-top:8px;border-radius:12px;background:var(--bg-canvas);border:1px solid var(--line);font-size:13.5px;">
                <span class="mono" style="font-size:10.5px;color:var(--ink-muted);">HOOK 0${i + 1}</span>
                <div>"${esc(h)}"</div>
              </div>`).join("")}
          </div>
          <div class="mono" style="padding:10px 12px;border-radius:10px;background:var(--status-ok-bg);color:var(--status-ok);border:1px solid var(--status-ok-border);font-size:12px;margin-bottom:10px;">
            <strong>Escrow Flow:</strong> ${esc(b.escrow)}
          </div>
          <div style="font-size:12px;color:var(--status-warn);">
            <strong>Mandatory Compliance Gate:</strong> Above-the-fold <code>#ad</code> / paid partnership disclosure verified automatically before escrow release.
          </div>`;
        briefModal.classList.remove("hidden");
      });
    });
    document.getElementById("brief-modal-close")?.addEventListener("click", closeBriefModal);
    document.getElementById("brief-modal-dismiss")?.addEventListener("click", closeBriefModal);
    briefModal?.addEventListener("click", (e) => { if (e.target === briefModal) closeBriefModal(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeBriefModal(); });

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

    // Dynamic MCP snippet origin + copy & live test
    const mcpBox = document.getElementById("mcp-preview-box");
    if (mcpBox) {
      mcpBox.textContent = `$ set up marqit - ${window.location.origin}/llms.txt\n# MCP endpoint: POST ${window.location.origin}/mcp\n# Read & draft tools active; publish & spend gated by default.`;
    }
    document.getElementById("copy-agent-cmd")?.addEventListener("click", () => {
      const cmd = `set up marqit - ${window.location.origin}/llms.txt`;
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
      showToast(`Live POST /mcp responded with ${(json.result?.tools || []).length} tools.`);
    });
  }

  // ==================== DASHBOARD COMMAND CENTER ====================
  if (page === "dashboard") {
    let state = {
      workspaces: [],
      workspaceId: null,
      overview: null,
      skills: [],
      activeTab: "queue",
      queueFilter: "all",
      selectedCardId: null,
      selectedSkillCategory: "all",
      lastApprovedCardId: null,
    };

    function filteredCards() {
      const all = state.overview?.action_cards || [];
      if (state.queueFilter === "pending") return all.filter(c => c.state === "pending_review");
      if (state.queueFilter === "approved") return all.filter(c => c.state === "approved_grace_buffer" || c.state === "executed");
      if (state.queueFilter === "snoozed") return all.filter(c => c.state === "snoozed");
      if (state.queueFilter === "rejected") return all.filter(c => c.state === "rejected");
      return all;
    }

    function currentCard() {
      const list = filteredCards();
      return list.find(c => c.id === state.selectedCardId) || list[0] || null;
    }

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

      document.getElementById("dash-wallet-pill").textContent =
        `${o.wallet.available_formatted} \u00b7 0% Markup`;
      const halted = o.policy.autopilot_halted;
      document.getElementById("halted-banner").classList.toggle("hidden", !halted);
      const ksBtn = document.getElementById("kill-switch-btn");
      ksBtn.textContent = halted ? "Resume Autopilot" : "Pause Autopilot";
      ksBtn.className = halted ? "btn btn-ok btn-sm" : "btn btn-danger btn-sm";

      renderQueue();
      renderScoreboard();
      renderBrandDna();
      renderCreators();
      renderLifecycle();
    }

    function renderQueue() {
      const all = state.overview.action_cards || [];
      const counts = {
        all: all.length,
        pending: all.filter(c => c.state === "pending_review").length,
        approved: all.filter(c => c.state === "approved_grace_buffer" || c.state === "executed").length,
        snoozed: all.filter(c => c.state === "snoozed").length,
        rejected: all.filter(c => c.state === "rejected").length,
      };
      document.getElementById("tab-queue-count").textContent = String(counts.pending);

      // Update filter pills with live counts
      const filterLabels = {
        all: `All (${counts.all})`,
        pending: `Pending (${counts.pending})`,
        approved: `Approved (${counts.approved})`,
        snoozed: `Snoozed (${counts.snoozed})`,
        rejected: `Rejected (${counts.rejected})`,
      };
      document.querySelectorAll("[data-qfilter]").forEach(btn => {
        const key = btn.dataset.qfilter;
        btn.textContent = filterLabels[key];
        btn.classList.toggle("active", state.queueFilter === key);
      });

      const triaged = all.length - counts.pending;
      const pct = all.length ? Math.round((triaged / all.length) * 100) : 0;
      document.getElementById("queue-progress-label").textContent = `${triaged} of ${all.length} triaged (${pct}%)`;
      document.getElementById("queue-progress-bar").style.width = `${pct}%`;

      const cards = filteredCards();
      const selected = currentCard();
      state.selectedCardId = selected ? selected.id : null;

      const listEl = document.getElementById("queue-list");
      if (!cards.length) {
        listEl.innerHTML = `<div class="card-box" style="text-align:center;color:var(--ink-muted);font-size:13.5px;">No cards in "${esc(state.queueFilter)}". Switch filters or run a skill from Tab 4.</div>`;
      } else {
        listEl.innerHTML = cards.map(c => {
          const isTriaged = c.state !== "pending_review";
          const isSel = selected && c.id === selected.id;
          return `
            <button type="button" class="queue-item ${isSel ? "selected" : ""} ${isTriaged ? "is-triaged" : ""}" data-card-id="${esc(c.id)}">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:5px;">
                <span class="mono" style="font-size:11px;color:var(--ink-muted);text-transform:uppercase;">${esc(c.channel)}</span>
                <div style="display:flex;gap:5px;align-items:center;">
                  ${stateBadge(c.state)}
                  ${verdictBadge(c.verdict)}
                </div>
              </div>
              <div style="font-weight:700;font-size:14px;color:var(--ink-primary);margin-bottom:3px;">${esc(c.title)}</div>
              <div style="font-size:12.5px;color:var(--ink-secondary);">${esc(c.summary)}</div>
            </button>`;
        }).join("");

        listEl.querySelectorAll("[data-card-id]").forEach(btn => {
          btn.addEventListener("click", () => {
            state.selectedCardId = btn.dataset.cardId;
            renderQueue();
          });
        });
      }

      const detailEl = document.getElementById("queue-detail");
      if (!selected) {
        detailEl.innerHTML = `<div style="padding:28px 12px;text-align:center;color:var(--ink-muted);">All caught up in this view. Click <strong>Run 5-Pillar Mission</strong> or switch filters to review triaged items.</div>`;
        return;
      }

      const words = selected.preview_markdown.trim() ? selected.preview_markdown.trim().split(/\s+/).length : 0;
      const chars = selected.preview_markdown.length;

      detailEl.innerHTML = `
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px;">
          <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
            ${stateBadge(selected.state)}
            <span class="badge badge-neutral">${esc(selected.skill_slug)}</span>
            <span class="badge badge-violet">${esc(selected.dispatch_mode)}</span>
            ${verdictBadge(selected.verdict)}
            <span class="badge badge-emerald">Voice ${selected.brand_voice_score}/100</span>
            <span class="badge badge-emerald">Anti-Slop ${selected.anti_slop_score}/100</span>
          </div>
          <span class="mono" style="font-size:11.5px;color:var(--ink-muted);">SHA256: ${esc(selected.artifact_sha256.slice(0, 12))}</span>
        </div>
        <h2 style="font-size:24px;margin-bottom:6px;">${esc(selected.title)}</h2>
        <p style="color:var(--ink-secondary);margin:0 0 14px;">${esc(selected.summary)}</p>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;flex-wrap:wrap;">
          <label for="card-editor" class="mono" style="font-size:11px;color:var(--ink-muted);">EDITABLE DELIVERABLE PREVIEW (Re-runs Rust Anti-Slop &amp; Voice gates on Save Edit)</label>
          <span id="editor-stats" class="mono" style="font-size:11px;color:var(--ink-muted);">${words} words &middot; ${chars} chars</span>
        </div>
        <textarea id="card-editor" class="textarea-box">${esc(selected.preview_markdown)}</textarea>
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-top:14px;">
          <div style="display:flex;flex-wrap:wrap;gap:8px;">
            <button type="button" class="btn btn-dark" id="btn-approve">Approve &amp; Stage (1)</button>
            <button type="button" class="btn btn-ghost" id="btn-edit-approve">Save Edit &amp; Approve</button>
            <button type="button" class="btn btn-ghost" id="btn-snooze">Snooze 48h (H)</button>
            <button type="button" class="btn btn-ghost" id="btn-reject" style="color:var(--status-err);">Reject (2)</button>
            ${selected.state === "approved_grace_buffer" ? `<button type="button" class="btn btn-ghost" id="btn-undo">Undo Grace Buffer (Z)</button>` : ""}
          </div>
          <button type="button" class="btn btn-ghost btn-sm" id="btn-copy-deliverable">Copy Deliverable</button>
        </div>
        ${selected.receipt_hash ? `<div class="mono" style="margin-top:12px;padding:9px 12px;border-radius:10px;background:var(--status-ok-bg);border:1px solid var(--status-ok-border);font-size:11.5px;color:var(--status-ok);">SHA-256 Receipt Chained: ${esc(selected.receipt_hash)}</div>` : ""}
      `;

      const ed = document.getElementById("card-editor");
      ed?.addEventListener("input", () => {
        const w = ed.value.trim() ? ed.value.trim().split(/\s+/).length : 0;
        document.getElementById("editor-stats").textContent = `${w} words \u00b7 ${ed.value.length} chars`;
      });
      document.getElementById("btn-approve")?.addEventListener("click", () => triageCurrent("approve"));
      document.getElementById("btn-edit-approve")?.addEventListener("click", () => triageCurrent("edit_approve", ed.value));
      document.getElementById("btn-snooze")?.addEventListener("click", () => triageCurrent("snooze"));
      document.getElementById("btn-reject")?.addEventListener("click", () => triageCurrent("reject"));
      document.getElementById("btn-undo")?.addEventListener("click", () => triageCurrent("undo"));
      document.getElementById("btn-copy-deliverable")?.addEventListener("click", () => {
        navigator.clipboard?.writeText(ed.value);
        showToast("Copied deliverable markdown to clipboard.");
      });
    }

    async function triageCurrent(action, editedMarkdown) {
      const card = currentCard();
      if (!card) return;
      const listBefore = filteredCards();
      const idxBefore = listBefore.findIndex(c => c.id === card.id);
      const nextCandidate = listBefore[idxBefore + 1] || listBefore[idxBefore - 1] || null;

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
      if (action !== "undo" && state.queueFilter === "pending" && nextCandidate) {
        state.selectedCardId = nextCandidate.id;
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
      const aeoScore = sc?.aeo_technical_score != null ? sc.aeo_technical_score : null;
      const seoScore = sc?.seo_score ?? 0;
      const gtmScore = sc?.gtm_score ?? 0;
      const overlap = Number(audit?.pseo?.max_category_ngram_overlap_pct ?? 0);
      const interval = sc ? `[${sc.aeo_interval[0]}..${sc.aeo_interval[1]}]` : "[--]";

      kpiEl.innerHTML = `
        <div class="kpi-card">
          <div class="cell-kicker"><span>AEO Technical</span><span class="badge badge-amber">Partial Tech Only</span></div>
          <div class="kpi-val">${aeoScore != null ? aeoScore : "BLOCK"}</div>
          <div class="meter-track" style="height:6px;margin-bottom:8px;"><div class="meter-fill ${aeoScore != null && aeoScore >= 70 ? "emerald" : "coral"}" style="width:${aeoScore ?? 0}%;"></div></div>
          <div class="mono" style="font-size:11.5px;color:var(--ink-muted);">Composite ${interval} &middot; L3 NOT_SCORED</div>
        </div>
        <div class="kpi-card">
          <div class="cell-kicker"><span>Technical SEO</span><span class="badge badge-ship">Measured</span></div>
          <div class="kpi-val">${sc?.seo_score ?? "--"}</div>
          <div class="meter-track" style="height:6px;margin-bottom:8px;"><div class="meter-fill ${seoScore >= 70 ? "emerald" : "coral"}" style="width:${seoScore}%;"></div></div>
          <div class="mono" style="font-size:11.5px;color:var(--ink-muted);">${audit?.seo?.findings?.length ?? 0} findings &middot; ${audit?.seo?.pages_crawled ?? 0} page(s)</div>
        </div>
        <div class="kpi-card">
          <div class="cell-kicker"><span>GTM Readiness</span><span class="badge badge-ship">Measured</span></div>
          <div class="kpi-val">${sc?.gtm_score ?? "--"}</div>
          <div class="meter-track" style="height:6px;margin-bottom:8px;"><div class="meter-fill emerald" style="width:${gtmScore}%;"></div></div>
          <div class="mono" style="font-size:11.5px;color:var(--ink-muted);">Revenue Outcomes: Unbound (Connect GA4/Stripe)</div>
        </div>
        <div class="kpi-card">
          <div class="cell-kicker"><span>pSEO Batch Gate</span><span class="badge badge-emerald">Anti-Thin</span></div>
          <div class="kpi-val">${audit?.pseo?.indexable_pages ?? 0}/${audit?.pseo?.total_pages ?? 0}</div>
          <div class="meter-track" style="height:6px;margin-bottom:8px;"><div class="meter-fill ${overlap <= 30 ? "emerald" : "alert"}" style="width:${Math.min(100, Math.round(overlap * 2))}%;"></div></div>
          <div class="mono" style="font-size:11.5px;color:var(--ink-muted);">Max 5-gram overlap: ${overlap.toFixed(1)}% (&le;30%)</div>
        </div>
      `;

      const bots = audit?.aeo?.bot_matrix || [];
      const searchBots = bots.filter(b => b.class !== "training_opt_out");
      const trainBots = bots.filter(b => b.class === "training_opt_out");
      const renderBotRows = (arr) => `<div class="bot-grid-2">${arr.map(b => `
        <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 10px;border-radius:10px;border:1px solid var(--line);font-family:var(--font-mono);font-size:11.5px;">
          <span>${esc(b.bot_name)}</span>
          <span class="badge ${b.allowed ? "badge-ship" : (b.class === "training_opt_out" ? "badge-neutral" : "badge-block")}">${b.allowed ? "ALLOW" : "BLOCK"}</span>
        </div>`).join("")}</div>`;

      document.getElementById("bot-matrix-grid").innerHTML = `
        <div class="mono" style="font-size:11px;color:var(--ink-primary);font-weight:600;margin-bottom:6px;">SEARCH &amp; LIVE RETRIEVAL BOTS (${searchBots.length})</div>
        ${renderBotRows(searchBots)}
        <div class="mono" style="font-size:11px;color:var(--ink-muted);font-weight:600;margin:14px 0 6px;">OPTIONAL MODEL TRAINING CRAWLERS (${trainBots.length})</div>
        ${renderBotRows(trainBots)}
      `;

      const tr = state.overview.thermal_receipt;
      document.getElementById("receipt-total-badge").textContent = `${tr.total_formatted} (0% Markup)`;
      document.getElementById("dash-receipt-lines").innerHTML = (tr.lines || []).map(l => `
        <div class="receipt-row"><span>${esc(l.label)}</span><span>$${(l.cost_micro_usd / 1_000_000).toFixed(4)}</span></div>
      `).join("") || `<div style="color:var(--ink-muted);">No metered runs yet.</div>`;

      const recs = state.overview.receipts || [];
      document.getElementById("receipt-chain-badge").textContent = recs.length ? `Chain Valid \u00b7 ${recs.length}` : "Tamper-Evident";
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
            ${(dna.verified_claims || []).map(c => `<li>${esc(c.statement)}</li>`).join("") || "<li>No numeric claims added yet. Copy engine will never fabricate stats.</li>"}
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

    function formatLicenseBadge(attr) {
      const s = String(attr || "");
      if (s.includes("Apache-2.0")) return "Apache-2.0";
      if (s.includes("MIT")) return "MIT";
      return "Clean-Room";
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
      const countLbl = document.getElementById("skills-count-label");
      if (countLbl) countLbl.textContent = `${filtered.length} / ${state.skills.length}`;

      const grid = document.getElementById("skills-grid");
      if (!filtered.length) {
        grid.innerHTML = `
          <div class="card-box" style="grid-column:1/-1;text-align:center;padding:34px;">
            <p style="margin:0 0 12px;color:var(--ink-secondary);">No compiled skills matched "<strong>${esc(q)}</strong>".</p>
            <button type="button" id="reset-skill-filters" class="btn btn-dark btn-sm">Reset Filters</button>
          </div>`;
        document.getElementById("reset-skill-filters")?.addEventListener("click", () => {
          document.getElementById("skill-search").value = "";
          state.selectedSkillCategory = "all";
          renderSkills();
        });
        return;
      }

      grid.innerHTML = filtered.map(s => `
        <div class="card-box" style="display:flex;flex-direction:column;justify-content:space-between;padding:16px;">
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px;">
              <span class="badge badge-emerald">Keyless</span>
              <span class="badge badge-neutral">${esc(formatLicenseBadge(s.source_attribution))}</span>
            </div>
            <strong style="font-size:15px;">${esc(s.name)}</strong>
            <div class="mono" style="font-size:11px;color:var(--ink-muted);margin:2px 0 6px;">${esc(s.slug)}</div>
            <p style="font-size:12.5px;color:var(--ink-secondary);margin:0 0 10px;">${esc(s.routing_desc)}</p>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;padding-top:10px;border-top:1px solid var(--line);">
            <span class="mono" style="font-size:10.5px;color:var(--ink-muted);">${esc(s.category.replace(/_/g, " "))}</span>
            <button type="button" class="btn btn-dark btn-sm" data-run-skill="${esc(s.slug)}">Run &rarr; Queue</button>
          </div>
        </div>
      `).join("");

      grid.querySelectorAll("[data-run-skill]").forEach(btn => {
        btn.addEventListener("click", async () => {
          const slug = btn.dataset.runSkill;
          btn.disabled = true;
          const res = await fetch(`/api/v1/workspaces/${state.workspaceId}/skills/${slug}/run`, { method: "POST" });
          const data = await res.json();
          if (!res.ok) {
            btn.disabled = false;
            showToast(data.error || "Skill blocked");
            return;
          }
          btn.textContent = "Staged \u2713";
          btn.className = "btn btn-ok btn-sm";
          showToast(`Skill "${slug}" staged in Autopilot Queue.`);
          await loadOverview(state.workspaceId);
          setTimeout(() => {
            btn.disabled = false;
            btn.innerHTML = "Run &rarr; Queue";
            btn.className = "btn btn-dark btn-sm";
          }, 1800);
        });
      });
    }

    function renderCreators() {
      const o = state.overview;
      const audit = o.latest_audit;
      const escSum = o.escrow_summary;
      document.getElementById("escrow-balance-badge").textContent =
        `Locked Escrow: $${(escSum.deal_escrow_cents / 100).toFixed(0)} \u00b7 Markup: $0`;

      document.getElementById("dash-escrow-strip").innerHTML = `
        <div class="escrow-cell">
          <div class="mono" style="font-size:10.5px;color:var(--ink-muted);">BRAND WALLET</div>
          <strong style="font-size:24px;font-weight:500;letter-spacing:-0.03em;">$${(escSum.brand_wallet_cents / 100).toFixed(0)}</strong>
        </div>
        <div class="escrow-cell">
          <div class="mono" style="font-size:10.5px;color:var(--ink-muted);">DEAL ESCROW (LOCKED)</div>
          <strong style="font-size:24px;font-weight:500;letter-spacing:-0.03em;">$${(escSum.deal_escrow_cents / 100).toFixed(0)}</strong>
        </div>
        <div class="escrow-cell">
          <div class="mono" style="font-size:10.5px;color:var(--ink-muted);">CREATOR PAYABLE</div>
          <strong style="font-size:24px;font-weight:500;letter-spacing:-0.03em;">$${(escSum.creator_payable_cents / 100).toFixed(0)}</strong>
        </div>
        <div class="escrow-cell" style="background:var(--status-ok-bg);border-color:var(--status-ok-border);">
          <div class="mono" style="font-size:10.5px;color:var(--status-ok);">PLATFORM ESCROW MARKUP</div>
          <strong style="font-size:24px;font-weight:500;letter-spacing:-0.03em;color:var(--status-ok);">$0 (0%)</strong>
        </div>
      `;

      const creators = audit?.matched_creators || [];
      document.getElementById("dash-creators-list").innerHTML = creators.map(c => `
        <div style="border:1px solid var(--line);border-radius:14px;padding:14px;background:var(--bg-canvas);display:flex;flex-direction:column;justify-content:space-between;">
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
              <strong>${esc(c.display_name)}</strong>
              <span class="badge badge-ship">${c.icp_fit_score}% fit</span>
            </div>
            <div class="mono" style="font-size:11.5px;color:var(--ink-muted);margin:3px 0 6px;">${esc(c.handle)} &middot; ${esc(c.channel)} &middot; Consistency ${(c.steadiness_bps / 100).toFixed(0)}%</div>
            <div style="font-size:12.5px;color:var(--ink-secondary);margin-bottom:10px;">${esc(c.deliverable_format)}</div>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
            <strong class="mono">$${(c.base_price_cents / 100).toFixed(0)}</strong>
            <button type="button" class="btn btn-dark btn-sm" data-book-creator="${esc(c.handle)}" data-book-name="${esc(c.display_name)}" data-book-ch="${esc(c.channel)}" data-book-cents="${c.base_price_cents}">Book to 0% Escrow</button>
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
        <div style="display:flex;justify-content:space-between;align-items:center;padding:9px 0;border-bottom:1px solid var(--line);font-size:13px;gap:8px;flex-wrap:wrap;">
          <div><strong>${esc(d.creator_name)}</strong> <span class="mono" style="color:var(--ink-muted);">(${esc(d.creator_handle)} &middot; code ${esc(d.promo_code)})</span></div>
          <div style="display:flex;gap:8px;align-items:center;">
            <span class="badge badge-emerald">${esc(d.status)}</span>
            <strong class="mono">$${(d.agreed_total_cents / 100).toFixed(0)}</strong>
          </div>
        </div>
      `).join("") || `<div style="font-size:13px;color:var(--ink-muted);">No active creator bookings yet. Click "Book to 0% Escrow" above to test the balanced ledger.</div>`;

      const brief = audit?.ugc_brief;
      if (brief) {
        document.getElementById("dash-ugc-brief").innerHTML = `
          <div style="font-size:13.5px;margin-bottom:10px;">${esc(brief.core_why)}</div>
          <div class="mono" style="font-size:11.5px;padding:8px 10px;border-radius:8px;background:var(--bg-subtle);margin-bottom:12px;">
            Shortlink: /r/${esc(brief.short_code)} &middot; Promo: ${esc(brief.promo_code)}
          </div>
          <strong style="font-size:13px;">3-Second Hooks ($0.67/clip AI Pre-Test):</strong>
          ${(brief.hook_variants_3s || []).map(h => `
            <div style="padding:11px 13px;margin:8px 0;border-radius:12px;border:1px solid var(--line);background:var(--bg-canvas);font-size:13px;">
              <div class="mono" style="font-size:11px;color:var(--ink-muted);">${esc(h.angle)}</div>
              <div>"${esc(h.opening_3s)}"</div>
            </div>
          `).join("")}
          <div style="font-size:12px;color:var(--status-warn);margin-top:10px;"><strong>FTC Gate:</strong> ${esc(brief.ftc_disclosure_required)}</div>
        `;
      }
    }

    function renderLifecycle() {
      const bps = state.overview.blueprints || [];
      document.getElementById("dash-blueprints-list").innerHTML = bps.map(bp => `
        <div style="padding:12px 0;border-bottom:1px solid var(--line);">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <div>
              <strong>${esc(bp.name)}</strong>
              <div style="font-size:12px;color:var(--ink-muted);">${esc(bp.trigger_summary)}</div>
            </div>
            <div style="display:flex;gap:8px;align-items:center;">
              <span class="badge ${bp.status === "armed" ? "badge-ship" : "badge-neutral"}">${esc(bp.status)}</span>
              <button type="button" class="btn btn-sm ${bp.status === "armed" ? "btn-ghost" : "btn-dark"}" data-bp-slug="${esc(bp.slug)}" data-bp-next="${bp.status === "armed" ? "paused" : "armed"}">${bp.status === "armed" ? "Pause" : "Arm Flow"}</button>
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
          showToast(`Blueprint ${btn.dataset.bpSlug} \u2192 ${btn.dataset.bpNext}`);
          await loadOverview(state.workspaceId);
        });
      });

      const p = state.overview.policy;
      document.getElementById("policy-controls").innerHTML = `
        <div class="mono" style="font-size:12px;line-height:1.85;">
          Default Level: <strong>${esc(p.default_level)}</strong> &middot;
          Daily Cap: <strong>$${(p.daily_spend_cap_micro_usd / 1_000_000).toFixed(2)}</strong> &middot;
          Max Budget Shift: <strong>${p.max_budget_shift_pct}%</strong> (hard max 20%) &middot;
          Undo Buffer: <strong>${p.grace_buffer_secs}s</strong>
        </div>
      `;
    }

    // Queue filter buttons
    document.querySelectorAll("[data-qfilter]").forEach(btn => {
      btn.addEventListener("click", () => {
        state.queueFilter = btn.dataset.qfilter;
        renderQueue();
      });
    });

    // Tabs
    document.querySelectorAll(".dash-tab").forEach(tab => {
      tab.addEventListener("click", () => {
        document.querySelectorAll(".dash-tab").forEach(t => {
          t.classList.remove("active");
          t.setAttribute("aria-selected", "false");
        });
        document.querySelectorAll(".dash-panel").forEach(p => p.classList.add("hidden"));
        tab.classList.add("active");
        tab.setAttribute("aria-selected", "true");
        state.activeTab = tab.dataset.tab;
        document.getElementById(`panel-${tab.dataset.tab}`).classList.remove("hidden");
      });
    });

    // Workspace switch & live scan
    document.getElementById("workspace-select")?.addEventListener("change", e => {
      state.workspaceId = e.target.value;
      state.selectedCardId = null;
      loadOverview(state.workspaceId);
    });
    document.getElementById("dash-scan-form")?.addEventListener("submit", async e => {
      e.preventDefault();
      const input = document.getElementById("dash-scan-input");
      const scanBtn = document.getElementById("dash-scan-btn");
      const raw = input.value.trim();
      if (!raw) return;
      scanBtn.disabled = true;
      scanBtn.textContent = "Scanning...";
      showToast(`Crawling ${raw} in Rust...`);
      try {
        const res = await fetch("/api/audit/instant", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: raw }),
        });
        const data = await res.json();
        if (!res.ok) { showToast(data.error || "Scan failed"); return; }
        input.value = "";
        state.selectedCardId = null;
        await loadWorkspaces(data.workspace_id);
        showToast(`Loaded live workspace for ${data.domain}.`);
      } finally {
        scanBtn.disabled = false;
        scanBtn.textContent = "Scan";
      }
    });

    // Kill Switch, Batch Approve, Flagship Mission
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

    // Voice Linter presets + run
    const LINT_PRESETS = {
      slop: {
        channel: "seo",
        text: "In today's fast-paced digital landscape, let's delve into how to supercharge your game-changing workflow. It's not just software. No stress, no friction, no limits.",
      },
      clean: {
        channel: "seo",
        text: "Drop your domain URL to audit 14 AI search crawlers, generate a valid /llms.txt manifest, and review concrete HTML patches in one keyboard-first queue.",
      },
      long_email: {
        channel: "cold_email",
        text: "Hi there, I noticed your engineering site currently blocks OAI-SearchBot in robots.txt and does not expose a structured llms.txt file for coding agents. We built a compact Rust tool that crawls public docs, generates exact schema diffs, checks creator consistency, runs lifecycle flows, and produces itemized micro-USD receipts with zero markup so growth engineers can ship faster without juggling five overlapping SaaS subscriptions across marketing, SEO, analytics, and creator payouts every quarter. Would you like me to send over the 3-line patch?",
      },
    };
    async function runVoiceLint() {
      const text = document.getElementById("voice-sandbox-input").value;
      const channel = document.getElementById("voice-sandbox-channel").value;
      const res = await fetch(`/api/v1/workspaces/${state.workspaceId}/lint`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, channel }),
      });
      const data = await res.json();
      document.getElementById("voice-sandbox-result").innerHTML = `
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px;">
          ${verdictBadge(data.verdict)}
          <span class="badge badge-neutral">Voice: ${data.voice_score}/100</span>
          <span class="badge badge-neutral">Anti-Slop: ${data.anti_slop_score}/100</span>
        </div>
        <div class="split-2" style="gap:10px;margin-bottom:10px;">
          <div>
            <div class="mono" style="font-size:10.5px;color:var(--ink-muted);margin-bottom:4px;">BRAND VOICE</div>
            <div class="meter-track" style="height:6px;"><div class="meter-fill ${data.voice_score >= 85 ? "emerald" : "coral"}" style="width:${data.voice_score}%;"></div></div>
          </div>
          <div>
            <div class="mono" style="font-size:10.5px;color:var(--ink-muted);margin-bottom:4px;">ANTI-SLOP</div>
            <div class="meter-track" style="height:6px;"><div class="meter-fill ${data.anti_slop_score >= 85 ? "emerald" : "alert"}" style="width:${data.anti_slop_score}%;"></div></div>
          </div>
        </div>
        <ul style="margin:0;padding-left:18px;font-size:12.5px;color:var(--status-err);">
          ${(data.issues || []).concat(data.hard_vetoes || []).map(i => `<li>${esc(i)}</li>`).join("") || "<li style='color:var(--status-ok);'>Clean copy — zero AI tells or banned terms detected!</li>"}
        </ul>`;
    }
    document.getElementById("voice-sandbox-btn")?.addEventListener("click", runVoiceLint);
    document.querySelectorAll("[data-lint-preset]").forEach(btn => {
      btn.addEventListener("click", () => {
        const p = LINT_PRESETS[btn.dataset.lintPreset];
        if (!p) return;
        document.getElementById("voice-sandbox-input").value = p.text;
        document.getElementById("voice-sandbox-channel").value = p.channel;
        runVoiceLint();
      });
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

    async function callDashMcp(method) {
      const res = await fetch("/mcp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 42, method, params: {} }),
      });
      const data = await res.json();
      document.getElementById("dash-mcp-output").textContent = JSON.stringify(data, null, 2);
    }
    document.getElementById("dash-test-mcp")?.addEventListener("click", () => callDashMcp("tools/list"));
    document.getElementById("dash-test-mcp-init")?.addEventListener("click", () => callDashMcp("initialize"));

    // Hotkey modal
    const hkModal = document.getElementById("hotkey-modal");
    document.getElementById("hotkey-help-btn")?.addEventListener("click", () => hkModal?.classList.remove("hidden"));
    document.getElementById("hotkey-modal-close")?.addEventListener("click", () => hkModal?.classList.add("hidden"));
    hkModal?.addEventListener("click", e => { if (e.target === hkModal) hkModal.classList.add("hidden"); });

    // Linear-speed keyboard triage shortcuts (strictly scoped to Queue tab except Shift+Esc & ?)
    document.addEventListener("keydown", e => {
      if (e.key === "Escape" && !e.shiftKey) { hkModal?.classList.add("hidden"); return; }
      if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) return;
      if (e.key === "Escape" && e.shiftKey) { e.preventDefault(); toggleKillSwitch(true); return; }
      if (e.key === "?") { e.preventDefault(); hkModal?.classList.toggle("hidden"); return; }
      if (state.activeTab !== "queue") return;

      const cards = filteredCards();
      const idx = cards.findIndex(c => c.id === state.selectedCardId);
      if (e.key === "A" && e.shiftKey) { e.preventDefault(); document.getElementById("batch-approve-btn")?.click(); return; }
      if (e.key === "j" || e.key === "J") {
        const next = cards[Math.min(cards.length - 1, Math.max(0, idx) + 1)];
        if (next) {
          state.selectedCardId = next.id;
          renderQueue();
          document.querySelector(`[data-card-id="${next.id}"]`)?.scrollIntoView({ block: "nearest" });
        }
      }
      if (e.key === "k" || e.key === "K") {
        const prev = cards[Math.max(0, idx - 1)];
        if (prev) {
          state.selectedCardId = prev.id;
          renderQueue();
          document.querySelector(`[data-card-id="${prev.id}"]`)?.scrollIntoView({ block: "nearest" });
        }
      }
      if (e.key === "1") triageCurrent("approve");
      if (e.key === "2") triageCurrent("reject");
      if (e.key === "h" || e.key === "H") triageCurrent("snooze");
      if ((e.key === "z" || e.key === "Z") && state.lastApprovedCardId) undoCard(state.lastApprovedCardId);
    });

    loadWorkspaces();
    loadSkills();
  }
})();
