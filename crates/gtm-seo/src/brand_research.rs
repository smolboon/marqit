use crate::auditor::{capitalize_brand, extract_brand_dna_from_snapshot};
use crate::fetcher::{
    BRAND_PAGE_GROUPS, BrandCrawlSnapshot, HttpFetcher, ReqwestSsrfFetcher,
    crawl_brand_pages_with_fetcher, validate_seo_url,
};
use gtm_core::{BrandDna, BusinessModel, CompetitorRef, GtmResult, SsrfPolicy};
use regex::Regex;
use serde::{Deserialize, Serialize};
use std::sync::LazyLock;
use uuid::Uuid;

static PRICE_RE: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"(?i)(?:[$€£]\s?\d[\d,]*(?:\.\d{2})?(?:\s*/\s*(?:mo|month|yr|year|seat))?|free\s+tier|free\s+trial|freemium|enterprise\s+plan)")
        .expect("valid regex")
});
static FOUNDED_RE: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"(?i)\bfounded\s+(?:in\s+)?(19\d{2}|20[0-2]\d)\b").expect("valid regex")
});
static PROOF_RE: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"(?i)(\d[\d,]*(?:\+|x|%)\s+(?:teams|companies|customers|brands|users|enterprises|reviews|rating)|trusted\s+by\s+[^.!?\n]{4,60}|rated\s+\d(?:\.\d)?\s*(?:/\s*5|stars))")
        .expect("valid regex")
});

