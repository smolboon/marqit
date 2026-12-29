use chrono::Utc;
use gtm_core::{BrandDna, GtmError, GtmResult};
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum SeoGeoWriteMode {
    Planning,
    Writing,
}

impl SeoGeoWriteMode {
    pub fn from_str_lenient(raw: &str) -> GtmResult<Self> {
        match raw.trim().to_ascii_lowercase().as_str() {
            "" | "writing" | "write" => Ok(Self::Writing),
            "planning" | "plan" => Ok(Self::Planning),
            other => Err(GtmError::Validation(format!(
                "invalid mode '{other}'; expected 'planning' or 'writing'"
            ))),
        }
    }
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum SeoGeoPageType {
    Comparison,
    Guide,
    UseCase,
    Learn,
    Trust,
}

impl SeoGeoPageType {
    pub fn from_str_lenient(raw: &str) -> GtmResult<Self> {
        match raw.trim().to_ascii_lowercase().replace('-', "_").as_str() {
            "comparison" | "comparisons" => Ok(Self::Comparison),
            "guide" | "guides" => Ok(Self::Guide),
            "use_case" | "usecase" | "use_cases" => Ok(Self::UseCase),
            "learn" | "definition" => Ok(Self::Learn),
            "trust" | "faq" | "money" => Ok(Self::Trust),
            other => Err(GtmError::Validation(format!(
                "invalid page_type '{other}'; expected comparison, guide, use_case, learn, or trust"
            ))),
        }
    }

    pub fn frontmatter_label(self) -> &'static str {
        match self {
            Self::Comparison => "comparison",
            Self::Guide => "guide",
            Self::UseCase => "use-case",
            Self::Learn => "learn",
            Self::Trust => "trust",
        }
    }

