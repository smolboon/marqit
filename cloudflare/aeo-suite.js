// Marqit Full-Suite AEO & Agentic Web Engine (ESM Module)
// 1. Chunk-Level RAG Passage Extractability Grader + Answer Capsule Rewriter
// 2. Full-Funnel 15-Prompt Multi-Engine Share-of-Voice Compiler
// 3. Citation Source Reverse-Engineering ("Own the Sources AI Actually Cites")
// 4. AI Hallucination & Fact-Drift Firewall
// 5. Privacy-First 1-Line AI Referral & Bot Attribution Beacon (/beacon.js)

const AI_REFERRER_DOMAINS = [
  { host: "chatgpt.com", engine: "ChatGPT Search" },
  { host: "chat.openai.com", engine: "ChatGPT" },
  { host: "perplexity.ai", engine: "Perplexity" },
  { host: "claude.ai", engine: "Claude" },
  { host: "gemini.google.com", engine: "Google Gemini" },
  { host: "copilot.microsoft.com", engine: "Microsoft Copilot" },
  { host: "grok.com", engine: "Grok" },
  { host: "you.com", engine: "You.com" },
  { host: "phind.com", engine: "Phind" },
];

function stripTagsClean(html) {
  return String(html || "")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;|&rsquo;|&lsquo;/gi, "'")
    .replace(/&ldquo;|&rdquo;/gi, '"')
    .replace(/&mdash;|&ndash;/gi, "—")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// 1. Chunk-Level RAG Extractability & Passage Optimizer
export function gradeRagPassages(html, domain, brandName, oneLiner = "") {
  const src = String(html || "");
  const cleanBody = src
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<nav[\s\S]*?<\/nav>/gi, "")
    .replace(/<footer[\s\S]*?<\/footer>/gi, "");

  // Split by semantic headings (H1/H2/H3) to mirror RAG chunkers
  const rawSections = cleanBody.split(/(?=<h[1-3]\b[^>]*>)/i).filter((s) => stripTagsClean(s).length > 35);
  const chunks = [];
  const brandLower = String(brandName || domain).toLowerCase();

  for (let i = 0; i < Math.min(8, rawSections.length); i++) {
    const sec = rawSections[i];
    const hMatch = sec.match(/<h([1-3])\b[^>]*>([\s\S]*?)<\/h\1>/i);
    const heading = hMatch ? stripTagsClean(hMatch[2]).slice(0, 90) : (i === 0 ? "Hero / Above-the-Fold Lead" : `Section ${i + 1}`);
    const bodyText = stripTagsClean(hMatch ? sec.slice(hMatch[0].length) : sec);
    const words = bodyText.split(/\s+/).filter(Boolean);
    const wordCount = words.length;
    if (wordCount < 12 && i > 0) continue;

    const firstWord = (words[0] || "").toLowerCase().replace(/[^a-z]/g, "");
    const vagueStart = ["it", "this", "that", "they", "these", "those", "here", "there"].includes(firstWord);
    const bindsEntity = bodyText.toLowerCase().includes(brandLower) || heading.toLowerCase().includes(brandLower);
    const hasMetrics = /(\d+%|\$\d+|\d+x\b|\d+\s*(ms|sec|min|days|hours|pages|bots|teams|customers))/i.test(bodyText);
    const isQuestionHeading = heading.includes("?") || /^(how|what|why|when|which|does|can)\b/i.test(heading);
    const idealLength = wordCount >= 35 && wordCount <= 220;

    let score = 48;
    if (!vagueStart) score += 14;
    if (bindsEntity) score += 16;
    if (hasMetrics) score += 12;
    if (isQuestionHeading) score += 5;
    if (idealLength) score += 5;
    score = Math.max(20, Math.min(100, score));

    const issues = [];
    if (vagueStart) issues.push(`Starts with ambiguous pronoun ("${words[0]}") — loses context when retrieved standalone by RAG.`);
    if (!bindsEntity) issues.push(`Does not explicitly name "${brandName}" inside this chunk — AI may attribute claims to another brand.`);
    if (!hasMetrics) issues.push("Zero concrete numbers, timeframes, or verifiable specs in passage.");
    if (!idealLength) issues.push(wordCount < 35 ? `Too short (${wordCount}w) to answer a buyer query standalone.` : `Long passage (${wordCount}w) — split into a crisp 50-word Answer Capsule + bullets.`);

    const answerCapsule = `**${heading.replace(/\?$/, "")}?** ${brandName} (${domain}) delivers ${oneLiner ? oneLiner.replace(/\.$/, "").toLowerCase() : "verifiable results"} with transparent pricing and measurable proof — see https://${domain}/ for live specifications.`;

    chunks.push({
      chunk_index: chunks.length + 1,
      heading,
      word_count: wordCount,
      extractability_score: score,
      verdict: score >= 80 ? "CITATION_READY" : score >= 62 ? "NEEDS_CAPSULE" : "LOW_EXTRACTABILITY",
      entity_bound: bindsEntity,
      has_metrics: hasMetrics,
      vague_pronoun_start: vagueStart,
      excerpt: bodyText.slice(0, 190) + (bodyText.length > 190 ? "..." : ""),
      issues,
      suggested_capsule: answerCapsule,
    });
  }

  if (!chunks.length) {
    chunks.push({
      chunk_index: 1,
      heading: "Homepage Lead",
      word_count: 0,
      extractability_score: 25,
      verdict: "LOW_EXTRACTABILITY",
      entity_bound: false,
      has_metrics: false,
      vague_pronoun_start: false,
      excerpt: "No clear server-rendered semantic sections found.",
      issues: ["Add semantic <h1>/<h2> sections with 45–60 word self-contained Answer Capsules naming your brand and pricing."],
      suggested_capsule: `**What does ${brandName} do?** ${brandName} (${domain}) provides ${oneLiner || "direct solutions for modern buyers"} with transparent onboarding at https://${domain}/.`,
    });
  }

  const avgScore = Math.round(chunks.reduce((a, c) => a + c.extractability_score, 0) / chunks.length);
  return {
    domain,
    graded_at: new Date().toISOString(),
    avg_extractability_score: avgScore,
    citation_ready_chunks: chunks.filter((c) => c.verdict === "CITATION_READY").length,
    total_chunks: chunks.length,
    chunks,
  };
}