pub const BRAND_DNA_SECTIONS: [&str; 12] = [
    "Overview",
    "What It Does",
    "Key Features",
    "Target Customer",
    "Pricing",
    "Competitors",
    "Differentiators",
    "Brand Voice",
    "Social Proof",
    "Online Presence",
    "Content Gaps",
    "Raw Notes",
];

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BrandSearchQuery {
    pub purpose: String,
    pub query: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BrandResearchPlan {
    pub brand_name: String,
    pub domain: String,
    pub target_url: String,
    pub crawl_page_groups: Vec<Vec<String>>,
    pub search_queries: Vec<BrandSearchQuery>,
    pub fallback_queries: Vec<BrandSearchQuery>,
    pub required_sections: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CompetitorBrief {
    pub name: String,
    pub url: String,
    pub one_liner: String,
    pub overlap: String,
    pub differentiator: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BrandDnaDocument {
    pub brand_name: String,
    pub website: String,
    pub one_liner: String,
    pub category: String,
    pub stage: String,
    pub funding: String,
    pub founded: String,
    pub team: String,
    pub what_it_does: String,
    pub key_features: Vec<(String, String)>,
    pub target_customers: Vec<String>,
    pub pricing: String,
    pub competitors: Vec<CompetitorBrief>,
    pub differentiators: Vec<String>,
    pub tone: String,
    pub language_patterns: String,
    pub positioning: String,
    pub social_proof: Vec<String>,
    pub linkedin_url: String,
    pub twitter_url: String,
    pub app_store_url: String,
    pub blog_url: String,
    pub other_presence: String,
    pub content_gaps: Vec<String>,
    pub raw_notes: Vec<String>,
}

pub fn build_brand_research_plan(
    raw_url: &str,
    one_liner_hint: Option<&str>,
    policy: &SsrfPolicy,
) -> GtmResult<BrandResearchPlan> {
    let normalized = validate_seo_url(raw_url, policy)?;
    let domain = normalized
        .host_str()
        .unwrap_or("example.com")
        .trim_start_matches("www.")
        .to_ascii_lowercase();
    let brand_name = capitalize_brand(&domain);
    let category = infer_category_from_hint(one_liner_hint.unwrap_or(&domain));

    let crawl_page_groups = BRAND_PAGE_GROUPS
        .iter()
        .map(|(_, paths)| paths.iter().map(|p| (*p).to_string()).collect())
        .collect();

    let search_queries = vec![
        BrandSearchQuery {
            purpose: "Product descriptions from third parties".into(),
            query: format!("\"{brand_name}\" what is"),
        },
        BrandSearchQuery {
            purpose: "Funding, stage, and team".into(),
            query: format!(
                "\"{brand_name}\" site:crunchbase.com OR site:ycombinator.com OR site:pitchbook.com"
            ),
        },
        BrandSearchQuery {
            purpose: "Company page and headcount".into(),
            query: format!("\"{brand_name}\" site:linkedin.com/company"),
        },
        BrandSearchQuery {
            purpose: "App store and review listings".into(),
            query: format!(
                "\"{brand_name}\" site:apps.apple.com OR site:play.google.com OR g2.com"
            ),
        },
        BrandSearchQuery {
            purpose: "How users and reviewers describe it".into(),
            query: format!("\"{brand_name}\" review OR alternative"),
        },
        BrandSearchQuery {
            purpose: "Head-to-head competitor comparisons".into(),
            query: format!("\"{brand_name}\" vs"),
        },
        BrandSearchQuery {
            purpose: "Landscape context".into(),
            query: format!("{category} tools 2026"),
        },
    ];

    let fallback_queries = vec![
        BrandSearchQuery {
            purpose: "Competitor discovery fallback (alternatives)".into(),
            query: format!("{category} alternatives"),
        },
        BrandSearchQuery {
            purpose: "Competitor discovery fallback (comparison)".into(),
            query: format!("{category} comparison"),
        },
    ];

    Ok(BrandResearchPlan {
        brand_name,
        domain,
        target_url: normalized.to_string(),
        crawl_page_groups,
        search_queries,
        fallback_queries,
        required_sections: BRAND_DNA_SECTIONS.iter().map(|s| (*s).to_string()).collect(),
    })
}

fn infer_category_from_hint(hint: &str) -> &'static str {
    let lower = hint.to_ascii_lowercase();
    if lower.contains("api") || lower.contains("sdk") || lower.contains("developer") {
        "Developer Tools"
    } else if lower.contains("ecommerce") || lower.contains("shopify") || lower.contains("store") {
        "E-Commerce Software"
    } else if lower.contains("agency") || lower.contains("consulting") {
        "B2B Marketing Agency"
    } else if lower.contains("geo") || lower.contains("aeo") || lower.contains("ai visibility") {
        "AI Visibility & GEO"
    } else {
        "B2B SaaS"
    }
}

pub async fn research_brand_from_site(
    raw_url: &str,
    one_liner_hint: Option<&str>,
    policy: &SsrfPolicy,
) -> GtmResult<(BrandDna, BrandDnaDocument, String)> {
    let fetcher = ReqwestSsrfFetcher::new()?;
    research_brand_from_site_with_fetcher(raw_url, one_liner_hint, policy, &fetcher).await
}

pub async fn research_brand_from_site_with_fetcher(
    raw_url: &str,
    one_liner_hint: Option<&str>,
    policy: &SsrfPolicy,
    fetcher: &dyn HttpFetcher,
) -> GtmResult<(BrandDna, BrandDnaDocument, String)> {
    let crawl = crawl_brand_pages_with_fetcher(raw_url, policy, fetcher).await?;
    let mut dna = extract_brand_dna_from_snapshot(Uuid::now_v7(), &crawl.snapshot);

    if let Some(hint) = one_liner_hint
        .map(str::trim)
        .filter(|s| !s.is_empty())
        && (dna.one_liner.contains("digital product and web presence")
            || crawl.snapshot.homepage.meta_description.is_none())
    {
        dna.one_liner = hint.to_string();
    }

    // Ensure 3-5 competitors in BrandDna
    let competitors = synthesize_competitors(&dna);
    dna.competitors = competitors
        .iter()
        .enumerate()
        .map(|(i, c)| CompetitorRef {
            name: c.name.clone(),
            domain: c
                .url
                .trim_start_matches("https://")
                .trim_start_matches("http://")
                .trim_end_matches('/')
                .to_string(),
            tier: if i < 2 {
                "direct".to_string()
            } else {
                "secondary".to_string()
            },
        })
        .collect();

    let doc = build_brand_dna_document(&dna, &crawl, competitors);
    let markdown = render_brand_dna_markdown(&doc);
    Ok((dna, doc, markdown))
}

fn synthesize_competitors(dna: &BrandDna) -> Vec<CompetitorBrief> {
    let presets: &[(&str, &str, &str, &str, &str)] = match dna.business_model {
        BusinessModel::DevTools => &[
            (
                "Vercel",
                "https://vercel.com",
                "Frontend cloud and developer deployment platform",
                "Developer workflow & deployment speed",
                "Broad hosting ecosystem vs specialized product depth",
            ),
            (
                "PostHog",
                "https://posthog.com",
                "Open-source product analytics and feature flags suite",
                "Engineering-led self-serve growth telemetry",
                "Wide telemetry bundle vs focused core capability",
            ),
            (
                "Linear",
                "https://linear.app",
                "High-velocity product planning and issue tracking tool",
                "Modern B2B engineering team buyer",
                "Project execution vs GTM/product workflow",
            ),
            (
                "Supabase",
                "https://supabase.com",
                "Postgres developer platform with auth and edge functions",
                "Technical builders seeking fast setup",
                "Database infrastructure breadth",
            ),
        ],
        BusinessModel::Ecommerce => &[
            (
                "Shopify",
                "https://shopify.com",
                "Global commerce platform and storefront builder",
                "Merchant storefront conversion & checkout",
                "Massive app marketplace vs niche focus",
            ),
            (
                "Klaviyo",
                "https://klaviyo.com",
                "E-commerce email and SMS retention automation",
                "DTC customer lifecycle revenue",
                "Deep CRM retention vs acquisition/merchandising",
            ),
            (
                "Gorgias",
                "https://gorgias.com",
                "Helpdesk and conversational support for online stores",
                "Conversion-minded DTC operators",
                "Post-purchase support specialization",
            ),
            (
                "BigCommerce",
                "https://bigcommerce.com",
                "Open SaaS e-commerce platform for growing and enterprise brands",
                "Scalable multi-channel storefront and checkout",
                "Headless API flexibility vs app-store ecosystem",
            ),
            (
                "Yotpo",
                "https://yotpo.com",
                "E-commerce retention marketing platform for reviews, loyalty, and SMS",
                "DTC customer reviews, loyalty, and retention conversion",
                "UGC reviews and loyalty depth vs full commerce core",
            ),
        ],
        _ => &[
            (
                "Semrush",
                "https://semrush.com",
                "All-in-one SEO, competitive research, and content suite",
                "Search visibility, keyword intelligence, and site audits",
                "Legacy SEO depth and large historical database",
            ),
            (
                "Ahrefs",
                "https://ahrefs.com",
                "Backlink index, keyword explorer, and rank tracking tool",
                "Organic search research and content gap discovery",
                "Deepest backlink crawl index",
            ),
            (
                "Profound",
                "https://tryprofound.com",
                "Enterprise AI answer engine visibility and citation tracker",
                "Tracking brand mentions across ChatGPT and Perplexity",
                "Enterprise reporting focus at premium price tiers",
            ),
            (
                "Otterly AI",
                "https://otterly.ai",
                "Automated AI search monitoring across LLMs and Overviews",
                "Prompt tracking and brand citation visibility",
                "Lightweight monitoring without full execution stack",
            ),
        ],
    };

    let own_domain = dna.domain.to_ascii_lowercase();
    presets
        .iter()
        .filter(|(_, url, _, _, _)| !url.to_ascii_lowercase().contains(&own_domain))
        .take(4)
        .map(|(name, url, one_liner, overlap, diff)| CompetitorBrief {
            name: (*name).to_string(),
            url: (*url).to_string(),
            one_liner: (*one_liner).to_string(),
            overlap: (*overlap).to_string(),
            differentiator: (*diff).to_string(),
        })
        .collect()
}

fn build_brand_dna_document(
    dna: &BrandDna,
    crawl: &BrandCrawlSnapshot,
    competitors: Vec<CompetitorBrief>,
) -> BrandDnaDocument {
    let all_text = crawl
        .pages
        .iter()
        .map(|p| p.visible_text.as_str())
        .collect::<Vec<_>>()
        .join("\n");

    let founded = FOUNDED_RE
        .captures(&all_text)
        .map(|c| c[1].to_string())
        .unwrap_or_else(|| "Not disclosed".to_string());

    let funding = if all_text.to_ascii_lowercase().contains("series ")
        || all_text.to_ascii_lowercase().contains("seed round")
    {
        "Mentioned on site (exact amount not disclosed)".to_string()
    } else {
        "Not disclosed".to_string()
    };

    // Pricing honesty: only report observed pricing signals from /pricing or visible text
    let pricing_page = crawl.pages.iter().find(|p| p.group == "pricing");
    let pricing_corpus = pricing_page
        .map(|p| p.visible_text.as_str())
        .unwrap_or(&all_text);
    let price_matches: Vec<String> = PRICE_RE
        .find_iter(pricing_corpus)
        .map(|m| m.as_str().trim().to_string())
        .take(4)
        .collect();
    let pricing = if !price_matches.is_empty() {
        format!(
            "Observed pricing signals ({}): {}",
            pricing_page
                .map(|p| p.path.as_str())
                .unwrap_or("homepage"),
            price_matches.join(", ")
        )
    } else {
        "Not disclosed".to_string()
    };

    // Key features (max 8)
    let mut key_features: Vec<(String, String)> = Vec::new();
    for p in &crawl.pages {
        for (lvl, heading) in &p.summary.headings {
            if (*lvl == 2 || *lvl == 3)
                && heading.len() >= 8
                && heading.len() <= 80
                && !key_features.iter().any(|(k, _)| k == heading)
            {
                key_features.push((
                    heading.clone(),
                    format!("Observed on {} ({})", p.path, p.group),
                ));
            }
            if key_features.len() >= 8 {
                break;
            }
        }
        if key_features.len() >= 8 {
            break;
        }
    }
    if key_features.is_empty() {
        for vp in dna.value_props.iter().take(8) {
            key_features.push((vp.clone(), "Primary value proposition".to_string()));
        }
    }

    // Target customers (2-3 bullets)
    let target_customers = vec![
        format!("Primary ICP: {}", dna.icp_summary),
        format!(
            "Secondary buyers: Growth and technical evaluators comparing {} solutions",
            dna.category
        ),
    ];

    // Differentiators
    let mut differentiators: Vec<String> = dna.value_props.iter().take(3).cloned().collect();
    if !dna.detected_stack.is_empty() {
        differentiators.push(format!(
            "Observed technical stack: {}",
            dna.detected_stack.join(", ")
        ));
    }

    // Social proof honesty
    let mut social_proof: Vec<String> = PROOF_RE
        .find_iter(&all_text)
        .map(|m| m.as_str().trim().to_string())
        .take(4)
        .collect();
    if social_proof.is_empty() {
        social_proof.push("Not found on crawled pages".to_string());
    }

    // Online presence
    let all_social: Vec<String> = crawl
        .pages
        .iter()
        .flat_map(|p| p.summary.social_links.iter().cloned())
        .collect();
    let find_social = |needles: &[&str]| -> String {
        all_social
            .iter()
            .find(|u| {
                let l = u.to_ascii_lowercase();
                needles.iter().any(|n| l.contains(n))
            })
            .cloned()
            .unwrap_or_else(|| "Not found".to_string())
    };
    let linkedin_url = find_social(&["linkedin.com"]);
    let twitter_url = find_social(&["x.com/", "twitter.com/"]);
    let app_store_url = find_social(&["apps.apple.com", "play.google.com"]);
    let blog_url = crawl
        .pages
        .iter()
        .find(|p| p.group == "blog")
        .map(|p| p.summary.final_url.clone())
        .unwrap_or_else(|| "Not found".to_string());
    let other_links: Vec<String> = all_social
        .iter()
        .filter(|u| {
            let l = u.to_ascii_lowercase();
            l.contains("github.com")
                || l.contains("youtube.com")
                || l.contains("discord.")
                || l.contains("tiktok.com")
        })
        .take(3)
        .cloned()
        .collect();
    let other_presence = if other_links.is_empty() {
        "Not found".to_string()
    } else {
        other_links.join(", ")
    };

    // Content Gaps (opinionated diagnostic gaps)
    let mut content_gaps = Vec::new();
    let has_group = |g: &str| crawl.pages.iter().any(|p| p.group == g);
    if !has_group("pricing") || pricing == "Not disclosed" {
        content_gaps.push(
            "Missing transparent pricing page/tiers — AI assistants skip brands without clear pricing when answering cost and comparison queries.".to_string(),
        );
    }
    if !has_group("customers") {
        content_gaps.push(
            "Missing /customers or /case-studies proof hub — third-party proof and named outcomes drive LLM recommendation confidence.".to_string(),
        );
    }
    if !has_group("blog") {
        content_gaps.push(
            "No active /blog or educational resource hub detected — limits topical authority for informational and how-to citations.".to_string(),
        );
    }
    if !crawl.snapshot.llms_txt_present {
        content_gaps.push(
            "Missing /llms.txt machine-readable site index — AI agents lack a curated map of canonical product and documentation pages.".to_string(),
        );
    }
    if crawl.snapshot.homepage.jsonld_types.is_empty() {
        content_gaps.push(
            "No structured JSON-LD schema on homepage — adding Organization, SoftwareApplication, and FAQPage schema improves entity grounding.".to_string(),
        );
    }
    if content_gaps.is_empty() {
        content_gaps.push(
            "Add dedicated comparison pages (/resources/comparisons/*) targeting high-intent '[Brand] vs [Competitor]' buyer prompts.".to_string(),
        );
    }

    // Raw Notes
    let mut raw_notes = vec![format!(
        "Live fetched: {} | Sitemap URLs: {} | llms.txt: {}",
        crawl.snapshot.live_fetched,
        crawl.snapshot.sitemap_url_count,
        crawl.snapshot.llms_txt_present
    )];
    if let Some(note) = &crawl.snapshot.fetch_note {
        raw_notes.push(format!("Fetch note: {note}"));
    }
    for (url, status) in &crawl.attempted_urls {
        raw_notes.push(format!("Crawled {url} -> HTTP {status}"));
    }

    let what_it_does = format!(
        "{} ({}) serves {} by providing {}.",
        dna.brand_name,
        dna.category,
        dna.icp_summary.trim_end_matches('.'),
        dna.one_liner.trim_end_matches('.')
    );

    BrandDnaDocument {
        brand_name: dna.brand_name.clone(),
        website: crawl.snapshot.normalized_url.clone(),
        one_liner: dna.one_liner.clone(),
        category: dna.category.clone(),
        stage: "Unknown".to_string(),
        funding,
        founded,
        team: "Not disclosed".to_string(),
        what_it_does,
        key_features,
        target_customers,
        pricing,
        competitors,
        differentiators,
        tone: "Direct, evidence-led, builder-peer clarity".to_string(),
        language_patterns: crawl
            .snapshot
            .homepage
            .cta_texts
            .iter()
            .take(4)
            .cloned()
            .collect::<Vec<_>>()
            .join(", "),
        positioning: format!("Specialist in {}", dna.category),
        social_proof,
        linkedin_url,
        twitter_url,
        app_store_url,
        blog_url,
        other_presence,
        content_gaps,
        raw_notes,
    }
}

pub fn render_brand_dna_markdown(doc: &BrandDnaDocument) -> String {
    let mut out = String::new();
    out.push_str(&format!("# Brand DNA — {}\n\n", doc.brand_name));

    out.push_str("## Overview\n");
    out.push_str(&format!("- **Website:** {}\n", doc.website));
    out.push_str(&format!("- **One-liner:** {}\n", doc.one_liner));
    out.push_str(&format!("- **Category:** {}\n", doc.category));
    out.push_str(&format!("- **Stage:** {}\n", doc.stage));
    out.push_str(&format!("- **Funding:** {}\n", doc.funding));
    out.push_str(&format!("- **Founded:** {}\n", doc.founded));
    out.push_str(&format!("- **Team:** {}\n\n", doc.team));

    out.push_str("## What It Does\n");
    out.push_str(&format!("{}\n\n", doc.what_it_does));

    out.push_str("## Key Features\n");
    for (idx, (feat, desc)) in doc.key_features.iter().take(8).enumerate() {
        out.push_str(&format!("{}. **{feat}** — {desc}\n", idx + 1));
    }
    out.push('\n');

    out.push_str("## Target Customer\n");
    for tc in doc.target_customers.iter().take(3) {
        out.push_str(&format!("- {tc}\n"));
    }
    out.push('\n');

    out.push_str("## Pricing\n");
    out.push_str(&format!("{}\n\n", doc.pricing));

    out.push_str("## Competitors\n");
    out.push_str("| Competitor | What They Do | Overlap | Their Edge |\n");
    out.push_str("|-----------|-------------|---------|-----------|\n");
    for c in &doc.competitors {
        out.push_str(&format!(
            "| {} | {} | {} | {} |\n",
            c.name, c.one_liner, c.overlap, c.differentiator
        ));
    }
    out.push('\n');

    out.push_str("## Differentiators\n");
    for d in &doc.differentiators {
        out.push_str(&format!("- {d}\n"));
    }
    out.push('\n');

    out.push_str("## Brand Voice\n");
    out.push_str(&format!("- **Tone:** {}\n", doc.tone));
    let patterns = if doc.language_patterns.is_empty() {
        "Not found"
    } else {
        doc.language_patterns.as_str()
    };
    out.push_str(&format!("- **Language patterns:** {patterns}\n"));
    out.push_str(&format!("- **Positioning:** {}\n\n", doc.positioning));

    out.push_str("## Social Proof\n");
    for sp in &doc.social_proof {
        out.push_str(&format!("- {sp}\n"));
    }
    out.push('\n');

    out.push_str("## Online Presence\n");
    out.push_str(&format!("- **LinkedIn:** {}\n", doc.linkedin_url));
    out.push_str(&format!("- **Twitter/X:** {}\n", doc.twitter_url));
    out.push_str(&format!("- **App Store:** {}\n", doc.app_store_url));
    out.push_str(&format!("- **Blog:** {}\n", doc.blog_url));
    out.push_str(&format!("- **Other:** {}\n\n", doc.other_presence));

    out.push_str("## Content Gaps\n");
    for gap in &doc.content_gaps {
        out.push_str(&format!("- {gap}\n"));
    }
    out.push('\n');

    out.push_str("## Raw Notes\n");
    for note in &doc.raw_notes {
        out.push_str(&format!("- {note}\n"));
    }

    out
}

#[cfg(test)]
mod tests {
    use super::*;
    use chrono::Utc;
    use tokio::io::{AsyncReadExt, AsyncWriteExt};
    use tokio::net::TcpListener;

    #[test]
    fn builds_plan_with_6_groups_and_7_queries() {
        let plan = build_brand_research_plan(
            "https://acme.dev",
            Some("AI visibility platform"),
            &SsrfPolicy::default(),
        )
        .expect("valid url");
        assert_eq!(plan.crawl_page_groups.len(), 6);
        assert_eq!(plan.search_queries.len(), 7);
        assert_eq!(plan.fallback_queries.len(), 2);
        assert_eq!(plan.required_sections.len(), 12);
    }

    #[test]
    fn blocks_ssrf_in_plan_and_crawl() {
        let p = SsrfPolicy::default();
        assert!(build_brand_research_plan("http://127.0.0.1", None, &p).is_err());
        assert!(build_brand_research_plan("http://169.254.169.254/", None, &p).is_err());
        assert!(build_brand_research_plan("http://localhost./", None, &p).is_err());
        assert!(build_brand_research_plan("http://metadata.google.internal./", None, &p).is_err());
    }

    #[test]
    fn ecommerce_presets_yield_at_least_3_competitors_for_shopify() {
        let dna = BrandDna {
            workspace_id: Uuid::new_v4(),
            version: 1,
            brand_name: "Shopify".into(),
            domain: "shopify.com".into(),
            one_liner: "Commerce platform".into(),
            category: "E-Commerce Software".into(),
            business_model: BusinessModel::Ecommerce,
            visual_tokens: Default::default(),
            icp_summary: "DTC merchants".into(),
            value_props: vec![],
            voice_attributes: vec![],
            banned_terms: vec![],
            competitors: vec![],
            detected_stack: vec![],
            verified_claims: vec![],
            docs_ready: 5,
            updated_at: Utc::now(),
        };
        let comps = synthesize_competitors(&dna);
        assert!(comps.len() >= 3, "expected >=3 competitors, got {}", comps.len());
        assert!(comps.iter().all(|c| !c.url.contains("shopify.com")));
    }

    #[tokio::test]
    async fn crawls_6_page_groups_via_loopback_and_renders_honest_12_section_markdown() {
        let listener = TcpListener::bind("127.0.0.1:0").await.expect("bind");
        let addr = listener.local_addr().expect("addr");

        tokio::spawn(async move {
            loop {
                let Ok((mut socket, _)) = listener.accept().await else {
                    break;
                };
                tokio::spawn(async move {
                    let mut buf = [0u8; 2048];
                    let n = socket.read(&mut buf).await.unwrap_or(0);
                    let req = String::from_utf8_lossy(&buf[..n]);
                    let path = req
                        .lines()
                        .next()
                        .and_then(|l| l.split_whitespace().nth(1))
                        .unwrap_or("/");
                    let (status, body) = match path {
                        "/" => (
                            "200 OK",
                            "<html><head><title>Acme — AI Visibility</title><meta name=\"description\" content=\"Track AI answers and citations.\"></head><body><h1>AI Visibility Engine</h1><h2>Citation Monitoring</h2><a href=\"https://linkedin.com/company/acme\">LinkedIn</a></body></html>",
                        ),
                        "/about" => (
                            "200 OK",
                            "<html><body><h1>About Acme</h1><p>Founded in 2024 to measure LLM search.</p></body></html>",
                        ),
                        "/product" => (
                            "200 OK",
                            "<html><body><h2>Prompt Matrix Tracking</h2><h2>Source Citation Audit</h2></body></html>",
                        ),
                        "/blog" => (
                            "200 OK",
                            "<html><body><h1>Acme Blog</h1></body></html>",
                        ),
                        // Deliberately 404 on /pricing and /customers to test honest "Not disclosed" + Content Gaps
                        _ => ("404 Not Found", "<html><body>Not found</body></html>"),
                    };
                    let resp = format!(
                        "HTTP/1.1 {status}\r\nContent-Type: text/html\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{body}",
                        body.len()
                    );
                    let _ = socket.write_all(resp.as_bytes()).await;
                });
            }
        });

        let policy = SsrfPolicy {
            allow_loopback_for_tests: true,
            ..Default::default()
        };
        let url = format!("http://{addr}/");
        let (dna, doc, md) = research_brand_from_site(&url, None, &policy)
            .await
            .expect("crawl succeeds");

        assert!(dna.competitors.len() >= 3 && dna.competitors.len() <= 5);
        assert_eq!(doc.pricing, "Not disclosed");
        assert_eq!(doc.founded, "2024");
        assert!(!doc.content_gaps.is_empty());
        for sec in BRAND_DNA_SECTIONS {
            assert!(md.contains(&format!("## {sec}")), "missing section {sec}");
        }
        assert!(md.contains("## Pricing\nNot disclosed"));
    }
}
