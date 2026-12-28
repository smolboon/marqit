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

  function downloadTextFile(filename, content) {
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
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
    if (s === "executed" || s === "published") return `<span class="badge badge-ship">SHIPPED</span>`;
    if (s === "approved_grace_buffer") return `<span class="badge badge-amber">UNDO BUFFER</span>`;
    if (s === "snoozed") return `<span class="badge badge-neutral">SNOOZED</span>`;
    if (s === "rejected") return `<span class="badge badge-block">REJECTED</span>`;
    return `<span class="badge badge-neutral">PENDING</span>`;
  }

  // Highlight flagged clichés in plain text for visual Anti-Slop redlines
  function highlightSlop(text, matches) {
    let html = esc(text);
    const seen = new Set();
    for (const m of (matches || [])) {
      const p = String(m.phrase || "").trim();
      if (!p || seen.has(p.toLowerCase())) continue;
      seen.add(p.toLowerCase());
      const re = new RegExp(esc(p).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
      html = html.replace(re, match => `<mark class="slop-mark" title="${esc(m.reason || "Flagged phrase")}">${match}</mark>`);
    }
    return html;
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
    let lastAuditBundle = null;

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
          const cy = portrait ? H * 0.68 : H * 0.56;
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
              v *= sm(0.05, 0.14, cx);
              const ex = cx / (portrait ? 0.46 : 0.24);
              const ey = (((j + 0.5) * rowStep) / H - (portrait ? 0.36 : 0.42)) / 0.12;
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

    // Mobile drawers, scroll reveal, scroll-spy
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

    const rvNodes = document.querySelectorAll(".rv");
    if ("IntersectionObserver" in window && rvNodes.length) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) { entry.target.classList.add("in"); io.unobserve(entry.target); }
        });
      }, { threshold: 0.08 });
      rvNodes.forEach(n => io.observe(n));
    } else {
      rvNodes.forEach(n => n.classList.add("in"));
    }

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

    // URL Bar + Inline Hero Form + Instant Multi-Page Audit
    const form = document.getElementById("instant-audit-form");
    const urlInput = document.getElementById("hero-url-input");
    const inlineForm = document.getElementById("hero-inline-form");
    const inlineInput = document.getElementById("hero-inline-input");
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

    document.querySelectorAll("[data-focus-hero]").forEach(el => {
      el.addEventListener("click", () => { setTimeout(() => urlInput?.focus(), 250); });
    });

    function setScanStep(activeIdx) {
      const bar = document.getElementById("scan-progress");
      if (!bar) return;
      if (activeIdx === 0) { bar.classList.add("hidden"); return; }
      bar.classList.remove("hidden");
      bar.querySelectorAll(".scan-step").forEach(s => {
        const idx = Number(s.dataset.step);
        s.classList.toggle("done", idx < activeIdx);
        s.classList.toggle("running", idx === activeIdx);
      });
    }

    async function runAudit(rawUrl, scrollToStage = false) {
      errEl.classList.add("hidden");
      if (urlInput) { urlInput.value = rawUrl; updateDomainGlyph(rawUrl); }
      if (inlineInput) inlineInput.value = rawUrl;
      if (scrollToStage) {
        document.getElementById("instant-audit-stage")?.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      submitBtn.disabled = true;
      submitBtn.textContent = "Scanning site...";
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
        lastAuditBundle = data;
        renderInstantAudit(data);
        personalizeBenchmarkAndPage(data);
        showToast(`Audited ${data.domain} (${data.seo.pages_crawled} page(s)) in ${data.elapsed_ms}ms — ${data.seeded_cards_count} actions ready.`);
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
        `${d.live_fetched ? "Live Crawl" : "Baseline Mode"} \u00b7 ${d.seo.pages_crawled} page(s) \u00b7 ${d.seo.ttfb_ms || d.elapsed_ms}ms`;
      document.getElementById("stage-cost-pill").textContent = `Cost: ${d.thermal_receipt.total_formatted} (0% Markup)`;
      document.getElementById("stage-claim-link").href = d.claim_url;

      document.getElementById("card-model-badge").textContent = d.brand_dna.category;
      document.getElementById("card-brand-name").textContent = d.brand_dna.brand_name;
      document.getElementById("card-one-liner").textContent = d.brand_dna.one_liner;

      const stack = (d.brand_dna.detected_stack || []).slice(0, 3);
      const dns = d.dns || {};
      const dnsBadge = `<span class="badge ${dns.spf_present && dns.dmarc_present ? "badge-ship" : "badge-amber"}">SPF ${dns.spf_present ? "\u2713" : "\u2717"} \u00b7 DMARC ${dns.dmarc_present ? "\u2713" : "\u2717"}</span>`;
      document.getElementById("card-stack-pills").innerHTML =
        stack.map(s => `<span class="badge badge-neutral">${esc(s)}</span>`).join("") + dnsBadge;

      document.getElementById("card-aeo-verdict").outerHTML =
        `<span id="card-aeo-verdict" class="badge ${d.aeo.verdict === "SHIP" ? "badge-ship" : d.aeo.verdict === "BLOCK" ? "badge-block" : "badge-fix"}">${esc(d.aeo.verdict)} \u00b7 TECHNICAL</span>`;
      document.getElementById("card-aeo-score").textContent =
        d.aeo.technical_score != null ? String(d.aeo.technical_score) : "BLOCK";
      document.getElementById("card-aeo-note").textContent =
        `Technical /100 \u00b7 Live AI Citations: Connect BYOK key in Workspace`;

      const searchBots = (d.aeo.bot_matrix || []).filter(b => b.class === "search_discovery").slice(0, 3);
      document.getElementById("card-aeo-bots").innerHTML =
        searchBots.map(b => `<span class="badge ${b.allowed ? "badge-ship" : "badge-block"}">${esc(b.bot_name)} ${b.allowed ? "\u2713" : "\u2717"}</span>`).join("")
        + `<span class="badge ${d.aeo.llms_txt_present ? "badge-ship" : "badge-amber"}">${d.aeo.llms_txt_present ? "/llms.txt Live" : "/llms.txt Missing"}</span>`;

      document.getElementById("card-seo-score").textContent = `SEO ${d.seo.seo_score} / GTM ${d.seo.gtm_score}`;
      const topFind = (d.seo.findings || [])[0];
      document.getElementById("card-seo-summary").textContent =
        topFind ? `Top finding: ${topFind.title} (${d.seo.findings.length} total)` : "Zero critical on-page SEO issues detected.";
      const patchText = (d.seo.patches && d.seo.patches[0])
        ? d.seo.patches[0].after_snippet
        : d.aeo.generated_robots_patch.split("\n").slice(0, 5).join("\n");
      document.getElementById("card-seo-diff").textContent = patchText;

      const hook = (d.ugc_brief.hook_variants_3s || [])[0];
      document.getElementById("card-ugc-hook").textContent = hook ? `"${hook.opening_3s}"` : "";
      document.getElementById("card-ugc-meta").textContent =
        `Promo: ${d.ugc_brief.promo_code} \u00b7 Shortlink: /r/${d.ugc_brief.short_code} \u00b7 FTC #ad Gate Armed`;

      // Update Live AI Agent X-Ray Lens
      const xray = d.agent_xray;
      if (xray) {
        const gradeEl = document.getElementById("xray-grade-letter");
        const scoreEl = document.getElementById("xray-grade-score");
        const cmsEl = document.getElementById("xray-cms-badge");
        const sigCountEl = document.getElementById("xray-signal-count");
        const sigGridEl = document.getElementById("xray-signals-grid");
        const risksEl = document.getElementById("xray-risks-list");
        const ratioEl = document.getElementById("xray-signal-ratio");
        const rawEl = document.getElementById("xray-raw-facts");
        const badgeImg = document.getElementById("xray-badge-preview");

        if (gradeEl) gradeEl.textContent = xray.letter_grade || "B";
        if (scoreEl) scoreEl.textContent = `${xray.agentic_readiness_score}/100`;
        if (cmsEl) cmsEl.textContent = `Detected: ${xray.detected_cms || "HTML"}`;
        if (sigCountEl) {
          sigCountEl.textContent = `${xray.passed_signals} / ${xray.total_signals} Visible`;
          sigCountEl.className = `badge ${xray.passed_signals >= 5 ? "badge-ship" : xray.passed_signals >= 3 ? "badge-emerald" : "badge-amber"}`;
        }
        if (sigGridEl) {
          sigGridEl.innerHTML = (xray.buying_signals || []).map(s => `
            <div class="xray-signal ${s.ok ? "ok" : "miss"}">
              <span>${s.ok ? "\u2713" : "\u00d7"}</span>
              <div><strong>${esc(s.label)}</strong><div class="mono" style="font-size:10.5px;color:var(--ink-muted);">${esc(s.detail)}</div></div>
            </div>`).join("");
        }
        if (risksEl) {
          const risks = xray.hallucination_risks || [];
          risksEl.innerHTML = risks.length
            ? `<strong>Hallucination Risk (${risks.length}):</strong> ${esc(risks[0])}`
            : `<strong style="color:var(--status-ok);">Low Hallucination Risk:</strong> Key buying signals and structured truth are visible to AI agents.`;
        }
        if (ratioEl) {
          ratioEl.textContent = `${xray.visible_words} words \u00b7 ${xray.js_blind_risk ? "JS-Blind Risk" : "SSR Readable"}`;
          ratioEl.className = `badge ${xray.js_blind_risk ? "badge-block" : "badge-neutral"}`;
        }
        if (rawEl) {
          rawEl.textContent = (xray.extracted_facts || []).join("\n");
        }
        if (badgeImg && d.badge_url) {
          badgeImg.src = `/badge/${encodeURIComponent(d.domain)}.svg`;
        }
      }
    }

    // Dynamic Landing Page Personalization: updates Section 3 Benchmark for YOUR domain!
    function personalizeBenchmarkAndPage(d) {
      const aeo = d.aeo.technical_score != null ? d.aeo.technical_score : 28;
      const seo = d.seo.seo_score || 60;
      const gtm = d.seo.gtm_score || 58;
      const targetAeo = Math.min(98, Math.max(92, aeo + 24));
      const targetSeo = Math.min(98, Math.max(93, seo + 18));
      const targetGtm = Math.min(97, Math.max(91, gtm + 20));

      document.getElementById("bench-eyebrow").textContent = `Personalized For ${d.domain} \u00b7 Live Baseline vs. Post-Fix Target`;
      document.getElementById("bench-subtitle").textContent =
        `Left shows ${d.brand_dna.brand_name}'s live measured baseline right now; right projects technical readiness after merging your generated Fix Kit.`;
      document.getElementById("bench-before-title").textContent = `Today \u00b7 ${d.domain} Live Baseline`;
      const bBadge = document.getElementById("bench-before-badge");
      if (bBadge) {
        bBadge.textContent = d.aeo.verdict === "SHIP" ? "GOOD BASELINE" : "FIXES STAGED";
        bBadge.className = `badge ${d.aeo.verdict === "SHIP" ? "badge-ship" : "badge-fix"}`;
      }
      document.getElementById("bench-after-title").textContent = `After Shipping ${d.brand_dna.brand_name} Fix Kit`;

      document.getElementById("bench-d1-aeo").textContent = `${aeo} / 100`;
      document.getElementById("bench-d1-aeo-bar").style.width = `${aeo}%`;
      document.getElementById("bench-d1-seo").textContent = `${seo} / 100`;
      document.getElementById("bench-d1-seo-bar").style.width = `${seo}%`;
      document.getElementById("bench-d1-gtm").textContent = `${gtm} / 100`;
      document.getElementById("bench-d1-gtm-bar").style.width = `${gtm}%`;

      document.getElementById("bench-d30-aeo").textContent = `${targetAeo} / 100`;
      document.getElementById("bench-d30-aeo-bar").style.width = `${targetAeo}%`;
      document.getElementById("bench-d30-seo").textContent = `${targetSeo} / 100`;
      document.getElementById("bench-d30-seo-bar").style.width = `${targetSeo}%`;
      document.getElementById("bench-d30-gtm").textContent = `${targetGtm} / 100`;
      document.getElementById("bench-d30-gtm-bar").style.width = `${targetGtm}%`;

      const gaps = (d.scorecard.top_gaps || []).slice(0, 4);
      document.getElementById("bench-d1-badges").innerHTML = gaps.length
        ? gaps.map(g => `<span class="badge badge-amber">${esc(g.slice(0, 42))}</span>`).join("")
        : `<span class="badge badge-ship">Zero critical blockers</span>`;

      const prompts = (d.aeo.prompts || []).slice(0, 4);
      if (prompts.length) {
        const engines = ["ChatGPT Search", "Perplexity", "Claude Search", "AI Overview"];
        const fixes = ["/llms.txt + robots.txt", "Honest X-vs-Y comparison page", "Schema.org @graph JSON-LD", "Vetted creator teardown"];
        document.getElementById("bench-prompt-rows").innerHTML = prompts.map((p, idx) => `
          <tr>
            <td>"${esc(p.prompt)}"</td>
            <td class="mono">${engines[idx % engines.length]}</td>
            <td><span class="badge badge-neutral">Connect BYOK Key</span></td>
            <td><span class="badge badge-ship">Tracked Weekly</span></td>
            <td class="mono" style="font-size:11.5px;">${fixes[idx % fixes.length]}</td>
          </tr>
        `).join("");
      }
    }

    // Download AEO Fix Kit & Copy Public Share Link
    document.getElementById("stage-download-kit")?.addEventListener("click", async () => {
      if (lastAuditBundle?.workspace_id) {
        const res = await fetch(`/api/v1/workspaces/${lastAuditBundle.workspace_id}/export/aeo-kit`);
        if (res.ok) {
          const kit = await res.json();
          downloadTextFile(`${kit.domain}-marqit-aeo-kit.md`, kit.files["MARQIT_PATCH.md"]);
          showToast(`Downloaded ${kit.domain}-marqit-aeo-kit.md (robots.txt + /llms.txt + JSON-LD).`);
          return;
        }
      }
      const sampleKit = `# Marqit AEO Fix Kit (Sample)\n\nRun an instant scan on your own URL above to generate customized robots.txt, /llms.txt, and JSON-LD patches.\n`;
      downloadTextFile("marqit-aeo-fix-kit.md", sampleKit);
      showToast("Downloaded sample AEO Fix Kit — scan your domain above for custom files.");
    });

    document.getElementById("stage-share-link")?.addEventListener("click", () => {
      const domain = lastAuditBundle?.domain || "marqit.si";
      const shareUrl = `${window.location.origin}/audit/${encodeURIComponent(domain)}`;
      navigator.clipboard?.writeText(shareUrl);
      showToast(`Copied public report URL: ${shareUrl}`);
    });

    // Event bindings for all 3 audit forms + whisper chips + ?audit=<domain> URL trigger
    inlineForm?.addEventListener("submit", (e) => {
      e.preventDefault();
      if (inlineInput.value.trim()) runAudit(inlineInput.value.trim(), true);
    });
    form?.addEventListener("submit", (e) => {
      e.preventDefault();
      if (urlInput.value.trim()) runAudit(urlInput.value.trim(), false);
    });
    document.getElementById("footer-audit-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const val = document.getElementById("footer-url-input").value.trim();
      if (val) runAudit(val, true);
    });
    document.querySelectorAll("[data-try-url]").forEach(btn => {
      btn.addEventListener("click", () => runAudit(btn.dataset.tryUrl, true));
    });

    const initialParams = new URLSearchParams(window.location.search);
    const initialAuditParam = initialParams.get("audit");
    if (initialAuditParam) runAudit(initialAuditParam, true);
    document.getElementById("stage-share-x")?.addEventListener("click", () => {
      const dom = lastAuditBundle?.domain || "marqit.si";
      const aeo = lastAuditBundle?.scorecard?.aeo_technical_score ?? "A+";
      const seo = lastAuditBundle?.scorecard?.seo_score ?? 100;
      const shareUrl = `${window.location.origin}/audit/${encodeURIComponent(dom)}`;
      const text = `Just X-Rayed ${dom} on Marqit — AI Search (AEO): ${aeo}/100, Technical SEO: ${seo}/100. Free AI-Era Readiness check:`;
      window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(shareUrl)}`, "_blank", "noopener");
    });

    // 4-Pillar Flywheel Switcher
    const PILLARS = {
      aeo: {
        title: "Answer Engine Optimization (AEO)",
        badge: "APPROVED BY YOU GATE",
        desc: "Most SaaS sites accidentally block the exact retrieval bots ChatGPT and Perplexity use to build buyer shortlists. Marqit separates search bots from training crawlers, generates your /llms.txt and Schema.org @graph, and runs live BYOK citation probes at $0 fee.",
        bullets: [
          "Audits 14 AI crawler directives so live discovery stays open even if you opt out of training.",
          "Connect OpenAI, Perplexity, Anthropic, or Gemini to see verbatim AI answers vs. competitors.",
          "Never fabricates citation scores when live keys are unbound.",
        ],
        code: "+ User-agent: OAI-SearchBot   # Live Search Discovery: ALLOWED\n+ User-agent: PerplexityBot   # Live Search Discovery: ALLOWED\n- User-agent: GPTBot          # Optional Training Opt-Out\n  Gate Policy: 1 critical blocker caps score at 59 | 2+ block publish",
        tags: ["Downloadable AEO Fix Kit", "Live BYOK Citation Probe"],
      },
      seo: {
        title: "Technical SEO & Honest Comparison Pages",
        badge: "5-GRAM UNIQUENESS GATE",
        desc: "Crawl multiple pages safely to catch broken canonicals, missing schema, and slow TTFB, then draft high-intent Alternatives and X-vs-Y pages gated for real uniqueness before they ever reach your CMS.",
        bullets: [
          "Checks homepage + discovered /pricing, /docs, /about pages alongside sitemap.xml.",
          "Measures true 5-gram overlap across sibling comparison pages to prevent thin-content penalties.",
          "Exports concrete copy-paste HTML patches and unified diffs directly from your queue.",
        ],
        code: "# Honest Comparison Page Gate (computed live on drafts)\n  /alternatives/incumbent   (>=300 words, 5-gram overlap <=30%)\n  /compare/brand-vs-rival   (includes fair 'stay with X if' section)\n  Unsynthesized thin pages  -> AUTOMATICALLY BLOCKED",
        tags: ["Multi-Page Crawl", "Concrete Patch Diffs"],
      },
      ugc: {
        title: "Bring-Your-Own-Creator Ops & 0% Escrow",
        badge: "0% ESCROW MARKUP",
        desc: "Zero marketplace cold-start required. Paste any creator's handle to score view consistency and fair CPM, send a public shareable brief link with 3-second hooks, auto-check FTC #ad disclosure, and release payouts at 0% fee.",
        bullets: [
          "Works immediately with creators you already admire on YouTube, LinkedIn, X, TikTok, or Substack.",
          "Generates a standalone /brief/<token> link with tracked shortlink and promo code—no creator login needed.",
          "Reconciles every dollar in a balanced double-entry escrow ledger at 0% take-rate.",
        ],
        code: "Escrow FSM: Booked -> Brief Sent (/brief/br_8f2a) -> FTC #ad Verified -> Paid\n  [x] Above-the-fold #ad checked   [x] Double-entry sum == $0\n  [x] Platform escrow fee: $0.00 (0%)",
        tags: ["Shareable Creator Briefs", "FTC #ad Release Gate"],
      },
      gtm: {
        title: "Safe Lifecycle Email & Community Distribution",
        badge: "ZERO SPAM / ZERO BOTS",
        desc: "Verify live SPF and DMARC DNS records before arming 4 ready-to-run lifecycle flows, paired with value-first Reddit and HN reply drafts locked strictly to manual Copy & Open so you never risk account bans.",
        bullets: [
          "Checks live SPF and DMARC TXT records automatically during your initial URL audit.",
          "Ships 4 ready flows: Welcome, 60s Activation, 21-Day Winback, and Creator Nurture with fail-closed DNC.",
          "Locks Reddit, Hacker News, and Product Hunt to manual posting with transparent founder disclosure.",
        ],
        code: "DNS Check: SPF=PASS | DMARC=p=quarantine | RFC 8058 One-Click Unsub=ON\nCommunity Policy: Reddit / HN / Product Hunt -> Manual Copy & Open ONLY",
        tags: ["Live DNS SPF/DMARC", "Fail-Closed DNC Vault"],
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
            <h3 style="font-size:23px;">${esc(p.title)}</h3>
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

    // Benchmark view toggle
    document.querySelectorAll("[data-bench-view]").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-bench-view]").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        const v = btn.dataset.benchView;
        document.getElementById("bench-before").classList.toggle("hidden", v === "day30");
        document.getElementById("bench-after").classList.toggle("hidden", v === "day1");
        document.getElementById("benchmark-split").style.gridTemplateColumns = v === "compare" ? "" : "1fr";
      });
    });

    // Thermal receipt toggle
    const RECEIPT_MODES = {
      growth: {
        subtotal: "$2.8800",
        rows: [
          ["Multi-Page Crawl + DNS Check (Keyless)", "$0.0000"],
          ["14-Bot AEO + JSON-LD Audit (Keyless)", "$0.0000"],
          ["Brand DNA & 48 Playbooks (BYOK)", "$0.0000"],
          ["20-Prompt Live AEO Probe (Pooled)", "$0.2000"],
          ["4x AI-UGC Pre-Test Hooks (Pooled)", "$2.6800"],
          ["Human Creator Escrow Fee (0% Markup)", "$0.0000"],
        ],
      },
      keyless: {
        subtotal: "$0.0000",
        rows: [
          ["Multi-Page Crawl + DNS SPF/DMARC", "$0.0000"],
          ["14-Bot AEO + /llms.txt Fix Kit", "$0.0000"],
          ["Technical SEO & HTML Diff Audit", "$0.0000"],
          ["Anti-Slop & Brand Voice Gate Checks", "$0.0000"],
          ["48 Compiled Marketing Playbooks", "$0.0000"],
          ["BYOC Creator Brief & DNC Vault", "$0.0000"],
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

    // Trust Ladder interactive JSON + simulated Kill Switch
    const POLICIES = {
      l1: {
        default_level: "co_pilot",
        require_human_approval_tier2: true,
        grace_buffer_undo_secs: 45,
        max_budget_shift_pct: 20,
        hard_bounce_breaker_pct: 2.0,
        manual_post_only: ["reddit", "hackernews", "producthunt"],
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
        default_level: "policy_bounded_autopilot",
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
        ksBtn.style.background = simHalted ? "rgba(201,48,34,0.28)" : "rgba(125,255,168,0.14)";
        ksBtn.style.color = simHalted ? "#FF8B82" : "#7DFFA8";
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

    // Live Landing BYOC Creator Scorer
    document.getElementById("landing-byoc-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const handle = document.getElementById("landing-byoc-handle").value.trim();
      const channel = document.getElementById("landing-byoc-channel").value;
      const rate = Number(document.getElementById("landing-byoc-rate").value || 0);
      if (!handle) return;
      const res = await fetch("/api/public/score-creator", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          handle_or_url: handle,
          channel,
          rate_usd: rate || undefined,
          domain: lastAuditBundle?.domain || "yourcompany.com",
          category: lastAuditBundle?.brand_dna?.category || "B2B SaaS",
        }),
      });
      const c = await res.json();
      const box = document.getElementById("landing-byoc-result");
      if (!res.ok) { showToast(c.error || "Could not score creator"); return; }
      box.classList.remove("hidden");
      box.innerHTML = `
        <div class="card-box" style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:14px;background:var(--bg-canvas);">
          <div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">
              <strong>${esc(c.display_name)}</strong>
              <span class="mono" style="font-size:12px;color:var(--ink-muted);">${esc(c.handle)} &middot; ${esc(c.channel)}</span>
              <span class="badge badge-ship">${c.icp_fit_score}% fit</span>
              <span class="badge badge-neutral">Consistency ${(c.steadiness_bps / 100).toFixed(0)}%</span>
              <span class="badge badge-neutral">Est. CPM $${c.verified_cpm_usd}</span>
            </div>
            <div style="font-size:13px;color:var(--ink-secondary);">${esc(c.deliverable_format)} &middot; <strong>$${(c.base_price_cents / 100).toFixed(0)}</strong> ($0 platform escrow fee)</div>
          </div>
          <a href="/dashboard?tab=creators" class="btn btn-dark btn-sm">Generate Brief &amp; Book at 0% Fee &rarr;</a>
        </div>`;
    });

    // Creator filters & Brief Inspector modal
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

    const BRIEF_DATA = {
      maya: { name: "Maya Lin (@maya.builds)", sub: "LinkedIn 84k · Visual Carousel + Teardown · $450 flat · $0 fee", angle: "Before/After AI Search Audit Walkthrough", escrow: "$450 Brand Wallet -> $450 Deal Escrow -> $450 Creator Payout ($0.00 fee)" },
      devon: { name: "Devon Brooks (@devonships)", sub: "YouTube 112k · 60s Mid-Roll Integration · $850 flat · $0 fee", angle: "Live 30-Second Audit + Fix Kit Merge Demo", escrow: "$850 Brand Wallet -> $850 Deal Escrow -> $850 Creator Payout ($0.00 fee)" },
      claire: { name: "Claire Novak (@clairegrowth)", sub: "TikTok UGC 31.5k · 3x 30s Hook Variations · $300 + $120 Spark", angle: "Scaling Validated Hooks with Human Delivery", escrow: "$300 Brand Wallet -> $300 Deal Escrow -> $300 Creator Payout ($0.00 fee)" },
      samir: { name: "Samir Rao (ScaleStack Weekly)", sub: "Newsletter 46k subs · Primary Sponsor Teardown · $620 flat · $0 fee", angle: "0%-Markup Growth Economics Breakdown", escrow: "$620 Brand Wallet -> $620 Deal Escrow -> $620 Creator Payout ($0.00 fee)" },
      elena: { name: "Elena Park (@elenaships)", sub: "X 62k · 6-Post Technical Breakdown Thread · $380 flat · $0 fee", angle: "Split AI Crawler Policy & MCP Architecture Thread", escrow: "$380 Brand Wallet -> $380 Deal Escrow -> $380 Creator Payout ($0.00 fee)" },
      jordan: { name: "Jordan Torres (@jordangtm)", sub: "LinkedIn 51k · Founder Case Study + Template · $400 flat · $0 fee", angle: "90-Second Daily Marketing Triage Workflow", escrow: "$400 Brand Wallet -> $400 Deal Escrow -> $400 Creator Payout ($0.00 fee)" },
    };
    const briefModal = document.getElementById("brief-modal");
    function closeBriefModal() { briefModal?.classList.add("hidden"); }
    document.querySelectorAll("[data-inspect-brief]").forEach(btn => {
      btn.addEventListener("click", () => {
        const b = BRIEF_DATA[btn.dataset.inspectBrief];
        if (!b || !briefModal) return;
        const dom = lastAuditBundle?.domain || "yourcompany.com";
        const brand = lastAuditBundle?.brand_dna?.brand_name || "your product";
        const hooks = [
          `We ran ${dom} through an automated AI search audit and found the exact lines hiding ${brand} from ChatGPT.`,
          `Instead of juggling five growth subscriptions, here is how ${brand} ships SEO fixes, creator briefs, and lifecycle flows in one queue.`,
        ];
        document.getElementById("brief-modal-title").textContent = b.name;
        document.getElementById("brief-modal-sub").textContent = b.sub;
        document.getElementById("brief-modal-body").innerHTML = `
          <div style="margin-bottom:12px;"><strong style="font-size:13.5px;">Campaign Angle:</strong> <span style="color:var(--ink-secondary);">${esc(b.angle)}</span></div>
          <div style="margin-bottom:12px;">
            <strong style="font-size:13.5px;">Tailored 3-Second Hook Options (${esc(dom)}):</strong>
            ${hooks.map((h, i) => `
              <div style="padding:11px 13px;margin-top:8px;border-radius:12px;background:var(--bg-canvas);border:1px solid var(--line);font-size:13.5px;">
                <span class="mono" style="font-size:10.5px;color:var(--ink-muted);">HOOK 0${i + 1}</span>
                <div>"${esc(h)}"</div>
              </div>`).join("")}
          </div>
          <div class="mono" style="padding:10px 12px;border-radius:10px;background:var(--status-ok-bg);color:var(--status-ok);border:1px solid var(--status-ok-border);font-size:12px;margin-bottom:10px;">
            <strong>Escrow Flow:</strong> ${esc(b.escrow)}
          </div>
          <div style="font-size:12px;color:var(--status-warn);">
            <strong>Mandatory Compliance Gate:</strong> Above-the-fold <code>#ad</code> / paid partnership disclosure verified before escrow release.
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

    // Multi-client MCP Config Switcher + Live Test
    const origin = window.location.origin;
    const MCP_SNIPPETS = {
      claude_code: `claude mcp add --transport http marqit ${origin}/mcp`,
      cursor: JSON.stringify({ mcpServers: { marqit: { url: `${origin}/mcp`, transport: "http" } } }, null, 2),
      github_ci: `# .github/workflows/marqit-aeo-check.yml\non: [pull_request]\njobs:\n  aeo_gate:\n    runs-on: ubuntu-latest\n    steps:\n      - run: |\n          V=$(curl -sS -X POST ${origin}/api/audit/instant \\\n            -H 'Content-Type: application/json' \\\n            -d '{"url":"https://yourcompany.com"}' | jq -r '.aeo.verdict')\n          [ "$V" != "BLOCK" ]`,
      ai_business: `curl -sS ${origin}/.well-known/ai-business.json | jq .`,
      llms: `Read ${origin}/llms-full.txt and connect to ${origin}/mcp (18 tools across SEO, AEO, GTM, Validator, Connectors, Leaderboard & Agency OS).`,
    };
    let activeMcpClient = "claude_code";
    const mcpBox = document.getElementById("mcp-preview-box");
    function renderMcpSnippet() {
      if (mcpBox) mcpBox.textContent = MCP_SNIPPETS[activeMcpClient];
    }
    renderMcpSnippet();
    document.querySelectorAll("[data-mcp-client]").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-mcp-client]").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        activeMcpClient = btn.dataset.mcpClient;
        renderMcpSnippet();
      });
    });
    document.getElementById("copy-agent-cmd")?.addEventListener("click", () => {
      navigator.clipboard?.writeText(MCP_SNIPPETS[activeMcpClient]);
      showToast("Copied agent snippet to clipboard.");
    });
    document.getElementById("test-mcp-btn")?.addEventListener("click", async () => {
      const res = await fetch("/mcp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }),
      });
      const json = await res.json();
      if (mcpBox) mcpBox.textContent = JSON.stringify(json, null, 2);
      showToast(`Live POST /mcp responded with ${(json.result?.tools || []).length} tools.`);
    });

    // Copy 1-Line Head Snippet & Embeddable Live Verification Badge on Landing Page
    document.getElementById("xray-copy-snippet-btn")?.addEventListener("click", () => {
      const snippet = lastAuditBundle?.agent_xray?.universal_meta_snippet ||
        `<link rel="alternate" type="text/markdown" href="/llms.txt" title="LLM Context" />\n<link rel="alternate" type="application/json" href="/.well-known/ai-business.json" title="AI Business Manifest" />`;
      navigator.clipboard?.writeText(snippet);
      showToast("Copied 1-line Universal AI Head Snippet (Shopify / Webflow / WordPress / Next.js).");
    });
    document.getElementById("xray-copy-badge-btn")?.addEventListener("click", () => {
      const dom = lastAuditBundle?.domain || "marqit.si";
      const html = `<a href="${origin}/audit/${encodeURIComponent(dom)}" target="_blank" rel="noopener"><img src="${origin}/badge/${encodeURIComponent(dom)}.svg" alt="Marqit AI-Ready Verified" height="28" /></a>`;
      navigator.clipboard?.writeText(html);
      showToast(`Copied live embeddable AI-Ready badge HTML for ${dom}!`);
    });

    // Live Head-to-Head "You vs. Competitor" AI Battle
    async function runBattle(yourUrl, compUrl) {
      const btn = document.getElementById("battle-submit-btn");
      const badge = document.getElementById("battle-winner-badge");
      const head = document.getElementById("battle-headline");
      const cols = document.getElementById("battle-columns");
      const moves = document.getElementById("battle-moves");
      if (btn) { btn.disabled = true; btn.textContent = "Crawling Both Live..."; }
      if (badge) { badge.textContent = "Live Dual Crawl..."; badge.className = "badge badge-amber"; }
      try {
        const res = await fetch("/api/public/compare", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ your_url: yourUrl, competitor_url: compUrl }),
        });
        const data = await res.json();
        if (!res.ok) {
          if (badge) { badge.textContent = "Blocked"; badge.className = "badge badge-block"; }
          if (head) head.textContent = data.error || "Could not compare those URLs.";
          return;
        }
        const y = data.yours;
        const c = data.competitor;
        const youWon = data.winner === y.domain;
        const tie = data.winner === "tie";
        if (badge) {
          badge.textContent = tie ? "DEAD HEAT" : youWon ? `${y.brand_name} Leads (+${Math.abs(data.score_delta)})` : `${c.brand_name} Leads (+${Math.abs(data.score_delta)})`;
          badge.className = `badge ${youWon ? "badge-ship" : tie ? "badge-neutral" : "badge-block"}`;
        }
        if (head) {
          head.textContent = tie
            ? `${y.domain} (${y.overall_score}) and ${c.domain} (${c.overall_score}) are tied — ship the 6-file Agent Kit to take #1.`
            : youWon
              ? `${y.domain} leads ${c.domain} (${y.overall_score} vs ${c.overall_score}) in AI-era readiness.`
              : `${c.domain} currently beats ${y.domain} (${c.overall_score} vs ${y.overall_score}) in AI search & agent readability.`;
        }
        const renderSide = (s, isWinner, label) => `
          <div class="battle-side ${isWinner ? "winner" : ""}">
            <div class="cell-kicker">
              <span>${esc(label)} &middot; ${esc(s.domain)}</span>
              <span class="badge ${isWinner ? "badge-ship" : "badge-neutral"}">Grade ${esc(s.letter_grade)} &middot; ${s.overall_score}/100</span>
            </div>
            <strong style="font-size:18px;display:block;margin-bottom:4px;">${esc(s.brand_name)}</strong>
            <div class="mono" style="font-size:11px;color:var(--ink-muted);margin-bottom:12px;">${esc(s.category)} &middot; ${esc(s.detected_cms)} &middot; ${s.ttfb_ms}ms</div>
            <div class="mono" style="font-size:12px;display:grid;gap:6px;">
              <div class="receipt-row"><span>AI Search (AEO)</span><strong>${s.aeo_score}/100</strong></div>
              <div class="receipt-row"><span>AI Agent X-Ray</span><strong>${s.agent_score}/100 (${s.passed_signals}/${s.total_signals} signals)</strong></div>
              <div class="receipt-row"><span>Technical SEO</span><strong>${s.seo_score}/100</strong></div>
              <div class="receipt-row"><span>/llms.txt &amp; Schema</span><strong>${s.llms_txt_present ? "/llms.txt \u2713" : "No /llms.txt"} &middot; ${s.schema_count} JSON-LD</strong></div>
              <div class="receipt-row" style="border-bottom:none;"><span>Email Trust (DNS)</span><strong>SPF ${s.spf_present ? "\u2713" : "\u2717"} &middot; DMARC ${s.dmarc_present ? "\u2713" : "\u2717"}</strong></div>
            </div>
          </div>`;
        if (cols) {
          cols.classList.remove("hidden");
          cols.innerHTML = renderSide(y, youWon, "Your Business") + renderSide(c, !youWon && !tie, "Competitor");
        }
        if (moves) {
          moves.classList.remove("hidden");
          moves.innerHTML = `
            <div class="mono" style="font-size:11px;color:var(--ink-muted);text-transform:uppercase;margin-bottom:8px;">3 Concrete Moves to Beat ${esc(c.brand_name)} in AI Answers This Week</div>
            <ol style="margin:0;padding-left:18px;font-size:13.5px;color:var(--ink-primary);display:grid;gap:6px;">
              ${(data.winning_moves || []).map(m => `<li>${esc(m)}</li>`).join("")}
            </ol>`;
        }
        showToast(`Live AI Battle complete: ${y.domain} (${y.overall_score}) vs ${c.domain} (${c.overall_score}).`);
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = "Run Live AI Battle \u2192"; }
      }
    }

    document.getElementById("battle-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const y = document.getElementById("battle-your-url")?.value.trim();
      const c = document.getElementById("battle-comp-url")?.value.trim();
      if (y && c) runBattle(y, c);
    });
    document.querySelectorAll("[data-battle-pair]").forEach(btn => {
      btn.addEventListener("click", () => {
        const [y, c] = btn.dataset.battlePair.split("|");
        const yIn = document.getElementById("battle-your-url");
        const cIn = document.getElementById("battle-comp-url");
        if (yIn) yIn.value = y;
        if (cIn) cIn.value = c;
        runBattle(y, c);
      });
    });
    const battleParam = new URLSearchParams(window.location.search).get("battle");
    if (battleParam) {
      const cIn = document.getElementById("battle-comp-url");
      const yIn = document.getElementById("battle-your-url");
      if (cIn) cIn.value = battleParam;
      if (yIn && !yIn.value.trim()) yIn.value = "marqit.si";
      runBattle(yIn?.value.trim() || "marqit.si", battleParam);
    }

    // 4-Vertical Universal Business Switcher
    const VERTICALS = {
      saas: {
        kicker: "SAAS & AI SOFTWARE PLAYBOOK",
        schema: "SoftwareApplication + FAQPage",
        title: "Turn ChatGPT, Perplexity & Claude into your #1 inbound sales rep.",
        desc: "B2B buyers now ask AI to build their 3-vendor shortlist before ever visiting Google. Marqit unblocks search bots, publishes your factual /llms-full.txt, builds grounded competitor comparison pages, and guards every PR with a GitHub CI gate.",
        prompt: "\"Compare the top 3 developer email APIs for deliverability, transparent pricing, and 5-minute setup.\"",
        bullets: [
          "Auto-generates 6-file Agentic Kit: robots.txt, /llms.txt, /llms-full.txt, ai-business.json, JSON-LD & GitHub CI Gate.",
          "Live-crawls real competitors to build non-thin X-vs-Y pages and verified feature matrices.",
          "Connects directly to Claude Code, Cursor & Codex via native POST /mcp.",
        ],
        codeLabel: "SAAS AGENTIC MANIFEST",
        code: `{\n  "@type": "SoftwareApplication",\n  "applicationCategory": "BusinessApplication",\n  "agent_discovery": {\n    "llms_full_txt": "/llms-full.txt",\n    "ai_business": "/.well-known/ai-business.json"\n  }\n}`,
        cms: "Works with Next.js, Vercel, Cloudflare & custom apps",
      },
      ecommerce: {
        kicker: "E-COMMERCE & DTC BRAND PLAYBOOK",
        schema: "OnlineStore + Product + FAQPage",
        title: "Get recommended by AI shopping agents—and scale creators at 0% fee.",
        desc: "Shopping agents skip stores with missing pricing metadata, opaque return policies, or zero structured reviews. Marqit emits a 1-line Shopify/WooCommerce AI Head Snippet, factual /llms-full.txt catalog truth, and two-way creator briefs with automatic FTC #ad verification.",
        prompt: "\"What is the most durable washable merino sneaker under $150 with free 30-day returns?\"",
        bullets: [
          "1-line copy-paste Shopify & WooCommerce head snippet — zero engineering sprint required.",
          "Publishes /llms-full.txt with clear pricing, shipping & return cues so AI shopping bots stop hallucinating.",
          "Paste any TikTok/YouTube creator handle, lock scope via zero-login brief link, and pay at 0% Marqit fee.",
        ],
        codeLabel: "E-COMMERCE AI DISCOVERY",
        code: `{\n  "@type": "OnlineStore",\n  "merchant_truth": "/llms-full.txt",\n  "creator_escrow_fee_pct": 0,\n  "ftc_disclosure_gate": "#ad / Paid Partnership required"\n}`,
        cms: "1-line install for Shopify, WooCommerce & Webflow stores",
      },
      local: {
        kicker: "LOCAL & MULTI-LOCATION SERVICE PLAYBOOK",
        schema: "LocalBusiness + FAQPage",
        title: "Become the #1 local business AI recommends and books.",
        desc: "Patients, homeowners, and clients now ask ChatGPT & voice agents who to call, what it costs, and how to book. Marqit structures your services, pricing ranges, booking links, and email deliverability into verifiable AI-readable truth.",
        prompt: "\"Who is the highest-rated Invisalign clinic with transparent pricing and online booking?\"",
        bullets: [
          "Auto-generates LocalBusiness + FAQPage JSON-LD and /.well-known/ai-business.json booking discovery.",
          "Flags hallucination traps when hours, pricing, or booking links are hidden inside PDFs or images.",
          "Includes copy-paste WordPress, Squarespace, Wix, and Webflow steps plus printable Executive Proof PDFs.",
        ],
        codeLabel: "LOCAL SERVICE DISCOVERY",
        code: `{\n  "@type": "LocalBusiness",\n  "priceRange": "$$",\n  "agent_discovery": {\n    "booking_url": "/contact",\n    "verified_facts": "/llms-full.txt"\n  }\n}`,
        cms: "Zero-code install for WordPress, Squarespace, Wix & Webflow",
      },
      agency: {
        kicker: "AGENCY & B2B CONSULTING PLAYBOOK",
        schema: "ProfessionalService + Multi-Client",
        title: "Run 10+ client workspaces with zero-login portals & white-label proof.",
        desc: "Stop wasting 6 hours a week assembling slide decks and chasing client sign-offs over email. Marqit turns every client domain into a private workspace with live competitor battles, one-click client review links, and printable white-label Executive Proof PDFs.",
        prompt: "\"Which B2B growth agencies specialize in AI search visibility with verified ROI reporting?\"",
        bullets: [
          "Mint agency-branded Zero-Login Client Review Portals (/review/<token>) with SHA-256 receipts.",
          "Generate printable White-Label Executive Proof PDFs (/report/<token>) showing longitudinal AEO/SEO lift.",
          "Stream client approvals and weekly score deltas straight to Slack or Zapier webhooks.",
        ],
        codeLabel: "AGENCY CLIENT WORKFLOW",
        code: `{\n  "client_portal": "/review/rev_a8f92c (Zero Login)",\n  "executive_pdf": "/report/rep_41b09e (White-Label)",\n  "webhook_events": ["client_review", "rescan_delta"]\n}`,
        cms: "Multi-client Command Center + Slack/Zapier Webhooks",
      },
    };

    document.querySelectorAll("[data-vertical]").forEach(tab => {
      tab.addEventListener("click", () => {
        document.querySelectorAll("[data-vertical]").forEach(t => {
          t.classList.remove("active");
          t.setAttribute("aria-selected", "false");
        });
        tab.classList.add("active");
        tab.setAttribute("aria-selected", "true");
        const v = VERTICALS[tab.dataset.vertical];
        if (!v) return;
        document.getElementById("vert-kicker").textContent = v.kicker;
        document.getElementById("vert-schema-badge").textContent = v.schema;
        document.getElementById("vert-title").textContent = v.title;
        document.getElementById("vert-desc").textContent = v.desc;
        document.getElementById("vert-prompt").textContent = v.prompt;
        document.getElementById("vert-bullets").innerHTML = v.bullets.map(b => `<li>${esc(b)}</li>`).join("");
        document.getElementById("vert-code-label").textContent = v.codeLabel;
        document.getElementById("vert-code").textContent = v.code;
        document.getElementById("vert-cms-note").textContent = v.cms;
      });
    });

    // Interactive AI-Era ROI & Stack Savings Calculator
    function recalcRoi() {
      const visitors = Number(document.getElementById("roi-visitors")?.value || 25000);
      const acv = Number(document.getElementById("roi-acv")?.value || 250);
      const spend = Number(document.getElementById("roi-spend")?.value || 4500);
      const estRev = Math.round(visitors * 0.15 * 0.006 * acv);
      const estSave = Math.max(0, spend - 199);
      const totalMonthlyImpact = estRev + estSave;
      const paybackDays = totalMonthlyImpact > 0 ? Math.max(0.5, (199 / (totalMonthlyImpact / 30))) : 30;
      const vEl = document.getElementById("roi-val-visitors");
      const aEl = document.getElementById("roi-val-acv");
      const sEl = document.getElementById("roi-val-spend");
      if (vEl) vEl.textContent = visitors.toLocaleString();
      if (aEl) aEl.textContent = `$${acv.toLocaleString()}`;
      if (sEl) sEl.textContent = `$${spend.toLocaleString()}/mo`;
      const outRev = document.getElementById("roi-out-rev");
      const outSave = document.getElementById("roi-out-save");
      const outPay = document.getElementById("roi-out-payback");
      if (outRev) outRev.textContent = `+$${estRev.toLocaleString()}/mo`;
      if (outSave) outSave.textContent = `$${estSave.toLocaleString()}/mo`;
      if (outPay) outPay.textContent = paybackDays < 1.5 ? "< 1 day" : `${Math.round(paybackDays)} days`;
    }
    ["roi-visitors", "roi-acv", "roi-spend"].forEach(id => {
      document.getElementById(id)?.addEventListener("input", recalcRoi);
    });
    recalcRoi();
    document.querySelectorAll("[data-econ-view]").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-econ-view]").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        const mode = btn.dataset.econView;
        document.getElementById("econ-calc-pane")?.classList.toggle("hidden", mode !== "calc");
        document.getElementById("econ-tools-pane")?.classList.toggle("hidden", mode !== "tools");
        document.getElementById("econ-stack-pane")?.classList.toggle("hidden", mode !== "stack");
      });
    });

    // Interactive 10-Tool Subscription Consolidator
    function recalcToolConsolidator() {
      let total = 0;
      document.querySelectorAll("#tool-consolidator-grid .tool-check-pill").forEach(lbl => {
        const cb = lbl.querySelector("input[type='checkbox']");
        const on = Boolean(cb?.checked);
        lbl.classList.toggle("checked", on);
        if (on) total += Number(cb.dataset.toolPrice || 0);
      });
      const saveMonthly = Math.max(0, total - 199);
      const curEl = document.getElementById("tc-current-total");
      const annEl = document.getElementById("tc-annual-save");
      if (curEl) curEl.textContent = `$${total.toLocaleString()}/mo`;
      if (annEl) annEl.textContent = `$${(saveMonthly * 12).toLocaleString()}/yr`;
    }
    document.querySelectorAll("#tool-consolidator-grid input[type='checkbox']").forEach(cb => {
      cb.addEventListener("change", recalcToolConsolidator);
    });
    recalcToolConsolidator();

    // 3-Suite Interactive Platform Matrix (SEO / AEO / GTM)
    const SUITES_DATA = {
      seo: {
        kicker: "FULL-SUITE SEO OPERATING SYSTEM",
        href: "/dashboard?tab=seo",
        cta: "Open SEO Suite Live \u2192",
        cards: [
          ["Deep Multi-Page BFS Crawler", "Crawls internal links + sitemaps to surface broken 4xx/5xx URLs, orphan pages, redirect chains, duplicate titles/H1s, missing image alts, and link equity."],
          ["Core Web Vitals & Speed Telemetry", "Measures TTFB, HTML payload weight, render-blocking scripts, and LCP/INP/CLS diagnostics with concrete performance fix patches."],
          ["Semantic Content & Intent Studio", "Classifies search intent, scores semantic entity coverage against rivals, flags keyword cannibalization, and outputs answer-first outlines."],
          ["Safe pSEO Batch Factory", "Compiles X-vs-Y, Alternatives, Integrations, Local City, and Glossary batches gated by real 5-gram anti-thin collision checks (\u226430%)."],
          ["Vertical Schema.org @graph", "Auto-emits SoftwareApplication, OnlineStore, LocalBusiness, or ProfessionalService JSON-LD paired verbatim with FAQPage markup."],
          ["GitHub CI Regression Gate", "Blocks accidental noindex tags, bot disallow rules, or broken metadata on every pull request automatically."],
        ],
      },
      aeo: {
        kicker: "FULL-SUITE AEO & AGENTIC WEB OPERATING SYSTEM",
        href: "/dashboard?tab=scoreboard",
        cta: "Open AEO Suite Live \u2192",
        cards: [
          ["AI Agent X-Ray & Grade", "Reveals what ChatGPT, Perplexity & agents actually read without JS across 6 buying signals, hallucination traps, and live verification shields."],
          ["Chunk-Level RAG Passage Grader", "Splits live pages into retrieval chunks, flags vague leading pronouns, and drafts drop-in 50-word Answer Capsules."],
          ["Citation Source Reverse-Engineer", "Classifies every URL cited by AI engines (Owned, Competitor, Reddit, YouTube, G2) and stages cross-suite counter-plays in 1 click."],
          ["15-Prompt SoV & Hallucination Firewall", "Tracks full-funnel prompts via BYOK ($0 fee) and flags AI price or status hallucinations against verified Brand DNA."],
          ["6-File Agentic Kit + CMS Guides", "Generates robots.txt, /llms.txt, /llms-full.txt, /.well-known/ai-business.json & JSON-LD with Shopify, Webflow, WordPress & Next.js steps."],
          ["1-Line AI Referral Beacon", "Zero-cookie <1KB script measuring real visits and conversions from chatgpt.com, perplexity.ai, claude.ai & gemini.google.com."],
        ],
      },
      gtm: {
        kicker: "FULL-SUITE GTM, SIGNALS, CREATORS & CRM OPERATING SYSTEM",
        href: "/dashboard?tab=gtm",
        cta: "Open GTM Suite Live \u2192",
        cards: [
          ["Live Buying-Signal Radar", "Enforces 'No Link, No Signal' & 'Qualify Before Enrich' — verifies ATS hiring boards, AEO/DNS gaps & stack before drafting <65w proof openers."],
          ["Full DNS Auth & Deliverability", "Audits live SPF, DMARC policy, 8 DKIM selectors, MX mail provider, BIMI, and safe daily cold inbox caps with exact DNS TXT patches."],
          ["Lightweight Pipeline CRM & Attribution", "Links AI citations, SEO comparison pages, creator teardowns, and signal outbound directly to open pipeline and closed-won revenue."],
          ["BYOC Creator Ops (0% Fee)", "Scores any creator handle, sends interactive zero-login two-way briefs, enforces FTC #ad checks, and settles escrow at 0% Marqit markup."],
          ["Zero-Login Client Portals & PDFs", "Agencies share white-label review links (/review/<token>) with SHA-256 receipts and printable Executive Proof PDFs."],
          ["Scheduled Autopilot + 14 MCP Tools", "Runs automated re-scan digests to Slack/Discord/Zapier webhooks and exposes all 3 suites over Streamable HTTP POST /mcp."],
        ],
      },
    };
    document.querySelectorAll("[data-suite]").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-suite]").forEach(b => {
          b.classList.remove("active");
          b.setAttribute("aria-selected", "false");
        });
        btn.classList.add("active");
        btn.setAttribute("aria-selected", "true");
        const s = SUITES_DATA[btn.dataset.suite];
        if (!s) return;
        const k = document.getElementById("suite-panel-kicker");
        const l = document.getElementById("suite-panel-link");
        const g = document.getElementById("suite-panel-grid");
        if (k) k.textContent = s.kicker;
        if (l) { l.href = s.href; l.textContent = s.cta; }
        if (g) g.innerHTML = s.cards.map(([t, p]) => `<div class="suite-feature-card"><strong>${esc(t)}</strong><p>${esc(p)}</p></div>`).join("");
      });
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
      missionFocus: "all",
      queueViewMode: "preview", // "preview" | "edit"
      selectedCardId: null,
      showRejectLearnFor: null,
      selectedSkillCategory: "all",
      showFullPromptPanel: false,
      lastApprovedCardId: null,
      kitExported: sessionStorage.getItem("marqit_kit_exported") === "1",
      firstWinDismissed: sessionStorage.getItem("marqit_fw_dismissed") === "1",
      byok: {
        provider: sessionStorage.getItem("marqit_byok_provider") || "",
        key: sessionStorage.getItem("marqit_byok_key") || "",
      },
    };

    function byokHeaders() {
      const h = {};
      if (state.byok.provider && state.byok.key) {
        h["X-Marqit-Byok-Provider"] = state.byok.provider;
        h["X-Marqit-Byok-Key"] = state.byok.key;
      }
      return h;
    }

    function updateByokUi() {
      const btn = document.getElementById("byok-btn");
      if (!btn) return;
      if (state.byok.provider && state.byok.key) {
        btn.textContent = `AI Key: ${state.byok.provider.toUpperCase()} \u2713`;
        btn.className = "btn btn-ok btn-sm";
      } else {
        btn.textContent = "AI Key: Keyless";
        btn.className = "btn btn-ghost btn-sm";
      }
    }

    function switchTab(tabName) {
      const valid = ["queue", "seo", "scoreboard", "gtm", "brand", "skills", "creators", "lifecycle"];
      const target = valid.includes(tabName) ? tabName : "queue";
      state.activeTab = target;
      document.querySelectorAll(".dash-tab").forEach(t => {
        const isOn = t.dataset.tab === target;
        t.classList.toggle("active", isOn);
        t.setAttribute("aria-selected", String(isOn));
      });
      document.querySelectorAll(".dash-panel").forEach(p => {
        p.classList.toggle("hidden", p.id !== `panel-${target}`);
      });
    }

    function filteredCards() {
      let all = state.overview?.action_cards || [];
      if (state.missionFocus !== "all") {
        all = all.filter(c => {
          const ch = String(c.channel || "").toLowerCase();
          if (state.missionFocus === "aeo") return ch === "aeo" || ch === "brand";
          if (state.missionFocus === "seo") return ch === "seo" || ch === "cro";
          if (state.missionFocus === "ugc") return ch === "ugc" || ch === "community";
          if (state.missionFocus === "lifecycle") return ch === "lifecycle" || ch === "paid_ads";
          return true;
        });
      }
      if (state.queueFilter === "pending") return all.filter(c => c.state === "pending_review");
      if (state.queueFilter === "approved") return all.filter(c => c.state === "approved_grace_buffer");
      if (state.queueFilter === "executed") return all.filter(c => c.state === "executed" || c.state === "published");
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
      const tabParam = params.get("tab") || window.location.hash.replace(/^#/, "");
      if (tabParam) switchTab(tabParam);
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
      updateByokUi();

      // Instant brand favicon in top bar
      const fav = document.getElementById("ws-favicon");
      const favUrl = o.brand_dna?.visual_tokens?.favicon_url;
      if (fav) {
        if (favUrl && !o.brand_dna.domain.includes("acmecloud")) {
          fav.src = favUrl;
          fav.style.display = "inline-block";
          fav.onerror = () => { fav.style.display = "none"; };
        } else {
          fav.style.display = "none";
        }
      }

      document.getElementById("dash-wallet-pill").textContent = `${o.wallet.available_formatted} \u00b7 0% Markup`;
      const halted = o.policy.autopilot_halted;
      document.getElementById("halted-banner").classList.toggle("hidden", !halted);
      const ksBtn = document.getElementById("kill-switch-btn");
      ksBtn.textContent = halted ? "Resume Autopilot" : "Pause Autopilot";
      ksBtn.className = halted ? "btn btn-ok btn-sm" : "btn btn-danger btn-sm";

      renderFirstWinBar();
      renderQueue();
      renderSeoSuite();
      renderScoreboard();
      renderGtmSuite();
      renderBrandDna();
      renderCreators();
      renderLifecycle();
    }

    function renderFirstWinBar() {
      const bar = document.getElementById("first-win-banner");
      if (!bar || !state.overview) return;
      if (state.firstWinDismissed) { bar.classList.add("hidden"); return; }
      bar.classList.remove("hidden");
      const compDone = (state.overview.brand_dna?.competitor_profiles || []).length > 0;
      const shipDone = (state.overview.action_cards || []).some(c => c.state === "executed" || c.state === "approved_grace_buffer") || (state.overview.review_links || []).length > 0;
      const s1 = document.getElementById("fw-step-kit");
      const s2 = document.getElementById("fw-step-comp");
      const s3 = document.getElementById("fw-step-ship");
      if (s1) { s1.classList.toggle("done", state.kitExported); s1.textContent = `${state.kitExported ? "\u2713 " : "1. "}Export AEO Fix Kit`; }
      if (s2) { s2.classList.toggle("done", compDone); s2.textContent = `${compDone ? "\u2713 " : "2. "}Live-Crawl 1 Competitor`; }
      if (s3) { s3.classList.toggle("done", shipDone); s3.textContent = `${shipDone ? "\u2713 " : "3. "}Approve or Share Review`; }
    }

    // Channel-Native Rich Deliverable Renderer
    function renderRichCardPreview(card) {
      const text = String(card.preview_markdown ?? card.preview_payload?.body ?? "");
      const matches = card.preview_payload?.gate_matches || [];
      const ch = String(card.channel || "").toLowerCase();

      if (card.dispatch_mode === "code_pr_draft" || ch === "aeo" || ch === "seo") {
        const cleaned = text.replace(/^```[a-z0-9_-]*\n?/gim, "").replace(/\n?```\s*$/gim, "").trim();
        const lines = cleaned.split("\n").map(line => {
          if (/^\+(?!\+\+)/.test(line)) return `<span class="diff-add">${esc(line)}</span>`;
          if (/^-(?!--)/.test(line)) return `<span class="diff-del">${esc(line)}</span>`;
          return esc(line);
        }).join("\n");
        return `<pre class="code-diff" style="margin:0;max-height:290px;">${lines}</pre>`;
      }

      if (ch === "lifecycle" || card.skill_slug.includes("email") || card.skill_slug.includes("outbound")) {
        const subjM = text.match(/^Subject:\s*(.+)$/im);
        const subject = subjM ? subjM[1].trim() : card.title;
        const body = text.replace(/^Subject:\s*.+\n?/im, "").trim();
        return `
          <div class="email-mockup">
            <div class="email-mockup-head">
              <div><strong>Subject:</strong> ${esc(subject)}</div>
              <div><strong>From:</strong> founder@${esc(state.overview?.brand_dna?.domain || "company.com")} &middot; <strong>Compliance:</strong> Fail-Closed DNC + One-Click Unsub</div>
            </div>
            <div class="email-mockup-body">${highlightSlop(body, matches)}</div>
          </div>`;
      }

      if (card.dispatch_mode === "copy_and_open" || ch === "community") {
        return `
          <div class="social-mockup">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;gap:8px;">
              <div style="display:flex;align-items:center;gap:8px;">
                <span class="badge badge-amber">Manual Copy &amp; Open Only</span>
                <span class="mono" style="font-size:11px;color:var(--ink-muted);">Zero Auto-Post Bots</span>
              </div>
              <button type="button" class="btn btn-dark btn-xs" id="btn-copy-open-community">Copy &amp; Open Reddit/HN &nearr;</button>
            </div>
            <div style="white-space:pre-wrap;font-size:13.5px;color:var(--ink-primary);">${highlightSlop(text, matches)}</div>
          </div>`;
      }

      return `<div class="rich-preview-box" style="white-space:pre-wrap;">${highlightSlop(text, matches)}</div>`;
    }

    function renderQueue() {
      const all = state.overview.action_cards || [];
      const counts = {
        all: all.length,
        pending: all.filter(c => c.state === "pending_review").length,
        approved: all.filter(c => c.state === "approved_grace_buffer").length,
        executed: all.filter(c => c.state === "executed" || c.state === "published").length,
        snoozed: all.filter(c => c.state === "snoozed").length,
        rejected: all.filter(c => c.state === "rejected").length,
      };
      document.getElementById("tab-queue-count").textContent = String(counts.pending);

      const filterLabels = {
        all: `All (${counts.all})`,
        pending: `Pending (${counts.pending})`,
        approved: `Undo Buffer (${counts.approved})`,
        executed: `Shipped (${counts.executed})`,
        snoozed: `Snoozed (${counts.snoozed})`,
        rejected: `Rejected (${counts.rejected})`,
      };
      document.querySelectorAll("[data-qfilter]").forEach(btn => {
        const key = btn.dataset.qfilter;
        if (filterLabels[key]) btn.textContent = filterLabels[key];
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
        listEl.innerHTML = `<div class="card-box" style="text-align:center;color:var(--ink-muted);font-size:13.5px;">No cards in "${esc(state.queueFilter)}". Switch filters or run a playbook from Tab 4.</div>`;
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
              <div style="font-weight:600;font-size:14px;color:var(--ink-primary);margin-bottom:3px;">${esc(c.title)}</div>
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
        detailEl.innerHTML = `<div style="padding:28px 12px;text-align:center;color:var(--ink-muted);">All caught up in this view. Click <strong>Run 5-Pillar Mission</strong> or switch filters to review items.</div>`;
        return;
      }

      const cardMd = String(selected.preview_markdown ?? selected.preview_payload?.body ?? "");
      const words = cardMd.trim() ? cardMd.trim().split(/\s+/).length : 0;
      const chars = cardMd.length;
      const issues = selected.preview_payload?.gate_issues || [];
      const secsLeft = selected.execute_after
        ? Math.max(0, Math.ceil((new Date(selected.execute_after).getTime() - Date.now()) / 1000))
        : 0;

      detailEl.innerHTML = `
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px;">
          <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
            ${stateBadge(selected.state)}
            <span class="badge badge-neutral">${esc(selected.skill_slug)}</span>
            ${verdictBadge(selected.verdict)}
            <span class="badge badge-emerald">Voice ${selected.brand_voice_score}/100</span>
            <span class="badge ${selected.anti_slop_score >= 85 ? "badge-emerald" : "badge-amber"}">Anti-Slop ${selected.anti_slop_score}/100</span>
          </div>
          <span class="mono" style="font-size:11px;color:var(--ink-muted);">SHA256: ${esc(selected.artifact_sha256.slice(0, 12))}</span>
        </div>

        <h2 style="font-size:23px;margin-bottom:6px;">${esc(selected.title)}</h2>
        <p style="color:var(--ink-secondary);margin:0 0 12px;font-size:14px;">${esc(selected.summary)}</p>

        ${selected.trigger_reason ? `<div class="provenance-bar"><strong>Why this card:</strong> <span>${esc(selected.trigger_reason)}</span></div>` : ""}

        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap;">
          <div class="preview-tabs" role="tablist">
            <button type="button" class="preview-tab ${state.queueViewMode === "preview" ? "active" : ""}" data-qmode="preview">Rich Preview</button>
            <button type="button" class="preview-tab ${state.queueViewMode === "edit" ? "active" : ""}" data-qmode="edit">Edit Markdown</button>
          </div>
          <div style="display:flex;align-items:center;gap:8px;">
            ${issues.length ? `<button type="button" class="btn btn-ghost btn-xs" id="btn-card-deslop">1-Click De-Slop (${issues.length})</button>` : ""}
            <span id="editor-stats" class="mono" style="font-size:11px;color:var(--ink-muted);">${words} words &middot; ${chars} chars</span>
          </div>
        </div>

        <div id="card-rich-view" class="${state.queueViewMode === "preview" ? "" : "hidden"}">${renderRichCardPreview(selected)}</div>
        <textarea id="card-editor" class="textarea-box ${state.queueViewMode === "edit" ? "" : "hidden"}">${esc(cardMd)}</textarea>

        ${selected.state === "approved_grace_buffer" ? `
          <div class="countdown-bar" id="grace-countdown-bar" data-card-id="${esc(selected.id)}" data-execute-after="${esc(selected.execute_after || "")}">
            <span>Undo Grace Buffer: <strong id="grace-secs">${secsLeft}s</strong> before settling (Press <code>Z</code> to Undo)</span>
            <div style="display:flex;gap:6px;">
              <button type="button" class="btn btn-ghost btn-xs" id="btn-undo-bar">Undo (Z)</button>
              <button type="button" class="btn btn-ok btn-xs" id="btn-finalize-now">Ship Now &check;</button>
            </div>
          </div>` : ""}

        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-top:14px;">
          <div style="display:flex;flex-wrap:wrap;gap:8px;">
            <button type="button" class="btn btn-dark" id="btn-approve">Approve &amp; Stage (1)</button>
            <button type="button" class="btn btn-ghost" id="btn-edit-approve">Save Edit &amp; Approve</button>
            <button type="button" class="btn btn-ghost" id="btn-snooze">Snooze 48h (H)</button>
            <button type="button" class="btn btn-ghost" id="btn-reject" style="color:var(--status-err);">Reject &amp; Teach (2)</button>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            ${selected.dispatch_mode !== "copy_and_open" ? `<button type="button" class="btn btn-ok btn-sm" id="btn-ship-connector">${
              (selected.channel === "cold_email" || selected.channel === "lifecycle" || String(selected.skill_slug).includes("email") || String(selected.skill_slug).includes("outbound"))
                ? "Send via Email &rarr;"
                : (selected.dispatch_mode === "code_pr_draft" || selected.channel === "aeo")
                  ? "Ship via GitHub PR &rarr;"
                  : "Push to CMS Draft &rarr;"
            }</button>` : ""}
            <button type="button" class="btn btn-ghost btn-sm" id="btn-download-deliverable">Download</button>
            <button type="button" class="btn btn-ghost btn-sm" id="btn-copy-deliverable">Copy</button>
          </div>
        </div>
        ${state.showRejectLearnFor === selected.id ? `
          <div class="reject-learn-bar" id="reject-learn-popover">
            <strong style="color:var(--status-err);">Teach Brand DNA why:</strong>
            <button type="button" class="chip" data-learn-reject="Avoid generic filler; cite specific product mechanics">Too generic</button>
            <button type="button" class="chip" data-learn-reject="Keep focus tightly aligned to our exact target ICP">Wrong ICP</button>
            <button type="button" class="chip" data-learn-reject="Keep tone shorter, sharper, and zero-hype">Off-tone</button>
            <button type="button" class="chip" data-learn-reject="">Just dismiss</button>
          </div>` : ""}
        ${selected.receipt_hash ? `<div class="mono" style="margin-top:12px;padding:9px 12px;border-radius:10px;background:var(--status-ok-bg);border:1px solid var(--status-ok-border);font-size:11.5px;color:var(--status-ok);">SHA-256 Receipt Chained: ${esc(selected.receipt_hash)}</div>` : ""}
      `;

      detailEl.querySelectorAll("[data-qmode]").forEach(btn => {
        btn.addEventListener("click", () => {
          state.queueViewMode = btn.dataset.qmode;
          renderQueue();
        });
      });

      const ed = document.getElementById("card-editor");
      ed?.addEventListener("input", () => {
        const w = ed.value.trim() ? ed.value.trim().split(/\s+/).length : 0;
        document.getElementById("editor-stats").textContent = `${w} words \u00b7 ${ed.value.length} chars`;
      });
      document.getElementById("btn-approve")?.addEventListener("click", () => triageCurrent("approve"));
      document.getElementById("btn-edit-approve")?.addEventListener("click", () => triageCurrent("edit_approve", ed.value));
      document.getElementById("btn-snooze")?.addEventListener("click", () => triageCurrent("snooze"));
      document.getElementById("btn-reject")?.addEventListener("click", () => {
        state.showRejectLearnFor = state.showRejectLearnFor === selected.id ? null : selected.id;
        renderQueue();
      });
      detailEl.querySelectorAll("[data-learn-reject]").forEach(btn => {
        btn.addEventListener("click", () => {
          const rule = btn.dataset.learnReject;
          state.showRejectLearnFor = null;
          triageCurrent("reject", null, rule || null);
        });
      });
      document.getElementById("btn-undo-bar")?.addEventListener("click", () => triageCurrent("undo"));
      document.getElementById("btn-finalize-now")?.addEventListener("click", () => triageCurrent("finalize"));
      document.getElementById("btn-ship-connector")?.addEventListener("click", () => {
        const raw = ed.value || "";
        const ch = String(selected.channel || "").toLowerCase();
        const slug = String(selected.skill_slug || "").toLowerCase();
        switchTab("lifecycle");
        if (ch === "cold_email" || ch === "lifecycle" || slug.includes("email") || slug.includes("outbound")) {
          const subjM = raw.match(/^Subject:\s*(.+)$/im);
          const subj = subjM ? subjM[1].trim() : selected.title;
          const body = raw.replace(/^Subject:\s*.+\n?/im, "").trim();
          const sIn = document.getElementById("em-subject-input");
          const bIn = document.getElementById("em-body-input");
          if (sIn) sIn.value = subj;
          if (bIn) bIn.value = body;
          showToast("Loaded card into BYOK Email Dispatch — running DNC + RFC 8058 preview...");
          setTimeout(() => document.getElementById("em-dry-btn")?.click(), 120);
        } else if (selected.dispatch_mode === "code_pr_draft" || ch === "aeo") {
          showToast("Loaded Agentic Kit into 1-Click GitHub PR Bot — generating Dry-Run...");
          setTimeout(() => document.getElementById("gh-pr-dry-btn")?.click(), 120);
        } else {
          const tIn = document.getElementById("cms-title-input");
          if (tIn) tIn.value = selected.title;
          state.pendingCmsBody = raw;
          showToast("Loaded draft into CMS Publisher — generating Draft-Only JSON preview...");
          setTimeout(() => document.getElementById("cms-dry-btn")?.click(), 120);
        }
      });
      document.getElementById("btn-copy-deliverable")?.addEventListener("click", () => {
        navigator.clipboard?.writeText(ed.value);
        showToast("Copied deliverable to clipboard.");
      });
      document.getElementById("btn-download-deliverable")?.addEventListener("click", () => {
        downloadTextFile(`${selected.skill_slug}.md`, ed.value);
        showToast(`Downloaded ${selected.skill_slug}.md`);
      });
      document.getElementById("btn-copy-open-community")?.addEventListener("click", () => {
        navigator.clipboard?.writeText(ed.value);
        showToast("Copied reply! Paste manually into Reddit or HN (zero posting bots).");
      });
      document.getElementById("btn-card-deslop")?.addEventListener("click", async () => {
        const res = await fetch(`/api/v1/workspaces/${state.workspaceId}/deslop`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: ed.value, channel: selected.channel }),
        });
        const data = await res.json();
        if (res.ok) {
          ed.value = data.cleaned_text;
          state.queueViewMode = "edit";
          showToast(`Cleaned clichés — Anti-Slop now ${data.gate.anti_slop_score}/100. Click Save Edit & Approve.`);
          renderQueue();
          document.getElementById("card-editor").value = data.cleaned_text;
        }
      });
    }

    // Live 1-second grace-buffer countdown tick & auto-finalize
    setInterval(async () => {
      const bar = document.getElementById("grace-countdown-bar");
      if (!bar || !state.workspaceId) return;
      const exp = bar.dataset.executeAfter;
      const cid = bar.dataset.cardId;
      if (!exp || !cid) return;
      const left = Math.max(0, Math.ceil((new Date(exp).getTime() - Date.now()) / 1000));
      const el = document.getElementById("grace-secs");
      if (el) el.textContent = `${left}s`;
      if (left === 0 && !bar.dataset.finalizing) {
        bar.dataset.finalizing = "1";
        await fetch(`/api/v1/workspaces/${state.workspaceId}/queue/${cid}/decision`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "finalize" }),
        });
        showToast("Grace buffer elapsed — card settled as Shipped.");
        await loadOverview(state.workspaceId);
      }
    }, 1000);

    // Optimistic <16ms Queue Triage + Rejection-to-Brand-DNA Self-Learning
    async function triageCurrent(action, editedMarkdown, learnRule) {
      const card = currentCard();
      if (!card) return;
      const listBefore = filteredCards();
      const idxBefore = listBefore.findIndex(c => c.id === card.id);
      const nextCandidate = listBefore[idxBefore + 1] || listBefore[idxBefore - 1] || null;
      const prevState = card.state;
      const prevExec = card.execute_after;

      // Instant optimistic local transition (<16ms UI feel!)
      if (!state.overview.policy?.autopilot_halted) {
        if (action === "approve" || action === "edit_approve") {
          card.state = "approved_grace_buffer";
          card.execute_after = new Date(Date.now() + (state.overview.policy.grace_buffer_secs || 45) * 1000).toISOString();
          state.lastApprovedCardId = card.id;
        } else if (action === "finalize") {
          card.state = "executed";
          card.execute_after = null;
        } else if (action === "snooze") {
          card.state = "snoozed";
        } else if (action === "reject") {
          card.state = "rejected";
        } else if (action === "undo") {
          card.state = "pending_review";
          card.execute_after = null;
        }
        if (action !== "undo" && action !== "finalize" && state.queueFilter === "pending" && nextCandidate) {
          state.selectedCardId = nextCandidate.id;
        }
        renderQueue();
        renderFirstWinBar();
      }

      const res = await fetch(`/api/v1/workspaces/${state.workspaceId}/queue/${card.id}/decision`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          edited_markdown: editedMarkdown || null,
          reason: learnRule || null,
          learn_rule: learnRule || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        card.state = prevState;
        card.execute_after = prevExec;
        renderQueue();
        showToast(data.error || "Decision blocked");
        return;
      }

      if (action === "approve" || action === "edit_approve") {
        showToast(`Approved "${card.title}" into live ${state.overview.policy.grace_buffer_secs || 45}s undo buffer.`, "Undo (Z)", () => undoCard(card.id));
      } else if (action === "finalize") {
        showToast(`"${card.title}" settled as Shipped.`);
      } else if (action === "reject" && learnRule) {
        showToast(`Rejected & learned rule in Brand DNA: "${learnRule}"`);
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
      const dns = audit?.dns || {};
      const aeoScore = sc?.aeo_technical_score != null ? sc.aeo_technical_score : null;
      const liveCit = audit?.aeo?.live_citation_pct;
      const seoScore = sc?.seo_score ?? 0;
      const gtmScore = sc?.gtm_score ?? 0;
      const pseo = audit?.pseo || { total_pages: 0, indexable_pages: 0, max_category_ngram_overlap_pct: null };

      document.getElementById("scoreboard-kpis").innerHTML = `
        <div class="kpi-card">
          <div class="cell-kicker"><span>AI Search Readiness</span><span class="badge ${liveCit != null ? "badge-ship" : "badge-amber"}">${liveCit != null ? "Live Probed" : "Technical Only"}</span></div>
          <div class="kpi-val">${aeoScore != null ? aeoScore : "BLOCK"}</div>
          <div class="meter-track" style="height:6px;margin-bottom:8px;"><div class="meter-fill ${aeoScore != null && aeoScore >= 70 ? "emerald" : "coral"}" style="width:${aeoScore ?? 0}%;"></div></div>
          <div class="mono" style="font-size:11.5px;color:var(--ink-muted);">${liveCit != null ? `Live Citations: ${liveCit}% (${audit.aeo.overall_score}/100 composite)` : "Connect BYOK key below for live citations"}</div>
        </div>
        <div class="kpi-card">
          <div class="cell-kicker"><span>Technical SEO</span><span class="badge badge-ship">Measured</span></div>
          <div class="kpi-val">${sc?.seo_score ?? "--"}</div>
          <div class="meter-track" style="height:6px;margin-bottom:8px;"><div class="meter-fill ${seoScore >= 70 ? "emerald" : "coral"}" style="width:${seoScore}%;"></div></div>
          <div class="mono" style="font-size:11.5px;color:var(--ink-muted);">${audit?.seo?.pages_crawled ?? 1} page(s) &middot; ${audit?.seo?.ttfb_ms ?? 0}ms TTFB &middot; ${audit?.seo?.findings?.length ?? 0} findings</div>
        </div>
        <div class="kpi-card">
          <div class="cell-kicker"><span>GTM &amp; Email DNS</span><span class="badge ${dns.spf_present && dns.dmarc_present ? "badge-ship" : "badge-amber"}">SPF ${dns.spf_present ? "\u2713" : "\u2717"} &middot; DMARC ${dns.dmarc_present ? "\u2713" : "\u2717"}</span></div>
          <div class="kpi-val">${sc?.gtm_score ?? "--"}</div>
          <div class="meter-track" style="height:6px;margin-bottom:8px;"><div class="meter-fill emerald" style="width:${gtmScore}%;"></div></div>
          <div class="mono" style="font-size:11.5px;color:var(--ink-muted);">Sitemap: ${audit?.aeo?.sitemap_present ? `${audit.aeo.sitemap_url_count} URLs` : "Missing"}</div>
        </div>
        <div class="kpi-card">
          <div class="cell-kicker"><span>pSEO Uniqueness</span><span class="badge ${pseo.total_pages > 0 ? "badge-emerald" : "badge-neutral"}">${pseo.total_pages > 0 ? "Measured" : "Not Run Yet"}</span></div>
          <div class="kpi-val">${pseo.total_pages > 0 ? `${pseo.indexable_pages}/${pseo.total_pages}` : "—"}</div>
          <div class="meter-track" style="height:6px;margin-bottom:8px;"><div class="meter-fill emerald" style="width:${pseo.total_pages > 0 ? Math.min(100, Math.round((pseo.max_category_ngram_overlap_pct || 0) * 2)) : 0}%;"></div></div>
          <div class="mono" style="font-size:11.5px;color:var(--ink-muted);">${pseo.total_pages > 0 ? `5-gram overlap: ${Number(pseo.max_category_ngram_overlap_pct || 0).toFixed(1)}% (\u226430%)` : "Run Comparison Playbook to measure"}</div>
        </div>
      `;

      // Longitudinal Audit History & Sparkline
      const history = (state.overview.audit_history || []).slice().reverse();
      const delta = state.overview.audit_delta;
      const histBadge = document.getElementById("history-delta-badge");
      if (histBadge) {
        if (delta) {
          const sign = (n) => (n > 0 ? `+${n}` : `${n}`);
          histBadge.textContent = `${history.length} Scans \u00b7 AEO ${sign(delta.aeo_delta)} \u00b7 SEO ${sign(delta.seo_delta)}`;
          histBadge.className = `badge ${delta.aeo_delta >= 0 ? "badge-ship" : "badge-amber"}`;
        } else {
          histBadge.textContent = `${Math.max(1, history.length)} Snapshot Recorded`;
          histBadge.className = "badge badge-neutral";
        }
      }
      const histView = document.getElementById("audit-history-view");
      if (histView) {
        const toPts = (key) => {
          if (history.length < 2) {
            const v = history[0]?.[key] ?? (key === "aeo_score" ? (aeoScore ?? 50) : seoScore);
            const y = Math.round(98 - Math.max(0, Math.min(100, v)) * 0.82);
            return `18,${y} 582,${y}`;
          }
          return history.map((h, i) => {
            const x = Math.round(18 + (i / Math.max(1, history.length - 1)) * 564);
            const y = Math.round(98 - Math.max(0, Math.min(100, h[key] ?? 0)) * 0.82);
            return `${x},${y}`;
          }).join(" ");
        };
        const recentRows = history.slice(-4).reverse().map(h => `
          <div class="receipt-row" style="font-family:var(--font-mono);font-size:11.5px;">
            <span>${esc(String(h.timestamp || "").slice(0, 16).replace("T", " "))}</span>
            <span>AEO <strong>${esc(h.aeo_score)}</strong> &middot; SEO <strong>${esc(h.seo_score)}</strong> &middot; /llms.txt ${h.llms_txt_present ? "\u2713" : "\u2717"}</span>
          </div>`).join("");
        histView.innerHTML = `
          <div class="split-55-45" style="gap:16px;align-items:center;">
            <div>
              <svg viewBox="0 0 600 112" class="sparkline-box" aria-label="Score history chart">
                <line x1="18" y1="20" x2="582" y2="20" stroke="rgba(17,17,17,0.06)" stroke-dasharray="3 3"/>
                <line x1="18" y1="58" x2="582" y2="58" stroke="rgba(17,17,17,0.06)" stroke-dasharray="3 3"/>
                <polyline fill="none" stroke="#111111" stroke-opacity="0.35" stroke-width="2.2" stroke-dasharray="4 4" points="${toPts("seo_score")}" />
                <polyline fill="none" stroke="#157A45" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="${toPts("aeo_score")}" />
              </svg>
              <div class="mono" style="font-size:11px;color:var(--ink-muted);margin-top:6px;">
                <span style="color:var(--status-ok);font-weight:600;">&mdash; AEO Technical</span> &nbsp;&middot;&nbsp;
                <span>-- Technical SEO</span> &nbsp;&middot;&nbsp; Click <strong>Re-Scan Now</strong> after deploying fixes to record deltas.
              </div>
            </div>
            <div>${recentRows || `<div style="font-size:12.5px;color:var(--ink-muted);">Initial baseline captured. Re-scan after merging your Fix Kit to verify live lift.</div>`}</div>
          </div>`;
      }

      // 24/7 Autonomous Self-Healing Drift Monitor
      const mon = state.overview.monitor || { enabled: false, last_check: null, history: [] };
      const monBadge = document.getElementById("monitor-status-badge");
      const monToggle = document.getElementById("monitor-toggle-btn");
      const monBody = document.getElementById("monitor-body");
      if (monBadge) {
        const st = mon.last_check?.status;
        monBadge.textContent = mon.enabled
          ? (st === "ALERT" ? "24/7 Active \u00b7 ALERT" : st === "WATCH" ? "24/7 Active \u00b7 WATCH" : "24/7 Active \u00b7 Healthy")
          : (st ? `Manual Check: ${st}` : "Monitor Off");
        monBadge.className = `badge ${st === "ALERT" ? "badge-block" : mon.enabled ? "badge-ship" : "badge-neutral"}`;
      }
      if (monToggle) {
        monToggle.textContent = mon.enabled ? "Pause 24/7 Watch" : "Enable 24/7 Watch";
      }
      if (monBody) {
        if (mon.last_check) {
          const c = mon.last_check;
          monBody.innerHTML = `
            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:8px;">
              <span class="badge ${c.http_status >= 200 && c.http_status < 400 ? "badge-ship" : "badge-block"}">HTTP ${esc(c.http_status || "ERR")}</span>
              <span class="badge ${c.noindex_leak ? "badge-block" : "badge-ship"}">${c.noindex_leak ? "NOINDEX LEAK!" : "Indexable \u2713"}</span>
              <span class="badge ${(c.blocked_search_bots || []).length ? "badge-block" : "badge-ship"}">${(c.blocked_search_bots || []).length ? `${c.blocked_search_bots.length} AI Bot(s) Blocked` : "AI Search Bots Open \u2713"}</span>
              <span class="badge ${c.llms_txt_live ? "badge-ship" : "badge-amber"}">/llms.txt ${c.llms_txt_live ? "Live \u2713" : "Missing"}</span>
              <span class="badge ${c.dmarc_present ? "badge-ship" : "badge-amber"}">DMARC ${c.dmarc_present ? "\u2713" : "\u2717"}</span>
              <span class="mono" style="font-size:11px;color:var(--ink-muted);">Checked ${esc(String(c.checked_at || "").slice(0, 19).replace("T", " "))}</span>
            </div>
            ${(c.regressions || []).length ? `<div style="font-size:12px;color:var(--status-warn);">${c.regressions.map(r => `&bull; <strong>[${esc(r.severity.toUpperCase())}]</strong> ${esc(r.detail)}`).join("<br/>")}</div>` : `<div style="font-size:12px;color:var(--status-ok);">Zero regressions detected across live AI crawlers, noindex directives, /llms.txt, and DMARC.</div>`}`;
        }
      }

      // Live AI Agent X-Ray & 30-Day Autonomous Growth Roadmap
      const xray = audit?.agent_xray;
      const xrayGradeEl = document.getElementById("dash-xray-grade");
      const xrayCmsEl = document.getElementById("dash-xray-cms");
      const xrayBody = document.getElementById("dash-xray-body");
      if (xrayGradeEl) {
        xrayGradeEl.textContent = xray ? `Grade ${xray.letter_grade} \u00b7 ${xray.agentic_readiness_score}/100` : "Re-scan to compute";
      }
      if (xrayCmsEl) {
        xrayCmsEl.textContent = xray ? `${xray.detected_cms} \u00b7 ${state.overview.brand_dna?.category || "Business"}` : "Detecting CMS";
      }
      if (xrayBody) {
        const dom = state.overview.brand_dna?.domain || "marqit.si";
        if (xray) {
          xrayBody.innerHTML = `
            <div class="xray-grid" style="margin-bottom:14px;">
              <div>
                <div class="xray-signals" style="margin-top:0;">
                  ${(xray.buying_signals || []).map(s => `
                    <div class="xray-signal ${s.ok ? "ok" : "miss"}">
                      <span>${s.ok ? "\u2713" : "\u00d7"}</span>
                      <div><strong>${esc(s.label)}</strong><div class="mono" style="font-size:10.5px;color:var(--ink-muted);">${esc(s.detail)}</div></div>
                    </div>`).join("")}
                </div>
                <div style="margin-top:10px;font-size:12px;color:${(xray.hallucination_risks || []).length ? "var(--status-warn)" : "var(--status-ok)"};">
                  ${(xray.hallucination_risks || []).length
                    ? `<strong>Top Hallucination Risk:</strong> ${esc(xray.hallucination_risks[0])}`
                    : `<strong>Zero critical hallucination traps detected.</strong>`}
                </div>
              </div>
              <div>
                <pre class="xray-raw-term" style="margin-top:0;max-height:175px;">${esc((xray.extracted_facts || []).join("\n"))}</pre>
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-top:10px;">
                  <img src="/badge/${encodeURIComponent(dom)}.svg" alt="Marqit AI-Ready Shield" height="24" />
                  <span class="mono" style="font-size:11px;color:var(--ink-muted);">Auto-updates on every Re-Scan</span>
                </div>
              </div>
            </div>
            <div style="border-top:1px solid var(--line);padding-top:12px;">
              <div class="mono" style="font-size:11px;color:var(--ink-muted);text-transform:uppercase;">30-Day Autonomous AI Growth Roadmap</div>
              <div class="roadmap-grid-4">
                <div class="roadmap-week"><span class="badge badge-ship">Week 1</span><strong>Stop AI Invisibility</strong><div style="color:var(--ink-muted);margin-bottom:6px;">Deploy 6-file Agentic Kit (/llms-full.txt, ai-business.json, Schema).</div><button type="button" class="btn btn-ghost btn-xs" data-jump-kit="1">Open Kit &rarr;</button></div>
                <div class="roadmap-week"><span class="badge badge-neutral">Week 2</span><strong>Outrank Top Rivals</strong><div style="color:var(--ink-muted);margin-bottom:6px;">Live-crawl 2 competitors &amp; publish grounded X-vs-Y pages.</div><button type="button" class="btn btn-ghost btn-xs" data-jump-tab="brand">Crawl Rivals &rarr;</button></div>
                <div class="roadmap-week"><span class="badge badge-neutral">Week 3</span><strong>Seed Human Proof</strong><div style="color:var(--ink-muted);margin-bottom:6px;">Send 2 zero-login creator briefs at 0% fee with FTC #ad check.</div><button type="button" class="btn btn-ghost btn-xs" data-jump-tab="creators">Creator Hub &rarr;</button></div>
                <div class="roadmap-week"><span class="badge badge-neutral">Week 4</span><strong>Compound &amp; Prove</strong><div style="color:var(--ink-muted);margin-bottom:6px;">Re-scan deltas, wire Slack alerts &amp; export Executive Proof PDF.</div><button type="button" class="btn btn-ghost btn-xs" data-jump-tab="lifecycle">Wire Webhooks &rarr;</button></div>
              </div>
            </div>`;
          xrayBody.querySelectorAll("[data-jump-tab]").forEach(b => b.addEventListener("click", () => switchTab(b.dataset.jumpTab)));
          xrayBody.querySelector("[data-jump-kit]")?.addEventListener("click", () => openKitModal());
        } else {
          xrayBody.innerHTML = `<div style="font-size:13px;color:var(--ink-muted);">Click <strong>Re-Scan Now</strong> above to generate your live AI Agent X-Ray, hallucination audit, and 30-day roadmap.</div>`;
        }
      }

      // Chunk-Level RAG Passage Grader
      const rag = state.overview.rag_report;
      const ragBadge = document.getElementById("rag-score-badge");
      const ragBody = document.getElementById("rag-grade-body");
      if (rag && ragBody) {
        if (ragBadge) {
          ragBadge.textContent = `Avg ${rag.avg_extractability_score}/100 \u00b7 ${rag.citation_ready_chunks}/${rag.total_chunks} Ready`;
          ragBadge.className = `badge ${rag.avg_extractability_score >= 78 ? "badge-ship" : "badge-amber"}`;
        }
        ragBody.innerHTML = (rag.chunks || []).slice(0, 5).map((c, idx) => `
          <div class="rag-chunk-card">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:5px;">
              <strong style="font-size:13px;">#${c.chunk_index} ${esc(c.heading)}</strong>
              <span class="badge ${c.verdict === "CITATION_READY" ? "badge-ship" : c.verdict === "NEEDS_CAPSULE" ? "badge-amber" : "badge-block"}">${c.extractability_score}/100</span>
            </div>
            <div style="font-size:12px;color:var(--ink-muted);margin-bottom:6px;">${esc(c.excerpt)}</div>
            ${(c.issues || []).length ? `<div style="font-size:11.5px;color:var(--status-warn);margin-bottom:6px;">&bull; ${esc(c.issues[0])}</div>` : ""}
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
              <span class="mono" style="font-size:10.5px;color:var(--ink-muted);">${c.word_count}w &middot; ${c.entity_bound ? "Entity Bound \u2713" : "Missing Brand Name"}</span>
              <button type="button" class="btn btn-ghost btn-xs" data-copy-capsule="${idx}">Copy 50w Answer Capsule</button>
            </div>
          </div>`).join("");
        ragBody.querySelectorAll("[data-copy-capsule]").forEach(b => {
          b.addEventListener("click", () => {
            const ch = rag.chunks[Number(b.dataset.copyCapsule)];
            if (ch) { navigator.clipboard?.writeText(ch.suggested_capsule); showToast("Copied 50-word Answer Capsule to clipboard."); }
          });
        });
      }

      // Citation Source Reverse-Engineer & Hallucination Firewall
      const cit = state.overview.citations_analysis;
      const fw = state.overview.hallucination_firewall;
      const fwBadge = document.getElementById("hallucination-status-badge");
      const citBody = document.getElementById("citations-firewall-body");
      if (fwBadge && fw) {
        fwBadge.textContent = fw.status === "aligned" ? "Firewall Aligned \u2713" : fw.status === "drift_detected" ? `${fw.drift_count} Fact Drift(s)` : "Firewall Armed";
        fwBadge.className = `badge ${fw.status === "drift_detected" ? "badge-block" : fw.status === "aligned" ? "badge-ship" : "badge-neutral"}`;
      }
      if (citBody && cit) {
        const driftHtml = (fw?.drifts || []).length
          ? `<div style="padding:10px 12px;border-radius:10px;background:var(--status-err-bg);border:1px solid var(--status-err-border);margin-bottom:10px;font-size:12px;">
               <strong style="color:var(--status-err);">Hallucination Drift Detected:</strong> ${esc(fw.drifts[0].observed_ai_claim)}<br/>
               <span style="color:var(--ink-secondary);">Fix: ${esc(fw.drifts[0].fix_action)}</span>
             </div>`
          : "";
        citBody.innerHTML = driftHtml + `
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">
            ${Object.entries(cit.by_source_class || {}).map(([k, v]) => `<span class="badge badge-neutral">${esc(k)}: ${v}</span>`).join("")}
          </div>
          ${(cit.sources || []).slice(0, 5).map((s, idx) => `
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--line);font-size:12px;">
              <div style="min-width:0;">
                <span class="badge badge-neutral" style="margin-right:6px;">${esc(s.source_class)}</span>
                <strong style="font-size:12.5px;">${esc(s.action_title)}</strong>
                <div class="mono" style="font-size:10.5px;color:var(--ink-muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(s.url)}</div>
              </div>
              <button type="button" class="btn btn-ghost btn-xs" style="white-space:nowrap;" data-stage-cit="${idx}">Stage Play &rarr;</button>
            </div>`).join("")}`;
        citBody.querySelectorAll("[data-stage-cit]").forEach(btn => {
          btn.addEventListener("click", async () => {
            const src = cit.sources[Number(btn.dataset.stageCit)];
            if (!src) return;
            btn.disabled = true;
            const res = await fetch(`/api/v1/workspaces/${state.workspaceId}/aeo/citations/stage-play`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(src),
            });
            if (res.ok) {
              showToast(`Cross-suite counter-play staged in Queue (${src.source_class})!`);
              await loadOverview(state.workspaceId);
            }
            btn.disabled = false;
          });
        });
      }

      // Live 1-Line AI Referral & Conversion Beacon
      const beacon = state.overview.ai_beacon || { total_ai_visits: 0, total_pageviews: 0, conversions: 0, attributed_usd: 0, by_engine: {}, recent_events: [] };
      const bBadge = document.getElementById("beacon-visits-badge");
      const bBody = document.getElementById("ai-beacon-body");
      if (bBadge) bBadge.textContent = `${beacon.total_ai_visits || 0} AI Referrals \u00b7 $${Number(beacon.attributed_usd || 0).toLocaleString()} Attributed`;
      if (bBody) {
        const snippet = `<script src="${window.location.origin}/beacon.js?w=${state.workspaceId}" async></script>`;
        const enginesHtml = Object.entries(beacon.by_engine || {}).map(([eng, cnt]) => `<span class="badge badge-ship">${esc(eng)}: ${cnt}</span>`).join(" ") || `<span class="badge badge-neutral">Awaiting first AI referral visit</span>`;
        bBody.innerHTML = `
          <div class="split-2" style="gap:14px;align-items:center;">
            <div>
              <div style="margin-bottom:8px;display:flex;gap:6px;flex-wrap:wrap;">${enginesHtml}</div>
              <div class="mono" style="font-size:11.5px;color:var(--ink-muted);">Total Pageviews: ${beacon.total_pageviews || 0} &middot; Conversions: ${beacon.conversions || 0} &middot; Attributed: $${Number(beacon.attributed_usd || 0).toLocaleString()}</div>
            </div>
            <pre class="code-diff" style="margin:0;padding:10px 12px;font-size:11px;">${esc(snippet)}</pre>
          </div>`;
      }

      // Live AI Citation Probe Table (5 Core or Full 15-Prompt Panel)
      const probeBadge = document.getElementById("probe-status-badge");
      const probeResults = audit?.aeo?.live_probe_results || [];
      const fullPrompts = state.overview.full_aeo_prompts || audit?.aeo?.prompts || [];
      const customPs = state.overview.custom_aeo_prompts || [];
      const base5 = audit?.aeo?.prompts || fullPrompts.slice(0, 5);
      const prompts = state.showFullPromptPanel ? fullPrompts : [...customPs, ...base5];
      const toggleBtn = document.getElementById("toggle-prompt-panel-btn");
      if (toggleBtn) toggleBtn.textContent = state.showFullPromptPanel ? "Show Core Prompts" : `Show Full ${fullPrompts.length}-Prompt Panel`;
      if (probeResults.length) {
        probeBadge.textContent = `Live Citations: ${audit.aeo.live_citation_pct}% (${probeResults.filter(r => r.cited).length}/${probeResults.length})`;
        probeBadge.className = "badge badge-ship";
        document.getElementById("live-probe-table").innerHTML = `
          <div style="overflow-x:auto;">
            <table class="prompt-table">
              <thead><tr><th>Buyer Prompt</th><th>Engine</th><th>Status</th><th>Verbatim Answer Excerpt</th></tr></thead>
              <tbody>
                ${probeResults.map(r => `
                  <tr>
                    <td>"${esc(r.prompt)}"</td>
                    <td class="mono" style="font-size:11.5px;">${esc(r.engine)}</td>
                    <td><span class="badge ${r.cited ? "badge-ship" : "badge-block"}">${r.cited ? "Cited \u2713" : "Not Cited"}</span></td>
                    <td style="font-size:12px;color:var(--ink-muted);">${esc(r.excerpt)}...</td>
                  </tr>`).join("")}
              </tbody>
            </table>
          </div>`;
      } else {
        probeBadge.textContent = state.byok.key ? `BYOK ${state.byok.provider.toUpperCase()} Ready` : "Keyless Mode \u00b7 Connect BYOK Key";
        probeBadge.className = `badge ${state.byok.key ? "badge-emerald" : "badge-amber"}`;
        document.getElementById("live-probe-table").innerHTML = `
          <div style="overflow-x:auto;">
            <table class="prompt-table">
              <thead><tr><th>Compiled &amp; Custom Buyer Prompts (${esc(state.overview.brand_dna?.domain || "")})</th><th>Intent</th><th>Live Citation Status</th></tr></thead>
              <tbody>
                ${prompts.map(p => `
                  <tr>
                    <td>${p.custom ? `<span class="badge badge-ship" style="margin-right:6px;">Custom</span>` : ""}"${esc(p.prompt)}"</td>
                    <td class="mono" style="font-size:11.5px;">${esc(p.intent)}</td>
                    <td style="white-space:nowrap;">
                      <span class="badge badge-neutral">Awaiting Live Probe</span>
                      ${p.custom ? `<button type="button" class="btn btn-ghost btn-xs" style="margin-left:4px;" data-del-custom-prompt="${esc(p.id)}" aria-label="Remove custom prompt">&times;</button>` : ""}
                    </td>
                  </tr>`).join("") || `<tr><td colspan="3" style="color:var(--ink-muted);">Scan a domain to compile buyer prompts.</td></tr>`}
              </tbody>
            </table>
          </div>`;
        document.querySelectorAll("[data-del-custom-prompt]").forEach(btn => {
          btn.addEventListener("click", async () => {
            await fetch(`/api/v1/workspaces/${state.workspaceId}/aeo/custom-prompts/${encodeURIComponent(btn.dataset.delCustomPrompt)}`, { method: "DELETE" });
            showToast("Removed custom buyer prompt.");
            await loadOverview(state.workspaceId);
          });
        });
      }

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

    // ==================== FULL-SUITE SEO RENDERER (TAB 2) ====================
    function renderSeoSuite() {
      const o = state.overview;
      if (!o) return;
      const cwvBar = document.getElementById("cwv-live-bar");
      if (cwvBar) {
        const lc = o.live_cwv;
        if (lc && lc.live_google_psi) {
          cwvBar.classList.remove("hidden");
          cwvBar.innerHTML = `
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
              <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
                <span class="badge badge-ship">Live Google PSI (Mobile)</span>
                <span class="badge badge-neutral">Perf ${esc(lc.performance_score)}/100</span>
                <span class="badge badge-neutral">SEO ${esc(lc.seo_score)}/100</span>
                <span class="badge badge-neutral">A11y ${esc(lc.accessibility_score)}/100</span>
              </div>
              <div class="mono" style="font-size:11.5px;color:var(--ink-secondary);">
                LCP <strong>${esc(lc.lcp || "--")}</strong> &middot; FCP <strong>${esc(lc.fcp || "--")}</strong> &middot; CLS <strong>${esc(lc.cls || "--")}</strong> &middot; TBT <strong>${esc(lc.tbt || "--")}</strong> &middot; CrUX: ${esc(lc.crux_overall || "N/A")}
              </div>
            </div>`;
        } else if (lc && lc.note) {
          cwvBar.classList.remove("hidden");
          cwvBar.innerHTML = `<span class="badge badge-amber" style="margin-right:8px;">Google PSI</span><span style="color:var(--ink-secondary);">${esc(lc.note)}</span>`;
        } else {
          cwvBar.classList.add("hidden");
        }
      }
      const dc = o.deep_crawl;
      const badge = document.getElementById("deep-crawl-badge");
      const body = document.getElementById("deep-crawl-body");
      if (dc && body) {
        if (badge) {
          badge.textContent = `Health ${dc.site_health_score}/100 \u00b7 ${dc.pages_crawled} Pages \u00b7 CWV ${dc.cwv?.performance_score ?? "--"}/100`;
          badge.className = `badge ${dc.site_health_score >= 80 ? "badge-ship" : "badge-amber"}`;
        }
        const s = dc.summary || {};
        body.innerHTML = `
          <div class="kpi-grid" style="margin-bottom:14px;">
            <div class="kpi-card"><div class="cell-kicker"><span>Site Health</span><span class="badge ${dc.site_health_score >= 80 ? "badge-ship" : "badge-amber"}">${dc.pages_crawled} URLs</span></div><div class="kpi-val">${dc.site_health_score}</div><div class="mono" style="font-size:11px;color:var(--ink-muted);">Avg TTFB ${dc.avg_ttfb_ms}ms &middot; ${dc.sitemap_urls_found} sitemap URLs</div></div>
            <div class="kpi-card"><div class="cell-kicker"><span>Core Web Vitals</span><span class="badge badge-neutral">Perf ${dc.cwv?.performance_score ?? "--"}</span></div><div class="kpi-val">${dc.cwv?.est_lcp_ms ? `${(dc.cwv.est_lcp_ms / 1000).toFixed(1)}s` : "--"}</div><div class="mono" style="font-size:11px;color:var(--ink-muted);">Est LCP &middot; INP ${dc.cwv?.est_inp_ms ?? "--"}ms &middot; CLS ${dc.cwv?.est_cls ?? "--"}</div></div>
            <div class="kpi-card"><div class="cell-kicker"><span>Crawl Defects</span><span class="badge ${(s.broken_count || 0) === 0 ? "badge-ship" : "badge-block"}">${s.broken_count || 0} Broken</span></div><div class="kpi-val">${(s.orphan_count || 0) + (s.duplicate_titles_count || 0)}</div><div class="mono" style="font-size:11px;color:var(--ink-muted);">${s.orphan_count || 0} orphans &middot; ${s.duplicate_titles_count || 0} dup titles &middot; ${s.thin_count || 0} thin</div></div>
            <div class="kpi-card"><div class="cell-kicker"><span>Media &amp; Canonical</span><span class="badge badge-neutral">On-Page</span></div><div class="kpi-val">${s.missing_alt_images || 0}</div><div class="mono" style="font-size:11px;color:var(--ink-muted);">Missing alt imgs &middot; ${s.missing_canonical_count || 0} no canonical</div></div>
          </div>
          ${(dc.issues || []).length ? `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;">${dc.issues.map(i => `<span class="badge ${i.severity === "critical" ? "badge-block" : i.severity === "high" ? "badge-amber" : "badge-neutral"}" title="${esc(i.detail)}">${esc(i.title)}</span>`).join("")}</div>` : `<div style="margin-bottom:12px;"><span class="badge badge-ship">Zero critical multi-page SEO defects detected</span></div>`}
          <div style="overflow-x:auto;max-height:260px;overflow-y:auto;border:1px solid var(--line);border-radius:12px;">
            <table class="crawl-table">
              <thead><tr><th>URL Path</th><th>Status</th><th>Words</th><th>Inlinks</th><th>Schema</th><th>Title</th></tr></thead>
              <tbody>
                ${(dc.pages || []).map(p => `
                  <tr>
                    <td class="mono">${esc(p.path)}</td>
                    <td><span class="badge ${p.status >= 200 && p.status < 400 ? "badge-ship" : "badge-block"}">${p.status || "ERR"}</span></td>
                    <td class="mono">${p.words}w</td>
                    <td class="mono">${p.inlinks}</td>
                    <td class="mono">${p.schema_count}</td>
                    <td style="font-size:11.5px;color:var(--ink-secondary);">${esc((p.title || "(missing)").slice(0, 56))}</td>
                  </tr>`).join("")}
              </tbody>
            </table>
          </div>`;
      }

      // Render latest pSEO Batch if present
      const latestBatch = (o.pseo_batches || [])[0];
      const pbBadge = document.getElementById("pseo-batch-badge");
      const pbRes = document.getElementById("pseo-batch-result");
      if (latestBatch && pbRes) {
        if (pbBadge) {
          pbBadge.textContent = `${latestBatch.indexable_pages}/${latestBatch.total_pages} Indexable \u00b7 ${latestBatch.max_category_ngram_overlap_pct}% 5-gram`;
          pbBadge.className = "badge badge-ship";
        }
        pbRes.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap;">
            <strong style="font-size:13px;">Compiled ${latestBatch.total_pages} ${esc(latestBatch.playbook)} pages</strong>
            <button type="button" id="download-pseo-batch-btn" class="btn btn-ghost btn-xs">Download All Markdown &darr;</button>
          </div>
          ${(latestBatch.pages || []).map(p => `
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:7px 0;border-bottom:1px solid var(--line);font-size:12px;">
              <div><code style="font-size:11px;">${esc(p.slug)}</code><div style="color:var(--ink-muted);font-size:11.5px;">${esc(p.title)}</div></div>
              <span class="badge ${p.indexable ? "badge-ship" : "badge-block"}">${p.word_count}w &middot; ${p.max_five_gram_overlap_pct}%</span>
            </div>`).join("")}`;
        document.getElementById("download-pseo-batch-btn")?.addEventListener("click", () => {
          const allMd = latestBatch.pages.map(p => `<!-- PATH: ${p.slug} -->\n${p.markdown}`).join("\n\n---\n\n");
          downloadTextFile(`${o.brand_dna?.domain || "marqit"}-pseo-${latestBatch.playbook}.md`, allMd);
          showToast(`Downloaded ${latestBatch.total_pages} compiled pSEO pages.`);
        });
      }
    }

    // ==================== FULL-SUITE GTM, SIGNALS & CRM RENDERER (TAB 4) ====================
    function renderGtmSuite() {
      const o = state.overview;
      if (!o) return;
      const attr = o.attribution || { accounts_count: 0, open_pipeline_usd: 0, closed_won_usd: 0, ai_referral_visits: 0, ai_attributed_revenue_usd: 0 };
      const kpis = document.getElementById("gtm-attr-kpis");
      if (kpis) {
        kpis.innerHTML = `
          <div class="kpi-card"><div class="cell-kicker"><span>Signal-Qualified Accounts</span><span class="badge badge-neutral">Qualify First</span></div><div class="kpi-val">${attr.accounts_count}</div><div class="mono" style="font-size:11px;color:var(--ink-muted);">Zero unverified static lists</div></div>
          <div class="kpi-card"><div class="cell-kicker"><span>Open GTM Pipeline</span><span class="badge badge-emerald">Multi-Touch</span></div><div class="kpi-val">$${Number(attr.open_pipeline_usd || 0).toLocaleString()}</div><div class="mono" style="font-size:11px;color:var(--ink-muted);">${(o.crm_deals || []).length} tracked deal(s)</div></div>
          <div class="kpi-card"><div class="cell-kicker"><span>Closed-Won Revenue</span><span class="badge badge-ship">Attributed</span></div><div class="kpi-val">$${Number(attr.closed_won_usd || 0).toLocaleString()}</div><div class="mono" style="font-size:11px;color:var(--ink-muted);">Linked across SEO, AEO &amp; GTM</div></div>
          <div class="kpi-card"><div class="cell-kicker"><span>AI Referral Sessions</span><span class="badge badge-neutral">Live Beacon</span></div><div class="kpi-val">${attr.ai_referral_visits || 0}</div><div class="mono" style="font-size:11px;color:var(--ink-muted);">$${Number(attr.ai_attributed_revenue_usd || 0).toLocaleString()} beacon conversions</div></div>
        `;
      }

      // Render Signal-Scanned Accounts
      const accounts = o.crm_accounts || [];
      const sigBadge = document.getElementById("signals-count-badge");
      if (sigBadge) sigBadge.textContent = `${accounts.length} Account(s) Verified`;
      const accEl = document.getElementById("signal-accounts-list");
      if (accEl) {
        accEl.innerHTML = accounts.length ? accounts.slice(0, 6).map(a => `
          <div class="signal-card">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
              <div><strong>${esc(a.company_name)}</strong> <span class="mono" style="font-size:11.5px;color:var(--ink-muted);">(${esc(a.domain)} &middot; ${esc(a.category)})</span></div>
              <span class="badge ${a.icp_score >= 72 ? "badge-ship" : "badge-amber"}">ICP ${a.icp_score}/100 &middot; ${esc(a.qualification)}</span>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;">
              ${(a.signals || []).map(s => `<a href="${esc(s.evidence_url)}" target="_blank" rel="noopener" class="badge ${s.strength === "high" ? "badge-emerald" : "badge-neutral"}" style="text-decoration:none;">${esc(s.title)} &nearr;</a>`).join("")}
            </div>
            ${a.sequence?.[0] ? `<div style="font-size:12px;color:var(--ink-secondary);padding:8px 10px;border-radius:10px;background:var(--bg-card);border:1px solid var(--line);"><strong>Step 1 Opener (${a.sequence[0].word_count}w &middot; Staged in Queue):</strong> ${esc(a.sequence[0].body.slice(0, 175))}...</div>` : ""}
          </div>`).join("") : `<p style="font-size:12.5px;color:var(--ink-muted);margin:0;">Scan any prospect company URL above to detect verifiable hiring, AEO, and DNS signals before enrichment.</p>`;
      }

      // Render Full DNS Auth & Deliverability Suite
      const deliv = o.deliverability_audit;
      const dBadge = document.getElementById("full-deliv-badge");
      const dBody = document.getElementById("full-deliv-body");
      if (deliv && dBody) {
        if (dBadge) {
          dBadge.textContent = `Grade ${deliv.grade} \u00b7 ${deliv.deliverability_score}/100`;
          dBadge.className = `badge ${deliv.deliverability_score >= 80 ? "badge-ship" : "badge-amber"}`;
        }
        dBody.innerHTML = `
          <div class="mono" style="font-size:12px;display:grid;gap:6px;margin-bottom:10px;">
            <div class="receipt-row"><span>Mail Provider (MX)</span><strong>${esc(deliv.mail_provider)}</strong></div>
            <div class="receipt-row"><span>SPF Policy</span><span class="badge ${deliv.spf?.present ? "badge-ship" : "badge-block"}">${deliv.spf?.present ? "PASS" : "MISSING"}</span></div>
            <div class="receipt-row"><span>DMARC Policy</span><span class="badge ${deliv.dmarc?.present ? "badge-ship" : "badge-block"}">${deliv.dmarc?.present ? `PASS (p=${esc(deliv.dmarc.policy || "none")})` : "MISSING"}</span></div>
            <div class="receipt-row"><span>DKIM Selectors Found</span><strong>${(deliv.dkim?.selectors_found || []).length ? esc(deliv.dkim.selectors_found.join(", ")) : "None on common selectors"}</strong></div>
            <div class="receipt-row"><span>BIMI Brand Logo</span><span class="badge ${deliv.bimi?.present ? "badge-ship" : "badge-neutral"}">${deliv.bimi?.present ? "LIVE" : "OPTIONAL"}</span></div>
            <div class="receipt-row" style="border-bottom:none;"><span>Safe Daily Cold Cap</span><strong>${deliv.safe_daily_cold_cap_per_inbox} emails/inbox/day (catch-all HOLD)</strong></div>
          </div>
          ${(deliv.patches || []).length ? `<div style="font-size:11.5px;padding:8px 10px;border-radius:10px;background:var(--bg-canvas);border:1px solid var(--line);"><strong>Recommended DNS Fix:</strong> <code>${esc(deliv.patches[0].type)} ${esc(deliv.patches[0].host)}</code> &rarr; <code>${esc(deliv.patches[0].value)}</code></div>` : `<span class="badge badge-ship">Full DNS auth ready for high-inbox placement</span>`}`;
      }

      // Render CRM Deals Pipeline
      const deals = o.crm_deals || [];
      const pBadge = document.getElementById("crm-pipeline-badge");
      if (pBadge) pBadge.textContent = `$${Number(attr.open_pipeline_usd || 0).toLocaleString()} Open \u00b7 $${Number(attr.closed_won_usd || 0).toLocaleString()} Won`;
      const dealsEl = document.getElementById("crm-deals-list");
      if (dealsEl) {
        dealsEl.innerHTML = deals.length ? deals.map(d => {
          const nextStage = d.stage === "lead" ? "qualified" : d.stage === "qualified" ? "demo" : d.stage === "demo" ? "closed_won" : null;
          return `
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid var(--line);flex-wrap:wrap;">
              <div>
                <strong>${esc(d.company)}</strong> <span class="mono" style="font-size:12px;color:var(--status-ok);font-weight:600;margin-left:6px;">$${Number(d.value_usd || 0).toLocaleString()}</span>
                <div class="mono" style="font-size:11px;color:var(--ink-muted);">Attribution: ${esc(d.source)}</div>
              </div>
              <div style="display:flex;align-items:center;gap:8px;">
                <span class="badge ${d.stage === "closed_won" ? "badge-ship" : "badge-neutral"}">${esc(d.stage.toUpperCase())}</span>
                ${nextStage ? `<button type="button" class="btn btn-ghost btn-xs" data-crm-advance="${d.id}" data-crm-next="${nextStage}">Advance &rarr; ${esc(nextStage.replace("_", " "))}</button>` : ""}
              </div>
            </div>`;
        }).join("") : `<p style="font-size:12.5px;color:var(--ink-muted);margin:0;">Log your first attributed deal above to connect AI Search citations, SEO pages, creators, and signal outbound to revenue.</p>`;
        dealsEl.querySelectorAll("[data-crm-advance]").forEach(btn => {
          btn.addEventListener("click", async () => {
            const res = await fetch(`/api/v1/workspaces/${state.workspaceId}/gtm/deals/${btn.dataset.crmAdvance}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ stage: btn.dataset.crmNext }),
            });
            if (res.ok) { showToast(`Deal moved to ${btn.dataset.crmNext.replace("_", " ")}.`); await loadOverview(state.workspaceId); }
          });
        });
      }
    }

    // Editable Brand DNA Vault (calls PATCH /brand-dna & re-checks Queue!)
    function renderBrandDna() {
      const dna = state.overview.brand_dna;
      if (!dna) return;
      document.getElementById("dna-version-badge").textContent = `v${dna.version}`;
      const comps = (dna.competitors || []).map(c => c.name || c).filter(Boolean);
      const claims = (dna.verified_claims || []).map(c => c.statement || c).filter(Boolean);
      const banned = dna.banned_terms || [];

      document.getElementById("dna-vault-body").innerHTML = `
        <form id="brand-dna-form">
          <div class="split-2" style="gap:10px;">
            <div class="field-group">
              <label class="field-label" for="dna-brand-name">Brand Name</label>
              <input id="dna-brand-name" class="field-input" value="${esc(dna.brand_name)}" required />
            </div>
            <div class="field-group">
              <label class="field-label" for="dna-category">Category</label>
              <input id="dna-category" class="field-input" value="${esc(dna.category)}" />
            </div>
          </div>
          <div class="field-group">
            <label class="field-label" for="dna-one-liner">Positioning One-Liner</label>
            <input id="dna-one-liner" class="field-input" value="${esc(dna.one_liner)}" />
          </div>
          <div class="field-group">
            <label class="field-label" for="dna-icp">Target Buyer (ICP Summary)</label>
            <textarea id="dna-icp" class="field-input" rows="2">${esc(dna.icp_summary)}</textarea>
          </div>
          <div class="field-group">
            <label class="field-label" for="dna-competitors">Tracked Competitors (comma-separated)</label>
            <input id="dna-competitors" class="field-input mono" value="${esc(comps.join(", "))}" />
          </div>
          <div class="field-group">
            <label class="field-label" for="dna-claims">Verified Claims Registry (one per line — never fabricated)</label>
            <textarea id="dna-claims" class="field-input" rows="3">${esc(claims.join("\n"))}</textarea>
          </div>
          <div class="field-group">
            <label class="field-label" for="dna-banned">Banned Hype Terms (comma-separated)</label>
            <input id="dna-banned" class="field-input mono" value="${esc(banned.join(", "))}" />
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-top:12px;">
            <span class="mono" style="font-size:11px;color:var(--ink-muted);">Domain: ${esc(dna.domain)} &middot; Stack: ${(dna.detected_stack || []).join(", ")}</span>
            <button type="submit" class="btn btn-dark btn-sm">Save Brand DNA &amp; Re-Check Queue</button>
          </div>
        </form>
      `;

      document.getElementById("brand-dna-form")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const patch = {
          brand_name: document.getElementById("dna-brand-name").value.trim(),
          category: document.getElementById("dna-category").value.trim(),
          one_liner: document.getElementById("dna-one-liner").value.trim(),
          icp_summary: document.getElementById("dna-icp").value.trim(),
          competitors: document.getElementById("dna-competitors").value.split(",").map(s => s.trim()).filter(Boolean).map(name => ({ name })),
          verified_claims: document.getElementById("dna-claims").value.split("\n").map(s => s.trim()).filter(Boolean).map(statement => ({ statement })),
          banned_terms: document.getElementById("dna-banned").value.split(",").map(s => s.trim()).filter(Boolean),
        };
        const res = await fetch(`/api/v1/workspaces/${state.workspaceId}/brand-dna`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(patch),
        });
        if (res.ok) {
          showToast("Brand DNA updated and pending queue cards re-checked!");
          await loadOverview(state.workspaceId);
        }
      });

      // Live-Crawled Competitor Head-to-Head Matrix
      const profiles = dna.competitor_profiles || [];
      const compBadge = document.getElementById("comp-count-badge");
      if (compBadge) compBadge.textContent = `${profiles.length} Crawled`;
      const compBody = document.getElementById("comp-matrix-body");
      if (compBody) {
        const myAeo = state.overview.latest_audit?.aeo?.technical_score ?? "--";
        const mySeo = state.overview.latest_audit?.seo?.seo_score ?? "--";
        const myLlms = state.overview.latest_audit?.aeo?.llms_txt_present ? "Live \u2713" : "Staged";
        compBody.innerHTML = profiles.length
          ? `<div style="overflow-x:auto;">
              <table class="prompt-table">
                <thead><tr><th>Brand</th><th>AEO</th><th>SEO</th><th>/llms.txt</th><th>Observed Stack</th><th>Action</th></tr></thead>
                <tbody>
                  <tr style="background:var(--bg-canvas);font-weight:600;">
                    <td>${esc(dna.brand_name)} <span class="badge badge-dark" style="margin-left:4px;">YOU</span></td>
                    <td class="mono">${esc(myAeo)}</td>
                    <td class="mono">${esc(mySeo)}</td>
                    <td class="mono">${myLlms}</td>
                    <td class="mono" style="font-size:11px;">${esc((dna.detected_stack || []).slice(0, 3).join(", "))}</td>
                    <td><span class="mono" style="font-size:11px;color:var(--ink-muted);">Baseline</span></td>
                  </tr>
                  ${profiles.map(p => `
                    <tr>
                      <td><strong>${esc(p.brand_name)}</strong><div class="mono" style="font-size:11px;color:var(--ink-muted);">${esc(p.domain)}</div></td>
                      <td class="mono">${esc(p.aeo_score)}</td>
                      <td class="mono">${esc(p.seo_score)}</td>
                      <td class="mono">${p.llms_txt_present ? "Live \u2713" : "Missing"}</td>
                      <td class="mono" style="font-size:11px;">${esc((p.stack || []).slice(0, 3).join(", "))}</td>
                      <td><button type="button" class="btn btn-ghost btn-xs" data-gen-comp-page="${esc(p.domain)}">Draft X-vs-Y &rarr;</button></td>
                    </tr>`).join("")}
                </tbody>
              </table>
            </div>`
          : `<div style="font-size:12.5px;color:var(--ink-muted);">Crawl 1-3 real competitor domains above so comparison pages and dossiers cite live observed stacks, positioning, and AI readiness.</div>`;

        compBody.querySelectorAll("[data-gen-comp-page]").forEach(btn => {
          btn.addEventListener("click", async () => {
            btn.disabled = true;
            const r = await fetch(`/api/v1/workspaces/${state.workspaceId}/skills/comparison-page-builder/run`, {
              method: "POST", headers: byokHeaders(),
            });
            btn.disabled = false;
            if (r.ok) {
              showToast("Drafted competitor-grounded X-vs-Y page into Autopilot Queue!", "Open Queue", () => switchTab("queue"));
              await loadOverview(state.workspaceId);
            }
          });
        });
      }

      // Founder Voice Cadence & Learned Constraints
      const vp = dna.voice_profile;
      const vpSum = document.getElementById("voice-cadence-summary");
      const vpBadge = document.getElementById("voice-profile-badge");
      if (vp && vpSum && vpBadge) {
        vpBadge.textContent = vp.style_label;
        vpBadge.className = "badge badge-ship";
        vpSum.textContent = `${vp.avg_sentence_words} words/sentence \u00b7 signature: ${(vp.signature_words || []).slice(0, 4).join(", ")}`;
      }
      const rules = dna.learned_rules || [];
      const rulesEl = document.getElementById("learned-rules-body");
      if (rulesEl) {
        rulesEl.innerHTML = rules.length
          ? `<div class="field-label" style="margin-top:8px;">Learned Constraints (${rules.length} — Applied to Future Drafts)</div>
             <div style="display:flex;flex-wrap:wrap;gap:6px;">
               ${rules.map((r, i) => `
                 <span class="chip-removable">
                   <span>${esc(r.rule || r)}</span>
                   <button type="button" data-del-rule="${i}" aria-label="Remove rule">&times;</button>
                 </span>`).join("")}
             </div>`
          : `<div style="font-size:12px;color:var(--ink-muted);border-top:1px solid var(--line);padding-top:10px;">When you reject a card in the Queue or a client requests edits on a Review Link, learned rules appear here automatically.</div>`;
        rulesEl.querySelectorAll("[data-del-rule]").forEach(btn => {
          btn.addEventListener("click", async () => {
            const idx = Number(btn.dataset.delRule);
            const nextRules = rules.filter((_, i) => i !== idx);
            await fetch(`/api/v1/workspaces/${state.workspaceId}/brand-dna`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ learned_rules: nextRules }),
            });
            showToast("Removed learned constraint.");
            await loadOverview(state.workspaceId);
          });
        });
      }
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

      const modeBadge = state.byok.key ? `BYOK ${state.byok.provider.toUpperCase()}` : "Keyless";
      grid.innerHTML = filtered.map(s => `
        <div class="card-box" style="display:flex;flex-direction:column;justify-content:space-between;padding:16px;">
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px;">
              <span class="badge badge-emerald">${esc(modeBadge)}</span>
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
          btn.textContent = state.byok.key ? "Synthesizing..." : "Staging...";
          const res = await fetch(`/api/v1/workspaces/${state.workspaceId}/skills/${slug}/run`, {
            method: "POST",
            headers: byokHeaders(),
          });
          const data = await res.json();
          if (!res.ok) {
            btn.disabled = false;
            btn.innerHTML = "Run &rarr; Queue";
            showToast(data.error || "Skill blocked");
            return;
          }
          btn.textContent = "Staged \u2713";
          btn.className = "btn btn-ok btn-sm";
          showToast(`Skill "${slug}" staged in Autopilot Queue.`, "Open Queue", () => switchTab("queue"));
          await loadOverview(state.workspaceId);
          setTimeout(() => {
            btn.disabled = false;
            btn.innerHTML = "Run &rarr; Queue";
            btn.className = "btn btn-dark btn-sm";
          }, 1800);
        });
      });
    }

    // Creator Hub (BYOC + Full Interactive FTC-Gated Escrow FSM)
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
              <span class="badge ${c.custom_added ? "badge-dark" : "badge-ship"}">${c.custom_added ? "BYOC \u00b7 " : ""}${c.icp_fit_score}% fit</span>
            </div>
            <div class="mono" style="font-size:11.5px;color:var(--ink-muted);margin:3px 0 6px;">${esc(c.handle)} &middot; ${esc(c.channel)} &middot; Consistency ${(c.steadiness_bps / 100).toFixed(0)}%</div>
            <div style="font-size:12.5px;color:var(--ink-secondary);margin-bottom:10px;">${esc(c.deliverable_format)}</div>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
            <strong class="mono">$${(c.base_price_cents / 100).toFixed(0)}</strong>
            <button type="button" class="btn btn-dark btn-xs" data-book-creator="${esc(c.handle)}" data-book-name="${esc(c.display_name)}" data-book-ch="${esc(c.channel)}" data-book-cents="${c.base_price_cents}">Book to 0% Escrow</button>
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
            showToast(`Booked ${btn.dataset.bookName} into 0%-markup escrow + minted public brief link.`);
            await loadOverview(state.workspaceId);
          }
        });
      });

      const deals = o.creator_deals || [];
      document.getElementById("dash-deals-list").innerHTML = deals.map(d => {
        const taxVerified = d.tax_form_status === "verified";
        const needs1099 = Number(d.agreed_total_cents || 0) >= 60000;
        const taxBadge = taxVerified
          ? `<span class="badge badge-ship">${esc(d.tax_form_type || "W-9")} &check;</span>`
          : needs1099
            ? `<span class="badge badge-amber">1099-NEC Req.</span>`
            : `<span class="badge badge-neutral">W-9 Optional (&lt;$600)</span>`;
        let actionHtml = "";
        if (d.status === "booked") {
          actionHtml = `<button type="button" class="btn btn-dark btn-xs" data-adv-deal="${esc(d.id)}" data-adv-next="brief_sent" data-brief-url="${esc(d.brief_url || "")}">Send Brief &amp; Copy Link</button>`;
        } else if (d.status === "brief_sent") {
          actionHtml = `
            <div style="display:flex;gap:6px;flex-wrap:wrap;width:100%;">
              <input type="text" class="dash-input" id="ftc-cap-${esc(d.id)}" value="Honest product teardown #ad — link in bio!" placeholder="Paste creator post caption to verify #ad..." style="flex:1;min-width:180px;" />
              <button type="button" class="btn btn-dark btn-xs" data-adv-deal="${esc(d.id)}" data-adv-next="ftc_verified">Verify FTC #ad</button>
            </div>`;
        } else if (d.status === "ftc_verified") {
          actionHtml = `<button type="button" class="btn btn-ok btn-xs" data-adv-deal="${esc(d.id)}" data-adv-next="paid">Release $${(d.agreed_total_cents / 100).toFixed(0)} Payout (0% Fee)</button>`;
        } else if (d.status === "paid") {
          actionHtml = `<span class="badge badge-ship">Paid Out &middot; $0 Platform Fee</span>`;
        }
        return `
          <div class="deal-card">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
              <div>
                <strong>${esc(d.creator_name)}</strong>
                <span class="mono" style="font-size:11.5px;color:var(--ink-muted);">(${esc(d.creator_handle)} &middot; code ${esc(d.promo_code)})</span>
              </div>
              <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
                ${taxBadge}
                <button type="button" class="btn btn-ghost btn-xs" data-toggle-tax="${esc(d.id)}" data-tax-next="${taxVerified ? "pending" : "verified"}">${taxVerified ? "Reset W-9" : "Mark W-9 Verified"}</button>
                ${d.brief_url ? `<a href="${esc(d.brief_url)}" target="_blank" rel="noopener" class="btn btn-ghost btn-xs">Brief &nearr;</a>` : ""}
                <span class="badge ${d.status === "paid" ? "badge-ship" : "badge-amber"}">${esc(d.status)}</span>
                <strong class="mono">$${(d.agreed_total_cents / 100).toFixed(0)}</strong>
              </div>
            </div>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">${actionHtml}</div>
          </div>`;
      }).join("") || `<div style="font-size:13px;color:var(--ink-muted);">No active creator deals yet. Score a creator above or click "Book to 0% Escrow" to test the full FTC-gated escrow FSM.</div>`;

      document.querySelectorAll("[data-toggle-tax]").forEach(btn => {
        btn.addEventListener("click", async () => {
          const dealId = btn.dataset.toggleTax;
          const status = btn.dataset.taxNext;
          const res = await fetch(`/api/v1/workspaces/${state.workspaceId}/ugc/deals/${dealId}/tax-form`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status, form_type: "W-9" }),
          });
          if (res.ok) {
            showToast(status === "verified" ? "Marked creator W-9/W-8BEN verified for 1099-NEC export." : "Reset W-9 form status to pending.");
            await loadOverview(state.workspaceId);
          }
        });
      });

      document.querySelectorAll("[data-adv-deal]").forEach(btn => {
        btn.addEventListener("click", async () => {
          const dealId = btn.dataset.advDeal;
          const next = btn.dataset.advNext;
          const payload = { next_status: next };
          if (next === "ftc_verified") {
            payload.post_caption = document.getElementById(`ftc-cap-${dealId}`)?.value || "";
          }
          const res = await fetch(`/api/v1/workspaces/${state.workspaceId}/ugc/deals/${dealId}/advance`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
          const data = await res.json();
          if (!res.ok) { showToast(data.error || "Transition blocked"); return; }
          if (next === "brief_sent" && btn.dataset.briefUrl) {
            navigator.clipboard?.writeText(btn.dataset.briefUrl);
            showToast(`Brief marked sent & copied share link: ${btn.dataset.briefUrl}`);
          } else if (next === "paid") {
            showToast("Escrow released to Creator Payable at $0.00 platform fee!");
          } else {
            showToast(`Deal advanced -> ${next}.`);
          }
          await loadOverview(state.workspaceId);
        });
      });

      const brief = audit?.ugc_brief;
      if (brief) {
        document.getElementById("dash-ugc-brief").innerHTML = `
          <div style="font-size:13.5px;margin-bottom:10px;">${esc(brief.core_why)}</div>
          <div class="mono" style="font-size:11.5px;padding:8px 10px;border-radius:8px;background:var(--bg-subtle);margin-bottom:12px;">
            Shortlink: /r/${esc(brief.short_code)} &middot; Promo: ${esc(brief.promo_code)}
          </div>
          <strong style="font-size:13px;">3-Second Hooks (Pre-Test -> Scale):</strong>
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

    // Lifecycle Blueprints + Interactive Policy Form + Visible DNC Table + Copyable MCP Config
    function renderLifecycle() {
      const dns = state.overview.latest_audit?.dns || {};
      const dnsBadge = document.getElementById("dns-ready-badge");
      if (dnsBadge) {
        dnsBadge.textContent = `SPF ${dns.spf_present ? "\u2713" : "\u2717"} \u00b7 DMARC ${dns.dmarc_present ? "\u2713" : "\u2717"}`;
        dnsBadge.className = `badge ${dns.spf_present && dns.dmarc_present ? "badge-ship" : "badge-amber"}`;
      }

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
          showToast(`Blueprint ${btn.dataset.bpSlug} -> ${btn.dataset.bpNext}`);
          await loadOverview(state.workspaceId);
        });
      });

      // Visible DNC Suppression Table with Remove button
      const dncList = state.overview.dnc || [];
      document.getElementById("dnc-count-badge").textContent = `${dncList.length} Suppressed`;
      document.getElementById("dnc-list-body").innerHTML = dncList.length
        ? dncList.map(item => `
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:7px 0;border-bottom:1px dashed var(--line);font-family:var(--font-mono);font-size:12px;">
              <div><strong>${esc(item.email)}</strong> <span style="color:var(--ink-muted);">(${esc(item.channel || "email")} &middot; ${esc(item.reason || "manual")})</span></div>
              <button type="button" class="btn btn-ghost btn-xs" data-del-dnc="${esc(item.email)}">Remove</button>
            </div>`).join("")
        : `<div style="font-size:12.5px;color:var(--ink-muted);">No suppressed addresses yet. Any email added here or unsubscribed via RFC 8058 is permanently blocked across flows.</div>`;

      document.querySelectorAll("[data-del-dnc]").forEach(btn => {
        btn.addEventListener("click", async () => {
          const email = btn.dataset.delDnc;
          await fetch(`/api/v1/workspaces/${state.workspaceId}/dnc/${encodeURIComponent(email)}`, { method: "DELETE" });
          showToast(`Removed ${email} from DNC registry.`);
          await loadOverview(state.workspaceId);
        });
      });

      // Interactive Policy Form
      const p = state.overview.policy;
      const capUsd = ((p.daily_spend_cap_micro_usd || 20000000) / 1_000_000).toFixed(2);
      document.getElementById("policy-controls").innerHTML = `
        <form id="policy-form">
          <div class="field-group">
            <label class="field-label" for="pol-level">Autopilot Trust Level</label>
            <select id="pol-level" class="field-input">
              <option value="L1_Copilot" ${p.default_level === "L1_Copilot" ? "selected" : ""}>Level 1 &middot; Co-Pilot (100% Manual Approval)</option>
              <option value="L2_Guarded" ${p.default_level === "L2_Guarded" ? "selected" : ""}>Level 2 &middot; Guarded Autopilot (Timed Undo)</option>
              <option value="L3_PolicyBounded" ${p.default_level === "L3_PolicyBounded" ? "selected" : ""}>Level 3 &middot; Policy-Bounded Autopilot</option>
            </select>
          </div>
          <div class="split-2" style="gap:10px;">
            <div class="field-group">
              <label class="field-label" for="pol-cap">Daily Spend Cap ($ USD)</label>
              <input id="pol-cap" class="field-input mono" type="number" min="0" step="1" value="${esc(capUsd)}" />
            </div>
            <div class="field-group">
              <label class="field-label" for="pol-grace">Undo Grace Buffer (secs)</label>
              <input id="pol-grace" class="field-input mono" type="number" min="15" max="300" step="5" value="${esc(p.grace_buffer_secs || 45)}" />
            </div>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <span class="mono" style="font-size:11px;color:var(--ink-muted);">Max budget shift clamped &le;20%</span>
            <button type="submit" class="btn btn-dark btn-sm">Save Guardrail Policy</button>
          </div>
        </form>
      `;

      document.getElementById("policy-form")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const body = {
          default_level: document.getElementById("pol-level").value,
          daily_spend_cap_micro_usd: Math.round(Number(document.getElementById("pol-cap").value || 0) * 1_000_000),
          grace_buffer_secs: Number(document.getElementById("pol-grace").value || 45),
        };
        const res = await fetch(`/api/v1/workspaces/${state.workspaceId}/policy`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        if (res.ok) {
          showToast("Autopilot guardrail policy saved.");
          await loadOverview(state.workspaceId);
        }
      });

      // Render Zero-Code Hosted Agentic Web Proxy URLs for active domain
      const proxyBox = document.getElementById("hosted-proxy-box");
      if (proxyBox) {
        const dom = state.overview.brand_dna?.domain || "marqit.si";
        const base = `${window.location.origin}/proxy/${encodeURIComponent(dom)}`;
        const proxyFiles = [
          { label: "/llms.txt", href: `${base}/llms.txt` },
          { label: "/llms-full.txt", href: `${base}/llms-full.txt` },
          { label: "/ai-business.json", href: `${base}/ai-business.json` },
          { label: "/schema.jsonld", href: `${base}/schema.jsonld` },
        ];
        proxyBox.innerHTML = proxyFiles.map(f => `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 10px;border-radius:8px;background:var(--bg-canvas);border:1px solid var(--line);">
            <span style="color:var(--ink-primary);font-weight:500;">${esc(f.label)}</span>
            <a href="${esc(f.href)}" target="_blank" rel="noopener" style="color:var(--ink-secondary);text-decoration:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(f.href)} &nearr;</a>
          </div>`).join("");
      }

      // Render Slack / Discord / Zapier Webhook State
      const wh = state.overview.webhooks || {};
      const whInput = document.getElementById("webhook-url-input");
      const whBadge = document.getElementById("webhook-status-badge");
      const whLast = document.getElementById("webhook-last-delivery");
      if (whInput && wh.url) whInput.value = wh.url;
      if (whBadge) {
        whBadge.textContent = wh.url ? "Armed (HTTPS)" : "Not Configured";
        whBadge.className = `badge ${wh.url ? "badge-ship" : "badge-neutral"}`;
      }
      if (whLast) {
        whLast.textContent = wh.last_delivery
          ? `Last delivery (${wh.last_delivery.event}): ${wh.last_delivery.ok ? `HTTP ${wh.last_delivery.status} OK` : `Failed (${wh.last_delivery.error || wh.last_delivery.status})`} at ${String(wh.last_delivery.at || "").slice(0, 19).replace("T", " ")}`
          : "Subscribes to: client_review, rescan_delta, ftc_verified";
      }
    }

    // Event bindings across tabs & modals
    document.querySelectorAll("[data-qfilter]").forEach(btn => {
      btn.addEventListener("click", () => { state.queueFilter = btn.dataset.qfilter; renderQueue(); });
    });

    document.querySelectorAll(".dash-tab").forEach(tab => {
      tab.addEventListener("click", () => switchTab(tab.dataset.tab));
    });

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
      showToast(`Running multi-page audit on ${raw}...`);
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
        showToast(`Loaded private workspace for ${data.domain} (${data.seo.pages_crawled} page(s)).`);
      } finally {
        scanBtn.disabled = false;
        scanBtn.textContent = "Scan";
      }
    });

    // 6-File Agentic Kit & CMS Deploy Guide Modal
    let activeKitData = null;
    let activeKitCms = "nextjs";
    let activeKitFile = "llms-full.txt";

    function renderKitModal() {
      if (!activeKitData) return;
      const cmsPill = document.getElementById("kit-modal-cms-pill");
      const cmsTabs = document.getElementById("kit-cms-tabs");
      const cmsSteps = document.getElementById("kit-cms-steps");
      const fileTabs = document.getElementById("kit-file-tabs");
      const filePrev = document.getElementById("kit-file-preview");
      if (cmsPill) cmsPill.textContent = `6-File Agentic Kit \u00b7 Detected: ${activeKitData.detected_cms || "HTML"}`;
      const guides = activeKitData.install_guides || {};
      const cmsKeys = Object.keys(guides);
      if (cmsTabs) {
        cmsTabs.innerHTML = cmsKeys.map(k => `<button type="button" class="chip ${k === activeKitCms ? "active" : ""}" data-kit-cms="${esc(k)}">${esc(guides[k].label)}</button>`).join("");
        cmsTabs.querySelectorAll("[data-kit-cms]").forEach(b => b.addEventListener("click", () => {
          activeKitCms = b.dataset.kitCms;
          renderKitModal();
        }));
      }
      const g = guides[activeKitCms] || guides.nextjs;
      if (cmsSteps && g) {
        cmsSteps.innerHTML = `<strong>${esc(g.label)} Install Steps (3 min):</strong><ol style="margin:6px 0 0;padding-left:18px;display:grid;gap:4px;">${g.steps.map(s => `<li>${esc(s)}</li>`).join("")}</ol>`;
      }
      const fileMap = {
        "1-Line Head Snippet": activeKitData.universal_meta_snippet || "",
        ...(activeKitData.files || {}),
      };
      delete fileMap["MARQIT_PATCH.md"];
      const fileNames = Object.keys(fileMap);
      if (!fileMap[activeKitFile]) activeKitFile = fileNames[0];
      if (fileTabs) {
        fileTabs.innerHTML = fileNames.map(fn => `<button type="button" class="chip ${fn === activeKitFile ? "active" : ""}" data-kit-file="${esc(fn)}" style="font-size:11px;">${esc(fn)}</button>`).join("");
        fileTabs.querySelectorAll("[data-kit-file]").forEach(b => b.addEventListener("click", () => {
          activeKitFile = b.dataset.kitFile;
          renderKitModal();
        }));
      }
      if (filePrev) filePrev.textContent = fileMap[activeKitFile] || "";
    }

    async function openKitModal() {
      if (!state.workspaceId) return;
      const res = await fetch(`/api/v1/workspaces/${state.workspaceId}/export/aeo-kit`);
      if (!res.ok) return;
      activeKitData = await res.json();
      const det = String(activeKitData.detected_cms || "").toLowerCase();
      activeKitCms = det.includes("shopify") ? "shopify" : det.includes("webflow") || det.includes("framer") ? "webflow" : det.includes("wordpress") || det.includes("woo") ? "wordpress" : det.includes("cloudflare") ? "cloudflare" : "nextjs";
      activeKitFile = "1-Line Head Snippet";
      renderKitModal();
      document.getElementById("kit-modal")?.classList.remove("hidden");
      state.kitExported = true;
      sessionStorage.setItem("marqit_kit_exported", "1");
      renderFirstWinBar();
    }

    document.getElementById("dash-export-kit-btn")?.addEventListener("click", openKitModal);
    document.getElementById("dash-open-kit-modal-btn")?.addEventListener("click", openKitModal);
    document.getElementById("kit-modal-close")?.addEventListener("click", () => document.getElementById("kit-modal")?.classList.add("hidden"));
    document.getElementById("kit-modal")?.addEventListener("click", (e) => {
      if (e.target?.id === "kit-modal") e.target.classList.add("hidden");
    });
    document.getElementById("kit-copy-active-btn")?.addEventListener("click", () => {
      const txt = document.getElementById("kit-file-preview")?.textContent || "";
      navigator.clipboard?.writeText(txt);
      showToast(`Copied ${activeKitFile} to clipboard.`);
    });
    document.getElementById("kit-download-md-btn")?.addEventListener("click", () => {
      if (!activeKitData) return;
      downloadTextFile(`${activeKitData.domain}-marqit-agentic-kit.md`, activeKitData.files["MARQIT_PATCH.md"]);
      showToast(`Downloaded full 6-file ${activeKitData.domain}-marqit-agentic-kit.md!`);
    });

    document.getElementById("dash-copy-badge-btn")?.addEventListener("click", () => {
      const dom = state.overview?.brand_dna?.domain || "marqit.si";
      const html = `<a href="${window.location.origin}/audit/${encodeURIComponent(dom)}" target="_blank" rel="noopener"><img src="${window.location.origin}/badge/${encodeURIComponent(dom)}.svg" alt="Marqit AI-Ready Verified" height="28" /></a>`;
      navigator.clipboard?.writeText(html);
      showToast(`Copied live embeddable AI-Ready badge HTML for ${dom}.`);
    });

    // Slack / Discord / Zapier Webhook Save & Test
    document.getElementById("webhook-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const urlVal = document.getElementById("webhook-url-input")?.value.trim() || "";
      const res = await fetch(`/api/v1/workspaces/${state.workspaceId}/webhooks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: urlVal, events: ["client_review", "rescan_delta", "ftc_verified"] }),
      });
      const d = await res.json();
      if (!res.ok) { showToast(d.error || "Webhook URL rejected"); return; }
      showToast(urlVal ? "Webhook alert URL saved (HTTPS SSRF-verified)." : "Webhook alerts cleared.");
      await loadOverview(state.workspaceId);
    });
    document.getElementById("webhook-test-btn")?.addEventListener("click", async () => {
      const btn = document.getElementById("webhook-test-btn");
      btn.disabled = true;
      try {
        const res = await fetch(`/api/v1/workspaces/${state.workspaceId}/webhooks/test`, { method: "POST" });
        const d = await res.json();
        showToast(d.delivered ? `Test webhook delivered (HTTP ${d.status}).` : `Webhook test: ${d.reason || d.error || "failed"}`);
        await loadOverview(state.workspaceId);
      } finally {
        btn.disabled = false;
      }
    });

    // First-Win Checklist & Mission Focus Bindings
    document.getElementById("fw-step-kit")?.addEventListener("click", () => document.getElementById("dash-export-kit-btn")?.click());
    document.getElementById("fw-step-comp")?.addEventListener("click", () => {
      switchTab("brand");
      setTimeout(() => document.getElementById("comp-crawl-input")?.focus(), 80);
    });
    document.getElementById("fw-step-ship")?.addEventListener("click", () => openReviewModal());
    document.getElementById("dismiss-first-win")?.addEventListener("click", () => {
      state.firstWinDismissed = true;
      sessionStorage.setItem("marqit_fw_dismissed", "1");
      renderFirstWinBar();
    });
    document.getElementById("mission-focus-select")?.addEventListener("change", (e) => {
      state.missionFocus = e.target.value;
      renderQueue();
    });

    // Re-Scan Now, Copy GitHub CI Gate & Executive Proof PDF
    document.getElementById("rescan-now-btn")?.addEventListener("click", async () => {
      const btn = document.getElementById("rescan-now-btn");
      btn.disabled = true;
      btn.textContent = "Re-scanning...";
      try {
        const res = await fetch(`/api/v1/workspaces/${state.workspaceId}/rescan`, { method: "POST" });
        if (res.ok) {
          showToast("Live re-scan complete — longitudinal history & deltas updated.");
          await loadOverview(state.workspaceId);
        }
      } finally {
        btn.disabled = false;
        btn.innerHTML = "Re-Scan Now &orarr;";
      }
    });

    document.getElementById("copy-ci-action-btn")?.addEventListener("click", async () => {
      const res = await fetch(`/api/v1/workspaces/${state.workspaceId}/export/aeo-kit`);
      if (res.ok) {
        const kit = await res.json();
        const yml = kit.files["marqit-aeo-check.yml"] || "";
        navigator.clipboard?.writeText(yml);
        showToast("Copied .github/workflows/marqit-aeo-check.yml to clipboard!");
      }
    });

    document.getElementById("gen-exec-report-btn")?.addEventListener("click", async () => {
      const agency = window.prompt("Optional Agency / Brand header name for white-label Executive Proof Report (leave blank for Marqit):", "") ?? "";
      const res = await fetch(`/api/v1/workspaces/${state.workspaceId}/reports`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agency_name: agency }),
      });
      const data = await res.json();
      if (res.ok && data.report_url) {
        navigator.clipboard?.writeText(data.report_url);
        window.open(data.report_url, "_blank", "noopener");
        showToast(`Executive Proof Report ready & copied: ${data.report_url}`);
      }
    });

    // Live Competitor Crawl & Founder Voice Ingest
    document.getElementById("comp-crawl-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const input = document.getElementById("comp-crawl-input");
      const btn = document.getElementById("comp-crawl-btn");
      const raw = input.value.trim();
      if (!raw) return;
      btn.disabled = true;
      btn.textContent = "Crawling...";
      try {
        const res = await fetch(`/api/v1/workspaces/${state.workspaceId}/competitors/crawl`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: raw }),
        });
        const data = await res.json();
        if (!res.ok) { showToast(data.error || "Competitor crawl blocked"); return; }
        input.value = "";
        showToast(`Live-crawled ${data.competitor.brand_name} (${data.competitor.domain}) — AEO ${data.competitor.aeo_score}/100.`);
        await loadOverview(state.workspaceId);
      } finally {
        btn.disabled = false;
        btn.innerHTML = "Live-Crawl &rarr;";
      }
    });

    document.getElementById("voice-learn-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const box = document.getElementById("voice-sample-input");
      const res = await fetch(`/api/v1/workspaces/${state.workspaceId}/brand-dna/learn-voice`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sample_text: box.value }),
      });
      const data = await res.json();
      if (!res.ok) { showToast(data.error || "Could not extract voice"); return; }
      showToast(`Learned Founder Voice: ${data.style_label} (${data.avg_sentence_words} words/sentence).`);
      await loadOverview(state.workspaceId);
    });

    // Zero-Login Client Approval Modal
    const reviewModal = document.getElementById("review-modal");
    function openReviewModal() {
      document.getElementById("review-link-output")?.classList.add("hidden");
      reviewModal?.classList.remove("hidden");
    }
    document.getElementById("open-review-modal-btn")?.addEventListener("click", openReviewModal);
    document.getElementById("queue-share-review-btn")?.addEventListener("click", openReviewModal);
    document.getElementById("review-modal-close")?.addEventListener("click", () => reviewModal?.classList.add("hidden"));
    reviewModal?.addEventListener("click", e => { if (e.target === reviewModal) reviewModal.classList.add("hidden"); });
    document.getElementById("review-link-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const agencyName = document.getElementById("review-agency-input").value.trim();
      const res = await fetch(`/api/v1/workspaces/${state.workspaceId}/review-links`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agency_name: agencyName }),
      });
      const data = await res.json();
      if (!res.ok) { showToast(data.error || "Failed to mint link"); return; }
      navigator.clipboard?.writeText(data.review_url);
      const out = document.getElementById("review-link-output");
      out.classList.remove("hidden");
      out.innerHTML = `
        <div style="font-size:12.5px;color:var(--status-ok);margin-bottom:8px;"><strong>Zero-Login Client Review Link Ready (${data.card_count} cards)</strong> &middot; Copied to clipboard!</div>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
          <code style="font-size:11.5px;word-break:break-all;flex:1;">${esc(data.review_url)}</code>
          <a href="${esc(data.review_url)}" target="_blank" rel="noopener" class="btn btn-dark btn-xs">Open Portal &nearr;</a>
        </div>`;
      await loadOverview(state.workspaceId);
    });

    // BYOK Modal Controls
    const byokModal = document.getElementById("byok-modal");
    function openByokModal() {
      document.getElementById("byok-provider").value = state.byok.provider || "perplexity";
      document.getElementById("byok-key-input").value = state.byok.key || "";
      byokModal?.classList.remove("hidden");
    }
    document.getElementById("byok-btn")?.addEventListener("click", openByokModal);
    document.getElementById("byok-modal-close")?.addEventListener("click", () => byokModal?.classList.add("hidden"));
    byokModal?.addEventListener("click", e => { if (e.target === byokModal) byokModal.classList.add("hidden"); });
    document.getElementById("byok-form")?.addEventListener("submit", e => {
      e.preventDefault();
      const prov = document.getElementById("byok-provider").value;
      const key = document.getElementById("byok-key-input").value.trim();
      state.byok = { provider: prov, key };
      if (key) {
        sessionStorage.setItem("marqit_byok_provider", prov);
        sessionStorage.setItem("marqit_byok_key", key);
        showToast(`Connected ${prov.toUpperCase()} in browser session ($0 platform markup).`);
      }
      byokModal?.classList.add("hidden");
      updateByokUi();
      renderScoreboard();
      renderSkills();
    });
    document.getElementById("byok-clear-btn")?.addEventListener("click", () => {
      state.byok = { provider: "", key: "" };
      sessionStorage.removeItem("marqit_byok_provider");
      sessionStorage.removeItem("marqit_byok_key");
      document.getElementById("byok-key-input").value = "";
      byokModal?.classList.add("hidden");
      updateByokUi();
      renderScoreboard();
      renderSkills();
      showToast("Cleared BYOK key — returned to Keyless mode.");
    });

    // Live BYOK AI Citation Probe Button
    document.getElementById("run-live-probe-btn")?.addEventListener("click", async () => {
      if (!state.byok.key || !state.byok.provider) {
        openByokModal();
        showToast("Connect a BYOK AI key first to run live citation probes at $0 fee.");
        return;
      }
      const btn = document.getElementById("run-live-probe-btn");
      btn.disabled = true;
      btn.textContent = "Probing 5 prompts...";
      try {
        const res = await fetch(`/api/v1/workspaces/${state.workspaceId}/aeo/probe`, {
          method: "POST",
          headers: byokHeaders(),
        });
        const data = await res.json();
        if (!res.ok) { showToast(data.error || "Probe failed"); return; }
        showToast(`Live AI Probe complete: cited in ${data.cited_count}/${data.total_prompts} buyer prompts (${data.citation_pct}%).`);
        await loadOverview(state.workspaceId);
      } finally {
        btn.disabled = false;
        btn.textContent = "Run Live Citation Probe ($0 Fee)";
      }
    });

    // Dashboard BYOC Creator Add Form
    document.getElementById("dash-byoc-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const handle = document.getElementById("dash-byoc-handle").value.trim();
      const channel = document.getElementById("dash-byoc-channel").value;
      const rate = Number(document.getElementById("dash-byoc-rate").value || 0);
      if (!handle) return;
      const res = await fetch(`/api/v1/workspaces/${state.workspaceId}/ugc/analyze-creator`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ handle_or_url: handle, channel, rate_usd: rate || undefined }),
      });
      const data = await res.json();
      if (!res.ok) { showToast(data.error || "Failed to add creator"); return; }
      document.getElementById("dash-byoc-handle").value = "";
      document.getElementById("dash-byoc-rate").value = "";
      showToast(`Scored & added ${data.display_name} (${data.icp_fit_score}% fit · $${(data.base_price_cents / 100).toFixed(0)}).`);
      await loadOverview(state.workspaceId);
    });

    // Goal-Based Playbooks
    document.querySelectorAll("[data-run-playbook]").forEach(btn => {
      btn.addEventListener("click", async () => {
        const pb = btn.dataset.runPlaybook;
        btn.disabled = true;
        const res = await fetch(`/api/v1/workspaces/${state.workspaceId}/missions/${pb}`, { method: "POST" });
        const data = await res.json();
        btn.disabled = false;
        if (!res.ok) { showToast(data.error || "Playbook blocked"); return; }
        showToast(`Playbook staged ${data.cards.length} ready-to-review cards.`, "View Queue", () => switchTab("queue"));
        await loadOverview(state.workspaceId);
      });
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

    // Voice Linter + 1-Click De-Slop
    const LINT_PRESETS = {
      slop: { channel: "seo", text: "In today's fast-paced digital landscape, let's delve into how to supercharge your game-changing workflow. It's not just software. No stress, no friction, no limits." },
      clean: { channel: "seo", text: "Drop your domain URL to audit 14 AI search crawlers, generate a valid /llms.txt manifest, and review concrete HTML patches in one keyboard-first queue." },
      long_email: { channel: "cold_email", text: "Hi there, I noticed your engineering site currently blocks OAI-SearchBot in robots.txt and does not expose a structured llms.txt file for coding agents. We built a compact tool that crawls public docs, generates exact schema diffs, checks creator consistency, runs lifecycle flows, and produces itemized micro-USD receipts with zero markup so growth engineers can ship faster without juggling five overlapping SaaS subscriptions across marketing, SEO, analytics, and creator payouts every quarter. Would you like me to send over the 3-line patch?" },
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
        ${(data.matches || []).length ? `<div style="padding:10px 12px;border-radius:10px;background:var(--bg-canvas);border:1px solid var(--line);font-size:13px;margin-bottom:10px;">${highlightSlop(text, data.matches)}</div>` : ""}
        <ul style="margin:0;padding-left:18px;font-size:12.5px;color:var(--status-err);">
          ${(data.issues || []).concat(data.hard_vetoes || []).map(i => `<li>${esc(i)}</li>`).join("") || "<li style='color:var(--status-ok);'>Clean copy — zero AI clichés or banned terms detected!</li>"}
        </ul>`;
    }
    document.getElementById("voice-sandbox-btn")?.addEventListener("click", runVoiceLint);
    document.getElementById("voice-deslop-btn")?.addEventListener("click", async () => {
      const box = document.getElementById("voice-sandbox-input");
      const channel = document.getElementById("voice-sandbox-channel").value;
      const res = await fetch(`/api/v1/workspaces/${state.workspaceId}/deslop`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: box.value, channel }),
      });
      const data = await res.json();
      if (res.ok) {
        box.value = data.cleaned_text;
        await runVoiceLint();
        showToast(`De-Slopped draft — Anti-Slop score is now ${data.gate.anti_slop_score}/100.`);
      }
    });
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
        await loadOverview(state.workspaceId);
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
    document.getElementById("dash-copy-mcp-cfg")?.addEventListener("click", () => {
      const cfg = JSON.stringify({
        mcpServers: {
          marqit: {
            url: `${window.location.origin}/mcp`,
            transport: "http",
            workspace_id: state.workspaceId,
          },
        },
      }, null, 2);
      navigator.clipboard?.writeText(cfg);
      showToast("Copied MCP client config (with active workspace_id).");
    });

    // Cmd+K Command Palette
    const cmdModal = document.getElementById("cmd-modal");
    const cmdInput = document.getElementById("cmd-input");
    const cmdResults = document.getElementById("cmd-results");

    function renderCmdResults(query) {
      const q = String(query || "").toLowerCase().trim();
      const actions = [
        { label: "Go to Autopilot Queue", meta: "Tab 1", run: () => switchTab("queue") },
        { label: "Go to Full-Suite SEO OS (Deep Crawler, CWV, pSEO)", meta: "Tab 2", run: () => switchTab("seo") },
        { label: "Go to Full-Suite AEO OS (RAG, Citations, Beacon)", meta: "Tab 3", run: () => switchTab("scoreboard") },
        { label: "Go to GTM Signals, Deliverability & CRM", meta: "Tab 4", run: () => switchTab("gtm") },
        { label: "Go to Editable Brand DNA Vault", meta: "Tab 5", run: () => switchTab("brand") },
        { label: "Go to Playbooks & 48 Skills", meta: "Tab 6", run: () => switchTab("skills") },
        { label: "Go to BYOC Creator Ops, W-9 & Consolidated Invoice", meta: "Tab 7", run: () => switchTab("creators") },
        { label: "Go to Ship & Connect (GitHub PR, Email, Proxy, CMS, 16-Tool MCP)", meta: "Tab 8", run: () => switchTab("lifecycle") },
        { label: "Open Multi-Client Agency Portfolio Rollup", meta: "Agency OS", run: () => openPortfolioModal() },
        { label: "Open Public AI-Era Readiness Leaderboard", meta: "/leaderboard", run: () => window.open("/leaderboard", "_blank", "noopener") },
        { label: "Run 24/7 Self-Healing Drift Check Now", meta: "Monitor", run: () => { switchTab("scoreboard"); document.getElementById("monitor-check-btn")?.click(); } },
        { label: "Export Portable Workspace JSON Backup", meta: "Zero Lock-In", run: () => { window.location.href = `/api/v1/workspaces/${state.workspaceId}/export/json`; } },
        { label: "Fetch Live Google Core Web Vitals (PSI)", meta: "SEO Suite", run: () => { switchTab("seo"); document.getElementById("cwv-live-btn")?.click(); } },
        { label: "Generate Consolidated Creator Invoice PDF ($0 Fee)", meta: "Creators", run: () => document.getElementById("gen-invoice-btn")?.click() },
        { label: "Share Zero-Login Client Approval Link", meta: "Client Portal", run: () => openReviewModal() },
        { label: "Re-Scan Active Domain & Record Delta", meta: "History", run: () => document.getElementById("rescan-now-btn")?.click() },
        { label: "Generate White-Label Executive Proof Report", meta: "PDF / Share", run: () => document.getElementById("gen-exec-report-btn")?.click() },
        { label: "Copy GitHub Actions CI AEO Gate (.yml)", meta: "CI/CD", run: () => document.getElementById("copy-ci-action-btn")?.click() },
        { label: "Connect BYOK AI Key (OpenAI / Perplexity / Claude / Gemini)", meta: "0% Markup", run: () => openByokModal() },
        { label: "Download AEO Fix Kit (.md)", meta: "Export", run: () => document.getElementById("dash-export-kit-btn")?.click() },
        { label: "Toggle Global Kill Switch", meta: "Shift+Esc", run: () => toggleKillSwitch() },
        ...state.skills.map(s => ({
          label: `Run Skill: ${s.name}`,
          meta: s.slug,
          run: async () => {
            const res = await fetch(`/api/v1/workspaces/${state.workspaceId}/skills/${s.slug}/run`, { method: "POST", headers: byokHeaders() });
            if (res.ok) {
              showToast(`Staged "${s.name}" into Autopilot Queue.`);
              switchTab("queue");
              await loadOverview(state.workspaceId);
            }
          },
        })),
      ];
      const filtered = actions.filter(a => !q || a.label.toLowerCase().includes(q) || a.meta.toLowerCase().includes(q)).slice(0, 12);
      cmdResults.innerHTML = filtered.map((a, i) => `
        <button type="button" class="cmd-item ${i === 0 ? "active" : ""}" data-cmd-idx="${i}">
          <span>${esc(a.label)}</span>
          <span class="mono" style="font-size:11px;color:var(--ink-muted);">${esc(a.meta)}</span>
        </button>`).join("") || `<div style="padding:14px;color:var(--ink-muted);font-size:13px;">No matching commands.</div>`;
      cmdResults.querySelectorAll("[data-cmd-idx]").forEach(btn => {
        btn.addEventListener("click", () => {
          const item = filtered[Number(btn.dataset.cmdIdx)];
          cmdModal?.classList.add("hidden");
          item?.run();
        });
      });
    }

    function openCmdPalette() {
      cmdModal?.classList.remove("hidden");
      cmdInput.value = "";
      renderCmdResults("");
      setTimeout(() => cmdInput?.focus(), 40);
    }
    document.getElementById("cmd-palette-btn")?.addEventListener("click", openCmdPalette);
    document.getElementById("cmd-close")?.addEventListener("click", () => cmdModal?.classList.add("hidden"));
    cmdModal?.addEventListener("click", e => { if (e.target === cmdModal) cmdModal.classList.add("hidden"); });
    cmdInput?.addEventListener("input", () => renderCmdResults(cmdInput.value));
    cmdInput?.addEventListener("keydown", e => {
      if (e.key === "Enter") {
        e.preventDefault();
        cmdResults.querySelector(".cmd-item")?.click();
      }
    });

    // Hotkey modal
    const hkModal = document.getElementById("hotkey-modal");
    document.getElementById("hotkey-help-btn")?.addEventListener("click", () => hkModal?.classList.remove("hidden"));
    document.getElementById("hotkey-modal-close")?.addEventListener("click", () => hkModal?.classList.add("hidden"));
    hkModal?.addEventListener("click", e => { if (e.target === hkModal) hkModal.classList.add("hidden"); });

    // Global Keyboard Shortcuts (Cmd+K, Shift+Esc, ?, Linear Queue triage)
    document.addEventListener("keydown", e => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        openCmdPalette();
        return;
      }
      if (e.key === "Escape" && !e.shiftKey) {
        hkModal?.classList.add("hidden");
        cmdModal?.classList.add("hidden");
        byokModal?.classList.add("hidden");
        reviewModal?.classList.add("hidden");
        document.getElementById("kit-modal")?.classList.add("hidden");
        document.getElementById("portfolio-modal")?.classList.add("hidden");
        return;
      }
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

    // ==================== FULL-SUITE SEO / AEO / GTM EVENT BINDINGS ====================
    document.getElementById("deep-crawl-btn")?.addEventListener("click", async () => {
      const btn = document.getElementById("deep-crawl-btn");
      btn.disabled = true;
      btn.textContent = "Crawling Site Graph...";
      try {
        const res = await fetch(`/api/v1/workspaces/${state.workspaceId}/seo/deep-crawl`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ max_pages: 16 }),
        });
        const d = await res.json();
        if (!res.ok) { showToast(d.error || "Deep crawl failed"); return; }
        showToast(`Deep crawled ${d.pages_crawled} pages — Site Health ${d.site_health_score}/100.`);
        await loadOverview(state.workspaceId);
      } finally {
        btn.disabled = false;
        btn.textContent = "Run Deep Site Crawl (Up to 16 Pages) \u2192";
      }
    });

    document.getElementById("seo-opt-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const q = document.getElementById("seo-opt-query")?.value.trim();
      const draft = document.getElementById("seo-opt-draft")?.value || "";
      const btn = document.getElementById("seo-opt-btn");
      btn.disabled = true;
      try {
        const res = await fetch(`/api/v1/workspaces/${state.workspaceId}/seo/optimize`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query: q, draft }),
        });
        const d = await res.json();
        if (!res.ok) { showToast(d.error || "Optimization failed"); return; }
        const b = document.getElementById("seo-opt-badge");
        if (b) {
          b.textContent = `Score ${d.optimization_score}/100 \u00b7 ${d.intent.intent}`;
          b.className = `badge ${d.optimization_score >= 70 ? "badge-ship" : "badge-amber"}`;
        }
        const out = document.getElementById("seo-opt-result");
        if (out) {
          out.innerHTML = `
            <div style="font-size:12.5px;margin-bottom:8px;">
              <strong>Intent:</strong> ${esc(d.intent.intent)} (${esc(d.intent.funnel)}) &middot; <strong>Entity Coverage:</strong> ${d.entity_coverage_pct}% &middot; <strong>Target Length:</strong> ${esc(d.recommended_word_range)}
            </div>
            ${d.cannibalization_warning ? `<div class="badge badge-block" style="margin-bottom:8px;">${esc(d.cannibalization_warning)}</div>` : ""}
            <div class="entity-pill-row">
              ${(d.entities || []).map(en => `<span class="badge ${en.covered ? "badge-ship" : "badge-neutral"}">${en.covered ? "\u2713 " : "+ "}${esc(en.term)}</span>`).join("")}
            </div>
            <pre class="code-diff" style="margin:8px 0 0;padding:10px 12px;font-size:11px;">${esc((d.recommended_outline || []).join("\n"))}</pre>`;
        }
        showToast(`SEO Content Score: ${d.optimization_score}/100 (${d.entity_coverage_pct}% entity coverage).`);
      } finally {
        btn.disabled = false;
      }
    });

    document.getElementById("pseo-batch-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const playbook = document.getElementById("pseo-playbook-select")?.value || "comparison";
      const targets = document.getElementById("pseo-targets-input")?.value || "";
      const btn = document.getElementById("pseo-batch-btn");
      btn.disabled = true;
      btn.textContent = "Compiling Batch...";
      try {
        const res = await fetch(`/api/v1/workspaces/${state.workspaceId}/seo/pseo/batch`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ playbook, targets }),
        });
        const d = await res.json();
        if (!res.ok) { showToast(d.error || "Batch failed"); return; }
        showToast(`Compiled ${d.batch.indexable_pages}/${d.batch.total_pages} indexable pages (${d.batch.max_category_ngram_overlap_pct}% 5-gram) & staged in Queue!`);
        await loadOverview(state.workspaceId);
      } finally {
        btn.disabled = false;
        btn.textContent = "Compile Anti-Thin Batch \u2192";
      }
    });

    document.getElementById("rag-grade-btn")?.addEventListener("click", async () => {
      const btn = document.getElementById("rag-grade-btn");
      btn.disabled = true;
      btn.textContent = "Grading Chunks...";
      try {
        const res = await fetch(`/api/v1/workspaces/${state.workspaceId}/aeo/rag-grade`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
        });
        const d = await res.json();
        if (res.ok) {
          showToast(`Graded ${d.total_chunks} live RAG chunks — avg extractability ${d.avg_extractability_score}/100.`);
          await loadOverview(state.workspaceId);
        }
      } finally {
        btn.disabled = false;
        btn.textContent = "Grade Live RAG Chunks \u2192";
      }
    });

    document.getElementById("toggle-prompt-panel-btn")?.addEventListener("click", () => {
      state.showFullPromptPanel = !state.showFullPromptPanel;
      renderScoreboard();
    });

    document.getElementById("copy-beacon-btn")?.addEventListener("click", () => {
      const snippet = `<script src="${window.location.origin}/beacon.js?w=${state.workspaceId}" async></script>`;
      navigator.clipboard?.writeText(snippet);
      showToast("Copied 1-line AI Referral Beacon <script> tag.");
    });

    document.getElementById("sim-beacon-btn")?.addEventListener("click", async () => {
      const res = await fetch("/api/t/beacon", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workspace_id: state.workspaceId, event: "signup", path: "/pricing", referrer: "https://perplexity.ai/search?q=best", value_usd: 199 }),
      });
      if (res.ok) {
        showToast("Recorded live Perplexity AI referral + $199 conversion attribution!");
        await loadOverview(state.workspaceId);
      }
    });

    document.getElementById("run-cycle-btn")?.addEventListener("click", async () => {
      const btn = document.getElementById("run-cycle-btn");
      btn.disabled = true;
      btn.textContent = "Running Cycle...";
      try {
        const res = await fetch(`/api/v1/workspaces/${state.workspaceId}/autopilot/run-cycle`, { method: "POST" });
        const d = await res.json();
        if (res.ok) {
          showToast(`Autopilot cycle complete (AEO ${d.run?.aeo_score}/100 · Deliv ${d.run?.deliverability_score ?? "--"}/100).`);
          await loadOverview(state.workspaceId);
        }
      } finally {
        btn.disabled = false;
        btn.textContent = "Run Autopilot Digest";
      }
    });

    document.getElementById("signal-scan-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const input = document.getElementById("signal-url-input");
      const btn = document.getElementById("signal-scan-btn");
      const url = input?.value.trim();
      if (!url) return;
      btn.disabled = true;
      btn.textContent = "Scanning...";
      try {
        const res = await fetch(`/api/v1/workspaces/${state.workspaceId}/gtm/signals/scan`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url, stage_sequence: true }),
        });
        const d = await res.json();
        if (!res.ok) { showToast(d.error || "Signal scan failed"); return; }
        input.value = "";
        showToast(`Verified ${d.signals.length} signal(s) on ${d.domain} (ICP ${d.icp_score}/100) — proof opener staged in Queue!`);
        await loadOverview(state.workspaceId);
      } finally {
        btn.disabled = false;
        btn.textContent = "Scan Signals \u2192";
      }
    });

    document.getElementById("full-deliv-btn")?.addEventListener("click", async () => {
      const btn = document.getElementById("full-deliv-btn");
      btn.disabled = true;
      btn.textContent = "Auditing DNS...";
      try {
        const res = await fetch(`/api/v1/workspaces/${state.workspaceId}/gtm/deliverability`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
        });
        const d = await res.json();
        if (res.ok) {
          showToast(`Deliverability Grade ${d.grade} (${d.deliverability_score}/100 · ${d.mail_provider}).`);
          await loadOverview(state.workspaceId);
        }
      } finally {
        btn.disabled = false;
        btn.textContent = "Run Full DNS Auth Audit \u2192";
      }
    });

    document.getElementById("crm-deal-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const company = document.getElementById("crm-company-input")?.value.trim();
      const valueUsd = Number(document.getElementById("crm-value-input")?.value || 0);
      const source = document.getElementById("crm-source-select")?.value;
      if (!company) return;
      const res = await fetch(`/api/v1/workspaces/${state.workspaceId}/gtm/deals`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ company, value_usd: valueUsd, source, stage: "qualified" }),
      });
      if (res.ok) {
        document.getElementById("crm-company-input").value = "";
        document.getElementById("crm-value-input").value = "";
        showToast(`Added $${valueUsd.toLocaleString()} deal (${company}) attributed to ${source}.`);
        await loadOverview(state.workspaceId);
      }
    });

    // ==================== WAVE 3 & 4 EXECUTION CONNECTORS & AGENCY OS BINDINGS ====================
    const portfolioModal = document.getElementById("portfolio-modal");
    async function openPortfolioModal() {
      const body = document.getElementById("portfolio-modal-body");
      if (body) body.innerHTML = `<div class="mono" style="font-size:12px;color:var(--ink-muted);padding:12px 0;">Loading multi-client executive rollup...</div>`;
      portfolioModal?.classList.remove("hidden");
      try {
        const res = await fetch("/api/v1/agency/portfolio");
        const p = await res.json();
        if (!res.ok) {
          if (body) body.innerHTML = `<div style="color:var(--status-err);font-size:13px;">${esc(p.error || "Failed to load portfolio")}</div>`;
          return;
        }
        if (body) {
          body.innerHTML = `
            <div class="kpi-grid" style="margin-bottom:16px;">
              <div class="kpi-card"><div class="cell-kicker"><span>Client Workspaces</span><span class="badge badge-ship">Live</span></div><div class="kpi-val">${esc(p.total_workspaces)}</div><div class="mono" style="font-size:11px;color:var(--ink-muted);">Isolated per session</div></div>
              <div class="kpi-card"><div class="cell-kicker"><span>Avg AI Readiness</span><span class="badge badge-emerald">AEO</span></div><div class="kpi-val">${esc(p.avg_aeo_score)}</div><div class="mono" style="font-size:11px;color:var(--ink-muted);">Across active portfolio</div></div>
              <div class="kpi-card"><div class="cell-kicker"><span>Total Open Pipeline</span><span class="badge badge-neutral">CRM</span></div><div class="kpi-val">$${Number(p.total_open_pipeline_usd || 0).toLocaleString()}</div><div class="mono" style="font-size:11px;color:var(--ink-muted);">Won: $${Number(p.total_closed_won_usd || 0).toLocaleString()}</div></div>
              <div class="kpi-card"><div class="cell-kicker"><span>AI Referral Sessions</span><span class="badge badge-neutral">Beacon</span></div><div class="kpi-val">${esc(p.total_ai_referrals || 0)}</div><div class="mono" style="font-size:11px;color:var(--ink-muted);">ChatGPT / Perplexity / Claude</div></div>
            </div>
            <div style="overflow-x:auto;border:1px solid var(--line);border-radius:12px;">
              <table class="crawl-table">
                <thead>
                  <tr><th>Workspace</th><th>AEO / SEO</th><th>X-Ray / DNS</th><th>Queue</th><th>Pipeline</th><th>Action</th></tr>
                </thead>
                <tbody>
                  ${(p.workspaces || []).map(w => `
                    <tr>
                      <td><strong>${esc(w.brand_name)}</strong><div class="mono" style="font-size:11px;color:var(--ink-muted);">${esc(w.domain)} &middot; ${esc(w.category)}</div></td>
                      <td class="mono"><strong>${w.aeo_score ?? "--"}</strong> / ${w.seo_score ?? "--"}</td>
                      <td class="mono"><span class="badge badge-neutral">${esc(w.xray_grade)}</span> &middot; DNS ${esc(w.deliverability_grade)}</td>
                      <td class="mono">${w.shipped_actions} shipped &middot; ${w.pending_actions} pending</td>
                      <td class="mono">$${Number(w.open_pipeline_usd || 0).toLocaleString()}</td>
                      <td style="white-space:nowrap;">
                        <button type="button" class="btn btn-dark btn-xs" data-portfolio-switch="${esc(w.workspace_id)}">${w.workspace_id === state.workspaceId ? "Active" : "Switch \u2192"}</button>
                        ${w.latest_review_url ? `<a href="${esc(w.latest_review_url)}" target="_blank" rel="noopener" class="btn btn-ghost btn-xs">Review &nearr;</a>` : ""}
                      </td>
                    </tr>`).join("")}
                </tbody>
              </table>
            </div>`;
          body.querySelectorAll("[data-portfolio-switch]").forEach(btn => {
            btn.addEventListener("click", async () => {
              const id = btn.dataset.portfolioSwitch;
              portfolioModal?.classList.add("hidden");
              if (id && id !== state.workspaceId) {
                state.workspaceId = id;
                state.selectedCardId = null;
                const sel = document.getElementById("workspace-select");
                if (sel) sel.value = id;
                await loadOverview(id);
                showToast("Switched active client workspace.");
              }
            });
          });
        }
      } catch (err) {
        if (body) body.innerHTML = `<div style="color:var(--status-err);font-size:13px;">${esc(err.message)}</div>`;
      }
    }
    document.getElementById("open-portfolio-btn")?.addEventListener("click", openPortfolioModal);
    document.getElementById("portfolio-modal-close")?.addEventListener("click", () => portfolioModal?.classList.add("hidden"));
    portfolioModal?.addEventListener("click", e => { if (e.target === portfolioModal) portfolioModal.classList.add("hidden"); });

    // Live Google PageSpeed Insights v5 / Real Core Web Vitals
    document.getElementById("cwv-live-btn")?.addEventListener("click", async () => {
      const btn = document.getElementById("cwv-live-btn");
      btn.disabled = true;
      btn.textContent = "Querying Google PSI...";
      try {
        const res = await fetch(`/api/v1/workspaces/${state.workspaceId}/seo/cwv-live`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
        });
        const d = await res.json();
        if (!res.ok) { showToast(d.error || "Google PSI failed"); return; }
        showToast(d.live_google_psi
          ? `Live Google PSI (Mobile): Perf ${d.performance_score}/100 · LCP ${d.lcp} · CLS ${d.cls}`
          : (d.note || "Google PSI quota note displayed."));
        await loadOverview(state.workspaceId);
      } finally {
        btn.disabled = false;
        btn.textContent = "Live Google CWV (PSI)";
      }
    });

    // Consolidated Single-Vendor Creator Invoice PDF & CSV Export (0% Marqit Fee)
    document.getElementById("gen-invoice-btn")?.addEventListener("click", async () => {
      const btn = document.getElementById("gen-invoice-btn");
      btn.disabled = true;
      try {
        const res = await fetch(`/api/v1/workspaces/${state.workspaceId}/ugc/invoice`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
        });
        const d = await res.json();
        if (!res.ok) { showToast(d.error || "Invoice generation failed"); return; }
        navigator.clipboard?.writeText(d.invoice_url);
        window.open(d.invoice_url, "_blank", "noopener");
        showToast(`Invoice ${d.invoice_number} ($${Number(d.total_usd || 0).toFixed(2)}, $0.00 fee) opened & copied!`);
      } finally {
        btn.disabled = false;
      }
    });

    document.getElementById("export-deals-csv-btn")?.addEventListener("click", async () => {
      const res = await fetch(`/api/v1/workspaces/${state.workspaceId}/ugc/invoice`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const d = await res.json();
      if (res.ok && d.csv) {
        const dom = state.overview?.brand_dna?.domain || "marqit";
        downloadTextFile(`${dom}-creator-payouts-1099.csv`, d.csv);
        showToast(`Exported ${dom}-creator-payouts-1099.csv (W-9 & FTC status included).`);
      }
    });

    // 1-Click Live GitHub PR Bot (Session-only PAT via header, never stored on server)
    async function runGithubPrConnector(dryRun) {
      const ownerIn = document.getElementById("gh-owner-input");
      const repoIn = document.getElementById("gh-repo-input");
      const branchIn = document.getElementById("gh-branch-input");
      const patIn = document.getElementById("gh-pat-input");
      const out = document.getElementById("gh-pr-output");
      const domSlug = (state.overview?.brand_dna?.domain || "marqit").replace(/[^a-z0-9]+/gi, "-").toLowerCase();
      const owner = (ownerIn?.value.trim() || (dryRun ? "acme" : ""));
      const repo = (repoIn?.value.trim() || (dryRun ? `${domSlug}-web` : ""));
      const baseBranch = branchIn?.value.trim() || "main";
      const token = patIn?.value.trim() || "";
      if (!owner || !repo) { showToast("Enter GitHub owner and repository name."); return; }
      const headers = { "Content-Type": "application/json" };
      if (token && !dryRun) headers["X-Marqit-Github-Token"] = token;
      const res = await fetch(`/api/v1/workspaces/${state.workspaceId}/connectors/github/open-pr`, {
        method: "POST",
        headers,
        body: JSON.stringify({ owner, repo, base_branch: baseBranch, dry_run: Boolean(dryRun || !token) }),
      });
      const data = await res.json();
      if (out) {
        out.classList.remove("hidden");
        out.textContent = JSON.stringify(data, null, 2);
      }
      if (!res.ok) { showToast(data.error || "GitHub PR Bot failed"); return; }
      if (data.mode === "live_pr_opened" && data.pr_url) {
        navigator.clipboard?.writeText(data.pr_url);
        showToast(`Opened live GitHub PR #${data.pr_number} (${data.committed_files?.length || 5} files) & copied URL!`);
        await loadOverview(state.workspaceId);
      } else {
        showToast(`GitHub PR Dry-Run ready (${data.files?.length || 5} Agentic Kit files on ${data.repo}).`);
      }
    }
    document.getElementById("gh-pr-dry-btn")?.addEventListener("click", () => runGithubPrConnector(true));
    document.getElementById("gh-pr-form")?.addEventListener("submit", (e) => { e.preventDefault(); runGithubPrConnector(false); });

    // Real BYOK Email Dispatch (Resend / Postmark — Fail-Closed DNC + RFC 8058 + Anti-Slop)
    async function runEmailConnector(dryRun) {
      const provider = document.getElementById("em-provider")?.value || "resend";
      const apiKey = document.getElementById("em-key-input")?.value.trim() || "";
      const dom = state.overview?.brand_dna?.domain || "marqit.si";
      const from = document.getElementById("em-from-input")?.value.trim() || (dryRun ? `founder@${dom}` : "");
      const to = document.getElementById("em-to-input")?.value.trim() || (dryRun ? "buyer@example.com" : "");
      const subject = document.getElementById("em-subject-input")?.value.trim() || (dryRun ? `Quick AI search note for ${dom}` : "");
      const text = document.getElementById("em-body-input")?.value.trim() || (dryRun ? `Hi — noticed your site is missing /llms.txt and structured JSON-LD for AI search bots. Happy to share the 3-minute fix kit if useful.` : "");
      const out = document.getElementById("em-output");
      const headers = { "Content-Type": "application/json" };
      if (apiKey && !dryRun) headers["X-Marqit-Email-Key"] = apiKey;
      const res = await fetch(`/api/v1/workspaces/${state.workspaceId}/connectors/email/send`, {
        method: "POST",
        headers,
        body: JSON.stringify({ provider, from, to, subject, text, dry_run: Boolean(dryRun || !apiKey) }),
      });
      const data = await res.json();
      if (out) {
        out.classList.remove("hidden");
        out.textContent = JSON.stringify(data, null, 2);
      }
      if (!res.ok) { showToast(data.error || "Email dispatch blocked"); return; }
      if (data.mode === "live_sent") {
        showToast(`Sent live via ${data.provider.toUpperCase()} ($0 markup · ID ${data.message_id}).`);
        await loadOverview(state.workspaceId);
      } else {
        showToast(`Email Dry-Run CLEAR — DNC passed, RFC 8058 headers attached (${data.word_count} words).`);
      }
    }
    document.getElementById("em-dry-btn")?.addEventListener("click", () => runEmailConnector(true));
    document.getElementById("email-dispatch-form")?.addEventListener("submit", (e) => { e.preventDefault(); runEmailConnector(false); });

    // Zero-Code Hosted Agentic Web Proxy Copy Snippet
    document.getElementById("copy-proxy-snippet-btn")?.addEventListener("click", () => {
      const dom = state.overview?.brand_dna?.domain || "marqit.si";
      const base = `${window.location.origin}/proxy/${encodeURIComponent(dom)}`;
      const snippet = [
        `<link rel="alternate" type="text/markdown" href="${base}/llms-full.txt" title="LLM Context" />`,
        `<link rel="alternate" type="application/json" href="${base}/ai-business.json" title="AI Business Manifest" />`,
      ].join("\n");
      navigator.clipboard?.writeText(snippet);
      showToast(`Copied 1-line Hosted Agentic Proxy <link> tags for ${dom}!`);
    });

    // Direct CMS Draft Publisher (WordPress REST / Webflow CMS v2 / Webhook — Always Draft-Only)
    async function runCmsConnector(dryRun) {
      const platform = document.getElementById("cms-platform")?.value || "wordpress";
      const token = document.getElementById("cms-token-input")?.value.trim() || "";
      const endpointUrl = document.getElementById("cms-endpoint-input")?.value.trim() || "";
      const title = document.getElementById("cms-title-input")?.value.trim() || `${state.overview?.brand_dna?.brand_name || "Brand"} AI Search Comparison Guide`;
      const out = document.getElementById("cms-output");
      const headers = { "Content-Type": "application/json" };
      if (token && !dryRun) headers["X-Marqit-Cms-Token"] = token;
      const res = await fetch(`/api/v1/workspaces/${state.workspaceId}/connectors/cms/publish`, {
        method: "POST",
        headers,
        body: JSON.stringify({ platform, endpoint_url: endpointUrl, title, body: state.pendingCmsBody || undefined, dry_run: Boolean(dryRun || !endpointUrl) }),
      });
      const data = await res.json();
      if (out) {
        out.classList.remove("hidden");
        out.textContent = JSON.stringify(data, null, 2);
      }
      if (!res.ok) { showToast(data.error || "CMS draft push failed"); return; }
      showToast(data.mode === "live_draft_published"
        ? `Pushed live DRAFT to ${platform.toUpperCase()} (HTTP ${data.status}).`
        : `CMS Draft JSON preview ready (${platform} · enforced draft_only).`);
    }
    document.getElementById("cms-dry-btn")?.addEventListener("click", () => runCmsConnector(true));
    document.getElementById("cms-pub-form")?.addEventListener("submit", (e) => { e.preventDefault(); runCmsConnector(false); });

    // ==================== WAVE 5: SELF-HEALING MONITOR, PROMPT LAB, LIVE VALIDATOR & PORTABLE EXPORT ====================
    document.getElementById("monitor-toggle-btn")?.addEventListener("click", async () => {
      const currentlyOn = Boolean(state.overview?.monitor?.enabled);
      const res = await fetch(`/api/v1/workspaces/${state.workspaceId}/monitor`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: !currentlyOn }),
      });
      if (res.ok) {
        showToast(!currentlyOn ? "24/7 Autonomous Self-Healing Monitor ENABLED." : "Paused 24/7 Monitor.");
        await loadOverview(state.workspaceId);
      }
    });

    document.getElementById("monitor-check-btn")?.addEventListener("click", async () => {
      const btn = document.getElementById("monitor-check-btn");
      btn.disabled = true;
      btn.textContent = "Checking Invariants...";
      try {
        const res = await fetch(`/api/v1/workspaces/${state.workspaceId}/monitor/check`, { method: "POST" });
        const d = await res.json();
        if (res.ok && d.check) {
          showToast(d.staged_card_id
            ? `Drift Alert (${d.check.status}): staged Urgent Self-Healing Fix Card in Queue!`
            : `Drift Check complete (${d.check.status} · HTTP ${d.check.http_status}).`);
          await loadOverview(state.workspaceId);
        }
      } finally {
        btn.disabled = false;
        btn.textContent = "Run Drift Check Now \u2192";
      }
    });

    document.getElementById("custom-prompt-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const pIn = document.getElementById("custom-prompt-input");
      const iIn = document.getElementById("custom-prompt-intent");
      const prompt = pIn?.value.trim() || "";
      const intent = iIn?.value.trim() || "Custom Buyer Query";
      if (!prompt) return;
      const res = await fetch(`/api/v1/workspaces/${state.workspaceId}/aeo/custom-prompts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, intent }),
      });
      const d = await res.json();
      if (!res.ok) { showToast(d.error || "Could not add prompt"); return; }
      pIn.value = "";
      if (iIn) iIn.value = "";
      showToast("Added custom buyer prompt to AI Citation Probe panel!");
      await loadOverview(state.workspaceId);
    });

    document.getElementById("val-load-current-btn")?.addEventListener("click", () => {
      const aeo = state.overview?.latest_audit?.aeo || {};
      const rIn = document.getElementById("val-robots-input");
      const sIn = document.getElementById("val-schema-input");
      if (rIn) rIn.value = aeo.generated_robots_patch || "User-agent: OAI-SearchBot\nAllow: /\nUser-agent: PerplexityBot\nAllow: /\nUser-agent: GPTBot\nDisallow: /\n";
      if (sIn) sIn.value = JSON.stringify(aeo.generated_jsonld || {}, null, 2);
      showToast("Loaded active workspace robots.txt & Schema.org JSON-LD into validator.");
    });

    document.getElementById("val-run-btn")?.addEventListener("click", async () => {
      const rTxt = document.getElementById("val-robots-input")?.value || "";
      const sTxt = document.getElementById("val-schema-input")?.value || "";
      const badge = document.getElementById("val-status-badge");
      const box = document.getElementById("val-result-box");
      if (!rTxt.trim() && !sTxt.trim()) {
        document.getElementById("val-load-current-btn")?.click();
      }
      const res = await fetch(`/api/v1/workspaces/${state.workspaceId}/aeo/validate-assets`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          robots_txt: document.getElementById("val-robots-input")?.value || "",
          json_ld: document.getElementById("val-schema-input")?.value || "",
        }),
      });
      const d = await res.json();
      if (!res.ok) { showToast(d.error || "Validation failed"); return; }
      if (badge) {
        badge.textContent = `Verdict: ${d.overall_status}`;
        badge.className = `badge ${d.overall_status === "PASS" ? "badge-ship" : d.overall_status === "FIX" ? "badge-amber" : "badge-block"}`;
      }
      if (box) {
        box.classList.remove("hidden");
        const robHtml = d.robots
          ? `<div style="margin-bottom:8px;"><strong>robots.txt (RFC 9309):</strong> <span class="badge ${d.robots.status === "PASS" ? "badge-ship" : "badge-block"}">${esc(d.robots.status)}</span> &middot; Search Bots ${d.robots.search_bots_allowed}/${d.robots.search_bots_total} allowed &middot; Training Opt-Outs ${d.robots.training_bots_opted_out}/${d.robots.training_bots_total}${d.robots.issues.length ? `<div style="color:var(--status-warn);margin-top:4px;">${d.robots.issues.map(i => `&bull; ${esc(i)}`).join("<br/>")}</div>` : ""}</div>`
          : "";
        const schHtml = d.schema
          ? `<div><strong>Schema.org JSON-LD:</strong> <span class="badge ${d.schema.status === "PASS" ? "badge-ship" : d.schema.status === "BLOCK" ? "badge-block" : "badge-amber"}">${esc(d.schema.status)} (${d.schema.schema_score}/100)</span> &middot; Types: <code>${esc((d.schema.detected_types || []).join(", ") || "none")}</code> &middot; FAQs: ${d.schema.faq_question_count}${d.schema.issues.length ? `<div style="color:var(--status-warn);margin-top:4px;">${d.schema.issues.map(i => `&bull; ${esc(i)}`).join("<br/>")}</div>` : ""}</div>`
          : "";
        box.innerHTML = robHtml + schHtml;
      }
      showToast(`Live Asset Validator: ${d.overall_status}`);
    });

    document.getElementById("export-ws-json-btn")?.addEventListener("click", () => {
      if (!state.workspaceId) return;
      window.location.href = `/api/v1/workspaces/${state.workspaceId}/export/json`;
      showToast("Downloading full portable workspace JSON backup (zero lock-in)...");
    });

    loadWorkspaces();
    loadSkills();
  }
})();