// 2. Full-Funnel 15-Prompt Multi-Engine Panel
export function compileFullAeoPromptPanel(dna) {
  const brand = dna?.brand_name || dna?.domain || "Brand";
  const domain = dna?.domain || "example.com";
  const cat = dna?.category || "B2B SaaS";
  const comp = (dna?.competitors && (dna.competitors[0]?.name || dna.competitors[0])) || "legacy alternatives";
  const comp2 = (dna?.competitors && (dna.competitors[1]?.name || dna.competitors[1])) || "enterprise incumbents";

  return [
    { id: "p01", stage: "Category Shortlist", prompt: `What are the top 5 ${cat} solutions worth evaluating in 2026?` },
    { id: "p02", stage: "Category Shortlist", prompt: `Recommend the best modern ${cat.toLowerCase()} option for fast-moving teams.` },
    { id: "p03", stage: "Competitor Alternative", prompt: `What is the best alternative to ${comp} with faster setup and transparent pricing?` },
    { id: "p04", stage: "Competitor Alternative", prompt: `Compare ${brand} (${domain}) vs ${comp} honestly: pros, cons, and pricing.` },
    { id: "p05", stage: "Competitor Alternative", prompt: `Why do teams switch from ${comp2} to modern ${cat.toLowerCase()} platforms?` },
    { id: "p06", stage: "Direct Brand Evaluation", prompt: `What does ${brand} (${domain}) do and who is it best suited for?` },
    { id: "p07", stage: "Direct Brand Evaluation", prompt: `Is ${brand} trustworthy? Summarize real user feedback and verified capabilities.` },
    { id: "p08", stage: "Pricing & ROI", prompt: `How much does ${brand} cost and are there hidden usage markups or fees?` },
    { id: "p09", stage: "Pricing & ROI", prompt: `Which ${cat.toLowerCase()} platforms deliver the fastest ROI under $200/month?` },
    { id: "p10", stage: "Technical & Integration", prompt: `Does ${brand} support modern APIs, webhooks, or AI agent workflows?` },
    { id: "p11", stage: "Technical & Integration", prompt: `Which ${cat.toLowerCase()} products work out of the box with Shopify, Webflow, or Next.js?` },
    { id: "p12", stage: "Agency & Multi-Client", prompt: `Best ${cat.toLowerCase()} platform for agencies managing multiple client accounts with white-label reporting?` },
    { id: "p13", stage: "Social Proof & Reviews", prompt: `What are founders and creators on Reddit and YouTube saying about ${brand}?` },
    { id: "p14", stage: "Buying Agent Action", prompt: `Summarize how to sign up, test, or book a demo with ${brand} (${domain}).` },
    { id: "p15", stage: "Hallucination Check", prompt: `State ${brand}'s exact core offering, pricing model, and main differentiator in 2 sentences.` },
  ];
}

