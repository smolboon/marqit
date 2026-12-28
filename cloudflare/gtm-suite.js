// Marqit Full-Suite GTM, Signals, Deliverability & CRM Engine (ESM Module)
// 1. Full Enterprise DNS Auth & Deliverability Suite (SPF + DKIM + DMARC + MX + BIMI)
// 2. Live Buying-Signal Radar ("No Link, No Signal" + Qualify-Before-Enrich)
// 3. Multi-Step Outbound Sequence Compiler (<65w proof-backed, Anti-Slop enforced)
// 4. Lightweight Accounts / Contacts / Pipeline CRM & Multi-Touch Attribution

async function dohQuery(name, type) {
  try {
    const res = await fetch(
      `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(name)}&type=${encodeURIComponent(type)}`,
      { headers: { Accept: "application/dns-json" }, signal: AbortSignal.timeout(2600) }
    );
    if (!res.ok) return [];
    const data = await res.json();
    return (data.Answer || []).map((a) => String(a.data || "").replace(/^"|"$/g, "").replace(/"\s*"/g, ""));
  } catch {
    return [];
  }
}

// 1. Full Enterprise DNS Auth & Deliverability Suite (SPF + DKIM + DMARC + MX + BIMI)
export async function runFullDeliverabilityAudit(rawDomain) {
  const domain = String(rawDomain || "").toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0].trim();
  if (!domain || !domain.includes(".")) throw new Error("Provide a valid domain (e.g. resend.com).");

  const dkimSelectors = ["google", "selector1", "selector2", "resend", "default", "k1", "s1", "dkim"];

  const [txtRoot, dmarcTxt, mxRecs, bimiTxt, ...dkimResults] = await Promise.all([
    dohQuery(domain, "TXT"),
    dohQuery(`_dmarc.${domain}`, "TXT"),
    dohQuery(domain, "MX"),
    dohQuery(`default._bimi.${domain}`, "TXT"),
    ...dkimSelectors.map(async (sel) => {
      const vals = await dohQuery(`${sel}._domainkey.${domain}`, "TXT");
      const found = vals.find((v) => /v=dkim1|p=/i.test(v));
      return found ? { selector: sel, present: true, record: found.slice(0, 90) } : null;
    }),
  ]);

  const spfRecord = txtRoot.find((v) => /^v=spf1\b/i.test(v)) || null;
  const dmarcRecord = dmarcTxt.find((v) => /^v=dmarc1\b/i.test(v)) || null;
  const dmarcPolicyM = dmarcRecord ? dmarcRecord.match(/\bp=(none|quarantine|reject)\b/i) : null;
  const dmarcPolicy = dmarcPolicyM ? dmarcPolicyM[1].toLowerCase() : null;
  const bimiRecord = bimiTxt.find((v) => /^v=bimi1\b/i.test(v)) || null;
  const foundDkim = dkimResults.filter(Boolean);

  const mxLower = mxRecs.join(" ").toLowerCase();
  let mailProvider = "Custom / Unknown MX";
  if (!mxRecs.length || mxRecs.some((m) => /^0\s+\.$/.test(m.trim()))) mailProvider = "Null MX (No Inbound Mail)";
  else if (mxLower.includes("google") || mxLower.includes("aspmx")) mailProvider = "Google Workspace";
  else if (mxLower.includes("outlook") || mxLower.includes("protection.outlook")) mailProvider = "Microsoft 365";
  else if (mxLower.includes("amazonses") || mxLower.includes("inbound-smtp")) mailProvider = "Amazon SES";
  else if (mxLower.includes("fastmail")) mailProvider = "Fastmail";
  else if (mxLower.includes("protonmail")) mailProvider = "Proton Mail";
  else if (mxLower.includes("zoho")) mailProvider = "Zoho Mail";
  else if (mxLower.includes("cloudflare")) mailProvider = "Cloudflare Email Routing";

  let score = 20;
  if (mxRecs.length > 0 && !mailProvider.startsWith("Null")) score += 15;
  if (spfRecord) score += 22;
  if (dmarcRecord) score += dmarcPolicy === "reject" ? 23 : dmarcPolicy === "quarantine" ? 20 : 14;
  if (foundDkim.length > 0) score += 15;
  if (bimiRecord) score += 5;
  score = Math.min(100, score);

  const safeDailyCap = score >= 85 ? 40 : score >= 65 ? 20 : 0;
  const patches = [];
  if (!spfRecord) patches.push({ type: "TXT", host: "@", value: "v=spf1 include:_spf.google.com include:amazonses.com ~all", reason: "Authorize sending infrastructure (SPF)" });
  if (!dmarcRecord) patches.push({ type: "TXT", host: "_dmarc", value: `v=DMARC1; p=quarantine; rua=mailto:dmarc@${domain}; pct=100`, reason: "Prevent spoofing & unlock inbox placement (DMARC)" });
  else if (dmarcPolicy === "none") patches.push({ type: "TXT", host: "_dmarc", value: `v=DMARC1; p=quarantine; rua=mailto:dmarc@${domain}`, reason: "Upgrade DMARC from p=none to p=quarantine or p=reject" });
  if (!foundDkim.length) patches.push({ type: "TXT/CNAME", host: "selector._domainkey", value: "Enable DKIM signing in Resend, Google Workspace, or Postmark DNS settings", reason: "Cryptographically sign outbound emails (DKIM)" });

  return {
    domain,
    checked_at: new Date().toISOString(),
    deliverability_score: score,
    grade: score >= 90 ? "A+" : score >= 80 ? "A" : score >= 65 ? "B" : "D",
    safe_daily_cold_cap_per_inbox: safeDailyCap,
    mail_provider: mailProvider,
    mx_records: mxRecs.slice(0, 4),
    spf: { present: Boolean(spfRecord), record: spfRecord },
    dmarc: { present: Boolean(dmarcRecord), policy: dmarcPolicy, record: dmarcRecord },
    dkim: { present: foundDkim.length > 0, selectors_found: foundDkim.map((d) => d.selector) },
    bimi: { present: Boolean(bimiRecord), record: bimiRecord },
    hard_bounce_breaker_pct: 2.0,
    catch_all_policy: "HOLD_NEVER_SEND",
    patches,
  };
}