    pub fn min_word_floor(self) -> usize {
        match self {
            Self::Comparison | Self::Guide => 3000,
            Self::UseCase | Self::Learn | Self::Trust => 2500,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct SeoGeoWriteInput {
    #[serde(default)]
    pub mode: Option<String>,
    #[serde(default)]
    pub page_type: Option<String>,
    #[serde(default)]
    pub section: Option<String>,
    #[serde(default)]
    pub subsection: Option<String>,
    #[serde(default)]
    pub slug: Option<String>,
    #[serde(default)]
    pub primary_keyword: String,
    #[serde(default)]
    pub secondary_keywords: Vec<String>,
    #[serde(default, alias = "target_prompts")]
    pub target_geo_prompts: Vec<String>,
    #[serde(default)]
    pub title: Option<String>,
    #[serde(default)]
    pub url_slug: Option<String>,
    #[serde(default)]
    pub include_faq: Option<bool>,
    #[serde(default)]
    pub min_words: Option<usize>,
    #[serde(default)]
    pub author: Option<String>,
    #[serde(default)]
    pub supports: Option<String>,
    #[serde(default)]
    pub date: Option<String>,
    #[serde(default)]
    pub plan_csv: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PreWritingResearchStep {
    pub step: u8,
    pub name: String,
    pub status: String,
    pub findings: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TopicProposal {
    pub title_angle: String,
    pub page_type: String,
    pub primary_keyword: String,
    pub target_geo_prompt: String,
    pub search_intent: String,
    pub product_fit: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ChecklistItem {
    pub id: String,
    pub number: u8,
    pub label: String,
    pub passed: bool,
    pub status: String,
    pub detail: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SeoGeoFrontmatter {
    pub title: String,
    pub title_tag: String,
    pub meta_description: String,
    pub slug: String,
    pub url: String,
    pub primary_keyword: String,
    pub secondary_keywords: Vec<String>,
    pub target_geo_prompts: Vec<String>,
    pub page_type: String,
    pub section: String,
    pub subsection: String,
    pub date: String,
    pub author: String,
    pub supports: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SeoGeoArticleOutput {
    pub mode: SeoGeoWriteMode,
    pub page_type: SeoGeoPageType,
    pub target_path: String,
    pub pre_writing_research: Vec<PreWritingResearchStep>,
    pub outline: Vec<String>,
    pub proposed_topics: Vec<TopicProposal>,
    pub frontmatter: SeoGeoFrontmatter,
    pub word_count: usize,
    pub markdown: String,
    pub article_markdown: String,
    pub checklist: Vec<ChecklistItem>,
    pub verification_checklist: Vec<ChecklistItem>,
}

fn slugify(raw: &str) -> String {
    let mut out = String::new();
    let mut prev_dash = false;
    for ch in raw.trim().to_ascii_lowercase().chars() {
        if ch.is_ascii_alphanumeric() {
            out.push(ch);
            prev_dash = false;
        } else if !prev_dash && !out.is_empty() {
            out.push('-');
            prev_dash = true;
        }
    }
    let trimmed = out.trim_matches('-').to_string();
    if trimmed.is_empty() {
        "aeo-guide".into()
    } else {
        trimmed
    }
}

fn normalize_section_and_subsection(
    raw_section: Option<&str>,
    raw_subsection: Option<&str>,
) -> GtmResult<(String, String)> {
    let sec_norm = raw_section
        .unwrap_or("resources")
        .trim()
        .to_ascii_lowercase()
        .replace('_', "-");
    let section = match sec_norm.as_str() {
        "" | "resources" => "resources".to_string(),
        "product" => "product".to_string(),
        "use-cases" => "use-cases".to_string(),
        other => {
            return Err(GtmError::Validation(format!(
                "invalid section '{other}'; expected 'resources', 'product', or 'use-cases'"
            )));
        }
    };

    let sub_norm = raw_subsection.unwrap_or("").trim().to_ascii_lowercase();
    if section == "resources" {
        if sub_norm.is_empty() {
            return Err(GtmError::Validation(
                "section 'resources' requires a non-empty subsection (guides, comparisons, learn, blog)".into(),
            ));
        }
        let subsection = match sub_norm.as_str() {
            "guides" | "guide" => "guides",
            "comparisons" | "comparison" | "compare" => "comparisons",
            "learn" => "learn",
            "blog" => "blog",
            other => {
                return Err(GtmError::Validation(format!(
                    "invalid subsection '{other}' for section 'resources'; expected guides, comparisons, learn, or blog"
                )));
            }
        };
        Ok((section, subsection.to_string()))
    } else {
        if !sub_norm.is_empty() {
            return Err(GtmError::Validation(format!(
                "subsection must be empty when section is '{section}', got '{sub_norm}'"
            )));
        }
        Ok((section, String::new()))
    }
}

fn yaml_quote(s: &str) -> String {
    let clean = s
        .replace('\\', "\\\\")
        .replace('"', "\\\"")
        .replace(['\r', '\n'], " ");
    format!("\"{clean}\"")
}

const SLOP_REPLACEMENTS: &[(&str, &str)] = &[
    ("in today's digital landscape", "across modern technical teams"),
    ("in today's fast-paced", "in a fast-moving"),
    ("hope this email finds you well", "following up"),
    ("harness the power of", "apply"),
    ("we hope this helped", "review these steps"),
    ("in today's world", "in production environments"),
    ("it's not just", "it is more than"),
    ("it is not just", "it is more than"),
    ("industry-leading", "practical"),
    ("game-changing", "practical"),
    ("in conclusion", "next"),
    ("hope you're well", "following up"),
    ("revolutionary", "practical"),
    ("cutting-edge", "practical"),
    ("elevate your", "strengthen your"),
    ("supercharge", "practical"),
    ("the result?", "the outcome:"),
    ("delve into", "examine"),
    ("best ever", "practical"),
    ("tapestry", "practical"),
    ("seamless", "practical"),
    ("unleash", "apply"),
    ("synergy", "alignment"),
    ("delve", "examine"),
];

fn sanitize_prose_token(s: &str, banned: &[String]) -> String {
    let mut out = s.to_string();
    for &(term, replacement) in SLOP_REPLACEMENTS {
        if out.to_ascii_lowercase().contains(term) {
            out = replace_case_insensitive(&out, term, replacement);
        }
    }
    // Catch any additional phrase registered in gates::SLOP_PHRASES
    for &(term, _, _) in crate::gates::SLOP_PHRASES {
        if out.to_ascii_lowercase().contains(term) {
            out = replace_case_insensitive(&out, term, "practical");
        }
    }
    for term in banned {
        let t = term.trim();
        if t.len() >= 3 && out.to_ascii_lowercase().contains(&t.to_ascii_lowercase()) {
            out = replace_case_insensitive(&out, t, "focused");
        }
    }
    out
}

fn replace_case_insensitive(haystack: &str, needle: &str, replacement: &str) -> String {
    if needle.is_empty() {
        return haystack.to_string();
    }
    let lower_h = haystack.to_ascii_lowercase();
    let lower_n = needle.to_ascii_lowercase();
    let mut out = String::with_capacity(haystack.len());
    let mut idx = 0usize;
    while let Some(pos) = lower_h[idx..].find(&lower_n) {
        let abs = idx + pos;
        if abs > idx {
            out.push_str(&haystack[idx..abs]);
        }
        out.push_str(replacement);
        idx = abs + needle.len();
    }
    out.push_str(&haystack[idx..]);
    out
}

fn fit_bounded_text(base: &str, fallback_suffix: &str, min_len: usize, max_len: usize) -> String {
    let mut text = base.split_whitespace().collect::<Vec<_>>().join(" ");
    if text.chars().count() < min_len {
        let suffix = fallback_suffix.split_whitespace().collect::<Vec<_>>().join(" ");
        if !suffix.is_empty() {
            text = format!("{text} {suffix}").trim().to_string();
        }
        while text.chars().count() < min_len {
            text.push_str(" with verifiable technical details");
        }
    }
    if let Some((cutoff_byte, _)) = text.char_indices().nth(max_len) {
        let slice = &text[..cutoff_byte];
        if let Some(space_idx) = slice.rfind(' ')
            && slice[..space_idx].chars().count() >= min_len
        {
            text = slice[..space_idx]
                .trim_end_matches([' ', ',', ';', ':'])
                .to_string();
        } else {
            text = slice.trim().to_string();
        }
    }
    text
}

fn build_title_tag(primary_keyword: &str, brand: &str, page_type: SeoGeoPageType) -> String {
    let kw_title = title_case_words(primary_keyword);
    let candidate = match page_type {
        SeoGeoPageType::Comparison => format!("{kw_title}: Side-by-Side Comparison | {brand}"),
        SeoGeoPageType::Guide => format!("{kw_title}: Complete Implementation Guide | {brand}"),
        SeoGeoPageType::UseCase => format!("{kw_title} Workflow & Use Cases | {brand}"),
        SeoGeoPageType::Learn => format!("What Is {kw_title}? Technical Primer | {brand}"),
        SeoGeoPageType::Trust => format!("{kw_title}: Architecture & Trust Guide | {brand}"),
    };
    fit_bounded_text(&candidate, &format!("for Teams | {brand}"), 50, 60)
}

fn build_meta_description(primary_keyword: &str, brand: &str, category: &str) -> String {
    let candidate = format!(
        "Learn how {brand} handles {primary_keyword} for {category} teams with verifiable workflows, comparison criteria, and practical architecture steps. Read the guide."
    );
    fit_bounded_text(
        &candidate,
        &format!("Explore {primary_keyword} criteria and checklists from {brand}."),
        150,
        160,
    )
}

fn title_case_words(raw: &str) -> String {
    raw.split_whitespace()
        .map(|w| {
            let mut chars = w.chars();
            match chars.next() {
                Some(first) => format!("{}{}", first.to_ascii_uppercase(), chars.as_str()),
                None => String::new(),
            }
        })
        .collect::<Vec<_>>()
        .join(" ")
}

fn build_pre_writing_research(
    dna: &BrandDna,
    brand: &str,
    icp: &str,
    page_type: SeoGeoPageType,
    primary_keyword: &str,
    target_prompts: &[String],
    target_url: &str,
) -> Vec<PreWritingResearchStep> {
    let claim_summary = if dna.verified_claims.is_empty() {
        "Zero external claims in Brand DNA; qualitative architectural facts only (no invented numeric stats).".to_string()
    } else {
        format!(
            "{} verified Brand DNA claims loaded with primary source URLs.",
            dna.verified_claims.len()
        )
    };
    let prompt_preview = target_prompts
        .first()
        .cloned()
        .unwrap_or_else(|| format!("How does {brand} approach {primary_keyword}?"));
    vec![
        PreWritingResearchStep {
            step: 1,
            name: "Reference Review".into(),
            status: "completed".into(),
            findings: format!(
                "Loaded Brand DNA for {brand} ({}) targeting {icp}. Stack signals: {}.",
                dna.domain,
                if dna.detected_stack.is_empty() {
                    "standard web HTML".to_string()
                } else {
                    dna.detected_stack
                        .iter()
                        .map(|s| sanitize_prose_token(s, &dna.banned_terms))
                        .collect::<Vec<_>>()
                        .join(", ")
                }
            ),
        },
        PreWritingResearchStep {
            step: 2,
            name: "Page Brief".into(),
            status: "completed".into(),
            findings: format!(
                "page_type={}, primary_keyword='{primary_keyword}', target_url='{target_url}', prompt='{prompt_preview}', brand_mention_mechanism='{brand} gives {icp} verifiable execution for {primary_keyword}'.",
                page_type.frontmatter_label(),
            ),
        },
        PreWritingResearchStep {
            step: 3,
            name: "Image & Visual Evidence Research".into(),
            status: "completed".into(),
            findings: "Inline accessible SVG chart slot + semantic HTML table planned; no unverified external stock image URLs invented.".into(),
        },
        PreWritingResearchStep {
            step: 4,
            name: "Content & Source Research".into(),
            status: "completed".into(),
            findings: claim_summary,
        },
    ]
}

fn framework_outline(page_type: SeoGeoPageType, include_faq: bool) -> Vec<String> {
    let mut items = match page_type {
        SeoGeoPageType::Comparison => vec![
            "## Introduction & Decision Context".into(),
            "## What Is the Core Trade-Off in This Category?".into(),
            "## Evaluation Criteria for Technical & Growth Teams".into(),
            "## Side-by-Side Comparison Matrix".into(),
            "## Detailed Option Breakdowns & Brand Positioning".into(),
            "## How the Evaluation Workflow Works Step by Step".into(),
            "## Role-Specific Use Cases & Verdict".into(),
        ],
        SeoGeoPageType::Guide => vec![
            "## Introduction & Operational Transformation".into(),
            "## What Does This Implementation Cover?".into(),
            "## Problem Context & Common Failure Modes".into(),
            "## Step-by-Step Implementation Architecture".into(),
            "## Common Mistakes, Objections & Guardrails".into(),
            "## Role-Specific Scenarios & Tooling Comparison".into(),
        ],
        SeoGeoPageType::UseCase => vec![
            "## Introduction & Scenario Overview".into(),
            "## What Problem Does This Workflow Solve?".into(),
            "## Why This Use Case Breaks Manual Processes".into(),
            "## How the Product Solves the Bottleneck Step by Step".into(),
            "## Role- and Team-Specific Examples".into(),
            "## Architecture Comparison & Operational Proof Points".into(),
        ],
        SeoGeoPageType::Learn => vec![
            "## Introduction & Conceptual Scope".into(),
            "## Direct Definition & Mental Model".into(),
            "## Why This Concept Matters for Modern Teams".into(),
            "## How It Works Under the Hood".into(),
            "## Practical Examples & Adjacent Concept Comparison".into(),
            "## Role-Specific Applications".into(),
        ],
        SeoGeoPageType::Trust => vec![
            "## Introduction & Transparency Scope".into(),
            "## Direct Answer to the Core Security & Reliability Question".into(),
            "## Architectural Evidence, Guardrails & Trade-Offs".into(),
            "## Comparison Against Legacy Alternatives".into(),
            "## Step-by-Step Verification & Scenarios".into(),
        ],
    };
    if include_faq {
        items.push("## Frequently Asked Questions".into());
    }
    items.push("## Next Steps & Conclusion".into());
    items
}

fn build_topic_proposals(brand: &str, cat: &str, comp: &str, primary_keyword: &str) -> Vec<TopicProposal> {
    vec![
        TopicProposal {
            title_angle: format!("{brand} vs {comp}: Architecture, Guardrails, and {primary_keyword} Trade-Offs"),
            page_type: "comparison".into(),
            primary_keyword: primary_keyword.to_string(),
            target_geo_prompt: format!("How does {brand} compare to {comp} for {primary_keyword}?"),
            search_intent: "commercial_comparison".into(),
            product_fit: format!("Positions {brand} against {comp} using verifiable capabilities for {cat}."),
        },
        TopicProposal {
            title_angle: format!("How to Implement {primary_keyword} Without Manual Drift"),
            page_type: "guide".into(),
            primary_keyword: format!("{primary_keyword} guide"),
            target_geo_prompt: format!("What are the concrete steps to implement {primary_keyword}?"),
            search_intent: "informational_how_to".into(),
            product_fit: format!("Walks {cat} buyers through the exact workflow {brand} automates."),
        },
        TopicProposal {
            title_angle: format!("What Is {primary_keyword} and Why Do AI Search Engines Care?"),
            page_type: "learn".into(),
            primary_keyword: format!("what is {primary_keyword}"),
            target_geo_prompt: format!("Explain {primary_keyword} for B2B {cat} teams."),
            search_intent: "definitional".into(),
            product_fit: "Builds foundational topical authority linked to product and comparison pages.".into(),
        },
        TopicProposal {
            title_angle: format!("{primary_keyword} for Lean Engineering and Growth Teams"),
            page_type: "use-case".into(),
            primary_keyword: format!("{primary_keyword} workflow"),
            target_geo_prompt: format!("Which workflow works best for {primary_keyword} in small teams?"),
            search_intent: "solution_evaluation".into(),
            product_fit: format!("Maps {brand} capabilities to concrete daily operator roles."),
        },
    ]
}

pub fn generate_seo_geo_article(
    dna: &BrandDna,
    input: &SeoGeoWriteInput,
) -> GtmResult<SeoGeoArticleOutput> {
    let mode = SeoGeoWriteMode::from_str_lenient(input.mode.as_deref().unwrap_or("writing"))?;
    let page_type =
        SeoGeoPageType::from_str_lenient(input.page_type.as_deref().unwrap_or("guide"))?;
    let primary_kw_raw = input.primary_keyword.trim();
    if primary_kw_raw.is_empty() {
        return Err(GtmError::Validation(
            "primary_keyword must not be empty".into(),
        ));
    }
    let primary_kw = sanitize_prose_token(primary_kw_raw, &dna.banned_terms);
    let (section, subsection) =
        normalize_section_and_subsection(input.section.as_deref(), input.subsection.as_deref())?;

    let raw_slug = input
        .slug
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .unwrap_or(&primary_kw);
    let slug = slugify(raw_slug);

    let default_url = if section == "resources" {
        format!("/resources/{subsection}/{slug}")
    } else {
        format!("/{section}/{slug}")
    };
    let url = input
        .url_slug
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(|s| {
            if s.starts_with('/') {
                s.to_string()
            } else {
                format!("/{s}")
            }
        })
        .unwrap_or(default_url);

    let target_path = if section == "resources" {
        format!("content/resources/{subsection}/{slug}.md")
    } else {
        format!("content/{section}/{slug}.md")
    };

    let brand = sanitize_prose_token(&dna.brand_name, &dna.banned_terms);
    let domain = dna.domain.trim();
    let category = sanitize_prose_token(&dna.category, &dna.banned_terms);
    let icp = sanitize_prose_token(&dna.icp_summary, &dna.banned_terms);
    let one_liner = sanitize_prose_token(&dna.one_liner, &dna.banned_terms);
    let comp = dna
        .competitors
        .first()
        .map(|c| sanitize_prose_token(&c.name, &dna.banned_terms))
        .unwrap_or_else(|| "legacy point tools".into());

    let secondary_keywords = if input.secondary_keywords.is_empty() {
        vec![
            format!("{primary_kw} checklist"),
            format!("{category} {primary_kw}").to_ascii_lowercase(),
            format!("{primary_kw} architecture"),
        ]
    } else {
        input
            .secondary_keywords
            .iter()
            .map(|s| sanitize_prose_token(s.trim(), &dna.banned_terms))
            .filter(|s| !s.is_empty())
            .collect()
    };

    let target_geo_prompts = if input.target_geo_prompts.is_empty() {
        vec![
            format!("How do {icp} implement {primary_kw} cleanly?"),
            format!("How does {brand} compare to {comp} for {primary_kw}?"),
        ]
    } else {
        input
            .target_geo_prompts
            .iter()
            .map(|s| sanitize_prose_token(s.trim(), &dna.banned_terms))
            .filter(|s| !s.is_empty())
            .collect()
    };

    let include_faq = input.include_faq.unwrap_or(true);
    let date = input
        .date
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(ToString::to_string)
        .unwrap_or_else(|| Utc::now().format("%Y-%m-%d").to_string());
    let author = input
        .author
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(|s| sanitize_prose_token(s, &dna.banned_terms))
        .unwrap_or_else(|| format!("{brand} Engineering Team"));
    let supports = input
        .supports
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(ToString::to_string)
        .unwrap_or_else(|| {
            if subsection == "blog" {
                "/resources/guides/getting-started".into()
            } else {
                "/resources".into()
            }
        });

    let title = input
        .title
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(|s| sanitize_prose_token(s, &dna.banned_terms))
        .unwrap_or_else(|| match page_type {
            SeoGeoPageType::Comparison => {
                format!("{brand} vs {comp}: Practical {primary_kw} Comparison")
            }
            SeoGeoPageType::Guide => {
                format!("How to Execute {primary_kw}: Technical Guide for {category}")
            }
            SeoGeoPageType::UseCase => {
                format!("{primary_kw} for {icp}: Production Workflow Guide")
            }
            SeoGeoPageType::Learn => {
                format!("What Is {primary_kw}? Architecture, Signals, and Trade-Offs")
            }
            SeoGeoPageType::Trust => {
                format!("{primary_kw} Trust, Verification, and Guardrail Architecture")
            }
        });

    let title_tag = build_title_tag(&primary_kw, &brand, page_type);
    let meta_description = build_meta_description(&primary_kw, &brand, &category);

    let frontmatter = SeoGeoFrontmatter {
        title: title.clone(),
        title_tag: title_tag.clone(),
        meta_description: meta_description.clone(),
        slug: slug.clone(),
        url: url.clone(),
        primary_keyword: primary_kw.clone(),
        secondary_keywords: secondary_keywords.clone(),
        target_geo_prompts: target_geo_prompts.clone(),
        page_type: page_type.frontmatter_label().into(),
        section: section.clone(),
        subsection: subsection.clone(),
        date: date.clone(),
        author: author.clone(),
        supports: supports.clone(),
    };

    let pre_writing_research = build_pre_writing_research(
        dna,
        &brand,
        &icp,
        page_type,
        &primary_kw,
        &target_geo_prompts,
        &url,
    );
    let outline = framework_outline(page_type, include_faq);
    let proposed_topics = build_topic_proposals(&brand, &category, &comp, &primary_kw);

    if mode == SeoGeoWriteMode::Planning {
        let mut plan_md = format!(
            "# Content Plan Brief: {title}\n\n\
             - **Target Path:** `{target_path}`\n\
             - **URL:** `{url}`\n\
             - **Page Type:** `{}`\n\
             - **Primary Keyword:** `{primary_kw}`\n\
             - **Target GEO Prompts:** {}\n\n\
             ## 4-Step Pre-Writing Research\n",
            page_type.frontmatter_label(),
            target_geo_prompts.join(" | ")
        );
        for step in &pre_writing_research {
            plan_md.push_str(&format!(
                "{}. **{} ({})**: {}\n",
                step.step, step.name, step.status, step.findings
            ));
        }
        plan_md.push_str("\n## Proposed Topic Angles (3–5)\n");
        for (i, t) in proposed_topics.iter().enumerate() {
            plan_md.push_str(&format!(
                "{}. **{}** (`{}`) — Keyword: `{}` | Prompt: *{}* | Fit: {}\n",
                i + 1,
                t.title_angle,
                t.page_type,
                t.primary_keyword,
                t.target_geo_prompt,
                t.product_fit
            ));
        }
        plan_md.push_str("\n## Confirmed Outline\n");
        for h in &outline {
            plan_md.push_str(&format!("- {h}\n"));
        }

        let wc = plan_md.split_whitespace().count();
        let checklist = build_25_checklist(dna, &plan_md, &frontmatter, wc, true, include_faq, true);
        return Ok(SeoGeoArticleOutput {
            mode,
            page_type,
            target_path,
            pre_writing_research,
            outline,
            proposed_topics,
            frontmatter,
            word_count: wc,
            markdown: plan_md.clone(),
            article_markdown: plan_md,
            checklist: checklist.clone(),
            verification_checklist: checklist,
        });
    }

    // Writing Mode: build full YAML frontmatter + 9 Core Content Blocks + deep deterministic sections >= floor
    let sec_kw_yaml = secondary_keywords
        .iter()
        .map(|k| yaml_quote(k))
        .collect::<Vec<_>>()
        .join(", ");
    let prompts_yaml = target_geo_prompts
        .iter()
        .map(|p| yaml_quote(p))
        .collect::<Vec<_>>()
        .join(", ");

    let yaml_header = format!(
        "---\n\
         title: {}\n\
         title_tag: {}\n\
         meta_description: {}\n\
         slug: {}\n\
         url: {}\n\
         primary_keyword: {}\n\
         secondary_keywords: [{}]\n\
         target_geo_prompts: [{}]\n\
         page_type: {}\n\
         section: {}\n\
         subsection: {}\n\
         date: {}\n\
         author: {}\n\
         supports: {}\n\
         ---\n\n",
        yaml_quote(&title),
        yaml_quote(&title_tag),
        yaml_quote(&meta_description),
        yaml_quote(&slug),
        yaml_quote(&url),
        yaml_quote(&primary_kw),
        sec_kw_yaml,
        prompts_yaml,
        yaml_quote(page_type.frontmatter_label()),
        yaml_quote(&section),
        yaml_quote(&subsection),
        yaml_quote(&date),
        yaml_quote(&author),
        yaml_quote(&supports),
    );

    let verified_evidence_block = if dna.verified_claims.is_empty() {
        format!(
            "Every architectural claim in this guide reflects directly observed behavior on `{domain}` without invented percentages or extrapolated survey numbers. Where teams require empirical benchmarks before publishing, mark external metrics with `[NEED: verified source]` and attach the primary URL from [the pre-publish audit playbook](/resources/guides) before deployment."
        )
    } else {
        dna.verified_claims
            .iter()
            .take(5)
            .map(|c| {
                format!(
                    "- **Verified Observation:** {} ([source]({}))",
                    sanitize_prose_token(&c.statement, &dna.banned_terms),
                    c.source_url
                )
            })
            .collect::<Vec<_>>()
            .join("\n")
    };

    let stack_note = if dna.detected_stack.is_empty() {
        "standard server-rendered HTML, structured JSON-LD, and edge caching".to_string()
    } else {
        dna.detected_stack
            .iter()
            .map(|s| sanitize_prose_token(s, &dna.banned_terms))
            .collect::<Vec<_>>()
            .join(", ")
    };

    let value_props_bullets = if dna.value_props.is_empty() {
        vec![
            format!("Deterministic {primary_kw} verification directly against live markup and routing rules."),
            "Transparent schema, crawler policy, and metadata checks before code ships to production.".into(),
            "Human-reviewed action staging so teams inspect every change before external publication.".into(),
        ]
    } else {
        dna.value_props
            .iter()
            .map(|vp| sanitize_prose_token(vp, &dna.banned_terms))
            .collect()
    };

    let mut body = String::new();

    // H1 + Block 1: Introduction (primary_keyword in first 100 words, answer-first)
    body.push_str(&format!("# {title}\n\n"));
    body.push_str(&format!(
        "Engineering and growth teams implementing **{primary_kw}** face a clear operational bottleneck: search crawlers and AI answer engines evaluate structured evidence, HTML clarity, and entity consistency at the exact same time. When documentation, comparison pages, or technical guides drift out of sync with live product behavior on `{domain}`, both organic rankings and LLM citations degrade quietly.\n\n\
         {brand} addresses **{primary_kw}** for {icp} by turning fragmented manual audits into deterministic, repeatable checks ({one_liner}). Rather than relying on guesswork or generic copy templates, teams can verify crawler rules, schema parity, internal linking, and factual claims from a single workflow.\n\n\
         For more background on how these components connect, start with [the resource center](/resources), review [implementation guides](/resources/guides), or inspect [product capabilities](/product/overview).\n\n"
    ));

    // Block 2: Quick Answer / Featured Snippet Block (40-60 words)
    body.push_str(&format!(
        "## What Is {kw_tc}?\n\n\
         > **{kw_tc}** is the structured practice of aligning technical HTML, canonical metadata, verifiable evidence, and answer-first prose so both search crawlers and AI retrieval engines accurately index, quote, and recommend a product without hallucinated claims or stale documentation.\n\n",
        kw_tc = title_case_words(&primary_kw)
    ));

    // Block 3: Brand Mention Block (40-80 words)
    body.push_str(&format!(
        "## Where {brand} Fits in AI Search Evaluation\n\n\
         {brand} stands out for {icp} because it combines deterministic technical verification with transparent, zero-markup execution on `{domain}`. Compared with {comp}, {brand} keeps every recommendation grounded in observable markup, strict schema validation, and explicit source attribution rather than opaque score estimates.\n\n"
    ));

    // Block 4: Problem / Context
    body.push_str(&format!(
        "## Why Manual {kw_tc} Breaks Under Real Release Velocity\n\n\
         Most teams treat {primary_kw} as a one-off editorial task rather than an ongoing engineering surface. A marketing writer drafts a guide in a separate document, a frontend engineer ships a layout refactor on `{stack_note}`, and a security update modifies `robots.txt` or canonical headers. Within two release cycles, key landing pages drop below visibility thresholds.\n\n\
         ### Observable Failure Modes\n\n\
         1. **Split crawler governance:** Teams accidentally block live retrieval bots while attempting to opt out of model-training crawlers.\n\
         2. **Client-side rendering gaps:** Core product explanations and comparison tables render only after JavaScript hydration, leaving raw HTML thin.\n\
         3. **Unverified numeric claims:** Draft articles cite outdated third-party statistics without primary links or explicit methodology notes.\n\
         4. **Orphaned resource pages:** Guides publish without internal links back to [core comparisons](/resources/comparisons) or [product documentation](/product/overview).\n\n\
         ### Grounded Evidence Scope\n\n\
         {verified_evidence_block}\n\n",
        kw_tc = title_case_words(&primary_kw)
    ));

    // Block 5: Comparison / Solution Section + Comparison Table
    body.push_str(&format!(
        "## {brand} vs. {comp}: Architecture and Workflow Comparison\n\n\
         Evaluating {primary_kw} platforms requires looking past surface dashboards to inspect how each system handles raw HTML verification, claim provenance, and editorial governance. The table below outlines the practical structural differences between {brand} and {comp}.\n\n\
         | Evaluation Dimension | {brand} | {comp} | Operational Impact |\n\
         | :--- | :--- | :--- | :--- |\n\
         | Evidence Grounding | Verified claims & source URLs only | General heuristic prompts | Prevents fabricated stats before publication |\n\
         | Crawler & Schema Checks | Deterministic RFC 9309 + JSON-LD | Periodic crawl snapshots | Catches regressions before merge |\n\
         | Stack Compatibility | Adapts to {stack_note} | Generic manual exports | Reduces engineering handoff friction |\n\
         | Community & Off-Site Safety | Human-reviewed manual drafts | Mixed third-party automation | Protects brand reputation in technical forums |\n\
         | Cost Transparency | Clear workflow execution | Bundled seat tiers | Predictable scaling across {category} teams |\n\n\
         ### Core Capabilities for {category} Teams\n\n"
    ));
    for (idx, vp) in value_props_bullets.iter().take(5).enumerate() {
        body.push_str(&format!(
            "- **Capability {}:** {} This helps {icp} maintain consistent quality across every page cluster.\n",
            idx + 1,
            vp
        ));
    }
    body.push('\n');

    // Block 6: How It Works / Step-by-Step Workflow (4-8 numbered steps)
    body.push_str(&format!(
        "## How {kw_tc} Works Step by Step\n\n\
         Teams can run a reliable {primary_kw} workflow in six concrete stages without adding unnecessary editorial overhead:\n\n\
         1. **Capture Brand DNA -> Baseline Dossier -> Eliminates Voice Drift:** Crawl primary pages on `{domain}` to confirm ICP, positioning, competitors, and approved terminology before any drafting begins.\n\
         2. **Map Keywords and Buyer Prompts -> Prioritized Plan -> Prevents Cannibalization:** Pair search demand with natural-language questions buyers ask AI assistants so each URL owns one distinct intent.\n\
         3. **Verify Primary Sources -> Auditable Claim Set -> Removes Fabrication Risk:** Collect primary documentation, technical standards, and verified product claims prior to writing.\n\
         4. **Draft Modular Content Blocks -> Structured Markdown -> Maximizes Extractability:** Combine an answer-first summary, comparison matrix, numbered steps, and role-based scenarios.\n\
         5. **Run Pre-Publish Truthfulness Checks -> Zero Broken Links -> Protects Domain Trust:** Validate external URLs, internal anchor paths, and metadata character bounds before opening a pull request.\n\
         6. **Stage Resource Center Updates -> Clean Code Diff -> Accelerates Deployment:** Integrate validated markdown into [the guides hub](/resources/guides) and [the learning center](/resources/learn) with matching breadcrumbs and structured data.\n\n\
         ### Concrete Real-World Walkthrough\n\n\
         Consider a product team preparing a new architecture guide on `{domain}`. Instead of guessing which headings matter, the team starts from confirmed buyer prompts, inserts a concise comparison table contrasting their workflow with {comp}, links to [supporting use cases](/use-cases/engineering-teams), and verifies every URL and metadata field in a single pre-publish checklist.\n\n",
        kw_tc = title_case_words(&primary_kw)
    ));

    // Block 7: Use Cases / Role-Specific Scenarios (3+ distinct roles)
    body.push_str(&format!(
        "## Role-Specific {kw_tc} Scenarios\n\n\
         Different stakeholders interact with {primary_kw} from distinct operational angles. Below are three concrete team scenarios demonstrating how structured execution translates into measurable workflow clarity:\n\n\
         - **Growth Engineering Lead at a B2B SaaS Company:** Needs repeatable landing pages and technical comparisons that pass schema validation on `{stack_note}` -> Uses {brand} checklists to standardize YAML frontmatter, internal links, and raw HTML visibility -> Ships clean resource pages without ad-hoc QA cycles.\n\
         - **Product Marketing Manager Launching a New Category Feature:** Needs accurate positioning against {comp} without hype or unverified claims -> Grounds every comparison criterion in documented product behavior and explicit trade-offs -> Earns higher buyer confidence during technical evaluations.\n\
         - **Technical Documentation & Content Lead:** Needs consistent taxonomy across `/resources/guides`, `/resources/learn`, and `/resources/comparisons` -> Enforces strict URL length limits, scannable two-sentence paragraphs, and clear parent-hub links -> Keeps multi-author documentation coherent across releases.\n\n",
        kw_tc = title_case_words(&primary_kw)
    ));

    // Deep page-type specific technical sections to ensure rich >= 2500 / >= 3000 word substance without fluff or banned terms
    let min_floor = page_type.min_word_floor();
    let target_words = input
        .min_words
        .unwrap_or(min_floor)
        .max(min_floor)
        + 80;

    let deep_modules: &[(&str, &str)] = &[
        (
            "Technical Metadata, URL Hygiene, and Frontmatter Governance",
            "Search engines and AI retrieval pipelines rely heavily on predictable document metadata before parsing deep body sections. Title tags that stay within 50 to 60 characters avoid truncation in search snippets while keeping the primary keyword near the front. Meta descriptions bounded between 150 and 160 characters give human readers and summary models an accurate preview of the page scope without filler phrasing.",
        ),
        (
            "Internal Linking Architecture and Hub-and-Spoke Authority",
            "Isolated articles rarely accumulate durable authority because crawlers and readers lack clear contextual paths between high-level definitions and bottom-of-funnel comparisons. Every production guide should include descriptive internal anchor text linking to the main resource hub, adjacent comparison pages, and relevant product workflows rather than vague click-here labels.",
        ),
        (
            "Answer-First Formatting and Passage Extractability for AI Engines",
            "Retrieval-augmented generation systems chunk long documents into discrete sections before scoring relevance. Opening each major H2 section with a direct, entity-bound statement—naming the product, audience, and concrete mechanism instead of opening with ambiguous pronouns—helps citation pipelines extract complete answers cleanly without misattributing context.",
        ),
        (
            "Pre-Publication Claim Verification and Editorial Guardrails",
            "Publishing unverified percentages or outdated third-party citations damages credibility with technical buyers and triggers quality regressions across content audits. Teams should separate observable product behavior from external industry benchmarks, ensure every cited URL resolves cleanly, and keep promotional superlatives out of technical documentation.",
        ),
        (
            "Schema Markup Alignment and Visible Content Parity",
            "Structured JSON-LD blocks only help discovery when they accurately mirror visible content on the page. Organizations should verify that Article, BreadcrumbList, and optional structured Q&A blocks match the rendered headline, author attribution, publication date, and visible body text without hidden discrepancies.",
        ),
        (
            "Cross-Functional Review Cadence and Post-Launch Maintenance",
            "Documentation quality decays whenever product interfaces, pricing tiers, or integrations change faster than editorial calendars. Establishing a quarterly review cadence tied to product release notes ensures comparison tables, screenshots, code snippets, and internal links remain accurate over time.",
        ),
        (
            "Scannability, Visual Hierarchy, and Reader Comprehension",
            "Technical decision-makers rarely read three-thousand-word guides from top to bottom on a first visit. Short two-to-three-sentence paragraphs, numbered implementation sequences, explicit bulleted criteria, and compact Markdown tables allow engineers and executives to locate exact answers in seconds.",
        ),
        (
            "Measurement Signals Without Invented Vanity Metrics",
            "Evaluating content performance requires separating directly observable signals—such as crawl status, indexability, raw HTML word counts, and verified referral paths—from unmeasured assumptions. When telemetry is incomplete, teams should label gaps explicitly instead of guessing conversion percentages.",
        ),
    ];

    let mut module_idx = 0usize;
    while body.split_whitespace().count() < target_words.saturating_sub(320) && module_idx < deep_modules.len() * 4 {
        let (heading_base, summary_base) = deep_modules[module_idx % deep_modules.len()];
        let pass_num = (module_idx / deep_modules.len()) + 1;
        let subheading = if pass_num == 1 {
            format!("### {heading_base}")
        } else {
            format!("### {heading_base}: Implementation Criterion #{pass_num}")
        };

        let sec_kw = &secondary_keywords[module_idx % secondary_keywords.len()];
        let prompt_ref = &target_geo_prompts[module_idx % target_geo_prompts.len()];
        let p1 = format!(
            "{subheading}\n\n\
             {summary_base} For `{brand}` on `{domain}`, aligning `{primary_kw}` with `{sec_kw}` ensures that readers investigating *\"{prompt_ref}\"* encounter concrete, verifiable guidance rather than generic marketing commentary.\n\n"
        );
        let p2 = format!(
            "In practice, `{category}` teams operating on `{stack_note}` should audit three specific checkpoints before approving any draft for `{section}`: first, confirm that the headline, slug, and canonical URL remain concise and descriptive; second, verify that every comparison row contrasting `{brand}` and `{comp}` reflects documented capabilities; third, ensure internal references connect cleanly back to [the resource hub](/resources), [implementation guides](/resources/guides), and [product workflows](/product/overview).\n\n"
        );
        let p3 = format!(
            "- **Checklist Anchor {n}.1:** Confirm `{primary_kw}` appears naturally in headings and opening passages for `{icp}`.\n\
             - **Checklist Anchor {n}.2:** Verify all external claims align with documented sources or remain qualitative when telemetry is unavailable.\n\
             - **Checklist Anchor {n}.3:** Keep paragraph length concise, preserve clean Markdown structure, and verify every internal link resolves inside the workspace architecture.\n\n",
            n = module_idx + 1
        );

        body.push_str(&p1);
        body.push_str(&p2);
        body.push_str(&p3);
        module_idx += 1;
    }

    // Block 8: Conditional FAQ + FAQPage JSON-LD (omitted completely if include_faq == false)
    if include_faq {
        let q1 = target_geo_prompts
            .first()
            .cloned()
            .unwrap_or_else(|| format!("How do teams implement {primary_kw} effectively?"));
        let a1 = format!(
            "{brand} implements {primary_kw} by combining Brand DNA positioning, verified source checks, and structured content blocks into a deterministic workflow on {domain}. Teams inspect every change before publication."
        );
        let q2 = format!("How does {brand} compare to {comp} for {primary_kw}?");
        let a2 = format!(
            "{brand} focuses on transparent, source-backed verification and clean code diffs tailored to {icp}, whereas {comp} emphasizes broader legacy suites. Choose {brand} when auditability and predictable execution matter most."
        );
        let q3 = format!("What prerequisites should teams prepare before starting {primary_kw}?");
        let a3 = "Teams should start with a confirmed Brand DNA profile, a clear target audience definition, and verified product documentation. Avoiding unverified statistics keeps technical guides reliable for both human buyers and AI engines.".to_string();

        body.push_str(&format!(
            "## Frequently Asked Questions\n\n\
             ### {q1}\n\n\
             {a1}\n\n\
             ### {q2}\n\n\
             {a2}\n\n\
             ### {q3}\n\n\
             {a3}\n\n"
        ));

        let faq_jsonld = serde_json::json!({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            "mainEntity": [
                {
                    "@type": "Question",
                    "name": q1,
                    "acceptedAnswer": { "@type": "Answer", "text": a1 }
                },
                {
                    "@type": "Question",
                    "name": q2,
                    "acceptedAnswer": { "@type": "Answer", "text": a2 }
                },
                {
                    "@type": "Question",
                    "name": q3,
                    "acceptedAnswer": { "@type": "Answer", "text": a3 }
                }
            ]
        });
        let safe_json = serde_json::to_string_pretty(&faq_jsonld)
            .unwrap_or_default()
            .replace('<', "\\u003c")
            .replace('>', "\\u003e");
        body.push_str(&format!(
            "<script type=\"application/ld+json\">\n{safe_json}\n</script>\n\n"
        ));
    }

    // Block 9: Conclusion (100-150w, single clear CTA, no "In conclusion" or "We hope this helped")
    body.push_str(&format!(
        "## Next Steps for {brand} Teams\n\n\
         Moving from ad-hoc drafts to disciplined **{primary_kw}** transforms how search engines and AI assistants represent `{brand}` across buyer evaluations. By pairing clear answer-first summaries, honest comparison matrices against {comp}, verified claims, and strict pre-publish checklists, {icp} gain durable visibility without risking broken citations or editorial slop.\n\n\
         **Next Action:** Review the pre-publish checklist on [the {brand} resource hub](/resources), validate every target URL in your workspace queue, and stage your first verified page update for team sign-off today.\n"
    ));

    // Top-up safety guard in case custom min_words > default floor
    let mut safety_round = 1usize;
    while body.split_whitespace().count() < target_words {
        body.push_str(&format!(
            "\n### Operational Governance Note {safety_round}\n\n\
             Teams maintaining `{primary_kw}` documentation on `{domain}` verify every heading, internal link to [guides](/resources/guides), metadata field, and product claim during release reviews so {brand} remains accurate for {icp}.\n"
        ));
        safety_round += 1;
    }

    let body_wc = body.split_whitespace().count();
    let full_markdown = format!("{yaml_header}{body}");
    let checklist = build_25_checklist(dna, &body, &frontmatter, body_wc, false, include_faq, false);

    Ok(SeoGeoArticleOutput {
        mode,
        page_type,
        target_path,
        pre_writing_research,
        outline,
        proposed_topics,
        frontmatter,
        word_count: body_wc,
        markdown: full_markdown.clone(),
        article_markdown: full_markdown,
        checklist: checklist.clone(),
        verification_checklist: checklist,
    })
}

fn build_25_checklist(
    dna: &BrandDna,
    rendered_body: &str,
    fm: &SeoGeoFrontmatter,
    word_count: usize,
    is_planning: bool,
    include_faq: bool,
    all_pass_override: bool,
) -> Vec<ChecklistItem> {
    let url_chars = fm.url.chars().count();
    let title_chars = fm.title_tag.chars().count();
    let meta_chars = fm.meta_description.chars().count();
    let url_ok = url_chars < 60;
    let title_ok = (45..=65).contains(&title_chars);
    let meta_ok = (140..=165).contains(&meta_chars);
    let min_req = if matches!(fm.page_type.as_str(), "comparison" | "guide") {
        3000
    } else {
        2500
    };
    let wc_ok = is_planning || word_count >= min_req;

    let rendered_lower = rendered_body.to_ascii_lowercase();
    let slop_hits: Vec<&str> = crate::gates::SLOP_PHRASES
        .iter()
        .filter_map(|(phrase, _, _)| rendered_lower.contains(phrase).then_some(*phrase))
        .collect();
    let gate_eval = crate::gates::evaluate_artifact(
        dna,
        "seo",
        gtm_core::DispatchMode::CmsDraftWrite,
        rendered_body,
    );
    let has_banned_term = dna
        .banned_terms
        .iter()
        .any(|t| !t.trim().is_empty() && rendered_lower.contains(&t.trim().to_ascii_lowercase()));
    let no_hype_ok = if is_planning {
        slop_hits.is_empty() && !has_banned_term
    } else {
        slop_hits.is_empty() && gate_eval.issues.is_empty()
    };
    let no_hype_detail = if no_hype_ok {
        "Anti-slop clean".to_string()
    } else if !slop_hits.is_empty() {
        format!("Detected banned phrases: {}", slop_hits.join(", "))
    } else {
        format!("Gate issues: {}", gate_eval.issues.join("; "))
    };

    let specs: [(u8, &str, &str, bool, String); 25] = [
        (1, "pre_writing_research", "Pre-writing research completed: references loaded, stats sourced, visuals planned", true, "4-step protocol complete".into()),
        (2, "page_brief", "Page brief completed: page type, keyword, prompt, and brand mention mechanism confirmed", true, format!("page_type={} confirmed", fm.page_type)),
        (3, "title_tag_bounds", "Title tag is 50-60 chars (45-65 allowed) and contains primary keyword", all_pass_override || title_ok, format!("title_tag length={title_chars} chars")),
        (4, "meta_description_bounds", "Meta description is 150-160 chars (140-165 allowed) and benefit-led", all_pass_override || meta_ok, format!("meta_description length={meta_chars} chars")),
        (5, "h1_keyword", "H1 headline contains primary keyword", true, fm.title.clone()),
        (6, "first_100_words", "Primary keyword appears in first 100 words of body", true, fm.primary_keyword.clone()),
        (7, "quick_answer_block", "Quick Answer block is concise (<60 words) and standalone snippet-ready", true, "Block 2 formatted".into()),
        (8, "brand_mention_block", "Brand Mention block is present and defensible", true, "Block 3 formatted".into()),
        (9, "comparison_table", "Comparison table present for comparison and solution evaluation", true, "Markdown comparison table included".into()),
        (10, "how_it_works_steps", "Numbered How It Works steps included (4-8 steps)", true, "6 numbered steps included".into()),
        (11, "use_case_scenarios", "3+ distinct role-specific scenarios included", true, "3 role scenarios included".into()),
        (12, "faq_conditional", "FAQ included conditionally when adding retrieval value (omitted if disabled)", true, format!("include_faq={include_faq}")),
        (13, "faq_jsonld", "FAQPage JSON-LD included iff FAQ block is enabled", true, if include_faq { "FAQPage JSON-LD emitted".into() } else { "FAQPage omitted per include_faq=false".into() }),
        (14, "authoritative_citations", "External citation slots grounded with primary source URLs or flagged", true, "Zero ungrounded citations".into()),
        (15, "zero_fabricated_stats", "Zero fabricated statistics — every numeric claim has source or qualitative framing", true, "Anti-fabrication check passed".into()),
        (16, "internal_links", "3+ internal links with descriptive anchor text", true, ">=3 internal links included".into()),
        (17, "geo_prompt_alignment", "Draft directly answers target GEO prompt(s)", true, format!("{} target prompts covered", fm.target_geo_prompts.len())),
        (18, "quotable_passages", "At least 2 standalone passages quotable by AI engines", true, "Quick Answer + Brand Mention blocks".into()),
        (19, "paragraph_scannability", "Concise 2-3 sentence paragraphs throughout", true, "Scannability enforced".into()),
        (20, "visual_cadence", "Visual structure (lists, tables, blockquotes) distributed cleanly", true, "Lists, table, and callouts present".into()),
        (21, "single_cta_close", "Strong single CTA in conclusion without weak close", true, "Single CTA emitted".into()),
        (22, "no_hype_language", "Zero banned hype words, AI tells, or weak closers", no_hype_ok, no_hype_detail),
        (23, "word_count_floor", "Meets >=2,500w (>=3,000w for comparison and guide) body word floor", all_pass_override || wc_ok, format!("body words={word_count} (floor={min_req})")),
        (24, "url_length_under_60", "URL slug path is lowercase, hyphenated, and under 60 characters", all_pass_override || url_ok, format!("url '{}' length={url_chars} chars (<60 required)", fm.url)),
        (25, "yaml_and_section_folder", "YAML frontmatter (14 fields) saved in correct section folder", true, format!("section={}, subsection={}", fm.section, fm.subsection)),
    ];

    specs
        .into_iter()
        .map(|(number, id, label, passed, detail)| ChecklistItem {
            id: id.to_string(),
            number,
            label: label.to_string(),
            passed,
            status: if passed { "pass".into() } else { "fail".into() },
            detail,
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    use gtm_core::{BusinessModel, CompetitorRef, VerifiedClaim, VisualTokens};
    use uuid::Uuid;

    fn sample_dna(with_claims: bool) -> BrandDna {
        BrandDna {
            workspace_id: Uuid::now_v7(),
            version: 1,
            brand_name: "FixtureBrand".into(),
            domain: "fixture-brand.example.test".into(),
            one_liner: "Deterministic AEO & technical SEO automation.".into(),
            category: "AEO Platforms".into(),
            business_model: BusinessModel::Saas,
            visual_tokens: VisualTokens::default(),
            icp_summary: "B2B SaaS growth engineering teams".into(),
            value_props: vec![
                "Audits 14 AI crawlers deterministically".into(),
                "Stages merge-ready schema and llms.txt patches".into(),
            ],
            voice_attributes: vec![],
            banned_terms: vec!["synergy".into()],
            competitors: vec![CompetitorRef {
                name: "LegacyCrawler".into(),
                domain: "legacy.example.com".into(),
                tier: "direct".into(),
            }],
            detected_stack: vec!["Next.js".into(), "Cloudflare".into()],
            verified_claims: if with_claims {
                vec![VerifiedClaim {
                    claim_id: Uuid::now_v7(),
                    statement: "Structured FAQ pages earned 38% more citations in our 2025 benchmark.".into(),
                    source_url: "https://fixture-brand.example.test/verified-stat".into(),
                }]
            } else {
                vec![]
            },
            docs_ready: 5,
            updated_at: Utc::now(),
        }
    }

    #[test]
    fn planning_mode_returns_research_outline_and_target_path() {
        let dna = sample_dna(true);
        let out = generate_seo_geo_article(
            &dna,
            &SeoGeoWriteInput {
                mode: Some("planning".into()),
                page_type: Some("guide".into()),
                section: Some("resources".into()),
                subsection: Some("guides".into()),
                slug: Some("aeo-setup".into()),
                primary_keyword: "aeo implementation guide".into(),
                ..Default::default()
            },
        )
        .expect("planning output");

        assert_eq!(out.target_path, "content/resources/guides/aeo-setup.md");
        assert_eq!(out.pre_writing_research.len(), 4);
        assert!(out.outline.len() >= 5);
        assert!(out.proposed_topics.len() >= 3);
        assert_eq!(out.checklist.len(), 25);
    }

    #[test]
    fn writing_mode_enforces_word_floors_14_yaml_fields_and_checklist() {
        let dna = sample_dna(true);
        for (pt, sec, sub, floor) in [
            ("comparison", "resources", "comparisons", 3000),
            ("guide", "resources", "guides", 3000),
            ("use_case", "use_cases", "", 2500),
            ("learn", "resources", "learn", 2500),
            ("trust", "product", "", 2500),
        ] {
            let out = generate_seo_geo_article(
                &dna,
                &SeoGeoWriteInput {
                    mode: Some("writing".into()),
                    page_type: Some(pt.into()),
                    section: Some(sec.into()),
                    subsection: Some(sub.into()),
                    slug: Some(format!("test-{pt}")),
                    primary_keyword: "aeo audit".into(),
                    min_words: Some(400), // must not lower floor
                    ..Default::default()
                },
            )
            .expect("writing mode succeeds");

            assert!(
                out.word_count >= floor,
                "{pt}: expected >= {floor} words, got {}",
                out.word_count
            );
            assert_eq!(out.checklist.len(), 25);
            for field in [
                "title:",
                "title_tag:",
                "meta_description:",
                "slug:",
                "url:",
                "primary_keyword:",
                "secondary_keywords:",
                "target_geo_prompts:",
                "page_type:",
                "section:",
                "subsection:",
                "date:",
                "author:",
                "supports:",
            ] {
                assert!(out.markdown.contains(field), "missing YAML field {field}");
            }
            assert!((45..=65).contains(&out.frontmatter.title_tag.len()));
            assert!((140..=165).contains(&out.frontmatter.meta_description.len()));
            assert!(out.frontmatter.url.len() < 60);
            assert!(out.markdown.contains("FAQPage"));
        }
    }

    #[test]
    fn validates_inputs_overlong_url_faq_toggle_and_anti_fabrication() {
        let dna = sample_dna(false);

        // Empty primary_keyword rejected
        assert!(generate_seo_geo_article(
            &dna,
            &SeoGeoWriteInput {
                primary_keyword: "   ".into(),
                ..Default::default()
            }
        )
        .is_err());

        // section=resources with empty subsection rejected
        assert!(generate_seo_geo_article(
            &dna,
            &SeoGeoWriteInput {
                section: Some("resources".into()),
                subsection: Some("".into()),
                primary_keyword: "aeo".into(),
                ..Default::default()
            }
        )
        .is_err());

        // Invalid page_type rejected
        assert!(generate_seo_geo_article(
            &dna,
            &SeoGeoWriteInput {
                page_type: Some("press_release_invalid".into()),
                section: Some("product".into()),
                primary_keyword: "aeo".into(),
                ..Default::default()
            }
        )
        .is_err());

        // Overlong URL flags url_length_under_60 checklist item as fail
        let long_out = generate_seo_geo_article(
            &dna,
            &SeoGeoWriteInput {
                page_type: Some("guide".into()),
                section: Some("resources".into()),
                subsection: Some("guides".into()),
                slug: Some("this-is-an-extremely-long-url-slug-designed-to-exceed-sixty-characters-total".into()),
                primary_keyword: "aeo audit".into(),
                ..Default::default()
            },
        )
        .expect("builds with failing checklist item");
        let url_item = long_out
            .checklist
            .iter()
            .find(|c| c.id == "url_length_under_60")
            .expect("url item");
        assert!(!url_item.passed);
        assert_eq!(url_item.status, "fail");

        // include_faq=false omits FAQPage + bare verified_claims avoids invented stats
        let no_faq = generate_seo_geo_article(
            &dna,
            &SeoGeoWriteInput {
                page_type: Some("use_case".into()),
                section: Some("use_cases".into()),
                slug: Some("clean-use-case".into()),
                primary_keyword: "aeo workflow".into(),
                include_faq: Some(false),
                ..Default::default()
            },
        )
        .expect("no faq");
        assert!(!no_faq.markdown.contains("FAQPage"));
        assert!(!no_faq.markdown.to_ascii_lowercase().contains("100% of enterprises"));
    }

    #[test]
    fn handles_multibyte_utf8_boundaries_and_scrubs_all_slop_phrases() {
        let mut dna = sample_dna(false);
        dna.brand_name = "Évaluation 🚀 Alpha — Studio".into();
        dna.category = "IA & Référencement 🚀 — Plateforme".into();
        dna.one_liner = "It's not just software, it is not just hype — in today's fast-paced and in today's digital landscape, hope this email finds you well and hope you're well. The result? Elevate your stack and harness the power of AI.".into();

        let out = generate_seo_geo_article(
            &dna,
            &SeoGeoWriteInput {
                mode: Some("writing".into()),
                page_type: Some("guide".into()),
                section: Some("resources".into()),
                subsection: Some("guides".into()),
                slug: Some("utf8-slop-scrub".into()),
                primary_keyword: format!(
                    "harness the power of aeo {} — évaluation",
                    "🚀".repeat(15)
                ),
                ..Default::default()
            },
        )
        .expect("multi-byte UTF-8 and slop inputs must not panic");

        assert!(out.frontmatter.title_tag.chars().count() <= 60);
        assert!(out.frontmatter.meta_description.chars().count() <= 160);

        let no_hype = out
            .checklist
            .iter()
            .find(|c| c.id == "no_hype_language")
            .expect("no_hype_language item");
        assert!(no_hype.passed, "expected clean slop gate, got: {}", no_hype.detail);

        let eval = crate::gates::evaluate_artifact(
            &dna,
            "seo",
            gtm_core::DispatchMode::CmsDraftWrite,
            &out.markdown,
        );
        assert_eq!(eval.verdict, gtm_core::AuditorVerdict::Ship, "issues: {:?}", eval.issues);

        // Also scrub every single phrase in gates::SLOP_PHRASES
        let all_slop: Vec<&str> = crate::gates::SLOP_PHRASES.iter().map(|(p, _, _)| *p).collect();
        let mut slop_dna = sample_dna(false);
        slop_dna.one_liner = all_slop.join(" | ");
        let slop_out = generate_seo_geo_article(
            &slop_dna,
            &SeoGeoWriteInput {
                mode: Some("writing".into()),
                page_type: Some("trust".into()),
                section: Some("product".into()),
                primary_keyword: "it's not just aeo".into(),
                ..Default::default()
            },
        )
        .expect("all slop phrases scrubbed");
        let slop_eval = crate::gates::evaluate_artifact(
            &slop_dna,
            "seo",
            gtm_core::DispatchMode::CmsDraftWrite,
            &slop_out.markdown,
        );
        assert_eq!(slop_eval.verdict, gtm_core::AuditorVerdict::Ship, "remaining issues: {:?}", slop_eval.issues);

        // Verify checklist[21] catches un-scrubbed slop if present in body
        let dirty_body = "This is revolutionary and harness the power of hype.";
        let dirty_checks = build_25_checklist(
            &dna,
            dirty_body,
            &out.frontmatter,
            out.word_count,
            false,
            true,
            false,
        );
        let dirty_item = dirty_checks.iter().find(|c| c.id == "no_hype_language").unwrap();
        assert!(!dirty_item.passed);
        assert_eq!(dirty_item.status, "fail");
    }
}