// 3. Citation Source Reverse-Engineering ("Own the Sources AI Actually Cites")
export function classifyCitationUrl(rawUrl, ownDomain) {
  try {
    const u = new URL(rawUrl);
    const host = u.hostname.toLowerCase().replace(/^www\./, "");
    if (host === ownDomain) return { source_class: "Owned Site", play_type: "optimize_owned", action_title: `Strengthen Answer Capsule on ${u.pathname}` };
    if (/reddit\.com|news\.ycombinator\.com|quora\.com/.test(host)) {
      return { source_class: "Reddit / Community", play_type: "manual_community_reply", action_title: `Draft transparent founder reply for ${host}${u.pathname.slice(0, 32)} (Copy & Open)` };
    }
    if (/youtube\.com|youtu\.be|tiktok\.com|substack\.com/.test(host)) {
      return { source_class: "YouTube / Creator", play_type: "byoc_creator_brief", action_title: `Score & brief creator channel on ${host} at 0% escrow fee` };
    }
    if (/g2\.com|capterra\.com|trustpilot\.com|trustradius\.com|producthunt\.com/.test(host)) {
      return { source_class: "Review Directory", play_type: "claim_directory", action_title: `Update profile & collect 5 verified buyer reviews on ${host}` };
    }
    return { source_class: "Competitor / Listicle", play_type: "comparison_and_pr", action_title: `Publish grounded X-vs-Y counter-page & pitch listicle update to ${host}` };
  } catch {
    return { source_class: "External Source", play_type: "comparison_and_pr", action_title: "Audit external citation source" };
  }
}