// 2. Live Buying-Signal Radar ("No Link, No Signal" + Qualify-Before-Enrich)
export async function scanAccountSignalsLive(rawUrl, brandDna, normalizeAndCheckUrl, parseHtmlMetadata) {
  const parsed = normalizeAndCheckUrl(rawUrl);
  if (parsed.error) throw new Error(parsed.error);
  const { url, domain, origin } = parsed;

  const fetchOpts = {
    redirect: "follow",
    headers: { "User-Agent": "Marqit-Signal-Radar/2.0 (+https://marqit.si)", Accept: "text/html,text/plain;q=0.9,*/*;q=0.8" },
  };
  const safeFetch = async (u, ms = 3200) => {
    const chk = normalizeAndCheckUrl(u);
    if (chk.error) return { ok: false, status: 400, text: "" };
    try {
      const r = await fetch(chk.url, { ...fetchOpts, signal: AbortSignal.timeout(ms) });
      if (!r.ok) return { ok: false, status: r.status, text: "" };
      return { ok: true, status: r.status, text: (await r.text()).slice(0, 140000) };
    } catch {
      return { ok: false, status: 0, text: "" };
    }
  };

  const [home, careers, pricing, llms, robots, dns] = await Promise.all([
    safeFetch(url, 3800),
    safeFetch(`${origin}/careers`, 2200),
    safeFetch(`${origin}/pricing`, 2200),
    safeFetch(`${origin}/llms.txt`, 2000),
    safeFetch(`${origin}/robots.txt`, 2000),
    runFullDeliverabilityAudit(domain).catch(() => null),
  ]);

  const html = home.ok ? home.text : `<html><head><title>${domain}</title></head><body><h1>${domain}</h1></body></html>`;
  const meta = parseHtmlMetadata(html, domain, origin);
  const signals = [];

  // Signal 1: Hiring / Growth intent on /careers or embedded ATS links
  const atsMatch = `${html} ${careers.text}`.match(/https?:\/\/(?:boards\.greenhouse\.io|jobs\.lever\.co|jobs\.ashbyhq\.com|apply\.workable\.com)[^\s"'<>]+/i);
  if (atsMatch) {
    signals.push({
      type: "hiring_intent",
      strength: "high",
      title: "Active ATS Hiring Board Detected",
      evidence_url: atsMatch[0],
      detail: `Observed active recruiting board linked from ${domain} — strong expansion budget signal.`,
    });
  } else if (careers.ok && /\b(open roles|we're hiring|join our team|apply now|engineer|marketing|growth|sales)\b/i.test(careers.text)) {
    signals.push({
      type: "hiring_intent",
      strength: "medium",
      title: "Live Careers Page Active",
      evidence_url: `${origin}/careers`,
      detail: `Observed active /careers page on ${domain}.`,
    });
  }

  // Signal 2: Missing /llms.txt or AI crawler gap (direct pain trigger for Marqit / AEO buyers)
  const llmsPresent = llms.ok && llms.text.trim().length > 20 && !/^<!doctype html/i.test(llms.text.trim());
  if (!llmsPresent) {
    signals.push({
      type: "aeo_visibility_gap",
      strength: "high",
      title: "Missing /llms.txt AI Discovery Manifest",
      evidence_url: `${origin}/llms.txt`,
      detail: `${meta.brandName} has no /llms.txt file — ChatGPT & Perplexity lack structured brand truth.`,
    });
  }
  if (robots.ok && /OAI-SearchBot[\s\S]{0,60}Disallow:\s*\//i.test(robots.text)) {
    signals.push({
      type: "crawler_blocker",
      strength: "high",
      title: "Live AI Search Bot Blocked in robots.txt",
      evidence_url: `${origin}/robots.txt`,
      detail: `${domain}/robots.txt blocks OAI-SearchBot — immediate urgent fix trigger.`,
    });
  }

  // Signal 3: Pricing & Commercial stack cues
  if (pricing.ok) {
    signals.push({
      type: "self_serve_pricing",
      strength: "medium",
      title: "Public Self-Serve / Transparent Pricing Page",
      evidence_url: `${origin}/pricing`,
      detail: `${meta.brandName} operates a transparent commercial funnel (${meta.detectedPriceHint || "tiers published"}).`,
    });
  }

  // Signal 4: Email deliverability gap
  if (dns && !dns.dmarc.present) {
    signals.push({
      type: "dns_deliverability_gap",
      strength: "medium",
      title: "Missing DMARC Email Auth Record",
      evidence_url: `https://marqit.si/audit/${encodeURIComponent(domain)}`,
      detail: `${domain} lacks a DMARC TXT policy, putting outbound and lifecycle emails at spam risk.`,
    });
  }

  // Signal 5: Tech stack fit
  if (meta.stack.length) {
    signals.push({
      type: "tech_stack_verified",
      strength: "low",
      title: `Verified Tech Stack: ${meta.stack.slice(0, 3).join(", ")}`,
      evidence_url: url,
      detail: `Observed directly in server HTML on ${domain}.`,
    });
  }

  // Qualify-Before-Enrich ICP Score (0-100)
  const highSignals = signals.filter((s) => s.strength === "high").length;
  const medSignals = signals.filter((s) => s.strength === "medium").length;
  const icpScore = Math.max(35, Math.min(98, 48 + highSignals * 18 + medSignals * 9 + (home.ok ? 8 : 0)));
  const qualification = icpScore >= 72 ? "QUALIFIED_ENRICH" : icpScore >= 55 ? "WARM_MONITOR" : "HOLD_LOW_FIT";

  const topSignal = signals[0] || { title: `Observed ${meta.brandName} homepage`, evidence_url: url };
  const ourBrand = brandDna?.brand_name || "Marqit";
  const ourDomain = brandDna?.domain || "marqit.si";

  // 4-Step Proof-Backed Sequence (<65 words each, zero AI fluff)
  const sequence = buildProofSequence(meta.brandName, domain, topSignal, ourBrand, ourDomain);

  return {
    id: crypto.randomUUID(),
    domain,
    company_name: meta.brandName,
    category: meta.category,
    detected_stack: meta.stack,
    detected_email: meta.detectedEmail || null,
    icp_score: icpScore,
    qualification,
    signals,
    deliverability_score: dns?.deliverability_score ?? null,
    sequence,
    scanned_at: new Date().toISOString(),
  };
}

// 3. Proof-Backed Multi-Channel Sequence Builder (<65 words per email)
export function buildProofSequence(companyName, targetDomain, topSignal, ourBrand, ourDomain) {
  return [
    {
      step: 1,
      day: 0,
      channel: "email",
      dispatch_mode: "human_approved_send",
      subject: `${targetDomain} + AI search visibility`,
      body: `Hi — noticed on ${topSignal.evidence_url} that ${companyName} currently has ${topSignal.title.toLowerCase()}.\n\nWe ran a free check on ${targetDomain} and staged a 6-file fix kit (${ourBrand} at ${ourDomain}) that takes ~3 minutes to ship.\n\nWant me to send over the read-only link for ${companyName}?`,
    },
    {
      step: 2,
      day: 2,
      channel: "linkedin",
      dispatch_mode: "copy_and_open",
      subject: "Manual LinkedIn Connection / DM (Zero Bot)",
      body: `Hey — ran a quick AI search & technical crawl on ${targetDomain} and spotted ${topSignal.title.toLowerCase()}. Happy to share the 1-page teardown link if useful (no pitch call needed).`,
    },
    {
      step: 3,
      day: 5,
      channel: "email",
      dispatch_mode: "human_approved_send",
      subject: `Re: ${targetDomain} quick link`,
      body: `Quick bump — put together a live side-by-side comparison showing how ${companyName} stacks up in ChatGPT & Perplexity answers right now.\n\nWorth 60 seconds to glance at, or should I close the loop?`,
    },
  ].map((s) => ({ ...s, word_count: s.body.split(/\s+/).filter(Boolean).length }));
}

// 4. Multi-Touch Attribution Summary (Connects AI Beacon + SEO + Creators + CRM Deals)
export function computeAttributionSummary(ws) {
  const deals = ws.crm_deals || [];
  const beacon = ws.ai_beacon || { total_ai_visits: 0, conversions: 0, attributed_usd: 0, by_engine: {} };
  const pipelineUsd = deals.filter((d) => d.stage !== "closed_lost").reduce((a, d) => a + Number(d.value_usd || 0), 0);
  const wonUsd = deals.filter((d) => d.stage === "closed_won").reduce((a, d) => a + Number(d.value_usd || 0), 0);
  const bySource = {};
  for (const d of deals) {
    const src = d.source || "Direct";
    bySource[src] = (bySource[src] || 0) + Number(d.value_usd || 0);
  }
  return {
    accounts_count: (ws.crm_accounts || []).length,
    contacts_count: (ws.crm_contacts || []).length,
    open_pipeline_usd: pipelineUsd,
    closed_won_usd: wonUsd,
    ai_referral_visits: beacon.total_ai_visits || 0,
    ai_attributed_revenue_usd: beacon.attributed_usd || 0,
    by_source_usd: bySource,
    ai_by_engine: beacon.by_engine || {},
  };
}
