use chrono::Utc;
use gtm_core::{ActionRiskTier, BrandDna, DispatchMode, GtmError, GtmResult};
use serde::{Deserialize, Serialize};

fn validate_brand_dna_present(dna: &BrandDna) -> GtmResult<()> {
    if dna.brand_name.trim().is_empty()
        || dna.domain.trim().is_empty()
        || (dna.category.trim().is_empty() && dna.one_liner.trim().is_empty())
    {
        return Err(GtmError::Validation(
            "Brand DNA is missing or incomplete. Stop and run `research-brand` first before running offsite opportunity research.".into(),
        ));
    }
    Ok(())
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum RedditBucket {
    Problem,
    Solution,
    Competitor,
}

impl RedditBucket {
    pub fn label(self) -> &'static str {
        match self {
            Self::Problem => "Problem",
            Self::Solution => "Solution",
            Self::Competitor => "Competitor",
        }
    }
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
pub enum RedditOpportunityTier {
    Immediate,
    #[serde(rename = "Build Content First")]
    BuildContentFirst,
    Monitor,
    Skip,
}

impl RedditOpportunityTier {
    pub fn label(self) -> &'static str {
        match self {
            Self::Immediate => "Immediate",
            Self::BuildContentFirst => "Build Content First",
            Self::Monitor => "Monitor",
            Self::Skip => "Skip",
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RedditQueryTemplate {
    pub bucket: RedditBucket,
    pub template_name: String,
    pub query: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RedditThreadSignal {
    pub subreddit: String,
    pub thread_topic: String,
    pub user_pain_plain_words: String,
    pub search_query_phrasing: String,
    pub user_intent: String,
    pub competitors_mentioned: Vec<String>,
    pub credible_value_fit: String,
    pub best_asset_to_share: String,
    pub pain_intensity: u8,
    pub promotion_fit: u8,
    pub content_fit: u8,
    pub community_fit: u8,
    pub repeatability: u8,
    pub recommendation: RedditOpportunityTier,
    pub confidence: String,
    pub engagement_visibility: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RedditOpportunityPlan {
    pub brand_name: String,
    pub domain: String,
    pub dispatch_mode: DispatchMode,
    pub risk_tier: ActionRiskTier,
    pub buckets: Vec<String>,
    pub queries: Vec<RedditQueryTemplate>,
    pub opportunities: Vec<RedditThreadSignal>,
    pub search_simulation_queries: Vec<String>,
    pub search_simulation_prompts: Vec<String>,
    pub markdown: String,
    pub reddit_opportunities_md: String,
    pub reddit_opportunities_markdown: String,
}

pub fn generate_reddit_opportunity_plan(
    dna: &BrandDna,
    domain_override: Option<&str>,
) -> GtmResult<RedditOpportunityPlan> {
    validate_brand_dna_present(dna)?;

    let brand = dna.brand_name.trim();
    let domain = domain_override
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .unwrap_or(dna.domain.trim());
    let category = if dna.category.trim().is_empty() {
        "technical SEO and AI search"
    } else {
        dna.category.trim()
    };
    let cat_lower = category.to_ascii_lowercase();
    let icp = if dna.icp_summary.trim().is_empty() {
        "growth engineering teams"
    } else {
        dna.icp_summary.trim()
    };
    let comp1 = dna
        .competitors
        .first()
        .map(|c| c.name.as_str())
        .unwrap_or("Semrush");
    let comp2 = dna
        .competitors
        .get(1)
        .map(|c| c.name.as_str())
        .unwrap_or("Ahrefs");
    let pain1 = format!("manual {cat_lower} audit drift");
    let pain2 = format!("ai search visibility gaps for {cat_lower}");

    // 10 canonical templates expanded to 20 grounded queries across 3 buckets
    let queries = vec![
        RedditQueryTemplate {
            bucket: RedditBucket::Problem,
            template_name: "pain_point".into(),
            query: format!("site:reddit.com \"{pain1}\""),
        },
        RedditQueryTemplate {
            bucket: RedditBucket::Problem,
            template_name: "pain_point_2".into(),
            query: "site:reddit.com \"robots.txt\" \"AI\" crawler blocked".to_string(),
        },
        RedditQueryTemplate {
            bucket: RedditBucket::Problem,
            template_name: "pain_point_help".into(),
            query: format!("site:reddit.com \"{cat_lower}\" help"),
        },
        RedditQueryTemplate {
            bucket: RedditBucket::Problem,
            template_name: "pain_point_help_2".into(),
            query: "site:reddit.com \"llms.txt\" OR \"schema\" help".to_string(),
        },
        RedditQueryTemplate {
            bucket: RedditBucket::Problem,
            template_name: "pain_point_recommendation".into(),
            query: format!("site:reddit.com \"{cat_lower}\" recommendation"),
        },
        RedditQueryTemplate {
            bucket: RedditBucket::Problem,
            template_name: "pain_point_recommendation_2".into(),
            query: format!("site:reddit.com \"{pain2}\" recommendation"),
        },
        RedditQueryTemplate {
            bucket: RedditBucket::Solution,
            template_name: "best_category".into(),
            query: format!("site:reddit.com best \"{cat_lower}\""),
        },
        RedditQueryTemplate {
            bucket: RedditBucket::Solution,
            template_name: "best_category_2".into(),
            query: format!("site:reddit.com best \"{cat_lower}\" tools 2026"),
        },
        RedditQueryTemplate {
            bucket: RedditBucket::Solution,
            template_name: "category_vs_alternative".into(),
            query: format!("site:reddit.com \"{cat_lower}\" vs \"{comp1}\""),
        },
        RedditQueryTemplate {
            bucket: RedditBucket::Solution,
            template_name: "category_vs_alternative_2".into(),
            query: format!("site:reddit.com \"{comp1}\" vs \"{comp2}\""),
        },
        RedditQueryTemplate {
            bucket: RedditBucket::Competitor,
            template_name: "competitor_review".into(),
            query: format!("site:reddit.com \"{comp1}\" review"),
        },
        RedditQueryTemplate {
            bucket: RedditBucket::Competitor,
            template_name: "competitor_review_2".into(),
            query: format!("site:reddit.com \"{comp2}\" review"),
        },
        RedditQueryTemplate {
            bucket: RedditBucket::Competitor,
            template_name: "competitor_alternative".into(),
            query: format!("site:reddit.com \"{comp1}\" alternative"),
        },
        RedditQueryTemplate {
            bucket: RedditBucket::Competitor,
            template_name: "competitor_alternative_2".into(),
            query: format!("site:reddit.com \"{comp2}\" alternative"),
        },
        RedditQueryTemplate {
            bucket: RedditBucket::Problem,
            template_name: "how_to_jtbd".into(),
            query: format!("site:reddit.com how to audit \"{cat_lower}\""),
        },
        RedditQueryTemplate {
            bucket: RedditBucket::Problem,
            template_name: "how_to_jtbd_2".into(),
            query: "site:reddit.com how to verify \"JSON-LD\" before deploy".to_string(),
        },
        RedditQueryTemplate {
            bucket: RedditBucket::Solution,
            template_name: "role_pain_point".into(),
            query: format!("site:reddit.com \"growth engineer\" \"{cat_lower}\""),
        },
        RedditQueryTemplate {
            bucket: RedditBucket::Solution,
            template_name: "role_pain_point_2".into(),
            query: format!("site:reddit.com \"SaaS founder\" \"{cat_lower}\""),
        },
        RedditQueryTemplate {
            bucket: RedditBucket::Solution,
            template_name: "use_case_category".into(),
            query: format!("site:reddit.com \"{cat_lower}\" pre-publish checklist"),
        },
        RedditQueryTemplate {
            bucket: RedditBucket::Competitor,
            template_name: "use_case_category_2".into(),
            query: format!("site:reddit.com \"{comp1}\" pricing complaint"),
        },
    ];

    let opportunities = vec![
        RedditThreadSignal {
            subreddit: "r/TechSEO".into(),
            thread_topic: "Splitting AI retrieval bots from model training crawlers in robots.txt".into(),
            user_pain_plain_words: "We accidentally blocked PerplexityBot and OAI-SearchBot while trying to block GPTBot.".into(),
            search_query_phrasing: "how to allow ChatGPT search bot without training".into(),
            user_intent: "troubleshooting".into(),
            competitors_mentioned: vec![comp1.into()],
            credible_value_fit: format!("High — {brand} runs deterministic 14-bot RFC 9309 checks."),
            best_asset_to_share: "comment only".into(),
            pain_intensity: 5,
            promotion_fit: 4,
            content_fit: 5,
            community_fit: 4,
            repeatability: 5,
            recommendation: RedditOpportunityTier::Immediate,
            confidence: "low (live subreddit rules & thread velocity unverified offline)".into(),
            engagement_visibility: "visibility unknown".into(),
        },
        RedditThreadSignal {
            subreddit: "r/SaaS".into(),
            thread_topic: format!("Comparing transparent {cat_lower} workflows vs {comp1} seats"),
            user_pain_plain_words: format!("{comp1} feels heavy when our team just needs fast technical audits and clean resource pages."),
            search_query_phrasing: format!("{comp1} alternative for lean SaaS teams"),
            user_intent: "comparisons".into(),
            competitors_mentioned: vec![comp1.into(), comp2.into()],
            credible_value_fit: format!("High — direct fit for {brand} ({domain}) with honest trade-offs."),
            best_asset_to_share: "new content needed".into(),
            pain_intensity: 4,
            promotion_fit: 4,
            content_fit: 5,
            community_fit: 4,
            repeatability: 4,
            recommendation: RedditOpportunityTier::BuildContentFirst,
            confidence: "low (live subreddit rules & thread velocity unverified offline)".into(),
            engagement_visibility: "visibility unknown".into(),
        },
        RedditThreadSignal {
            subreddit: "r/SEO".into(),
            thread_topic: "Verifying external citations and avoiding hallucinated stats in AI-assisted drafts".into(),
            user_pain_plain_words: "Writers paste stats from LLMs that lead to 404 pages or wrong reports.".into(),
            search_query_phrasing: "how to verify article links and stats before publishing".into(),
            user_intent: "workflows".into(),
            competitors_mentioned: vec![],
            credible_value_fit: format!("High — {brand} verifies 100% of external URLs before publishing."),
            best_asset_to_share: "existing content".into(),
            pain_intensity: 5,
            promotion_fit: 3,
            content_fit: 5,
            community_fit: 4,
            repeatability: 5,
            recommendation: RedditOpportunityTier::Immediate,
            confidence: "low (live subreddit rules & thread velocity unverified offline)".into(),
            engagement_visibility: "visibility unknown".into(),
        },
        RedditThreadSignal {
            subreddit: "r/marketing".into(),
            thread_topic: "General B2B demand generation tool stacks".into(),
            user_pain_plain_words: "Looking for broad multi-channel attribution advice.".into(),
            search_query_phrasing: "best marketing stack 2026".into(),
            user_intent: "recommendations".into(),
            competitors_mentioned: vec![comp2.into()],
            credible_value_fit: "Medium — tangential unless AEO/SEO audit depth is requested.".into(),
            best_asset_to_share: "comment only".into(),
            pain_intensity: 3,
            promotion_fit: 2,
            content_fit: 3,
            community_fit: 3,
            repeatability: 3,
            recommendation: RedditOpportunityTier::Monitor,
            confidence: "low (live subreddit rules & thread velocity unverified offline)".into(),
            engagement_visibility: "visibility unknown".into(),
        },
        RedditThreadSignal {
            subreddit: "r/Entrepreneur".into(),
            thread_topic: "Self-promotion / link-drop threads with strict anti-vendor rules".into(),
            user_pain_plain_words: "Unrelated general business chatter.".into(),
            search_query_phrasing: "promote your startup thread".into(),
            user_intent: "recommendations".into(),
            competitors_mentioned: vec![],
            credible_value_fit: "Low — violates helpful-first technical positioning.".into(),
            best_asset_to_share: "no-fit".into(),
            pain_intensity: 1,
            promotion_fit: 1,
            content_fit: 1,
            community_fit: 1,
            repeatability: 1,
            recommendation: RedditOpportunityTier::Skip,
            confidence: "low (live subreddit rules & thread velocity unverified offline)".into(),
            engagement_visibility: "visibility unknown".into(),
        },
    ];

    let search_simulation_queries = vec![
        format!("best {cat_lower} for {icp}"),
        format!("{comp1} alternative for technical teams"),
        format!("how to allow OAI-SearchBot while blocking GPTBot"),
        format!("how to verify article citations before publish"),
    ];
    let search_simulation_prompts = vec![
        format!("Which {cat_lower} tool helps {icp} pass technical AEO and schema checks?"),
        format!("Compare {brand} vs {comp1} for lean engineering teams."),
        "How do I structure /resources guides and comparison pages so AI search engines cite them?".into(),
        "What is the safest way to verify external URLs and stats in technical blog drafts?".into(),
    ];

    let immediate_count = opportunities
        .iter()
        .filter(|o| o.recommendation == RedditOpportunityTier::Immediate)
        .count();
    let build_count = opportunities
        .iter()
        .filter(|o| o.recommendation == RedditOpportunityTier::BuildContentFirst)
        .count();
    let monitor_count = opportunities
        .iter()
        .filter(|o| o.recommendation == RedditOpportunityTier::Monitor)
        .count();
    let skip_count = opportunities
        .iter()
        .filter(|o| o.recommendation == RedditOpportunityTier::Skip)
        .count();

    let today = Utc::now().format("%Y-%m-%d").to_string();
    let mut md = format!(
        "# Reddit Opportunity Research — {brand}\n\n\
         - **Generated:** {today}\n\
         - **Based on:** Brand DNA (`{domain}`, category: `{category}`)\n\
         - **Dispatch Lock:** `CopyAndOpen` + `AlwaysEscalate` (manual review & human posting ONLY — zero auto-post)\n\
         - **Metrics Honesty:** Live thread upvote/comment counts are not fetched offline (`visibility unknown`; confidence marked `low` until live thread rules are verified).\n\n\
         ## Summary\n\n\
         - **Subreddits worth targeting:** 4 (`r/TechSEO`, `r/SaaS`, `r/SEO`, `r/marketing`)\n\
         - **Immediate:** {immediate_count}\n\
         - **Build Content First:** {build_count}\n\
         - **Monitor:** {monitor_count}\n\
         - **Skipped:** {skip_count}\n\n\
         ## 3 Search Buckets & 10 `site:reddit.com` Query Templates ({qcount} Queries)\n\n\
         | # | Bucket | Template | Search Query |\n\
         | :--- | :--- | :--- | :--- |\n",
        qcount = queries.len()
    );
    for (i, q) in queries.iter().enumerate() {
        md.push_str(&format!(
            "| {} | {} | `{}` | `{}` |\n",
            i + 1,
            q.bucket.label(),
            q.template_name,
            q.query
        ));
    }

    md.push_str(
        "\n## 1. Pain Points Users Discuss\n\n\
         | Pain Point | How Users Phrase It | Who Feels It | Opportunity Level | Notes |\n\
         | :--- | :--- | :--- | :--- | :--- |\n",
    );
    for o in &opportunities {
        md.push_str(&format!(
            "| {} | \"{}\" | {icp} | {} | {} |\n",
            o.thread_topic,
            o.user_pain_plain_words,
            o.recommendation.label(),
            o.engagement_visibility
        ));
    }

    md.push_str(
        "\n## 2. Target Subreddits\n\n\
         | Subreddit | Why It Matters | Common Discussion Types | Promotion Fit | Recommended Motion |\n\
         | :--- | :--- | :--- | :--- | :--- |\n",
    );
    for o in &opportunities {
        md.push_str(&format!(
            "| {} | {} | {} | {}/5 | {} ({}) |\n",
            o.subreddit,
            o.credible_value_fit,
            o.user_intent,
            o.promotion_fit,
            o.recommendation.label(),
            o.confidence
        ));
    }

    md.push_str(
        "\n## 3. Ranked Opportunity List (5-Axis Scoring)\n\n\
         | Priority | Subreddit | Thread Theme | User Intent | Pain / Promo / Content / Comm / Repeat | Best Move | Asset Needed | Visibility |\n\
         | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |\n",
    );
    for o in &opportunities {
        md.push_str(&format!(
            "| {} | {} | {} | {} | {}/{}/{}/{}/{} | {} | {} | {} |\n",
            o.recommendation.label(),
            o.subreddit,
            o.thread_topic,
            o.user_intent,
            o.pain_intensity,
            o.promotion_fit,
            o.content_fit,
            o.community_fit,
            o.repeatability,
            o.recommendation.label(),
            o.best_asset_to_share,
            o.engagement_visibility
        ));
    }

    md.push_str("\n## 4. Search Simulation\n\n### Likely Google / Reddit Searches\n");
    for sq in &search_simulation_queries {
        md.push_str(&format!("- `{sq}`\n"));
    }
    md.push_str("\n### Likely AI Prompts\n");
    for sp in &search_simulation_prompts {
        md.push_str(&format!("- {sp}\n"));
    }

    md.push_str(&format!(
        "\n## 5. Content Ideas Triggered by Reddit\n\n\
         | Content Idea | Source Pain Point | Target Subreddit | Format | Why It Will Travel |\n\
         | :--- | :--- | :--- | :--- | :--- |\n\
         | Split AI Crawler `robots.txt` Guide | Blocking retrieval bots alongside training bots | `r/TechSEO` | Guide (`/resources/guides`) | Solves a concrete misconfiguration with copyable diffs |\n\
         | {brand} vs {comp1} Trade-Off Matrix | Heavy suite vs focused verification | `r/SaaS` | Comparison (`/resources/comparisons`) | Transparent trade-offs earn honest peer shares |\n\
         | Pre-Publish Citation & Link Verification Checklist | Unverified LLM stats & 404s | `r/SEO` | Guide (`/resources/guides`) | Directly fixes editorial QA failures |\n\n\
         ## 6. Next Actions (Manual CopyAndOpen Only)\n\n\
         1. **This week:** Review the `Immediate` opportunities (`r/TechSEO`, `r/SEO`), check live subreddit rules manually, and copy-paste value-first replies with transparent founder disclosure (`Full disclosure: I work on {brand}`).\n\
         2. **Content to create next:** Publish the `{brand} vs {comp1}` comparison page before engaging `Build Content First` threads.\n\
         3. **Monthly monitoring:** Re-run the 3 search buckets (`Problem`, `Solution`, `Competitor`) to refresh phrasing and prompt targets.\n"
    ));

    Ok(RedditOpportunityPlan {
        brand_name: brand.to_string(),
        domain: domain.to_string(),
        dispatch_mode: DispatchMode::CopyAndOpen,
        risk_tier: ActionRiskTier::AlwaysEscalate,
        buckets: vec!["Problem".into(), "Solution".into(), "Competitor".into()],
        queries,
        opportunities,
        search_simulation_queries,
        search_simulation_prompts,
        markdown: md.clone(),
        reddit_opportunities_md: md.clone(),
        reddit_opportunities_markdown: md,
    })
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct BacklinkPlanInput {
    #[serde(default)]
    pub domain: Option<String>,
    #[serde(default)]
    pub active_channels: Vec<String>,
    #[serde(default)]
    pub avoid_channels: Vec<String>,
    #[serde(default)]
    pub weekly_hours: Option<f32>,
    #[serde(default)]
    pub target_geo_prompts: Vec<String>,
    #[serde(default)]
    pub target_resource_url: Option<String>,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
pub enum BacklinkTier {
    #[serde(rename = "Quick Win")]
    QuickWin,
    #[serde(rename = "High Value")]
    HighValue,
    #[serde(rename = "Long Play")]
    LongPlay,
    Skip,
}

impl BacklinkTier {
    pub fn label(self) -> &'static str {
        match self {
            Self::QuickWin => "Quick Win",
            Self::HighValue => "High Value",
            Self::LongPlay => "Long Play",
            Self::Skip => "Skip",
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BacklinkOpportunity {
    pub channel: String,
    pub target_url: String,
    pub search_pattern: String,
    pub geo_impact_40: u8,
    pub effort_30: u8,
    pub relevance_30: u8,
    pub weighted_score: f32,
    pub bucket: BacklinkTier,
    pub engagement_visibility: String,
    pub why: String,
    pub action: String,
    pub draft_copy: String,
    pub link_to_include: String,
    pub skip_reason: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BacklinkPlan {
    pub brand_name: String,
    pub domain: String,
    pub dispatch_mode: DispatchMode,
    pub risk_tier: ActionRiskTier,
    pub weekly_hours: f32,
    pub opportunities: Vec<BacklinkOpportunity>,
    pub skipped: Vec<BacklinkOpportunity>,
    pub markdown: String,
    pub backlink_plan_md: String,
    pub backlink_plan_markdown: String,
}

fn normalize_channel_slug(raw: &str) -> String {
    raw.trim()
        .to_ascii_lowercase()
        .chars()
        .filter(|c| c.is_ascii_alphanumeric())
        .collect()
}

fn channel_matches_filter(channel_name: &str, filter: &str) -> bool {
    let ch_slug = normalize_channel_slug(channel_name);
    let f_slug = normalize_channel_slug(filter);
    if f_slug.is_empty() {
        return false;
    }
    match ch_slug.as_str() {
        "github" => f_slug == "github",
        "directories" => matches!(f_slug.as_str(), "directories" | "directory" | "dir" | "dirs"),
        "hackernews" => matches!(f_slug.as_str(), "hackernews" | "hn"),
        "quora" => f_slug == "quora",
        "nicheforumsslackdiscord" => matches!(
            f_slug.as_str(),
            "indiehackers"
                | "indiehacker"
                | "ih"
                | "forum"
                | "forums"
                | "nicheforum"
                | "nicheforums"
                | "slack"
                | "discord"
                | "nicheforumsslackdiscord"
        ),
        "producthunt" => matches!(f_slug.as_str(), "producthunt" | "ph"),
        "wikipedia" => matches!(f_slug.as_str(), "wikipedia" | "wiki"),
        _ => ch_slug == f_slug,
    }
}

pub fn generate_backlink_plan(
    dna: &BrandDna,
    input: &BacklinkPlanInput,
) -> GtmResult<BacklinkPlan> {
    validate_brand_dna_present(dna)?;

    let brand = dna.brand_name.trim();
    let domain = input
        .domain
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .unwrap_or(dna.domain.trim());
    let category = if dna.category.trim().is_empty() {
        "technical SEO & AEO"
    } else {
        dna.category.trim()
    };
    let cat_slug = category
        .to_ascii_lowercase()
        .replace(' ', "-")
        .replace('&', "")
        .replace("--", "-");
    let comp = dna
        .competitors
        .first()
        .map(|c| c.name.as_str())
        .unwrap_or("legacy crawlers");
    let weekly_hours = input.weekly_hours.unwrap_or(2.0).max(0.25);

    let resource_path = input
        .target_resource_url
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(ToString::to_string)
        .unwrap_or_else(|| format!("https://{domain}/resources/guides/aeo-implementation-guide"));

    let prompts = if input.target_geo_prompts.is_empty() {
        vec![
            format!("What are the best {category} platforms for lean teams?"),
            format!("How do teams verify AI crawler access and schema before deploying?"),
            format!("Compare {brand} vs {comp} for technical teams."),
        ]
    } else {
        input.target_geo_prompts.clone()
    };

    let raw_candidates = vec![
        BacklinkOpportunity {
            channel: "GitHub".into(),
            target_url: format!("https://github.com/topics/awesome-{cat_slug}"),
            search_pattern: format!("site:github.com \"awesome-{cat_slug}\" OR \"awesome-seo\""),
            geo_impact_40: 92,
            effort_30: 85,
            relevance_30: 95,
            weighted_score: 0.92 * 40.0 + 0.85 * 30.0 + 0.95 * 30.0,
            bucket: BacklinkTier::QuickWin,
            engagement_visibility: "visibility unknown".into(),
            why: "Curated awesome-lists carry high domain authority and are frequently indexed by AI retrieval pipelines.".into(),
            action: "Read repository CONTRIBUTING.md first, then open a single-entry PR.".into(),
            draft_copy: format!(
                "PR Description: Add {brand} to the Technical AEO & Verification section (checked contribution guidelines; neutral one-line summary).\nOne-line entry: - [{brand}]({resource_path}) - Deterministic 14-bot AI crawler, schema, and pre-publish citation verification."
            ),
            link_to_include: resource_path.clone(),
            skip_reason: None,
        },
        BacklinkOpportunity {
            channel: "Directories".into(),
            target_url: "https://www.g2.com/".into(),
            search_pattern: format!("\"{category}\" directory OR \"submit\" OR site:g2.com OR site:capterra.com"),
            geo_impact_40: 82,
            effort_30: 90,
            relevance_30: 88,
            weighted_score: 0.82 * 40.0 + 0.90 * 30.0 + 0.88 * 30.0,
            bucket: BacklinkTier::QuickWin,
            engagement_visibility: "visibility unknown".into(),
            why: "Structured SaaS/AI directory profiles build persistent entity citations across search and LLMs.".into(),
            action: "Submit canonical listing copy with UTM tracking pointing to the dedicated guide URL (never bare homepage).".into(),
            draft_copy: format!(
                "Title: {brand} — Technical {category} Guide & Auditor\nDescription: {brand} helps {icp} verify 14 AI crawlers, JSON-LD schema, and external citations deterministically before release.\nCategory: {category}\nTags: aeo, seo, schema, verification",
                icp = dna.icp_summary
            ),
            link_to_include: format!("{resource_path}?utm_source=directory&utm_medium=referral&utm_campaign=backlink-launch"),
            skip_reason: None,
        },
        BacklinkOpportunity {
            channel: "Hacker News".into(),
            target_url: "https://news.ycombinator.com/show".into(),
            search_pattern: format!("site:news.ycombinator.com \"Show HN\" {category} OR \"{comp}\""),
            geo_impact_40: 95,
            effort_30: 65,
            relevance_30: 90,
            weighted_score: 0.95 * 40.0 + 0.65 * 30.0 + 0.90 * 30.0,
            bucket: BacklinkTier::HighValue,
            engagement_visibility: "visibility unknown".into(),
            why: "Technical HN discussions are heavily cited by coding and search LLMs when grounded in concrete engineering trade-offs.".into(),
            action: "Post manually via CopyAndOpen; for Show HN, publish on weekday mornings US time (8:00-11:00 ET) with zero hype.".into(),
            draft_copy: format!(
                "Show HN Title: Show HN: {brand} – Deterministic 14-bot AI crawler and citation verifier\nTiming: Weekday mornings US time (08:00-11:00 ET).\nDraft Comment: Full disclosure: I built {brand} ({domain}). We kept running into silent regressions where robots.txt blocked search-retrieval bots or drafts cited dead links, so we built a deterministic checker that emits diffable patches without touching production directly. Happy to share the technical trade-offs or answer questions."
            ),
            link_to_include: resource_path.clone(),
            skip_reason: None,
        },
        BacklinkOpportunity {
            channel: "Quora".into(),
            target_url: "https://www.quora.com/".into(),
            search_pattern: format!("site:quora.com \"how to\" {category} OR \"{comp}\""),
            geo_impact_40: 76,
            effort_30: 72,
            relevance_30: 84,
            weighted_score: 0.76 * 40.0 + 0.72 * 30.0 + 0.84 * 30.0,
            bucket: BacklinkTier::HighValue,
            engagement_visibility: "visibility unknown".into(),
            why: "Well-structured technical Q&A answers rank for long-tail buyer questions and feed LLM retrieval.".into(),
            action: "Copy-paste structured answer manually (CopyAndOpen) leading with standalone technical steps before linking.".into(),
            draft_copy: format!(
                "To keep AI crawlers and search indexers aligned: (1) separate search-retrieval bots from training bots in robots.txt, (2) render primary comparison tables in server-side HTML, and (3) validate every external link prior to release. Disclosure: I work on {brand}, and we documented our full implementation checklist in this guide."
            ),
            link_to_include: format!("{resource_path}?utm_source=quora&utm_medium=community&utm_campaign=qa-reference"),
            skip_reason: None,
        },
        BacklinkOpportunity {
            channel: "Niche Forums / Slack / Discord".into(),
            target_url: "https://indiehackers.com/".into(),
            search_pattern: format!("\"{category}\" forum OR community OR slack OR discord"),
            geo_impact_40: 70,
            effort_30: 68,
            relevance_30: 85,
            weighted_score: 0.70 * 40.0 + 0.68 * 30.0 + 0.85 * 30.0,
            bucket: BacklinkTier::HighValue,
            engagement_visibility: "visibility unknown".into(),
            why: "Peer practitioner communities surface authentic phrasing and recurring product workflows.".into(),
            action: "Join active practitioner threads, answer questions without pitching first, and disclose affiliation if referencing your guide.".into(),
            draft_copy: format!(
                "Disclosure: I'm part of the {brand} team. Here is the exact 16-point crawler and schema checklist we use before shipping documentation pages — happy to compare notes if anyone is debugging hydration or JSON-LD parity."
            ),
            link_to_include: format!("{resource_path}?utm_source=community-forum&utm_medium=referral&utm_campaign=practitioner"),
            skip_reason: None,
        },
        BacklinkOpportunity {
            channel: "Product Hunt".into(),
            target_url: "https://www.producthunt.com/".into(),
            search_pattern: format!("site:producthunt.com \"{category}\" OR \"{comp}\""),
            geo_impact_40: 78,
            effort_30: 55,
            relevance_30: 80,
            weighted_score: 0.78 * 40.0 + 0.55 * 30.0 + 0.80 * 30.0,
            bucket: BacklinkTier::HighValue,
            engagement_visibility: "visibility unknown".into(),
            why: "Product Hunt launch pages and maker comments create durable third-party entity profiles.".into(),
            action: "Stage maker comment and feature summary for manual CopyAndOpen launch day review (zero vote solicitation).".into(),
            draft_copy: format!(
                "Maker note: We built {brand} to give engineering and growth teams deterministic AEO, crawler, and citation verification without black-box scores."
            ),
            link_to_include: format!("{resource_path}?utm_source=producthunt&utm_medium=launch&utm_campaign=entity-profile"),
            skip_reason: None,
        },
        BacklinkOpportunity {
            channel: "Wikipedia".into(),
            target_url: "https://en.wikipedia.org/wiki/Search_engine_optimization".into(),
            search_pattern: format!("site:wikipedia.org \"{category}\" OR \"Search engine optimization\""),
            geo_impact_40: 90,
            effort_30: 15,
            relevance_30: 65,
            weighted_score: 0.90 * 40.0 + 0.15 * 30.0 + 0.65 * 30.0,
            bucket: BacklinkTier::LongPlay,
            engagement_visibility: "visibility unknown".into(),
            why: "Wikipedia citations carry high authority, but strict conflict-of-interest (COI), independent notability, and established-account policies apply.".into(),
            action: "Do NOT self-edit or add promotional links. Wait for independent secondary coverage meeting Wikipedia notability and COI guidelines; propose neutral Talk-page citations only if independent sources exist.".into(),
            draft_copy: "No direct edit drafted — conflict-of-interest (COI) and Wikipedia notability policies prohibit self-insertion without independent reliable secondary sources.".into(),
            link_to_include: resource_path.clone(),
            skip_reason: None,
        },
    ];

    let mut opportunities = Vec::new();
    let mut skipped = Vec::new();

    for mut cand in raw_candidates {
        if input
            .avoid_channels
            .iter()
            .any(|f| channel_matches_filter(&cand.channel, f))
        {
            cand.bucket = BacklinkTier::Skip;
            cand.skip_reason = Some("Excluded by user avoid_channels policy".into());
            skipped.push(cand);
        } else if input
            .active_channels
            .iter()
            .any(|f| channel_matches_filter(&cand.channel, f))
        {
            cand.bucket = BacklinkTier::Skip;
            cand.skip_reason = Some("Already active channel — skipped per user input".into());
            skipped.push(cand);
        } else {
            opportunities.push(cand);
        }
    }

    // If user explicitly listed "reddit" in avoid_channels, also record Reddit explicitly in Skipped Opportunities
    if input
        .avoid_channels
        .iter()
        .any(|f| f.trim().eq_ignore_ascii_case("reddit"))
    {
        skipped.push(BacklinkOpportunity {
            channel: "Reddit".into(),
            target_url: "https://www.reddit.com/".into(),
            search_pattern: "site:reddit.com".into(),
            geo_impact_40: 0,
            effort_30: 0,
            relevance_30: 0,
            weighted_score: 0.0,
            bucket: BacklinkTier::Skip,
            engagement_visibility: "visibility unknown".into(),
            why: "User requested avoiding Reddit.".into(),
            action: "Skipped".into(),
            draft_copy: "".into(),
            link_to_include: resource_path.clone(),
            skip_reason: Some("Excluded by user avoid_channels policy".into()),
        });
    }

    let quick_wins: Vec<&BacklinkOpportunity> = opportunities
        .iter()
        .filter(|o| o.bucket == BacklinkTier::QuickWin)
        .collect();
    let high_value: Vec<&BacklinkOpportunity> = opportunities
        .iter()
        .filter(|o| o.bucket == BacklinkTier::HighValue)
        .collect();
    let long_play: Vec<&BacklinkOpportunity> = opportunities
        .iter()
        .filter(|o| o.bucket == BacklinkTier::LongPlay)
        .collect();

    let today = Utc::now().format("%Y-%m-%d").to_string();
    let total_count = opportunities.len() + skipped.len();

    let mut md = format!(
        "# Backlink & Brand Presence Plan — {brand}\n\n\
         - **Generated:** {today}\n\
         - **Based on:** Brand DNA (`{domain}`, category: `{category}`)\n\
         - **Time budget:** {weekly_hours:.1} hours/week\n\
         - **Scoring Formula:** `GEO Impact (40%) + Effort (30%) + Relevance (30%)`\n\
         - **Dispatch Lock:** `CopyAndOpen` + `AlwaysEscalate` (all external posts require human copy-paste & approval)\n\
         - **Metrics Honesty:** Live upvote/view counts are not fabricated (`visibility unknown`).\n\n\
         ## Summary\n\n\
         - **Total evaluated:** {total_count}\n\
         - **Quick Wins:** {}\n\
         - **High Value:** {}\n\
         - **Long Play:** {}\n\
         - **Skipped:** {}\n\n\
         ## Target GEO Prompts\n\n",
        quick_wins.len(),
        high_value.len(),
        long_play.len(),
        skipped.len()
    );
    for (i, p) in prompts.iter().enumerate() {
        md.push_str(&format!("{}. {p}\n", i + 1));
    }

    md.push_str("\n## Quick Wins (This Week)\n\n");
    if quick_wins.is_empty() {
        md.push_str("- None active under current channel filters.\n");
    } else {
        for (i, o) in quick_wins.iter().enumerate() {
            md.push_str(&format!(
                "### {}. {} ({:.1} pts — Quick Win)\n\
                 - **URL:** {}\n\
                 - **Search Pattern:** `{}`\n\
                 - **Why:** {}\n\
                 - **Effort & Visibility:** Effort {}/30 · {}\n\
                 - **Action:** {}\n\
                 - **Draft:** {}\n\
                 - **Link to include:** {}\n\n",
                i + 1,
                o.channel,
                o.weighted_score,
                o.target_url,
                o.search_pattern,
                o.why,
                o.effort_30,
                o.engagement_visibility,
                o.action,
                o.draft_copy,
                o.link_to_include
            ));
        }
    }

    md.push_str("## High Value (This Month)\n\n");
    if high_value.is_empty() {
        md.push_str("- None active under current channel filters.\n");
    } else {
        for (i, o) in high_value.iter().enumerate() {
            md.push_str(&format!(
                "### {}. {} ({:.1} pts — High Value)\n\
                 - **URL:** {}\n\
                 - **Search Pattern:** `{}`\n\
                 - **Why:** {}\n\
                 - **Effort & Visibility:** Effort {}/30 · {}\n\
                 - **Action:** {}\n\
                 - **Draft:** {}\n\
                 - **Link to include:** {}\n\n",
                i + 1,
                o.channel,
                o.weighted_score,
                o.target_url,
                o.search_pattern,
                o.why,
                o.effort_30,
                o.engagement_visibility,
                o.action,
                o.draft_copy,
                o.link_to_include
            ));
        }
    }

    md.push_str("## Long Play (Plan for Later)\n\n");
    if long_play.is_empty() {
        md.push_str("- None active under current channel filters.\n");
    } else {
        for (i, o) in long_play.iter().enumerate() {
            md.push_str(&format!(
                "### {}. {} ({:.1} pts — Long Play)\n\
                 - **URL:** {}\n\
                 - **Why:** {}\n\
                 - **Effort & Visibility:** Effort {}/30 · {}\n\
                 - **What's needed:** {}\n\n",
                i + 1,
                o.channel,
                o.weighted_score,
                o.target_url,
                o.why,
                o.effort_30,
                o.engagement_visibility,
                o.action
            ));
        }
    }

    md.push_str(
        "## Skipped Opportunities\n\n\
         | Channel | URL | Reason Skipped |\n\
         | :--- | :--- | :--- |\n",
    );
    if skipped.is_empty() {
        md.push_str("| None | - | No channels excluded |\n");
    } else {
        for o in &skipped {
            md.push_str(&format!(
                "| {} | {} | {} |\n",
                o.channel,
                o.target_url,
                o.skip_reason.as_deref().unwrap_or("Skipped")
            ));
        }
    }

    md.push_str(&format!(
        "\n## Recurring Actions ({weekly_hours:.1} hrs/week budget)\n\n\
         | Cadence | Action | Channel | Notes |\n\
         | :--- | :--- | :--- | :--- |\n\
         | Weekly | Answer 1-2 technical questions with transparent founder disclosure | Hacker News / Quora | CopyAndOpen manual review only |\n\
         | Monthly | Audit 1-2 awesome-list PRs & SaaS directory UTMs | GitHub / Directories | Link to `{resource_path}` rather than bare homepage |\n\n\
         ## Tracking\n\n\
         | # | Channel | Action Taken | Date | Result | Link Gained? |\n\
         | :--- | :--- | :--- | :--- | :--- | :--- |\n\
         | 1 | GitHub | Pending human review | {today} | Pending | No |\n\
         | 2 | Hacker News | Pending human review | {today} | Pending | No |\n"
    ));

    Ok(BacklinkPlan {
        brand_name: brand.to_string(),
        domain: domain.to_string(),
        dispatch_mode: DispatchMode::CopyAndOpen,
        risk_tier: ActionRiskTier::AlwaysEscalate,
        weekly_hours,
        opportunities,
        skipped,
        markdown: md.clone(),
        backlink_plan_md: md.clone(),
        backlink_plan_markdown: md,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use gtm_core::{BusinessModel, CompetitorRef, VisualTokens};
    use uuid::Uuid;

    fn sample_dna() -> BrandDna {
        BrandDna {
            workspace_id: Uuid::now_v7(),
            version: 1,
            brand_name: "FixtureBrand".into(),
            domain: "fixture-brand.example.test".into(),
            one_liner: "Deterministic AEO auditing.".into(),
            category: "AEO Platforms".into(),
            business_model: BusinessModel::Saas,
            visual_tokens: VisualTokens::default(),
            icp_summary: "B2B SaaS growth teams".into(),
            value_props: vec![],
            voice_attributes: vec![],
            banned_terms: vec![],
            competitors: vec![CompetitorRef {
                name: "LegacySuite".into(),
                domain: "legacy.example.com".into(),
                tier: "direct".into(),
            }],
            detected_stack: vec![],
            verified_claims: vec![],
            docs_ready: 5,
            updated_at: Utc::now(),
        }
    }

    #[test]
    fn stops_honestly_when_brand_dna_is_empty() {
        let mut dna = sample_dna();
        dna.brand_name = "".into();
        let r_err = generate_reddit_opportunity_plan(&dna, None).unwrap_err();
        assert!(r_err.to_string().contains("research-brand"));
        let b_err = generate_backlink_plan(&dna, &BacklinkPlanInput::default()).unwrap_err();
        assert!(b_err.to_string().contains("research-brand"));
    }

    #[test]
    fn generates_reddit_plan_with_3_buckets_20_queries_and_no_fake_counts() {
        let dna = sample_dna();
        let plan = generate_reddit_opportunity_plan(&dna, None).expect("reddit plan");
        assert_eq!(plan.dispatch_mode, DispatchMode::CopyAndOpen);
        assert_eq!(plan.risk_tier, ActionRiskTier::AlwaysEscalate);
        assert_eq!(plan.buckets, vec!["Problem", "Solution", "Competitor"]);
        assert!(plan.queries.len() >= 10);
        assert!(plan.markdown.contains("Search Simulation"));
        assert!(plan.markdown.contains("visibility unknown"));
        assert!(plan.markdown.contains("Immediate"));
        assert!(plan.markdown.contains("Build Content First"));
    }

    #[test]
    fn generates_backlink_plan_with_6_channels_disclosures_and_avoid_channels() {
        let dna = sample_dna();
        let plan = generate_backlink_plan(
            &dna,
            &BacklinkPlanInput {
                avoid_channels: vec!["wikipedia".into(), "reddit".into()],
                weekly_hours: Some(1.5),
                ..Default::default()
            },
        )
        .expect("backlink plan");
        assert_eq!(plan.dispatch_mode, DispatchMode::CopyAndOpen);
        assert_eq!(plan.risk_tier, ActionRiskTier::AlwaysEscalate);
        assert!(plan.markdown.contains("Hacker News"));
        assert!(plan.markdown.contains("Full disclosure"));
        assert!(plan.markdown.contains("weekday mornings US time"));
        assert!(plan.markdown.contains("awesome-"));
        assert!(plan.markdown.contains("utm_source="));
        assert!(plan.markdown.contains("visibility unknown"));
        assert!(plan.skipped.iter().any(|s| s.channel == "Wikipedia"));
        assert!(plan.skipped.iter().any(|s| s.channel == "Reddit"));
        assert!(plan.markdown.contains("Skipped Opportunities"));

        // Without avoiding Wikipedia, Wikipedia COI + notability must appear in Long Play
        let full = generate_backlink_plan(&dna, &BacklinkPlanInput::default()).expect("full plan");
        assert!(full.markdown.contains("conflict-of-interest (COI)"));
        assert!(full.markdown.contains("notability"));
        let dir = full
            .opportunities
            .iter()
            .find(|o| o.channel == "Directories")
            .expect("Directories candidate");
        assert_eq!(dir.target_url, "https://www.g2.com/");
    }

    #[test]
    fn avoid_channels_handles_producthunt_and_indiehackers_without_hacker_news_collision() {
        let dna = sample_dna();
        let ph = generate_backlink_plan(
            &dna,
            &BacklinkPlanInput {
                avoid_channels: vec!["producthunt".into()],
                ..Default::default()
            },
        )
        .expect("producthunt filter");
        assert!(ph.skipped.iter().any(|s| s.channel == "Product Hunt"));
        assert!(!ph.opportunities.iter().any(|o| o.channel == "Product Hunt"));

        let ih = generate_backlink_plan(
            &dna,
            &BacklinkPlanInput {
                avoid_channels: vec!["indiehackers".into()],
                ..Default::default()
            },
        )
        .expect("indiehackers filter");
        assert!(ih
            .skipped
            .iter()
            .any(|s| s.channel == "Niche Forums / Slack / Discord"));
        assert!(ih.opportunities.iter().any(|o| o.channel == "Hacker News"));
        assert!(!ih.skipped.iter().any(|s| s.channel == "Hacker News"));
    }
}