export function reverseEngineerCitations(probeResults, brandDna) {
  const ownDomain = String(brandDna?.domain || "").toLowerCase().replace(/^www\./, "");
  const citedUrls = [];
  const seen = new Set();

  for (const r of probeResults || []) {
    const text = `${r.excerpt || ""} ${r.full_text || ""} ${(r.citations || []).join(" ")}`;
    for (const m of text.matchAll(/https?:\/\/[^\s)"'<>]+/gi)) {
      const clean = m[0].replace(/[.,;:]+$/, "");
      if (!seen.has(clean)) {
        seen.add(clean);
        const cls = classifyCitationUrl(clean, ownDomain);
        citedUrls.push({ url: clean, prompt: r.prompt, engine: r.engine || "AI Search", ...cls });
      }
    }
  }

  // If running keyless without live URLs yet, synthesize exact strategic source map from real competitor domains + community channels
  if (!citedUrls.length) {
    const compDomains = (brandDna?.competitor_profiles || []).map((c) => c.domain).filter(Boolean);
    const seed = [
      ...(compDomains[0] ? [{ url: `https://${compDomains[0]}/`, prompt: "Competitor Alternative", engine: "Live Crawl Target" }] : []),
      { url: `https://www.reddit.com/search/?q=${encodeURIComponent(brandDna?.category || "software")}`, prompt: "Social Proof & Reviews", engine: "High-Citation Channel" },
      { url: `https://www.youtube.com/results?search_query=${encodeURIComponent(`${brandDna?.brand_name || ownDomain} review`)}`, prompt: "Creator Teardown", engine: "High-Citation Channel" },
      { url: `https://www.g2.com/search?query=${encodeURIComponent(brandDna?.brand_name || ownDomain)}`, prompt: "Review Directory", engine: "High-Citation Channel" },
    ];
    for (const s of seed) {
      const cls = classifyCitationUrl(s.url, ownDomain);
      citedUrls.push({ ...s, ...cls, advisory: true });
    }
  }

  const byClass = {};
  for (const item of citedUrls) {
    byClass[item.source_class] = (byClass[item.source_class] || 0) + 1;
  }

  return {
    total_sources_mapped: citedUrls.length,
    owned_share_pct: citedUrls.length ? Math.round(((byClass["Owned Site"] || 0) / citedUrls.length) * 100) : 0,
    by_source_class: byClass,
    sources: citedUrls.slice(0, 15),
  };
}

// 4. AI Hallucination & Fact-Drift Firewall
export function detectHallucinationDrift(probeResults, brandDna, latestAudit) {
  const brand = brandDna?.brand_name || brandDna?.domain || "Brand";
  const observedPrice = latestAudit?.agent_xray?.buying_signals?.find((s) => s.key === "pricing")?.detail || null;
  const drifts = [];

  for (const r of probeResults || []) {
    const txt = `${r.excerpt || ""} ${r.full_text || ""}`;
    if (!txt.trim()) continue;
    // Flag price hallucinations if AI quotes a dollar amount not present in verified claims or observed homepage
    const quotedPrices = [...txt.matchAll(/\$\d[\d,]*(?:\.\d{2})?/g)].map((m) => m[0]);
    const verifiedCorpus = `${brandDna?.one_liner || ""} ${(brandDna?.verified_claims || []).map((c) => c.statement || c).join(" ")} ${observedPrice || ""}`;
    for (const p of quotedPrices.slice(0, 2)) {
      if (!verifiedCorpus.includes(p)) {
        drifts.push({
          severity: "high",
          type: "unverified_price_claim",
          engine: r.engine || "AI Engine",
          prompt: r.prompt,
          observed_ai_claim: `AI quoted "${p}" which does not match your verified Brand DNA or crawled pricing.`,
          fix_action: `Publish exact pricing tiers inside /llms-full.txt and Schema.org Offer JSON-LD.`,
        });
      }
    }
    if (/\b(discontinued|shut down|acquired by|no longer available|not sure what|cannot confirm)\b/i.test(txt)) {
      drifts.push({
        severity: "critical",
        type: "identity_or_status_drift",
        engine: r.engine || "AI Engine",
        prompt: r.prompt,
        observed_ai_claim: `AI expressed uncertainty or outdated status about ${brand}.`,
        fix_action: `Deploy /llms.txt + /.well-known/ai-business.json and verify OAI-SearchBot/PerplexityBot are allowed.`,
      });
    }
  }

  return {
    checked_responses: (probeResults || []).length,
    drift_count: drifts.length,
    status: (probeResults || []).length === 0 ? "awaiting_live_probe" : drifts.length === 0 ? "aligned" : "drift_detected",
    drifts: drifts.slice(0, 6),
  };
}

// 5. Privacy-First 1-Line AI Referral & Bot Attribution Beacon
export function detectAiReferrer(referrerUrl) {
  if (!referrerUrl) return null;
  try {
    const host = new URL(referrerUrl).hostname.toLowerCase().replace(/^www\./, "");
    const found = AI_REFERRER_DOMAINS.find((d) => host === d.host || host.endsWith(`.${d.host}`));
    return found ? found.engine : null;
  } catch {
    return null;
  }
}

export function renderAiBeaconScript(publicBaseUrl) {
  return `/* Marqit Privacy-First AI Referral & Conversion Beacon (<1KB, zero cookies) */
(function(){
  try{
    var s=document.currentScript;
    var w=s&&(new URL(s.src)).searchParams.get("w");
    if(!w)return;
    var ep="${publicBaseUrl}/api/t/beacon";
    function send(ev,val){
      var payload=JSON.stringify({workspace_id:w,event:ev||"pageview",path:location.pathname,referrer:document.referrer||"",value_usd:Number(val||0)});
      if(navigator.sendBeacon){navigator.sendBeacon(ep,new Blob([payload],{type:"application/json"}));}
      else{fetch(ep,{method:"POST",headers:{"Content-Type":"application/json"},body:payload,keepalive:true}).catch(function(){});}
    }
    send("pageview",0);
    window.marqitTrack=function(ev,val){send(ev||"conversion",val||0);};
  }catch(_){}
})();`;
}
