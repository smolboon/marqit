use crate::improve_aeo::{
    CodePrDraft, CodePrFile, FilePatchAction, RemediationFramework, escape_php_single_quoted,
    escape_template_html, safe_json_for_script, safe_json_str, safe_json_value,
    validate_public_domain_url,
};
use chrono::Utc;
use gtm_core::{ActionRiskTier, BrandDna, DispatchMode, GtmError, GtmResult};
use regex::Regex;
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, HashSet};
use std::sync::LazyLock;

static RE_SAFE_SLUG: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"^[a-z0-9]+(?:-[a-z0-9]+)*$").expect("valid slug regex"));
static RE_SAFE_HEX: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$")
        .expect("valid hex color regex")
});
static RE_JSONLD_SCRIPT: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r#"(?is)<script\b(?:[^>"']|"[^"]*"|'[^']*')*type\s*=\s*["']application/ld\+json["'](?:[^>"']|"[^"]*"|'[^']*')*>([\s\S]*?)</script\s*>"#)
        .expect("valid jsonld script regex")
});
static RE_MD_LINK_INLINE: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"\[([^\]]+)\]\(([^)\s]+)\)").expect("valid inline link regex")
});
static RE_MD_BOLD: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"\*\*([^*]+)\*\*").expect("valid bold regex"));
static RE_MD_ITALIC: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"(?m)(^|[^*])\*([^*]+)\*").expect("valid italic regex"));
static RE_MD_CODE: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"`([^`]+)`").expect("valid inline code regex"));

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq, Hash, PartialOrd, Ord)]
#[serde(rename_all = "lowercase")]
pub enum ResourceSubsection {
    Learn,
    Guides,
    Blog,
    Comparisons,
}

impl ResourceSubsection {
    pub const ALL: [Self; 4] = [Self::Learn, Self::Guides, Self::Blog, Self::Comparisons];

    pub fn as_slug(self) -> &'static str {
        match self {
            Self::Learn => "learn",
            Self::Guides => "guides",
            Self::Blog => "blog",
            Self::Comparisons => "comparisons",
        }
    }

    pub fn as_title(self) -> &'static str {
        match self {
            Self::Learn => "Learn",
            Self::Guides => "Guides",
            Self::Blog => "Blog",
            Self::Comparisons => "Comparisons",
        }
    }

    pub fn description(self) -> &'static str {
        match self {
            Self::Learn => "Foundational concepts, definitions, and glossaries.",
            Self::Guides => "Step-by-step implementation playbooks and technical walkthroughs.",
            Self::Blog => "Research notes, product updates, and industry analysis.",
            Self::Comparisons => "Side-by-side evaluations and architecture benchmarks.",
        }
    }

    pub fn from_str_lenient(raw: &str) -> Option<Self> {
        match raw.trim().to_ascii_lowercase().as_str() {
            "learn" => Some(Self::Learn),
            "guide" | "guides" => Some(Self::Guides),
            "blog" | "news" | "articles" => Some(Self::Blog),
            "comparison" | "comparisons" => Some(Self::Comparisons),
            _ => None,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ResourceArticleInput {
    pub slug: String,
    pub title: String,
    #[serde(default)]
    pub title_tag: String,
    pub description: String,
    #[serde(default)]
    pub url: String,
    pub subsection: ResourceSubsection,
    #[serde(default = "default_section")]
    pub section: String,
    #[serde(default = "default_page_type")]
    pub page_type: String,
    #[serde(default)]
    pub primary_keyword: String,
    pub published_at: String,
    #[serde(default)]
    pub updated_at: Option<String>,
    pub author: String,
    #[serde(default)]
    pub keywords: Vec<String>,
    #[serde(default)]
    pub target_geo_prompts: Vec<String>,
    #[serde(default)]
    pub supports: Vec<String>,
    #[serde(default)]
    pub priority: Option<String>,
    pub body_markdown: String,
    #[serde(default)]
    pub embedded_jsonld: Vec<serde_json::Value>,
}

fn default_section() -> String {
    "resources".into()
}

fn default_page_type() -> String {
    "guide".into()
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ResourceCenterInput {
    pub dna: BrandDna,
    pub framework: RemediationFramework,
    pub articles: Vec<ResourceArticleInput>,
    #[serde(default)]
    pub base_branch: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct TocEntry {
    pub level: u8,
    pub id: String,
    pub text: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RenderedResourcePage {
    pub route: String,
    pub page_kind: String, // "hub" | "listing" | "article"
    pub subsection: Option<ResourceSubsection>,
    pub title: String,
    pub html: String,
    pub jsonld_blocks: Vec<serde_json::Value>,
    pub related_slugs: Vec<String>,
    pub toc: Vec<TocEntry>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ResourceCenterBundle {
    pub domain: String,
    pub framework: RemediationFramework,
    pub routes_generated: Vec<String>,
    pub rendered_pages: Vec<RenderedResourcePage>,
    pub pr_draft: CodePrDraft,
    pub checklist_passed: Vec<String>,
}

pub fn is_safe_resource_slug(slug: &str) -> bool {
    !slug.contains("..")
        && !slug.contains('/')
        && !slug.contains('\\')
        && RE_SAFE_SLUG.is_match(slug)
}

fn unquote_yaml(raw: &str) -> String {
    let t = raw.trim();
    if t.len() >= 2
        && ((t.starts_with('"') && t.ends_with('"')) || (t.starts_with('\'') && t.ends_with('\'')))
    {
        t[1..t.len() - 1].trim().to_string()
    } else {
        t.to_string()
    }
}

fn parse_yaml_inline_list(raw: &str) -> Vec<String> {
    let t = raw.trim();
    if t.starts_with('[') && t.ends_with(']') {
        let inner = &t[1..t.len() - 1];
        inner
            .split(',')
            .map(unquote_yaml)
            .filter(|s| !s.is_empty())
            .collect()
    } else if t.is_empty() {
        Vec::new()
    } else {
        vec![unquote_yaml(t)]
    }
}

pub fn parse_resource_manifest_markdown(raw_markdown: &str) -> GtmResult<ResourceArticleInput> {
    let normalized = raw_markdown.replace("\r\n", "\n");
    let trimmed = normalized.trim_start();
    if !trimmed.starts_with("---\n") && trimmed != "---" {
        return Err(GtmError::Validation(
            "resource manifest missing opening '---' YAML frontmatter delimiter".into(),
        ));
    }
    let after_open = &trimmed[4..];
    let Some(close_idx) = after_open.find("\n---") else {
        return Err(GtmError::Validation(
            "resource manifest missing closing '---' YAML frontmatter delimiter".into(),
        ));
    };

    let fm_block = &after_open[..close_idx];
    let mut body = after_open[close_idx + 4..].trim_start_matches('\n').to_string();

    let mut scalars: BTreeMap<String, String> = BTreeMap::new();
    let mut lists: BTreeMap<String, Vec<String>> = BTreeMap::new();
    let mut current_list_key: Option<String> = None;

    for raw_line in fm_block.lines() {
        let line = raw_line.trim_end();
        if line.trim().is_empty() || line.trim_start().starts_with('#') {
            continue;
        }
        if let Some(item) = line.trim_start().strip_prefix("- ") {
            if let Some(ref key) = current_list_key {
                let val = unquote_yaml(item);
                if !val.is_empty() {
                    lists.entry(key.clone()).or_default().push(val);
                }
            }
            continue;
        }
        if let Some((k, v)) = line.split_once(':') {
            let key = k.trim().to_ascii_lowercase();
            let val_trimmed = v.trim();
            if val_trimmed.is_empty() {
                current_list_key = Some(key.clone());
                lists.entry(key).or_default();
            } else if val_trimmed.starts_with('[') && val_trimmed.ends_with(']') {
                current_list_key = None;
                lists.insert(key, parse_yaml_inline_list(val_trimmed));
            } else {
                current_list_key = None;
                scalars.insert(key, unquote_yaml(val_trimmed));
            }
        }
    }

    let get_scalar = |keys: &[&str]| -> Option<String> {
        keys.iter()
            .find_map(|k| scalars.get(*k))
            .map(|v| v.trim().to_string())
            .filter(|v| !v.is_empty())
    };
    let get_list = |keys: &[&str]| -> Option<Vec<String>> {
        keys.iter()
            .find_map(|k| {
                lists.get(*k).cloned().or_else(|| {
                    scalars
                        .get(*k)
                        .filter(|s| !s.trim().is_empty())
                        .map(|s| parse_yaml_inline_list(s))
                })
            })
            .filter(|v| !v.is_empty())
    };

    let mut missing = Vec::new();
    let title = get_scalar(&["title"]).unwrap_or_else(|| {
        missing.push("title");
        String::new()
    });
    let title_tag = get_scalar(&["title_tag"]).unwrap_or_else(|| {
        missing.push("title_tag");
        String::new()
    });
    let description = get_scalar(&["meta_description", "description"]).unwrap_or_else(|| {
        missing.push("meta_description");
        String::new()
    });
    let slug = get_scalar(&["slug"]).unwrap_or_else(|| {
        missing.push("slug");
        String::new()
    });
    let url = get_scalar(&["url"]).unwrap_or_else(|| {
        missing.push("url");
        String::new()
    });
    let primary_keyword = get_scalar(&["primary_keyword"]).unwrap_or_else(|| {
        missing.push("primary_keyword");
        String::new()
    });
    let keywords = get_list(&["secondary_keywords", "keywords"]).unwrap_or_else(|| {
        missing.push("secondary_keywords");
        Vec::new()
    });
    let target_geo_prompts = get_list(&["target_geo_prompts"]).unwrap_or_else(|| {
        missing.push("target_geo_prompts");
        Vec::new()
    });
    let page_type = get_scalar(&["page_type"]).unwrap_or_else(|| {
        missing.push("page_type");
        String::new()
    });
    let section = get_scalar(&["section"]).unwrap_or_else(|| {
        missing.push("section");
        String::new()
    });
    let date = get_scalar(&["date", "published_at"]).unwrap_or_else(|| {
        missing.push("date");
        String::new()
    });
    let author = get_scalar(&["author"]).unwrap_or_else(|| {
        missing.push("author");
        String::new()
    });

    let subsection_raw = get_scalar(&["subsection"]);
    if section.eq_ignore_ascii_case("resources") && subsection_raw.is_none() {
        missing.push("subsection");
    }

    if !missing.is_empty() {
        return Err(GtmError::Validation(format!(
            "missing required frontmatter field(s): {}",
            missing.join(", ")
        )));
    }

    if !is_safe_resource_slug(&slug) {
        return Err(GtmError::Validation(format!(
            "unsafe or invalid resource slug '{slug}': must match ^[a-z0-9]+(?:-[a-z0-9]+)*$ with no traversal"
        )));
    }

    let valid_page_types = ["comparison", "guide", "use-case", "learn", "trust"];
    if !valid_page_types.contains(&page_type.to_ascii_lowercase().as_str()) {
        return Err(GtmError::Validation(format!(
            "invalid page_type '{page_type}'; expected one of {}",
            valid_page_types.join(", ")
        )));
    }

    let valid_sections = ["resources", "product", "use-cases"];
    if !valid_sections.contains(&section.to_ascii_lowercase().as_str()) {
        return Err(GtmError::Validation(format!(
            "invalid section '{section}'; expected one of {}",
            valid_sections.join(", ")
        )));
    }

    let subsection = match subsection_raw {
        Some(ref raw) => ResourceSubsection::from_str_lenient(raw).ok_or_else(|| {
            GtmError::Validation(format!(
                "invalid subsection '{raw}'; expected learn, guides, blog, or comparisons"
            ))
        })?,
        None => ResourceSubsection::Guides,
    };

    let updated_at = get_scalar(&["modified_date", "updated_at"]);
    let supports = get_list(&["supports"]).unwrap_or_default();
    let priority = get_scalar(&["priority"]);

    // Extract & validate embedded JSON-LD blocks from markdown body (pass-through)
    let mut embedded_jsonld = Vec::new();
    for cap in RE_JSONLD_SCRIPT.captures_iter(&body) {
        let json_raw = cap.get(1).map(|m| m.as_str()).unwrap_or("").trim();
        let val: serde_json::Value = serde_json::from_str(json_raw).map_err(|e| {
            GtmError::Validation(format!("invalid embedded JSON-LD block in markdown: {e}"))
        })?;
        embedded_jsonld.push(val);
    }
    body = RE_JSONLD_SCRIPT.replace_all(&body, "").trim().to_string();

    Ok(ResourceArticleInput {
        slug,
        title,
        title_tag,
        description,
        url,
        subsection,
        section: section.to_ascii_lowercase(),
        page_type: page_type.to_ascii_lowercase(),
        primary_keyword,
        published_at: date,
        updated_at,
        author,
        keywords,
        target_geo_prompts,
        supports,
        priority,
        body_markdown: body,
        embedded_jsonld,
    })
}

fn slugify_anchor(text: &str) -> String {
    let mut out = String::new();
    let mut last_dash = false;
    for ch in text.to_ascii_lowercase().chars() {
        if ch.is_ascii_alphanumeric() {
            out.push(ch);
            last_dash = false;
        } else if !last_dash && !out.is_empty() {
            out.push('-');
            last_dash = true;
        }
    }
    out.trim_matches('-').to_string()
}

fn is_allowed_inline_href(href: &str) -> bool {
    let trimmed = href.trim();
    if trimmed.is_empty() || trimmed.chars().any(|c| c.is_control()) {
        return false;
    }
    let lower = trimmed.to_ascii_lowercase();
    if lower.starts_with("http://")
        || lower.starts_with("https://")
        || lower.starts_with("mailto:")
        || lower.starts_with("tel:")
    {
        return true;
    }
    if trimmed.contains('\\') {
        return false;
    }
    (trimmed.starts_with('/') && !trimmed.starts_with("//") && !trimmed.starts_with("/\\"))
        || trimmed.starts_with("./")
        || trimmed.starts_with("../")
        || trimmed.starts_with('#')
}

fn render_inline_md(raw: &str) -> String {
    let escaped = escape_template_html(raw);
    let with_links = RE_MD_LINK_INLINE.replace_all(&escaped, |caps: &regex::Captures<'_>| {
        let label = &caps[1];
        let href = &caps[2];
        if !is_allowed_inline_href(href) {
            label.to_string()
        } else {
            format!("<a href=\"{href}\" class=\"resource-link\">{label}</a>")
        }
    });
    let with_code = RE_MD_CODE.replace_all(&with_links, "<code>$1</code>");
    let with_bold = RE_MD_BOLD.replace_all(&with_code, "<strong>$1</strong>");
    RE_MD_ITALIC
        .replace_all(&with_bold, "$1<em>$2</em>")
        .to_string()
}

fn is_ordered_list_line(line: &str) -> bool {
    line.split_once(". ")
        .is_some_and(|(num, _)| !num.is_empty() && num.chars().all(|c| c.is_ascii_digit()))
}

fn is_table_separator(line: &str) -> bool {
    let trimmed = line.trim();
    if !trimmed.contains('|') || !trimmed.contains('-') {
        return false;
    }
    trimmed
        .trim_matches('|')
        .split('|')
        .all(|cell| {
            let c = cell.trim();
            !c.is_empty() && c.chars().all(|ch| ch == '-' || ch == ':' || ch == ' ')
        })
}

fn split_table_cells(line: &str) -> Vec<String> {
    line.trim()
        .trim_matches('|')
        .split('|')
        .map(|s| s.trim().to_string())
        .collect()
}

pub(crate) fn render_markdown_article_body(raw_md: &str) -> (String, Vec<TocEntry>) {
    // Strip any accidental leading YAML frontmatter or embedded JSON-LD tags
    let cleaned = RE_JSONLD_SCRIPT.replace_all(raw_md, "");
    let lines: Vec<&str> = cleaned.lines().collect();
    let mut html = String::new();
    let mut toc = Vec::new();
    let mut i = 0usize;
    let mut placed_direct_answer = false;
    let mut in_faq_section = false;

    while i < lines.len() {
        let line = lines[i];
        let trimmed = line.trim();
        if trimmed.is_empty() {
            i += 1;
            continue;
        }

        // Fenced code block
        if trimmed.starts_with("```") {
            let lang = trimmed.trim_start_matches('`').trim();
            i += 1;
            let mut code_lines = Vec::new();
            while i < lines.len() && !lines[i].trim().starts_with("```") {
                code_lines.push(escape_template_html(lines[i]));
                i += 1;
            }
            if i < lines.len() {
                i += 1;
            }
            html.push_str(&format!(
                "<pre class=\"code-block\" data-lang=\"{}\"><code>{}</code></pre>\n",
                escape_template_html(lang),
                code_lines.join("\n")
            ));
            continue;
        }

        // Headings
        if trimmed.starts_with('#') {
            let hashes = trimmed.chars().take_while(|c| *c == '#').count();
            if (1..=6).contains(&hashes) && trimmed.chars().nth(hashes) == Some(' ') {
                let text = trimmed[hashes + 1..].trim();
                // Demote body H1 -> H2 so article page retains strictly single H1
                let level = if hashes == 1 { 2 } else { hashes as u8 };
                let id = slugify_anchor(text);
                if level == 2 {
                    in_faq_section = text.to_ascii_lowercase().contains("faq")
                        || text.to_ascii_lowercase().contains("frequently asked");
                }
                if level == 2 || level == 3 {
                    toc.push(TocEntry {
                        level,
                        id: id.clone(),
                        text: text.to_string(),
                    });
                }
                if in_faq_section && level == 3 {
                    html.push_str(&format!(
                        "<h3 id=\"{id}\" class=\"faq-question\">{}</h3>\n",
                        render_inline_md(text)
                    ));
                } else {
                    html.push_str(&format!(
                        "<h{level} id=\"{id}\">{}</h{level}>\n",
                        render_inline_md(text)
                    ));
                }
                i += 1;
                continue;
            }
        }

        // GFM Table
        if trimmed.contains('|') && i + 1 < lines.len() && is_table_separator(lines[i + 1]) {
            let headers = split_table_cells(trimmed);
            let sep_cells = split_table_cells(lines[i + 1]);
            i += 2;
            let mut rows = Vec::new();
            while i < lines.len() && lines[i].trim().contains('|') && !lines[i].trim().is_empty() {
                rows.push(split_table_cells(lines[i]));
                i += 1;
            }
            html.push_str("<div class=\"table-scroll\"><table class=\"data-table\"><thead><tr>");
            for (col_idx, h) in headers.iter().enumerate() {
                let align = if sep_cells
                    .get(col_idx)
                    .is_some_and(|s| s.ends_with(':') && !s.starts_with(':'))
                {
                    "right"
                } else {
                    "left"
                };
                html.push_str(&format!(
                    "<th style=\"text-align:{align};\">{}</th>",
                    render_inline_md(h)
                ));
            }
            html.push_str("</tr></thead><tbody>");
            for (r_idx, row) in rows.iter().enumerate() {
                let row_cls = if r_idx % 2 == 0 { "row-even" } else { "row-odd" };
                html.push_str(&format!("<tr class=\"{row_cls}\">"));
                for (col_idx, cell) in row.iter().enumerate() {
                    let is_num = cell
                        .trim()
                        .trim_start_matches('$')
                        .trim_end_matches('%')
                        .chars()
                        .all(|c| c.is_ascii_digit() || c == '.' || c == ',');
                    let align = if sep_cells
                        .get(col_idx)
                        .is_some_and(|s| s.ends_with(':') && !s.starts_with(':'))
                        || (!cell.trim().is_empty() && is_num)
                    {
                        "right"
                    } else {
                        "left"
                    };
                    html.push_str(&format!(
                        "<td style=\"text-align:{align};\">{}</td>",
                        render_inline_md(cell)
                    ));
                }
                html.push_str("</tr>");
            }
            html.push_str("</tbody></table></div>\n");
            continue;
        }

        // Blockquote
        if trimmed.starts_with('>') {
            let mut quote_lines = Vec::new();
            while i < lines.len() && lines[i].trim().starts_with('>') {
                quote_lines.push(lines[i].trim().trim_start_matches('>').trim());
                i += 1;
            }
            let joined = quote_lines.join(" ");
            if !placed_direct_answer {
                placed_direct_answer = true;
                html.push_str(&format!(
                    "<div class=\"direct-answer\"><p>{}</p></div>\n",
                    render_inline_md(&joined)
                ));
            } else {
                html.push_str(&format!(
                    "<blockquote class=\"accent-quote\"><p>{}</p></blockquote>\n",
                    render_inline_md(&joined)
                ));
            }
            continue;
        }

        // Unordered list
        if trimmed.starts_with("- ") || trimmed.starts_with("* ") {
            html.push_str("<ul class=\"resource-list\">");
            while i < lines.len() {
                let lt = lines[i].trim();
                if let Some(rest) = lt.strip_prefix("- ").or_else(|| lt.strip_prefix("* ")) {
                    html.push_str(&format!("<li>{}</li>", render_inline_md(rest)));
                    i += 1;
                } else {
                    break;
                }
            }
            html.push_str("</ul>\n");
            continue;
        }

        // Ordered list
        if is_ordered_list_line(trimmed) {
            html.push_str("<ol class=\"resource-list\">");
            while i < lines.len() {
                let lt = lines[i].trim();
                if is_ordered_list_line(lt)
                    && let Some((_, rest)) = lt.split_once(". ")
                {
                    html.push_str(&format!("<li>{}</li>", render_inline_md(rest)));
                    i += 1;
                } else {
                    break;
                }
            }
            html.push_str("</ol>\n");
            continue;
        }

        // Paragraph
        let mut para_lines = Vec::new();
        while i < lines.len() {
            let pt = lines[i].trim();
            if pt.is_empty()
                || pt.starts_with('#')
                || pt.starts_with("```")
                || pt.starts_with('>')
                || pt.starts_with("- ")
                || pt.starts_with("* ")
                || is_ordered_list_line(pt)
                || (pt.contains('|') && i + 1 < lines.len() && is_table_separator(lines[i + 1]))
            {
                break;
            }
            para_lines.push(pt);
            i += 1;
        }
        let para = para_lines.join(" ");
        if !placed_direct_answer {
            placed_direct_answer = true;
            html.push_str(&format!(
                "<div class=\"direct-answer\"><p>{}</p></div>\n",
                render_inline_md(&para)
            ));
        } else if in_faq_section {
            html.push_str(&format!(
                "<p class=\"faq-answer\">{}</p>\n",
                render_inline_md(&para)
            ));
        } else {
            html.push_str(&format!("<p>{}</p>\n", render_inline_md(&para)));
        }
    }

    (html, toc)
}

fn rank_related_articles<'a>(
    target: &ResourceArticleInput,
    all: &'a [ResourceArticleInput],
) -> Vec<&'a ResourceArticleInput> {
    let target_kw: HashSet<String> = target
        .keywords
        .iter()
        .chain(std::iter::once(&target.primary_keyword))
        .map(|k| k.trim().to_ascii_lowercase())
        .filter(|k| !k.is_empty())
        .collect();

    let mut scored: Vec<(i32, &ResourceArticleInput)> = all
        .iter()
        .filter(|cand| {
            !(cand.slug == target.slug && cand.subsection == target.subsection)
                && cand.section.eq_ignore_ascii_case(&target.section)
        })
        .map(|cand| {
            let mut score: i32 = 0;
            let cand_url = format!("/resources/{}/{}", cand.subsection.as_slug(), cand.slug);
            let target_url = format!("/resources/{}/{}", target.subsection.as_slug(), target.slug);

            let supports_match = target.supports.iter().any(|s| {
                s == &cand.slug || s == &cand.url || s == &cand_url
            }) || cand.supports.iter().any(|s| {
                s == &target.slug || s == &target.url || s == &target_url
            });
            if supports_match {
                score += 100;
            }

            let cand_kw: HashSet<String> = cand
                .keywords
                .iter()
                .chain(std::iter::once(&cand.primary_keyword))
                .map(|k| k.trim().to_ascii_lowercase())
                .filter(|k| !k.is_empty())
                .collect();
            let shared_kw = target_kw.intersection(&cand_kw).count() as i32;
            score += shared_kw * 20;

            if cand.subsection == target.subsection {
                score += 10;
            }

            (score, cand)
        })
        .collect();

    scored.sort_by(|a, b| {
        b.0.cmp(&a.0)
            .then_with(|| b.1.published_at.cmp(&a.1.published_at))
            .then_with(|| a.1.slug.cmp(&b.1.slug))
    });

    scored.into_iter().take(3).map(|(_, c)| c).collect()
}

fn priority_rank(p: Option<&str>) -> u8 {
    match p.map(|s| s.trim().to_ascii_lowercase()).as_deref() {
        Some("p1") => 1,
        Some("p2") => 2,
        Some("p3") => 3,
        _ => 9,
    }
}

fn validated_hex_token(raw: Option<&str>, fallback: &str) -> String {
    raw.map(str::trim)
        .filter(|s| RE_SAFE_HEX.is_match(s))
        .unwrap_or(fallback)
        .to_string()
}

fn build_resources_css(dna: &BrandDna) -> String {
    let primary = validated_hex_token(dna.visual_tokens.primary_hex.as_deref(), "#111827");
    let accent = validated_hex_token(dna.visual_tokens.accent_hex.as_deref(), "#2563eb");
    let surface = validated_hex_token(dna.visual_tokens.surface_hex.as_deref(), "#f8fafc");
    format!(
        ":root {{\n\
         \x20\x20--res-ink: {primary};\n\
         \x20\x20--res-accent: {accent};\n\
         \x20\x20--res-surface: {surface};\n\
         }}\n\
         .resources-shell {{ max-width: 1120px; margin: 0 auto; padding: 32px 20px 64px; }}\n\
         .breadcrumbs {{ display: flex; flex-wrap: wrap; gap: 8px; font-size: 14px; margin-bottom: 20px; }}\n\
         .section-tabs {{ display: flex; flex-wrap: wrap; gap: 10px; margin: 20px 0 28px; }}\n\
         .resource-grid {{ display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 20px; }}\n\
         @media (max-width: 960px) {{ .resource-grid {{ grid-template-columns: repeat(2, minmax(0, 1fr)); }} }}\n\
         @media (max-width: 640px) {{ .resource-grid {{ grid-template-columns: 1fr; }} }}\n\
         .resource-card {{ border: 1px solid rgba(15,23,42,0.12); border-radius: 10px; padding: 18px; background: var(--res-surface); }}\n\
         .resource-card-title {{ display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; font-weight: 600; }}\n\
         .article-layout {{ display: grid; grid-template-columns: minmax(0, 1fr) 260px; gap: 36px; align-items: start; }}\n\
         @media (max-width: 900px) {{ .article-layout {{ grid-template-columns: 1fr; }} }}\n\
         .article-prose {{ max-width: 72ch; font-size: 17px; line-height: 1.7; }}\n\
         .direct-answer {{ border-left: 4px solid var(--res-accent); background: var(--res-surface); padding: 16px 20px; font-size: 18px; font-weight: 500; margin: 20px 0; }}\n\
         .toc-sidebar {{ position: sticky; top: 24px; padding: 16px; border: 1px solid rgba(15,23,42,0.12); border-radius: 8px; }}\n\
         .table-scroll {{ overflow-x: auto; margin: 24px 0; }}\n\
         .data-table {{ width: 100%; border-collapse: collapse; }}\n\
         .data-table th, .data-table td {{ padding: 10px 14px; border-bottom: 1px solid rgba(15,23,42,0.12); }}\n\
         .data-table thead th {{ font-weight: 700; background: var(--res-surface); }}\n\
         .data-table tbody tr.row-odd {{ background: var(--res-surface); }}\n\
         .code-block {{ overflow-x: auto; padding: 14px 16px; border-radius: 8px; font-family: monospace; }}\n\
         .faq-question {{ margin-top: 22px; font-weight: 600; }}\n\
         .faq-answer {{ margin: 8px 0 18px; padding-left: 14px; border-left: 2px solid var(--res-accent); }}\n\
         .resource-cta {{ margin-top: 40px; padding: 24px; border-radius: 10px; background: var(--res-surface); }}\n"
    )
}

fn render_card_html(a: &ResourceArticleInput) -> String {
    let href = format!("/resources/{}/{}", a.subsection.as_slug(), a.slug);
    format!(
        "<article class=\"resource-card\">\n\
         \x20\x20<span class=\"resource-badge\">{}</span>\n\
         \x20\x20<h3 class=\"resource-card-title\"><a href=\"{href}\">{}</a></h3>\n\
         \x20\x20<p class=\"resource-card-excerpt\">{}</p>\n\
         \x20\x20<time datetime=\"{}\">{}</time>\n\
         </article>",
        escape_template_html(a.subsection.as_title()),
        escape_template_html(&a.title),
        escape_template_html(&a.description),
        escape_template_html(&a.published_at),
        escape_template_html(&a.published_at),
    )
}

fn render_hub_html(
    dna: &BrandDna,
    base_url: &str,
    sorted_articles: &[&ResourceArticleInput],
) -> (String, serde_json::Value) {
    let canonical = format!("{base_url}/resources");
    let title = format!("Resources | {}", dna.brand_name);
    let desc = format!(
        "Guides, learning resources, comparisons, and product insights from {}.",
        dna.brand_name
    );
    let jsonld = serde_json::json!({
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        "name": title,
        "description": desc,
        "url": canonical,
        "publisher": { "@type": "Organization", "name": dna.brand_name }
    });
    let jsonld_str = safe_json_value(&jsonld, false);

    let tabs: String = ResourceSubsection::ALL
        .iter()
        .map(|s| {
            format!(
                "<a class=\"section-tab\" href=\"/resources/{}\">{}</a>",
                s.as_slug(),
                s.as_title()
            )
        })
        .collect::<Vec<_>>()
        .join("\n    ");
    let cards: String = sorted_articles
        .iter()
        .map(|a| render_card_html(a))
        .collect::<Vec<_>>()
        .join("\n    ");

    let html = format!(
        "<!doctype html>\n<html lang=\"en\">\n<head>\n\
         \x20\x20<meta charset=\"utf-8\" />\n\
         \x20\x20<title>{title_e}</title>\n\
         \x20\x20<meta name=\"description\" content=\"{desc_e}\" />\n\
         \x20\x20<link rel=\"canonical\" href=\"{canonical}\" />\n\
         \x20\x20<link rel=\"stylesheet\" href=\"/resources/resources.css\" />\n\
         \x20\x20<meta property=\"og:title\" content=\"{title_e}\" />\n\
         \x20\x20<meta property=\"og:description\" content=\"{desc_e}\" />\n\
         \x20\x20<meta property=\"og:type\" content=\"website\" />\n\
         \x20\x20<meta property=\"og:url\" content=\"{canonical}\" />\n\
         \x20\x20<script type=\"application/ld+json\">{jsonld_str}</script>\n\
         </head>\n<body>\n<main class=\"resources-shell\">\n\
         \x20\x20<nav class=\"breadcrumbs\" aria-label=\"Breadcrumb\"><a href=\"/\">Home</a> <span>/</span> <span>Resources</span></nav>\n\
         \x20\x20<h1>{} Resource Center</h1>\n\
         \x20\x20<p>{desc_e}</p>\n\
         \x20\x20<nav class=\"section-tabs\" aria-label=\"Resource Sections\">\n    {tabs}\n  </nav>\n\
         \x20\x20<section class=\"resource-grid\">\n    {cards}\n  </section>\n\
         </main>\n</body>\n</html>\n",
         escape_template_html(&dna.brand_name),
         title_e = escape_template_html(&title),
         desc_e = escape_template_html(&desc),
     );
     (html, jsonld)
 }

fn render_listing_html(
    dna: &BrandDna,
    base_url: &str,
    sub: ResourceSubsection,
    articles: &[&ResourceArticleInput],
) -> (String, serde_json::Value) {
    let canonical = format!("{base_url}/resources/{}", sub.as_slug());
    let title = format!("{} | {} Resources", sub.as_title(), dna.brand_name);
    let desc = sub.description();
    let jsonld = serde_json::json!({
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        "name": title,
        "description": desc,
        "url": canonical,
    });
    let jsonld_str = safe_json_value(&jsonld, false);

    let cards: String = articles
        .iter()
        .map(|a| render_card_html(a))
        .collect::<Vec<_>>()
        .join("\n    ");

    let html = format!(
        "<!doctype html>\n<html lang=\"en\">\n<head>\n\
         \x20\x20<meta charset=\"utf-8\" />\n\
         \x20\x20<title>{title_e}</title>\n\
         \x20\x20<meta name=\"description\" content=\"{desc_e}\" />\n\
         \x20\x20<link rel=\"canonical\" href=\"{canonical}\" />\n\
         \x20\x20<link rel=\"stylesheet\" href=\"/resources/resources.css\" />\n\
         \x20\x20<meta property=\"og:title\" content=\"{title_e}\" />\n\
         \x20\x20<meta property=\"og:description\" content=\"{desc_e}\" />\n\
         \x20\x20<meta property=\"og:type\" content=\"website\" />\n\
         \x20\x20<meta property=\"og:url\" content=\"{canonical}\" />\n\
         \x20\x20<script type=\"application/ld+json\">{jsonld_str}</script>\n\
         </head>\n<body>\n<main class=\"resources-shell\">\n\
         \x20\x20<nav class=\"breadcrumbs\" aria-label=\"Breadcrumb\"><a href=\"/\">Home</a> <span>/</span> <a href=\"/resources\">Resources</a> <span>/</span> <span>{}</span></nav>\n\
         \x20\x20<h1>{}</h1>\n\
         \x20\x20<p>{desc_e}</p>\n\
         \x20\x20<p><a href=\"/resources\">Back to Resources</a></p>\n\
         \x20\x20<section class=\"resource-grid\">\n    {cards}\n  </section>\n\
         </main>\n</body>\n</html>\n",
        escape_template_html(sub.as_title()),
        escape_template_html(sub.as_title()),
        title_e = escape_template_html(&title),
        desc_e = escape_template_html(desc),
    );
    (html, jsonld)
}

fn render_article_html(
    dna: &BrandDna,
    base_url: &str,
    article: &ResourceArticleInput,
    related: &[&ResourceArticleInput],
) -> RenderedResourcePage {
    let route = format!("/resources/{}/{}", article.subsection.as_slug(), article.slug);
    let canonical = format!("{base_url}{route}");
    let head_title = if article.title_tag.is_empty() {
        format!("{} | {}", article.title, dna.brand_name)
    } else {
        article.title_tag.clone()
    };

    let (body_html, toc) = render_markdown_article_body(&article.body_markdown);
    let show_toc = matches!(
        article.subsection,
        ResourceSubsection::Guides | ResourceSubsection::Learn
    ) && !toc.is_empty();

    let toc_html = if show_toc {
        let items: String = toc
            .iter()
            .map(|t| {
                format!(
                    "<li class=\"toc-l{}\"><a href=\"#{}\">{}</a></li>",
                    t.level,
                    escape_template_html(&t.id),
                    escape_template_html(&t.text)
                )
            })
            .collect::<Vec<_>>()
            .join("\n      ");
        format!(
            "<aside class=\"toc-sidebar\" aria-label=\"Table of Contents\"><h2>On this page</h2><ul>\n      {items}\n    </ul></aside>"
        )
    } else {
        String::new()
    };

    let modified = article
        .updated_at
        .as_deref()
        .unwrap_or(&article.published_at);

    let article_jsonld = serde_json::json!({
        "@context": "https://schema.org",
        "@type": "Article",
        "headline": article.title,
        "description": article.description,
        "datePublished": article.published_at,
        "dateModified": modified,
        "author": { "@type": "Person", "name": article.author },
        "publisher": { "@type": "Organization", "name": dna.brand_name },
        "mainEntityOfPage": canonical,
    });
    let breadcrumb_jsonld = serde_json::json!({
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": format!("{base_url}/") },
            { "@type": "ListItem", "position": 2, "name": "Resources", "item": format!("{base_url}/resources") },
            { "@type": "ListItem", "position": 3, "name": article.subsection.as_title(), "item": format!("{base_url}/resources/{}", article.subsection.as_slug()) },
            { "@type": "ListItem", "position": 4, "name": article.title, "item": canonical }
        ]
    });

    let mut jsonld_blocks = vec![article_jsonld, breadcrumb_jsonld];
    jsonld_blocks.extend(article.embedded_jsonld.iter().cloned());

    let jsonld_scripts: String = jsonld_blocks
        .iter()
        .map(|val| {
            let s = safe_json_value(val, false);
            format!("  <script type=\"application/ld+json\">{s}</script>")
        })
        .collect::<Vec<_>>()
        .join("\n");

    let related_cards: String = related
        .iter()
        .map(|r| render_card_html(r))
        .collect::<Vec<_>>()
        .join("\n      ");

    let related_section = if related.is_empty() {
        String::new()
    } else {
        format!(
            "<section class=\"related-resources\">\n\
             \x20\x20<h2>Related Resources</h2>\n\
             \x20\x20<div class=\"resource-grid\">\n      {related_cards}\n    </div>\n\
             </section>"
        )
    };

    let html = format!(
        "<!doctype html>\n<html lang=\"en\">\n<head>\n\
         \x20\x20<meta charset=\"utf-8\" />\n\
         \x20\x20<title>{head_title_e}</title>\n\
         \x20\x20<meta name=\"description\" content=\"{desc_e}\" />\n\
         \x20\x20<link rel=\"canonical\" href=\"{canonical}\" />\n\
         \x20\x20<link rel=\"stylesheet\" href=\"/resources/resources.css\" />\n\
         \x20\x20<meta property=\"og:title\" content=\"{head_title_e}\" />\n\
         \x20\x20<meta property=\"og:description\" content=\"{desc_e}\" />\n\
         \x20\x20<meta property=\"og:type\" content=\"article\" />\n\
         \x20\x20<meta property=\"og:url\" content=\"{canonical}\" />\n\
         \x20\x20<meta property=\"article:published_time\" content=\"{pub_e}\" />\n\
         \x20\x20<meta property=\"article:modified_time\" content=\"{mod_e}\" />\n\
         \x20\x20<meta property=\"article:author\" content=\"{auth_e}\" />\n\
         {jsonld_scripts}\n\
         </head>\n<body>\n<main class=\"resources-shell\">\n\
         \x20\x20<nav class=\"breadcrumbs\" aria-label=\"Breadcrumb\">\n\
         \x20\x20\x20\x20<a href=\"/\">Home</a> <span>/</span> <a href=\"/resources\">Resources</a> <span>/</span> \
         <a href=\"/resources/{sub_slug}\">{sub_title}</a> <span>/</span> <span>{title_e}</span>\n\
         \x20\x20</nav>\n\
         \x20\x20<div class=\"article-layout\">\n\
         \x20\x20\x20\x20<article class=\"article-prose\">\n\
         \x20\x20\x20\x20\x20\x20<header>\n\
         \x20\x20\x20\x20\x20\x20\x20\x20<span class=\"resource-badge\">{sub_title}</span>\n\
         \x20\x20\x20\x20\x20\x20\x20\x20<h1>{title_e}</h1>\n\
         \x20\x20\x20\x20\x20\x20\x20\x20<div class=\"article-meta\">By {auth_e} · Published {pub_e} · Updated {mod_e}</div>\n\
         \x20\x20\x20\x20\x20\x20</header>\n\
         \x20\x20\x20\x20\x20\x20{body_html}\n\
         \x20\x20\x20\x20\x20\x20<section class=\"resource-cta\">\n\
         \x20\x20\x20\x20\x20\x20\x20\x20<h2>Explore {brand_e}</h2>\n\
         \x20\x20\x20\x20\x20\x20\x20\x20<p>{one_liner_e}</p>\n\
         \x20\x20\x20\x20\x20\x20\x20\x20<a href=\"/\">Get started with {brand_e}</a>\n\
         \x20\x20\x20\x20\x20\x20</section>\n\
         \x20\x20\x20\x20</article>\n\
         \x20\x20\x20\x20{toc_html}\n\
         \x20\x20</div>\n\
         \x20\x20{related_section}\n\
         </main>\n</body>\n</html>\n",
        head_title_e = escape_template_html(&head_title),
        desc_e = escape_template_html(&article.description),
        pub_e = escape_template_html(&article.published_at),
        mod_e = escape_template_html(modified),
        auth_e = escape_template_html(&article.author),
        sub_slug = article.subsection.as_slug(),
        sub_title = escape_template_html(article.subsection.as_title()),
        title_e = escape_template_html(&article.title),
        brand_e = escape_template_html(&dna.brand_name),
        one_liner_e = escape_template_html(&dna.one_liner),
    );

    RenderedResourcePage {
        route,
        page_kind: "article".into(),
        subsection: Some(article.subsection),
        title: article.title.clone(),
        html,
        jsonld_blocks,
        related_slugs: related.iter().map(|r| r.slug.clone()).collect(),
        toc,
    }
}

#[derive(Serialize)]
struct FrameworkManifestItem<'a> {
    slug: &'a str,
    title: &'a str,
    title_tag: &'a str,
    description: &'a str,
    canonical: String,
    subsection: &'a str,
    subsection_title: &'a str,
    published_at: &'a str,
    updated_at: &'a str,
    author: &'a str,
    keywords: &'a [String],
    supports: &'a [String],
    priority: &'a Option<String>,
    body_html: String,
    toc: Vec<TocEntry>,
    related_slugs: Vec<String>,
    jsonld_blocks: Vec<serde_json::Value>,
}

#[derive(Serialize)]
struct FrameworkSiteConfig<'a> {
    brand_name: &'a str,
    one_liner: &'a str,
    base_url: &'a str,
}

#[derive(Serialize)]
struct FrameworkSubsectionMeta {
    slug: &'static str,
    title: &'static str,
    description: &'static str,
}

fn generate_framework_resource_files(
    framework: RemediationFramework,
    dna: &BrandDna,
    base_url: &str,
    rendered_pages: &[RenderedResourcePage],
    articles: &[ResourceArticleInput],
    css: &str,
) -> Vec<CodePrFile> {
    let manifest_items: Vec<FrameworkManifestItem<'_>> = articles
        .iter()
        .map(|a| {
            let route = format!("/resources/{}/{}", a.subsection.as_slug(), a.slug);
            let rendered = rendered_pages.iter().find(|p| p.route == route);
            let (body_html, fallback_toc) = render_markdown_article_body(&a.body_markdown);
            let toc = rendered.map(|p| p.toc.clone()).unwrap_or(fallback_toc);
            let related_slugs = rendered
                .map(|p| p.related_slugs.clone())
                .unwrap_or_else(|| {
                    rank_related_articles(a, articles)
                        .into_iter()
                        .map(|r| r.slug.clone())
                        .collect()
                });
            let jsonld_blocks = rendered
                .map(|p| p.jsonld_blocks.clone())
                .unwrap_or_default();
            FrameworkManifestItem {
                slug: &a.slug,
                title: &a.title,
                title_tag: if a.title_tag.is_empty() {
                    &a.title
                } else {
                    &a.title_tag
                },
                description: &a.description,
                canonical: format!("{base_url}{route}"),
                subsection: a.subsection.as_slug(),
                subsection_title: a.subsection.as_title(),
                published_at: &a.published_at,
                updated_at: a.updated_at.as_deref().unwrap_or(&a.published_at),
                author: &a.author,
                keywords: &a.keywords,
                supports: &a.supports,
                priority: &a.priority,
                body_html,
                toc,
                related_slugs,
                jsonld_blocks,
            }
        })
        .collect();

    let manifest_json = safe_json_for_script(
        &serde_json::to_string_pretty(&manifest_items).unwrap_or_else(|_| "[]".into()),
    );
    let site_config_json = safe_json_for_script(
        &serde_json::to_string(&FrameworkSiteConfig {
            brand_name: &dna.brand_name,
            one_liner: &dna.one_liner,
            base_url,
        })
        .unwrap_or_else(|_| "{}".into()),
    );
    let subsections_meta: Vec<FrameworkSubsectionMeta> = ResourceSubsection::ALL
        .iter()
        .map(|s| FrameworkSubsectionMeta {
            slug: s.as_slug(),
            title: s.as_title(),
            description: s.description(),
        })
        .collect();
    let subsections_json = safe_json_for_script(
        &serde_json::to_string(&subsections_meta).unwrap_or_else(|_| "[]".into()),
    );

    let brand_t = escape_template_html(&dna.brand_name);
    let one_liner_t = escape_template_html(&dna.one_liner);
    let brand_q = safe_json_str(&dna.brand_name);
    let hub_title_q = safe_json_str(&format!("Resources | {}", dna.brand_name));
    let hub_desc = format!(
        "Guides, learning resources, comparisons, and product insights from {}.",
        dna.brand_name
    );
    let hub_desc_q = safe_json_str(&hub_desc);
    let hub_desc_t = escape_template_html(&hub_desc);
    let hub_jsonld = serde_json::json!({
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        "name": format!("Resources | {}", dna.brand_name),
        "description": hub_desc,
        "url": format!("{base_url}/resources"),
        "publisher": { "@type": "Organization", "name": dna.brand_name }
    });
    let hub_jsonld_safe = safe_json_value(&hub_jsonld, false);

    match framework {
        RemediationFramework::NextJsAppRouter => vec![
            CodePrFile::new("app/resources/resources.css", css, FilePatchAction::Create),
            CodePrFile::new(
                "app/resources/_lib/content.ts",
                format!(
                    "export interface TocEntry {{ level: number; id: string; text: string; }}\n\
                     export interface ResourceItem {{\n\
                     \x20\x20slug: string; title: string; title_tag: string; description: string; canonical: string;\n\
                     \x20\x20subsection: \"learn\" | \"guides\" | \"blog\" | \"comparisons\"; subsection_title: string;\n\
                     \x20\x20published_at: string; updated_at: string; author: string; keywords: string[]; supports: string[];\n\
                     \x20\x20body_html: string; toc: TocEntry[]; related_slugs: string[]; jsonld_blocks: Record<string, unknown>[];\n\
                     }}\n\
                     export const RESOURCES_SITE = {site_config_json};\n\
                     export const RESOURCE_SUBSECTIONS = {subsections_json} as const;\n\
                     export const RESOURCES_MANIFEST: ResourceItem[] = {manifest_json};\n\
                     export function safeJsonLd(data: unknown): string {{\n\
                     \x20\x20return JSON.stringify(data).replace(/</g, \"\\\\u003c\").replace(/>/g, \"\\\\u003e\").replace(/&/g, \"\\\\u0026\").replace(/\\u2028/g, \"\\\\u2028\").replace(/\\u2029/g, \"\\\\u2029\");\n\
                     }}\n\
                     export function getRelatedResources(item: ResourceItem): ResourceItem[] {{\n\
                     \x20\x20const bySlug = new Map(RESOURCES_MANIFEST.map((r) => [r.slug, r]));\n\
                     \x20\x20return item.related_slugs.map((s) => bySlug.get(s)).filter((r): r is ResourceItem => Boolean(r)).slice(0, 3);\n\
                     }}\n"
                ),
                FilePatchAction::Create,
            ),
            CodePrFile::new(
                "app/resources/page.tsx",
                format!(
                    "import type {{ Metadata }} from \"next\";\n\
                     import Link from \"next/link\";\n\
                     import \"./resources.css\";\n\
                     import {{ RESOURCES_MANIFEST, RESOURCES_SITE, RESOURCE_SUBSECTIONS, safeJsonLd }} from \"./_lib/content\";\n\n\
                     export const metadata: Metadata = {{\n\
                     \x20\x20title: {hub_title_q},\n\
                     \x20\x20description: {hub_desc_q},\n\
                     \x20\x20alternates: {{ canonical: `${{RESOURCES_SITE.base_url}}/resources` }},\n\
                     \x20\x20openGraph: {{ title: {hub_title_q}, description: {hub_desc_q}, url: `${{RESOURCES_SITE.base_url}}/resources`, type: \"website\" }},\n\
                     }};\n\n\
                     export default function ResourcesHubPage() {{\n\
                     \x20\x20const hubDescription = `Guides, learning resources, comparisons, and product insights from ${{RESOURCES_SITE.brand_name}}.`;\n\
                     \x20\x20const collectionJsonLd = {{ \"@context\": \"https://schema.org\", \"@type\": \"CollectionPage\", name: {hub_title_q}, description: hubDescription, url: `${{RESOURCES_SITE.base_url}}/resources`, publisher: {{ \"@type\": \"Organization\", name: RESOURCES_SITE.brand_name }} }};\n\
                     \x20\x20return (\n\
                     \x20\x20\x20\x20<main className=\"resources-shell\">\n\
                     \x20\x20\x20\x20\x20\x20<script type=\"application/ld+json\" dangerouslySetInnerHTML={{{{ __html: safeJsonLd(collectionJsonLd) }}}} />\n\
                     \x20\x20\x20\x20\x20\x20<nav className=\"breadcrumbs\" aria-label=\"Breadcrumb\"><Link href=\"/\">Home</Link> <span>/</span> <span>Resources</span></nav>\n\
                     \x20\x20\x20\x20\x20\x20<h1>{{RESOURCES_SITE.brand_name}} Resource Center</h1>\n\
                     \x20\x20\x20\x20\x20\x20<p>{{hubDescription}}</p>\n\
                     \x20\x20\x20\x20\x20\x20<nav className=\"section-tabs\" aria-label=\"Resource Sections\">\n\
                     \x20\x20\x20\x20\x20\x20\x20\x20{{RESOURCE_SUBSECTIONS.map((s) => <Link key={{s.slug}} className=\"section-tab\" href={{`/resources/${{s.slug}}`}}>{{s.title}}</Link>)}}\n\
                     \x20\x20\x20\x20\x20\x20</nav>\n\
                     \x20\x20\x20\x20\x20\x20<section className=\"resource-grid\">\n\
                     \x20\x20\x20\x20\x20\x20\x20\x20{{RESOURCES_MANIFEST.map((item) => (\n\
                     \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20<article key={{`${{item.subsection}}-${{item.slug}}`}} className=\"resource-card\">\n\
                     \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20<span className=\"resource-badge\">{{item.subsection_title}}</span>\n\
                     \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20<h3 className=\"resource-card-title\"><Link href={{`/resources/${{item.subsection}}/${{item.slug}}`}}>{{item.title}}</Link></h3>\n\
                     \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20<p className=\"resource-card-excerpt\">{{item.description}}</p>\n\
                     \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20<time dateTime={{item.published_at}}>{{item.published_at}}</time>\n\
                     \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20</article>\n\
                     \x20\x20\x20\x20\x20\x20\x20\x20))}}\n\
                     \x20\x20\x20\x20\x20\x20</section>\n\
                     \x20\x20\x20\x20</main>\n\
                     \x20\x20);\n\
                     }}\n"
                ),
                FilePatchAction::Create,
            ),
            CodePrFile::new(
                "app/resources/[subsection]/page.tsx",
                "import type { Metadata } from \"next\";\n\
                 import Link from \"next/link\";\n\
                 import { notFound } from \"next/navigation\";\n\
                 import \"../resources.css\";\n\
                 import { RESOURCES_MANIFEST, RESOURCES_SITE, RESOURCE_SUBSECTIONS, safeJsonLd } from \"../_lib/content\";\n\n\
                 export async function generateStaticParams() { return RESOURCE_SUBSECTIONS.map((s) => ({ subsection: s.slug })); }\n\
                 export async function generateMetadata({ params }: { params: Promise<{ subsection: string }> }): Promise<Metadata> {\n\
                 \x20\x20const { subsection } = await params;\n\
                 \x20\x20const sub = RESOURCE_SUBSECTIONS.find((s) => s.slug === subsection);\n\
                 \x20\x20if (!sub) return {};\n\
                 \x20\x20const canonical = `${RESOURCES_SITE.base_url}/resources/${sub.slug}`;\n\
                 \x20\x20const title = `${sub.title} | ${RESOURCES_SITE.brand_name} Resources`;\n\
                 \x20\x20return { title, description: sub.description, alternates: { canonical }, openGraph: { title, description: sub.description, url: canonical, type: \"website\" } };\n\
                 }\n\
                 export default async function SubsectionListingPage({ params }: { params: Promise<{ subsection: string }> }) {\n\
                 \x20\x20const { subsection } = await params;\n\
                 \x20\x20const sub = RESOURCE_SUBSECTIONS.find((s) => s.slug === subsection);\n\
                 \x20\x20if (!sub) notFound();\n\
                 \x20\x20const items = RESOURCES_MANIFEST.filter((i) => i.subsection === sub.slug);\n\
                 \x20\x20const collectionJsonLd = { \"@context\": \"https://schema.org\", \"@type\": \"CollectionPage\", name: `${sub.title} | ${RESOURCES_SITE.brand_name} Resources`, description: sub.description, url: `${RESOURCES_SITE.base_url}/resources/${sub.slug}` };\n\
                 \x20\x20return (\n\
                 \x20\x20\x20\x20<main className=\"resources-shell\">\n\
                 \x20\x20\x20\x20\x20\x20<script type=\"application/ld+json\" dangerouslySetInnerHTML={{ __html: safeJsonLd(collectionJsonLd) }} />\n\
                 \x20\x20\x20\x20\x20\x20<nav className=\"breadcrumbs\" aria-label=\"Breadcrumb\"><Link href=\"/\">Home</Link> <span>/</span> <Link href=\"/resources\">Resources</Link> <span>/</span> <span>{sub.title}</span></nav>\n\
                 \x20\x20\x20\x20\x20\x20<h1>{sub.title}</h1>\n\
                 \x20\x20\x20\x20\x20\x20<p>{sub.description}</p>\n\
                 \x20\x20\x20\x20\x20\x20<p><Link href=\"/resources\">Back to Resources</Link></p>\n\
                 \x20\x20\x20\x20\x20\x20<section className=\"resource-grid\">\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20{items.map((item) => (\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20<article key={item.slug} className=\"resource-card\">\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20<span className=\"resource-badge\">{sub.title}</span>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20<h3 className=\"resource-card-title\"><Link href={`/resources/${item.subsection}/${item.slug}`}>{item.title}</Link></h3>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20<p className=\"resource-card-excerpt\">{item.description}</p>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20<time dateTime={item.published_at}>{item.published_at}</time>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20</article>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20))}\n\
                 \x20\x20\x20\x20\x20\x20</section>\n\
                 \x20\x20\x20\x20</main>\n\
                 \x20\x20);\n\
                 }\n",
                FilePatchAction::Create,
            ),
            CodePrFile::new(
                "app/resources/[subsection]/[slug]/page.tsx",
                "import type { Metadata } from \"next\";\n\
                 import Link from \"next/link\";\n\
                 import { notFound } from \"next/navigation\";\n\
                 import \"../../resources.css\";\n\
                 import { RESOURCES_MANIFEST, RESOURCES_SITE, getRelatedResources, safeJsonLd } from \"../../_lib/content\";\n\n\
                 export async function generateStaticParams() { return RESOURCES_MANIFEST.map((i) => ({ subsection: i.subsection, slug: i.slug })); }\n\
                 export async function generateMetadata({ params }: { params: Promise<{ subsection: string; slug: string }> }): Promise<Metadata> {\n\
                 \x20\x20const { subsection, slug } = await params;\n\
                 \x20\x20const item = RESOURCES_MANIFEST.find((i) => i.subsection === subsection && i.slug === slug);\n\
                 \x20\x20if (!item) return {};\n\
                 \x20\x20const title = item.title_tag || `${item.title} | ${RESOURCES_SITE.brand_name}`;\n\
                 \x20\x20return {\n\
                 \x20\x20\x20\x20title, description: item.description,\n\
                 \x20\x20\x20\x20alternates: { canonical: item.canonical },\n\
                 \x20\x20\x20\x20openGraph: { title, description: item.description, url: item.canonical, type: \"article\", publishedTime: item.published_at, modifiedTime: item.updated_at },\n\
                 \x20\x20\x20\x20other: { \"article:published_time\": item.published_at, \"article:modified_time\": item.updated_at, \"article:author\": item.author },\n\
                 \x20\x20};\n\
                 }\n\
                 export default async function ResourceArticlePage({ params }: { params: Promise<{ subsection: string; slug: string }> }) {\n\
                 \x20\x20const { subsection, slug } = await params;\n\
                 \x20\x20const item = RESOURCES_MANIFEST.find((i) => i.subsection === subsection && i.slug === slug);\n\
                 \x20\x20if (!item) notFound();\n\
                 \x20\x20const related = getRelatedResources(item);\n\
                 \x20\x20const showToc = (item.subsection === \"guides\" || item.subsection === \"learn\") && item.toc.length > 0;\n\
                 \x20\x20return (\n\
                 \x20\x20\x20\x20<main className=\"resources-shell\">\n\
                 \x20\x20\x20\x20\x20\x20{item.jsonld_blocks.map((block, idx) => (\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20<script key={idx} type=\"application/ld+json\" dangerouslySetInnerHTML={{ __html: safeJsonLd(block) }} />\n\
                 \x20\x20\x20\x20\x20\x20))}\n\
                 \x20\x20\x20\x20\x20\x20<nav className=\"breadcrumbs\" aria-label=\"Breadcrumb\">\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20<Link href=\"/\">Home</Link> <span>/</span> <Link href=\"/resources\">Resources</Link> <span>/</span> <Link href={`/resources/${item.subsection}`}>{item.subsection_title}</Link> <span>/</span> <span>{item.title}</span>\n\
                 \x20\x20\x20\x20\x20\x20</nav>\n\
                 \x20\x20\x20\x20\x20\x20<div className=\"article-layout\">\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20<article className=\"article-prose\">\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20<header>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20<span className=\"resource-badge\">{item.subsection_title}</span>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20<h1>{item.title}</h1>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20<div className=\"article-meta\">By {item.author} · Published {item.published_at} · Updated {item.updated_at}</div>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20</header>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20<div className=\"article-body\" dangerouslySetInnerHTML={{ __html: item.body_html }} />\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20<section className=\"resource-cta\">\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20<h2>Explore {RESOURCES_SITE.brand_name}</h2>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20<p>{RESOURCES_SITE.one_liner}</p>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20<Link href=\"/\">Get started with {RESOURCES_SITE.brand_name}</Link>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20</section>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20</article>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20{showToc && (\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20<aside className=\"toc-sidebar\" aria-label=\"Table of Contents\">\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20<h2>On this page</h2>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20<ul>{item.toc.map((t) => <li key={t.id} className={`toc-l${t.level}`}><a href={`#${t.id}`}>{t.text}</a></li>)}</ul>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20</aside>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20)}\n\
                 \x20\x20\x20\x20\x20\x20</div>\n\
                 \x20\x20\x20\x20\x20\x20{related.length > 0 && (\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20<section className=\"related-resources\">\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20<h2>Related Resources</h2>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20<div className=\"resource-grid\">\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20{related.map((r) => (\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20<article key={r.slug} className=\"resource-card\">\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20<span className=\"resource-badge\">{r.subsection_title}</span>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20<h3 className=\"resource-card-title\"><Link href={`/resources/${r.subsection}/${r.slug}`}>{r.title}</Link></h3>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20<p className=\"resource-card-excerpt\">{r.description}</p>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20<time dateTime={r.published_at}>{r.published_at}</time>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20</article>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20))}\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20</div>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20</section>\n\
                 \x20\x20\x20\x20\x20\x20)}\n\
                 \x20\x20\x20\x20</main>\n\
                 \x20\x20);\n\
                 }\n",
                FilePatchAction::Create,
            ),
        ],
        RemediationFramework::Nuxt3 => vec![
            CodePrFile::new("assets/css/resources.css", css, FilePatchAction::Create),
            CodePrFile::new(
                "composables/useResources.ts",
                format!(
                    "export const RESOURCES_SITE = {site_config_json};\n\
                     export const RESOURCE_SUBSECTIONS = {subsections_json};\n\
                     export const resourcesManifest = {manifest_json};\n\
                     export function safeJsonLd(data: unknown): string {{\n\
                     \x20\x20return JSON.stringify(data).replace(/</g, \"\\\\u003c\").replace(/>/g, \"\\\\u003e\").replace(/&/g, \"\\\\u0026\").replace(/\\u2028/g, \"\\\\u2028\").replace(/\\u2029/g, \"\\\\u2029\");\n\
                     }}\n\
                     export function getRelatedResources(item: any) {{\n\
                     \x20\x20const bySlug = new Map(resourcesManifest.map((r: any) => [r.slug, r]));\n\
                     \x20\x20return (item.related_slugs || []).map((s: string) => bySlug.get(s)).filter(Boolean).slice(0, 3);\n\
                     }}\n"
                ),
                FilePatchAction::Create,
            ),
            CodePrFile::new(
                "pages/resources/index.vue",
                format!(
                    "<script setup lang=\"ts\">\n\
                     import \"~/assets/css/resources.css\";\n\
                     import {{ resourcesManifest, RESOURCES_SITE, RESOURCE_SUBSECTIONS, safeJsonLd }} from \"~/composables/useResources\";\n\
                     const hubDescription = `Guides, learning resources, comparisons, and product insights from ${{RESOURCES_SITE.brand_name}}.`;\n\
                     const collectionJsonLd = {{ \"@context\": \"https://schema.org\", \"@type\": \"CollectionPage\", name: {hub_title_q}, description: hubDescription, url: `${{RESOURCES_SITE.base_url}}/resources` }};\n\
                     useSeoMeta({{ title: {hub_title_q}, description: {hub_desc_q}, ogTitle: {hub_title_q}, ogDescription: {hub_desc_q}, ogType: \"website\", ogUrl: `${{RESOURCES_SITE.base_url}}/resources` }});\n\
                     useHead({{ link: [{{ rel: \"canonical\", href: `${{RESOURCES_SITE.base_url}}/resources` }}], script: [{{ type: \"application/ld+json\", innerHTML: safeJsonLd(collectionJsonLd) }}] }});\n\
                     </script>\n\
                     <template>\n\
                     \x20\x20<main class=\"resources-shell\">\n\
                     \x20\x20\x20\x20<nav class=\"breadcrumbs\" aria-label=\"Breadcrumb\"><NuxtLink to=\"/\">Home</NuxtLink> <span>/</span> <span>Resources</span></nav>\n\
                     \x20\x20\x20\x20<h1>{{{{ RESOURCES_SITE.brand_name }}}} Resource Center</h1>\n\
                     \x20\x20\x20\x20<p>{{{{ hubDescription }}}}</p>\n\
                     \x20\x20\x20\x20<nav class=\"section-tabs\" aria-label=\"Resource Sections\">\n\
                     \x20\x20\x20\x20\x20\x20<NuxtLink v-for=\"s in RESOURCE_SUBSECTIONS\" :key=\"s.slug\" class=\"section-tab\" :to=\"`/resources/${{s.slug}}`\">{{{{ s.title }}}}</NuxtLink>\n\
                     \x20\x20\x20\x20</nav>\n\
                     \x20\x20\x20\x20<section class=\"resource-grid\">\n\
                     \x20\x20\x20\x20\x20\x20<article v-for=\"item in resourcesManifest\" :key=\"`${{item.subsection}}-${{item.slug}}`\" class=\"resource-card\">\n\
                     \x20\x20\x20\x20\x20\x20\x20\x20<span class=\"resource-badge\">{{{{ item.subsection_title }}}}</span>\n\
                     \x20\x20\x20\x20\x20\x20\x20\x20<h3 class=\"resource-card-title\"><NuxtLink :to=\"`/resources/${{item.subsection}}/${{item.slug}}`\">{{{{ item.title }}}}</NuxtLink></h3>\n\
                     \x20\x20\x20\x20\x20\x20\x20\x20<p class=\"resource-card-excerpt\">{{{{ item.description }}}}</p>\n\
                     \x20\x20\x20\x20\x20\x20\x20\x20<time :datetime=\"item.published_at\">{{{{ item.published_at }}}}</time>\n\
                     \x20\x20\x20\x20\x20\x20</article>\n\
                     \x20\x20\x20\x20</section>\n\
                     \x20\x20</main>\n\
                     </template>\n"
                ),
                FilePatchAction::Create,
            ),
            CodePrFile::new(
                "pages/resources/[subsection]/index.vue",
                "<script setup lang=\"ts\">\n\
                 import \"~/assets/css/resources.css\";\n\
                 import { resourcesManifest, RESOURCES_SITE, RESOURCE_SUBSECTIONS, safeJsonLd } from \"~/composables/useResources\";\n\
                 const route = useRoute();\n\
                 const subsection = computed(() => String(route.params.subsection || \"\"));\n\
                 const sub = computed(() => RESOURCE_SUBSECTIONS.find((s: any) => s.slug === subsection.value) || { slug: subsection.value, title: subsection.value, description: \"\" });\n\
                 const items = computed(() => resourcesManifest.filter((i: any) => i.subsection === sub.value.slug));\n\
                 const canonical = computed(() => `${RESOURCES_SITE.base_url}/resources/${sub.value.slug}`);\n\
                 const pageTitle = computed(() => `${sub.value.title} | ${RESOURCES_SITE.brand_name} Resources`);\n\
                 useSeoMeta({ title: () => pageTitle.value, description: () => sub.value.description, ogTitle: () => pageTitle.value, ogDescription: () => sub.value.description, ogType: \"website\", ogUrl: () => canonical.value });\n\
                 useHead(() => ({ link: [{ rel: \"canonical\", href: canonical.value }], script: [{ type: \"application/ld+json\", innerHTML: safeJsonLd({ \"@context\": \"https://schema.org\", \"@type\": \"CollectionPage\", name: pageTitle.value, description: sub.value.description, url: canonical.value }) }] }));\n\
                 </script>\n\
                 <template>\n\
                 \x20\x20<main class=\"resources-shell\">\n\
                 \x20\x20\x20\x20<nav class=\"breadcrumbs\" aria-label=\"Breadcrumb\"><NuxtLink to=\"/\">Home</NuxtLink> <span>/</span> <NuxtLink to=\"/resources\">Resources</NuxtLink> <span>/</span> <span>{{ sub.title }}</span></nav>\n\
                 \x20\x20\x20\x20<h1>{{ sub.title }}</h1>\n\
                 \x20\x20\x20\x20<p>{{ sub.description }}</p>\n\
                 \x20\x20\x20\x20<p><NuxtLink to=\"/resources\">Back to Resources</NuxtLink></p>\n\
                 \x20\x20\x20\x20<section class=\"resource-grid\">\n\
                 \x20\x20\x20\x20\x20\x20<article v-for=\"item in items\" :key=\"item.slug\" class=\"resource-card\">\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20<span class=\"resource-badge\">{{ item.subsection_title }}</span>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20<h3 class=\"resource-card-title\"><NuxtLink :to=\"`/resources/${item.subsection}/${item.slug}`\">{{ item.title }}</NuxtLink></h3>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20<p class=\"resource-card-excerpt\">{{ item.description }}</p>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20<time :datetime=\"item.published_at\">{{ item.published_at }}</time>\n\
                 \x20\x20\x20\x20\x20\x20</article>\n\
                 \x20\x20\x20\x20</section>\n\
                 \x20\x20</main>\n\
                 </template>\n",
                FilePatchAction::Create,
            ),
            CodePrFile::new(
                "pages/resources/[subsection]/[slug].vue",
                "<script setup lang=\"ts\">\n\
                 import \"~/assets/css/resources.css\";\n\
                 import { resourcesManifest, RESOURCES_SITE, getRelatedResources, safeJsonLd } from \"~/composables/useResources\";\n\
                 const route = useRoute();\n\
                 const item = computed(() => resourcesManifest.find((i: any) => i.subsection === route.params.subsection && i.slug === route.params.slug));\n\
                 const related = computed(() => (item.value ? getRelatedResources(item.value) : []));\n\
                 const showToc = computed(() => Boolean(item.value && (item.value.subsection === \"guides\" || item.value.subsection === \"learn\") && item.value.toc.length > 0));\n\
                 useSeoMeta({\n\
                 \x20\x20title: () => item.value?.title_tag || item.value?.title || \"Resource\",\n\
                 \x20\x20description: () => item.value?.description || \"\",\n\
                 \x20\x20ogTitle: () => item.value?.title_tag || item.value?.title || \"\",\n\
                 \x20\x20ogDescription: () => item.value?.description || \"\",\n\
                 \x20\x20ogType: \"article\",\n\
                 \x20\x20ogUrl: () => item.value?.canonical || \"\",\n\
                 \x20\x20articlePublishedTime: () => item.value?.published_at || \"\",\n\
                 \x20\x20articleModifiedTime: () => item.value?.updated_at || \"\",\n\
                 });\n\
                 useHead(() => ({\n\
                 \x20\x20link: item.value ? [{ rel: \"canonical\", href: item.value.canonical }] : [],\n\
                 \x20\x20script: (item.value?.jsonld_blocks || []).map((b: any) => ({ type: \"application/ld+json\", innerHTML: safeJsonLd(b) })),\n\
                 }));\n\
                 </script>\n\
                 <template>\n\
                 \x20\x20<main v-if=\"item\" class=\"resources-shell\">\n\
                 \x20\x20\x20\x20<nav class=\"breadcrumbs\" aria-label=\"Breadcrumb\">\n\
                 \x20\x20\x20\x20\x20\x20<NuxtLink to=\"/\">Home</NuxtLink> <span>/</span> <NuxtLink to=\"/resources\">Resources</NuxtLink> <span>/</span> <NuxtLink :to=\"`/resources/${item.subsection}`\">{{ item.subsection_title }}</NuxtLink> <span>/</span> <span>{{ item.title }}</span>\n\
                 \x20\x20\x20\x20</nav>\n\
                 \x20\x20\x20\x20<div class=\"article-layout\">\n\
                 \x20\x20\x20\x20\x20\x20<article class=\"article-prose\">\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20<header>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20<span class=\"resource-badge\">{{ item.subsection_title }}</span>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20<h1>{{ item.title }}</h1>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20<div class=\"article-meta\">By {{ item.author }} · Published {{ item.published_at }} · Updated {{ item.updated_at }}</div>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20</header>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20<div class=\"article-body\" v-html=\"item.body_html\" />\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20<section class=\"resource-cta\">\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20<h2>Explore {{ RESOURCES_SITE.brand_name }}</h2>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20<p>{{ RESOURCES_SITE.one_liner }}</p>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20<NuxtLink to=\"/\">Get started with {{ RESOURCES_SITE.brand_name }}</NuxtLink>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20</section>\n\
                 \x20\x20\x20\x20\x20\x20</article>\n\
                 \x20\x20\x20\x20\x20\x20<aside v-if=\"showToc\" class=\"toc-sidebar\" aria-label=\"Table of Contents\">\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20<h2>On this page</h2>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20<ul><li v-for=\"t in item.toc\" :key=\"t.id\" :class=\"`toc-l${t.level}`\"><a :href=\"`#${t.id}`\">{{ t.text }}</a></li></ul>\n\
                 \x20\x20\x20\x20\x20\x20</aside>\n\
                 \x20\x20\x20\x20</div>\n\
                 \x20\x20\x20\x20<section v-if=\"related.length\" class=\"related-resources\">\n\
                 \x20\x20\x20\x20\x20\x20<h2>Related Resources</h2>\n\
                 \x20\x20\x20\x20\x20\x20<div class=\"resource-grid\">\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20<article v-for=\"r in related\" :key=\"r.slug\" class=\"resource-card\">\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20<span class=\"resource-badge\">{{ r.subsection_title }}</span>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20<h3 class=\"resource-card-title\"><NuxtLink :to=\"`/resources/${r.subsection}/${r.slug}`\">{{ r.title }}</NuxtLink></h3>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20<p class=\"resource-card-excerpt\">{{ r.description }}</p>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20<time :datetime=\"r.published_at\">{{ r.published_at }}</time>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20</article>\n\
                 \x20\x20\x20\x20\x20\x20</div>\n\
                 \x20\x20\x20\x20</section>\n\
                 \x20\x20</main>\n\
                 </template>\n",
                FilePatchAction::Create,
            ),
        ],
        RemediationFramework::SvelteKit => vec![
            CodePrFile::new("src/lib/resources/resources.css", css, FilePatchAction::Create),
            CodePrFile::new(
                "src/lib/resources/content.ts",
                format!(
                    "export const RESOURCES_SITE = {site_config_json};\n\
                     export const RESOURCE_SUBSECTIONS = {subsections_json};\n\
                     export const resourcesManifest = {manifest_json};\n\
                     export function safeJsonLd(data: unknown): string {{\n\
                     \x20\x20return JSON.stringify(data).replace(/</g, \"\\\\u003c\").replace(/>/g, \"\\\\u003e\").replace(/&/g, \"\\\\u0026\").replace(/\\u2028/g, \"\\\\u2028\").replace(/\\u2029/g, \"\\\\u2029\");\n\
                     }}\n\
                     export function safeJsonLdScript(data: unknown): string {{\n\
                     \x20\x20return `<script type=\"application/ld+json\">${{safeJsonLd(data)}}<\\/script>`;\n\
                     }}\n\
                     export function getRelatedResources(item: any) {{\n\
                     \x20\x20const bySlug = new Map(resourcesManifest.map((r: any) => [r.slug, r]));\n\
                     \x20\x20return (item.related_slugs || []).map((s: string) => bySlug.get(s)).filter(Boolean).slice(0, 3);\n\
                     }}\n"
                ),
                FilePatchAction::Create,
            ),
            CodePrFile::new(
                "src/routes/resources/+page.svelte",
                "<script lang=\"ts\">\n\
                 \x20\x20import \"$lib/resources/resources.css\";\n\
                 \x20\x20import { resourcesManifest, RESOURCES_SITE, RESOURCE_SUBSECTIONS, safeJsonLdScript } from \"$lib/resources/content\";\n\
                 \x20\x20const hubTitle = `Resources | ${RESOURCES_SITE.brand_name}`;\n\
                 \x20\x20const hubDescription = `Guides, learning resources, comparisons, and product insights from ${RESOURCES_SITE.brand_name}.`;\n\
                 \x20\x20const hubJsonLd = { \"@context\": \"https://schema.org\", \"@type\": \"CollectionPage\", name: hubTitle, description: hubDescription, url: `${RESOURCES_SITE.base_url}/resources` };\n\
                 </script>\n\
                 <svelte:head>\n\
                 \x20\x20<title>{hubTitle}</title>\n\
                 \x20\x20<meta name=\"description\" content={hubDescription} />\n\
                 \x20\x20<link rel=\"canonical\" href={`${RESOURCES_SITE.base_url}/resources`} />\n\
                 \x20\x20<meta property=\"og:title\" content={hubTitle} />\n\
                 \x20\x20<meta property=\"og:description\" content={hubDescription} />\n\
                 \x20\x20<meta property=\"og:type\" content=\"website\" />\n\
                 \x20\x20<meta property=\"og:url\" content={`${RESOURCES_SITE.base_url}/resources`} />\n\
                 \x20\x20{@html safeJsonLdScript(hubJsonLd)}\n\
                 </svelte:head>\n\
                 <main class=\"resources-shell\">\n\
                 \x20\x20<nav class=\"breadcrumbs\" aria-label=\"Breadcrumb\"><a href=\"/\">Home</a> <span>/</span> <span>Resources</span></nav>\n\
                 \x20\x20<h1>{RESOURCES_SITE.brand_name} Resource Center</h1>\n\
                 \x20\x20<p>{hubDescription}</p>\n\
                 \x20\x20<nav class=\"section-tabs\" aria-label=\"Resource Sections\">{#each RESOURCE_SUBSECTIONS as s}<a class=\"section-tab\" href={`/resources/${s.slug}`}>{s.title}</a>{/each}</nav>\n\
                 \x20\x20<section class=\"resource-grid\">\n\
                 \x20\x20\x20\x20{#each resourcesManifest as item}\n\
                 \x20\x20\x20\x20\x20\x20<article class=\"resource-card\">\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20<span class=\"resource-badge\">{item.subsection_title}</span>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20<h3 class=\"resource-card-title\"><a href={`/resources/${item.subsection}/${item.slug}`}>{item.title}</a></h3>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20<p class=\"resource-card-excerpt\">{item.description}</p>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20<time datetime={item.published_at}>{item.published_at}</time>\n\
                 \x20\x20\x20\x20\x20\x20</article>\n\
                 \x20\x20\x20\x20{/each}\n\
                 \x20\x20</section>\n\
                 </main>\n",
                FilePatchAction::Create,
            ),
            CodePrFile::new(
                "src/routes/resources/[subsection]/+page.svelte",
                "<script lang=\"ts\">\n\
                 \x20\x20import { page } from \"$app/stores\";\n\
                 \x20\x20import \"$lib/resources/resources.css\";\n\
                 \x20\x20import { resourcesManifest, RESOURCES_SITE, RESOURCE_SUBSECTIONS, safeJsonLdScript } from \"$lib/resources/content\";\n\
                 \x20\x20$: sub = RESOURCE_SUBSECTIONS.find((s) => s.slug === $page.params.subsection) || { slug: $page.params.subsection, title: $page.params.subsection, description: \"\" };\n\
                 \x20\x20$: items = resourcesManifest.filter((i) => i.subsection === sub.slug);\n\
                 \x20\x20$: canonical = `${RESOURCES_SITE.base_url}/resources/${sub.slug}`;\n\
                 \x20\x20$: pageTitle = `${sub.title} | ${RESOURCES_SITE.brand_name} Resources`;\n\
                 \x20\x20$: listJsonLd = { \"@context\": \"https://schema.org\", \"@type\": \"CollectionPage\", name: pageTitle, description: sub.description, url: canonical };\n\
                 </script>\n\
                 <svelte:head>\n\
                 \x20\x20<title>{pageTitle}</title>\n\
                 \x20\x20<meta name=\"description\" content={sub.description} />\n\
                 \x20\x20<link rel=\"canonical\" href={canonical} />\n\
                 \x20\x20<meta property=\"og:title\" content={pageTitle} />\n\
                 \x20\x20<meta property=\"og:description\" content={sub.description} />\n\
                 \x20\x20<meta property=\"og:type\" content=\"website\" />\n\
                 \x20\x20<meta property=\"og:url\" content={canonical} />\n\
                 \x20\x20{@html safeJsonLdScript(listJsonLd)}\n\
                 </svelte:head>\n\
                 <main class=\"resources-shell\">\n\
                 \x20\x20<nav class=\"breadcrumbs\" aria-label=\"Breadcrumb\"><a href=\"/\">Home</a> <span>/</span> <a href=\"/resources\">Resources</a> <span>/</span> <span>{sub.title}</span></nav>\n\
                 \x20\x20<h1>{sub.title}</h1>\n\
                 \x20\x20<p>{sub.description}</p>\n\
                 \x20\x20<p><a href=\"/resources\">Back to Resources</a></p>\n\
                 \x20\x20<section class=\"resource-grid\">\n\
                 \x20\x20\x20\x20{#each items as item}\n\
                 \x20\x20\x20\x20\x20\x20<article class=\"resource-card\">\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20<span class=\"resource-badge\">{item.subsection_title}</span>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20<h3 class=\"resource-card-title\"><a href={`/resources/${item.subsection}/${item.slug}`}>{item.title}</a></h3>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20<p class=\"resource-card-excerpt\">{item.description}</p>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20<time datetime={item.published_at}>{item.published_at}</time>\n\
                 \x20\x20\x20\x20\x20\x20</article>\n\
                 \x20\x20\x20\x20{{/each}}\n\
                 \x20\x20</section>\n\
                 </main>\n",
                FilePatchAction::Create,
            ),
            CodePrFile::new(
                "src/routes/resources/[subsection]/[slug]/+page.svelte",
                "<script lang=\"ts\">\n\
                 \x20\x20import { page } from \"$app/stores\";\n\
                 \x20\x20import \"$lib/resources/resources.css\";\n\
                 \x20\x20import { resourcesManifest, RESOURCES_SITE, getRelatedResources, safeJsonLdScript } from \"$lib/resources/content\";\n\
                 \x20\x20$: item = resourcesManifest.find((i) => i.subsection === $page.params.subsection && i.slug === $page.params.slug);\n\
                 \x20\x20$: related = item ? getRelatedResources(item) : [];\n\
                 \x20\x20$: showToc = Boolean(item && (item.subsection === \"guides\" || item.subsection === \"learn\") && item.toc.length > 0);\n\
                 </script>\n\
                 {#if item}\n\
                 <svelte:head>\n\
                 \x20\x20<title>{item.title_tag || item.title}</title>\n\
                 \x20\x20<meta name=\"description\" content={item.description} />\n\
                 \x20\x20<link rel=\"canonical\" href={item.canonical} />\n\
                 \x20\x20<meta property=\"og:title\" content={item.title_tag || item.title} />\n\
                 \x20\x20<meta property=\"og:description\" content={item.description} />\n\
                 \x20\x20<meta property=\"og:type\" content=\"article\" />\n\
                 \x20\x20<meta property=\"og:url\" content={item.canonical} />\n\
                 \x20\x20<meta property=\"article:published_time\" content={item.published_at} />\n\
                 \x20\x20<meta property=\"article:modified_time\" content={item.updated_at} />\n\
                 \x20\x20<meta property=\"article:author\" content={item.author} />\n\
                 \x20\x20{#each item.jsonld_blocks as block}{@html safeJsonLdScript(block)}{/each}\n\
                 </svelte:head>\n\
                 <main class=\"resources-shell\">\n\
                 \x20\x20<nav class=\"breadcrumbs\" aria-label=\"Breadcrumb\">\n\
                 \x20\x20\x20\x20<a href=\"/\">Home</a> <span>/</span> <a href=\"/resources\">Resources</a> <span>/</span> <a href={`/resources/${item.subsection}`}>{item.subsection_title}</a> <span>/</span> <span>{item.title}</span>\n\
                 \x20\x20</nav>\n\
                 \x20\x20<div class=\"article-layout\">\n\
                 \x20\x20\x20\x20<article class=\"article-prose\">\n\
                 \x20\x20\x20\x20\x20\x20<header>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20<span class=\"resource-badge\">{item.subsection_title}</span>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20<h1>{item.title}</h1>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20<div class=\"article-meta\">By {item.author} · Published {item.published_at} · Updated {item.updated_at}</div>\n\
                 \x20\x20\x20\x20\x20\x20</header>\n\
                 \x20\x20\x20\x20\x20\x20{@html item.body_html}\n\
                 \x20\x20\x20\x20\x20\x20<section class=\"resource-cta\">\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20<h2>Explore {RESOURCES_SITE.brand_name}</h2>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20<p>{RESOURCES_SITE.one_liner}</p>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20<a href=\"/\">Get started with {RESOURCES_SITE.brand_name}</a>\n\
                 \x20\x20\x20\x20\x20\x20</section>\n\
                 \x20\x20\x20\x20</article>\n\
                 \x20\x20\x20\x20{#if showToc}\n\
                 \x20\x20\x20\x20\x20\x20<aside class=\"toc-sidebar\" aria-label=\"Table of Contents\">\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20<h2>On this page</h2>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20<ul>{#each item.toc as t}<li class={`toc-l${t.level}`}><a href={`#${t.id}`}>{t.text}</a></li>{/each}</ul>\n\
                 \x20\x20\x20\x20\x20\x20</aside>\n\
                 \x20\x20\x20\x20{/if}\n\
                 \x20\x20</div>\n\
                 \x20\x20{#if related.length > 0}\n\
                 \x20\x20\x20\x20<section class=\"related-resources\">\n\
                 \x20\x20\x20\x20\x20\x20<h2>Related Resources</h2>\n\
                 \x20\x20\x20\x20\x20\x20<div class=\"resource-grid\">\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20{#each related as r}\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20<article class=\"resource-card\">\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20<span class=\"resource-badge\">{r.subsection_title}</span>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20<h3 class=\"resource-card-title\"><a href={`/resources/${r.subsection}/${r.slug}`}>{r.title}</a></h3>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20<p class=\"resource-card-excerpt\">{r.description}</p>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20<time datetime={r.published_at}>{r.published_at}</time>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20</article>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20{/each}}\n\
                 \x20\x20\x20\x20\x20\x20</div>\n\
                 \x20\x20\x20\x20</section>\n\
                 \x20\x20{/if}\n\
                 </main>\n\
                 {/if}\n",
                FilePatchAction::Create,
            ),
        ],
        RemediationFramework::Astro => vec![
            CodePrFile::new("src/styles/resources.css", css, FilePatchAction::Create),
            CodePrFile::new("src/data/resources.json", manifest_json, FilePatchAction::Create),
            CodePrFile::new(
                "src/pages/resources/index.astro",
                format!(
                    "---\n\
                     import resources from \"../../data/resources.json\";\n\
                     import \"../../styles/resources.css\";\n\
                     const site = {site_config_json};\n\
                     const subsections = {subsections_json};\n\
                     const hubTitle = `Resources | ${{site.brand_name}}`;\n\
                     const hubDescription = `Guides, learning resources, comparisons, and product insights from ${{site.brand_name}}.`;\n\
                     const safeJsonLd = (d: unknown) => JSON.stringify(d).replace(/</g, \"\\\\u003c\").replace(/>/g, \"\\\\u003e\").replace(/&/g, \"\\\\u0026\").replace(/\\u2028/g, \"\\\\u2028\").replace(/\\u2029/g, \"\\\\u2029\");\n\
                     const hubJsonLd = {{ \"@context\": \"https://schema.org\", \"@type\": \"CollectionPage\", name: hubTitle, description: hubDescription, url: `${{site.base_url}}/resources` }};\n\
                     ---\n\
                     <!doctype html>\n<html lang=\"en\">\n<head>\n\
                     \x20\x20<meta charset=\"utf-8\" />\n\
                     \x20\x20<title>{{hubTitle}}</title>\n\
                     \x20\x20<meta name=\"description\" content={{hubDescription}} />\n\
                     \x20\x20<link rel=\"canonical\" href={{`${{site.base_url}}/resources`}} />\n\
                     \x20\x20<meta property=\"og:title\" content={{hubTitle}} />\n\
                     \x20\x20<meta property=\"og:description\" content={{hubDescription}} />\n\
                     \x20\x20<meta property=\"og:type\" content=\"website\" />\n\
                     \x20\x20<meta property=\"og:url\" content={{`${{site.base_url}}/resources`}} />\n\
                     \x20\x20<script type=\"application/ld+json\" set:html={{safeJsonLd(hubJsonLd)}} />\n\
                     </head>\n<body>\n<main class=\"resources-shell\">\n\
                     \x20\x20<nav class=\"breadcrumbs\" aria-label=\"Breadcrumb\"><a href=\"/\">Home</a> <span>/</span> <span>Resources</span></nav>\n\
                     \x20\x20<h1>{{site.brand_name}} Resource Center</h1>\n\
                     \x20\x20<p>{{hubDescription}}</p>\n\
                     \x20\x20<nav class=\"section-tabs\" aria-label=\"Resource Sections\">{{subsections.map((s) => (<a class=\"section-tab\" href={{`/resources/${{s.slug}}`}}>{{s.title}}</a>))}}</nav>\n\
                     \x20\x20<section class=\"resource-grid\">{{resources.map((r) => (<article class=\"resource-card\"><span class=\"resource-badge\">{{r.subsection_title}}</span><h3 class=\"resource-card-title\"><a href={{`/resources/${{r.subsection}}/${{r.slug}}`}}>{{r.title}}</a></h3><p class=\"resource-card-excerpt\">{{r.description}}</p><time datetime={{r.published_at}}>{{r.published_at}}</time></article>))}}</section>\n\
                     </main>\n</body>\n</html>\n"
                ),
                FilePatchAction::Create,
            ),
            CodePrFile::new(
                "src/pages/resources/[subsection]/index.astro",
                format!(
                    "---\n\
                     import resources from \"../../../data/resources.json\";\n\
                     import \"../../../styles/resources.css\";\n\
                     const site = {site_config_json};\n\
                     const subsections = {subsections_json};\n\
                     export function getStaticPaths() {{ return {subsections_json}.map((s) => ({{ params: {{ subsection: s.slug }}, props: {{ sub: s }} }})); }}\n\
                     const {{ sub }} = Astro.props;\n\
                     const items = resources.filter((r) => r.subsection === sub.slug);\n\
                     const canonical = `${{site.base_url}}/resources/${{sub.slug}}`;\n\
                     const pageTitle = `${{sub.title}} | ${{site.brand_name}} Resources`;\n\
                     const safeJsonLd = (d: unknown) => JSON.stringify(d).replace(/</g, \"\\\\u003c\").replace(/>/g, \"\\\\u003e\").replace(/&/g, \"\\\\u0026\").replace(/\\u2028/g, \"\\\\u2028\").replace(/\\u2029/g, \"\\\\u2029\");\n\
                     const listJsonLd = {{ \"@context\": \"https://schema.org\", \"@type\": \"CollectionPage\", name: pageTitle, description: sub.description, url: canonical }};\n\
                     ---\n\
                     <!doctype html>\n<html lang=\"en\">\n<head>\n\
                     \x20\x20<meta charset=\"utf-8\" />\n\
                     \x20\x20<title>{{pageTitle}}</title>\n\
                     \x20\x20<meta name=\"description\" content={{sub.description}} />\n\
                     \x20\x20<link rel=\"canonical\" href={{canonical}} />\n\
                     \x20\x20<meta property=\"og:title\" content={{pageTitle}} />\n\
                     \x20\x20<meta property=\"og:description\" content={{sub.description}} />\n\
                     \x20\x20<meta property=\"og:type\" content=\"website\" />\n\
                     \x20\x20<meta property=\"og:url\" content={{canonical}} />\n\
                     \x20\x20<script type=\"application/ld+json\" set:html={{safeJsonLd(listJsonLd)}} />\n\
                     </head>\n<body>\n<main class=\"resources-shell\">\n\
                     \x20\x20<nav class=\"breadcrumbs\" aria-label=\"Breadcrumb\"><a href=\"/\">Home</a> <span>/</span> <a href=\"/resources\">Resources</a> <span>/</span> <span>{{sub.title}}</span></nav>\n\
                     \x20\x20<h1>{{sub.title}}</h1>\n\
                     \x20\x20<p>{{sub.description}}</p>\n\
                     \x20\x20<p><a href=\"/resources\">Back to Resources</a></p>\n\
                     \x20\x20<section class=\"resource-grid\">{{items.map((r) => (<article class=\"resource-card\"><span class=\"resource-badge\">{{r.subsection_title}}</span><h3 class=\"resource-card-title\"><a href={{`/resources/${{r.subsection}}/${{r.slug}}`}}>{{r.title}}</a></h3><p class=\"resource-card-excerpt\">{{r.description}}</p><time datetime={{r.published_at}}>{{r.published_at}}</time></article>))}}</section>\n\
                     </main>\n</body>\n</html>\n"
                ),
                FilePatchAction::Create,
            ),
            CodePrFile::new(
                "src/pages/resources/[subsection]/[slug].astro",
                format!(
                    "---\n\
                     import resources from \"../../../data/resources.json\";\n\
                     import \"../../../styles/resources.css\";\n\
                     const site = {site_config_json};\n\
                     export function getStaticPaths() {{ return resources.map((r) => ({{ params: {{ subsection: r.subsection, slug: r.slug }}, props: {{ article: r }} }})); }}\n\
                     const {{ article }} = Astro.props;\n\
                     const bySlug = new Map(resources.map((r) => [r.slug, r]));\n\
                     const related = (article.related_slugs || []).map((s) => bySlug.get(s)).filter(Boolean).slice(0, 3);\n\
                     const showToc = (article.subsection === \"guides\" || article.subsection === \"learn\") && article.toc.length > 0;\n\
                     const safeJsonLd = (d: unknown) => JSON.stringify(d).replace(/</g, \"\\\\u003c\").replace(/>/g, \"\\\\u003e\").replace(/&/g, \"\\\\u0026\").replace(/\\u2028/g, \"\\\\u2028\").replace(/\\u2029/g, \"\\\\u2029\");\n\
                     ---\n\
                     <!doctype html>\n<html lang=\"en\">\n<head>\n\
                     \x20\x20<meta charset=\"utf-8\" />\n\
                     \x20\x20<title>{{article.title_tag || article.title}}</title>\n\
                     \x20\x20<meta name=\"description\" content={{article.description}} />\n\
                     \x20\x20<link rel=\"canonical\" href={{article.canonical}} />\n\
                     \x20\x20<meta property=\"og:title\" content={{article.title_tag || article.title}} />\n\
                     \x20\x20<meta property=\"og:description\" content={{article.description}} />\n\
                     \x20\x20<meta property=\"og:type\" content=\"article\" />\n\
                     \x20\x20<meta property=\"og:url\" content={{article.canonical}} />\n\
                     \x20\x20<meta property=\"article:published_time\" content={{article.published_at}} />\n\
                     \x20\x20<meta property=\"article:modified_time\" content={{article.updated_at}} />\n\
                     \x20\x20<meta property=\"article:author\" content={{article.author}} />\n\
                     \x20\x20{{article.jsonld_blocks.map((block) => (<script type=\"application/ld+json\" set:html={{safeJsonLd(block)}} />))}}\n\
                     </head>\n<body>\n<main class=\"resources-shell\">\n\
                     \x20\x20<nav class=\"breadcrumbs\" aria-label=\"Breadcrumb\"><a href=\"/\">Home</a> <span>/</span> <a href=\"/resources\">Resources</a> <span>/</span> <a href={{`/resources/${{article.subsection}}`}}>{{article.subsection_title}}</a> <span>/</span> <span>{{article.title}}</span></nav>\n\
                     \x20\x20<div class=\"article-layout\">\n\
                     \x20\x20\x20\x20<article class=\"article-prose\">\n\
                     \x20\x20\x20\x20\x20\x20<header><span class=\"resource-badge\">{{article.subsection_title}}</span><h1>{{article.title}}</h1><div class=\"article-meta\">By {{article.author}} · Published {{article.published_at}} · Updated {{article.updated_at}}</div></header>\n\
                     \x20\x20\x20\x20\x20\x20<Fragment set:html={{article.body_html}} />\n\
                     \x20\x20\x20\x20\x20\x20<section class=\"resource-cta\"><h2>Explore {{site.brand_name}}</h2><p>{{site.one_liner}}</p><a href=\"/\">Get started with {{site.brand_name}}</a></section>\n\
                     \x20\x20\x20\x20</article>\n\
                     \x20\x20\x20\x20{{showToc && (<aside class=\"toc-sidebar\" aria-label=\"Table of Contents\"><h2>On this page</h2><ul>{{article.toc.map((t) => (<li class={{`toc-l${{t.level}}`}}><a href={{`#${{t.id}}`}}>{{t.text}}</a></li>))}}</ul></aside>)}}\n\
                     \x20\x20</div>\n\
                     \x20\x20{{related.length > 0 && (<section class=\"related-resources\"><h2>Related Resources</h2><div class=\"resource-grid\">{{related.map((r) => (<article class=\"resource-card\"><span class=\"resource-badge\">{{r.subsection_title}}</span><h3 class=\"resource-card-title\"><a href={{`/resources/${{r.subsection}}/${{r.slug}}`}}>{{r.title}}</a></h3><p class=\"resource-card-excerpt\">{{r.description}}</p><time datetime={{r.published_at}}>{{r.published_at}}</time></article>))}}</div></section>)}}\n\
                     </main>\n</body>\n</html>\n"
                ),
                FilePatchAction::Create,
            ),
        ],
        RemediationFramework::WordPress => {
            let escaped_manifest = escape_php_single_quoted(&manifest_json);
            let escaped_site = escape_php_single_quoted(&site_config_json);
            let escaped_subs = escape_php_single_quoted(&subsections_json);
            vec![
                CodePrFile::new("assets/css/resources.css", css, FilePatchAction::Create),
                CodePrFile::new(
                    "inc/resources-loader.php",
                    format!(
                        "<?php\n\
                         function marqit_get_resources_manifest() {{ return json_decode('{escaped_manifest}', true) ?: array(); }}\n\
                         function marqit_get_resources_site() {{ return json_decode('{escaped_site}', true) ?: array(); }}\n\
                         function marqit_get_resource_subsections() {{ return json_decode('{escaped_subs}', true) ?: array(); }}\n\
                         function marqit_find_resource_article($subsection, $slug) {{\n\
                         \x20\x20foreach (marqit_get_resources_manifest() as $item) {{\n\
                         \x20\x20\x20\x20if ($item['subsection'] === $subsection && $item['slug'] === $slug) return $item;\n\
                         \x20\x20}}\n\
                         \x20\x20return false;\n\
                         }}\n\
                         function marqit_get_related_resources($article) {{\n\
                         \x20\x20$by_slug = array();\n\
                         \x20\x20foreach (marqit_get_resources_manifest() as $r) {{ $by_slug[$r['slug']] = $r; }}\n\
                         \x20\x20$out = array();\n\
                         \x20\x20foreach (($article['related_slugs'] ?? array()) as $s) {{\n\
                         \x20\x20\x20\x20if (isset($by_slug[$s])) $out[] = $by_slug[$s];\n\
                         \x20\x20\x20\x20if (count($out) >= 3) break;\n\
                         \x20\x20}}\n\
                         \x20\x20return $out;\n\
                         }}\n\
                         function marqit_render_resource_head($title, $desc, $canonical, $og_type, $jsonld_blocks, $article = null) {{\n\
                         \x20\x20echo '<title>' . esc_html($title) . '</title>' . \"\\n\";\n\
                         \x20\x20echo '<meta name=\"description\" content=\"' . esc_attr($desc) . '\" />' . \"\\n\";\n\
                         \x20\x20echo '<link rel=\"canonical\" href=\"' . esc_url($canonical) . '\" />' . \"\\n\";\n\
                         \x20\x20echo '<meta property=\"og:title\" content=\"' . esc_attr($title) . '\" />' . \"\\n\";\n\
                         \x20\x20echo '<meta property=\"og:description\" content=\"' . esc_attr($desc) . '\" />' . \"\\n\";\n\
                         \x20\x20echo '<meta property=\"og:type\" content=\"' . esc_attr($og_type) . '\" />' . \"\\n\";\n\
                         \x20\x20echo '<meta property=\"og:url\" content=\"' . esc_url($canonical) . '\" />' . \"\\n\";\n\
                         \x20\x20if ($article !== null) {{\n\
                         \x20\x20\x20\x20echo '<meta property=\"article:published_time\" content=\"' . esc_attr($article['published_at']) . '\" />' . \"\\n\";\n\
                         \x20\x20\x20\x20echo '<meta property=\"article:modified_time\" content=\"' . esc_attr($article['updated_at']) . '\" />' . \"\\n\";\n\
                         \x20\x20\x20\x20echo '<meta property=\"article:author\" content=\"' . esc_attr($article['author']) . '\" />' . \"\\n\";\n\
                         \x20\x20}}\n\
                         \x20\x20foreach ($jsonld_blocks as $block) {{\n\
                         \x20\x20\x20\x20echo '<script type=\"application/ld+json\">' . wp_json_encode($block, JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_SLASHES) . '</script>' . \"\\n\";\n\
                         \x20\x20}}\n\
                         }}\n"
                    ),
                    FilePatchAction::Create,
                ),
                CodePrFile::new(
                    "templates/resources-hub.php",
                    "<?php /* Template Name: Resource Center Hub */\n\
                     require_once __DIR__ . '/../inc/resources-loader.php';\n\
                     $site = marqit_get_resources_site();\n\
                     $subs = marqit_get_resource_subsections();\n\
                     $articles = marqit_get_resources_manifest();\n\
                     $canonical = $site['base_url'] . '/resources';\n\
                     $hub_desc = 'Guides, learning resources, comparisons, and product insights from ' . $site['brand_name'] . '.';\n\
                     $jsonld = array(array('@context' => 'https://schema.org', '@type' => 'CollectionPage', 'name' => 'Resources | ' . $site['brand_name'], 'description' => $hub_desc, 'url' => $canonical, 'publisher' => array('@type' => 'Organization', 'name' => $site['brand_name'])));\n\
                     add_action('wp_head', function() use ($site, $hub_desc, $canonical, $jsonld) { marqit_render_resource_head('Resources | ' . $site['brand_name'], $hub_desc, $canonical, 'website', $jsonld); });\n\
                     get_header(); ?>\n\
                     <main class=\"resources-shell\">\n\
                     \x20\x20<nav class=\"breadcrumbs\" aria-label=\"Breadcrumb\"><a href=\"/\">Home</a> <span>/</span> <span>Resources</span></nav>\n\
                     \x20\x20<h1><?php echo esc_html($site['brand_name']); ?> Resource Center</h1>\n\
                     \x20\x20<p><?php echo esc_html($hub_desc); ?></p>\n\
                     \x20\x20<nav class=\"section-tabs\" aria-label=\"Resource Sections\">\n\
                     \x20\x20\x20\x20<?php foreach ($subs as $s): ?><a class=\"section-tab\" href=\"/resources/<?php echo esc_attr($s['slug']); ?>\"><?php echo esc_html($s['title']); ?></a><?php endforeach; ?>\n\
                     \x20\x20</nav>\n\
                     \x20\x20<section class=\"resource-grid\">\n\
                     \x20\x20\x20\x20<?php foreach ($articles as $item): ?>\n\
                     \x20\x20\x20\x20\x20\x20<article class=\"resource-card\">\n\
                     \x20\x20\x20\x20\x20\x20\x20\x20<span class=\"resource-badge\"><?php echo esc_html($item['subsection_title']); ?></span>\n\
                     \x20\x20\x20\x20\x20\x20\x20\x20<h3 class=\"resource-card-title\"><a href=\"/resources/<?php echo esc_attr($item['subsection'] . '/' . $item['slug']); ?>\"><?php echo esc_html($item['title']); ?></a></h3>\n\
                     \x20\x20\x20\x20\x20\x20\x20\x20<p class=\"resource-card-excerpt\"><?php echo esc_html($item['description']); ?></p>\n\
                     \x20\x20\x20\x20\x20\x20\x20\x20<time datetime=\"<?php echo esc_attr($item['published_at']); ?>\"><?php echo esc_html($item['published_at']); ?></time>\n\
                     \x20\x20\x20\x20\x20\x20</article>\n\
                     \x20\x20\x20\x20<?php endforeach; ?>\n\
                     \x20\x20</section>\n\
                     </main>\n\
                     <?php get_footer(); ?>\n",
                    FilePatchAction::Create,
                ),
                CodePrFile::new(
                    "templates/resources-section.php",
                    "<?php /* Template Name: Resource Section Listing */\n\
                     require_once __DIR__ . '/../inc/resources-loader.php';\n\
                     $site = marqit_get_resources_site();\n\
                     $subs = marqit_get_resource_subsections();\n\
                     $sub_slug = sanitize_title(get_query_var('subsection') ?: 'guides');\n\
                     $sub = array('slug' => $sub_slug, 'title' => ucfirst($sub_slug), 'description' => '');\n\
                     foreach ($subs as $s) {{ if ($s['slug'] === $sub_slug) {{ $sub = $s; break; }} }}\n\
                     $items = array_values(array_filter(marqit_get_resources_manifest(), function($i) use ($sub_slug) {{ return $i['subsection'] === $sub_slug; }}));\n\
                     $canonical = $site['base_url'] . '/resources/' . $sub['slug'];\n\
                     $title = $sub['title'] . ' | ' . $site['brand_name'] . ' Resources';\n\
                     $jsonld = array(array('@context' => 'https://schema.org', '@type' => 'CollectionPage', 'name' => $title, 'description' => $sub['description'], 'url' => $canonical));\n\
                     add_action('wp_head', function() use ($title, $sub, $canonical, $jsonld) {{ marqit_render_resource_head($title, $sub['description'], $canonical, 'website', $jsonld); }});\n\
                     get_header(); ?>\n\
                     <main class=\"resources-shell\">\n\
                     \x20\x20<nav class=\"breadcrumbs\" aria-label=\"Breadcrumb\"><a href=\"/\">Home</a> <span>/</span> <a href=\"/resources\">Resources</a> <span>/</span> <span><?php echo esc_html($sub['title']); ?></span></nav>\n\
                     \x20\x20<h1><?php echo esc_html($sub['title']); ?></h1>\n\
                     \x20\x20<p><?php echo esc_html($sub['description']); ?></p>\n\
                     \x20\x20<p><a href=\"/resources\">Back to Resources</a></p>\n\
                     \x20\x20<section class=\"resource-grid\">\n\
                     \x20\x20\x20\x20<?php foreach ($items as $item): ?>\n\
                     \x20\x20\x20\x20\x20\x20<article class=\"resource-card\">\n\
                     \x20\x20\x20\x20\x20\x20\x20\x20<span class=\"resource-badge\"><?php echo esc_html($item['subsection_title']); ?></span>\n\
                     \x20\x20\x20\x20\x20\x20\x20\x20<h3 class=\"resource-card-title\"><a href=\"/resources/<?php echo esc_attr($item['subsection'] . '/' . $item['slug']); ?>\"><?php echo esc_html($item['title']); ?></a></h3>\n\
                     \x20\x20\x20\x20\x20\x20\x20\x20<p class=\"resource-card-excerpt\"><?php echo esc_html($item['description']); ?></p>\n\
                     \x20\x20\x20\x20\x20\x20\x20\x20<time datetime=\"<?php echo esc_attr($item['published_at']); ?>\"><?php echo esc_html($item['published_at']); ?></time>\n\
                     \x20\x20\x20\x20\x20\x20</article>\n\
                     \x20\x20\x20\x20<?php endforeach; ?>\n\
                     \x20\x20</section>\n\
                     </main>\n\
                     <?php get_footer(); ?>\n",
                    FilePatchAction::Create,
                ),
                CodePrFile::new(
                    "templates/resources-article.php",
                    "<?php /* Template Name: Resource Article */\n\
                     require_once __DIR__ . '/../inc/resources-loader.php';\n\
                     $site = marqit_get_resources_site();\n\
                     $sub_slug = sanitize_title(get_query_var('subsection') ?: '');\n\
                     $slug = sanitize_title(get_query_var('slug') ?: '');\n\
                     $article = marqit_find_resource_article($sub_slug, $slug);\n\
                     if ($article) {{\n\
                     \x20\x20$head_title = !empty($article['title_tag']) ? $article['title_tag'] : ($article['title'] . ' | ' . $site['brand_name']);\n\
                     \x20\x20add_action('wp_head', function() use ($head_title, $article) {{ marqit_render_resource_head($head_title, $article['description'], $article['canonical'], 'article', $article['jsonld_blocks'], $article); }});\n\
                     }}\n\
                     get_header(); ?>\n\
                     <?php if ($article): $related = marqit_get_related_resources($article); $show_toc = in_array($article['subsection'], array('guides', 'learn'), true) && !empty($article['toc']); ?>\n\
                     <main class=\"resources-shell\">\n\
                     \x20\x20<nav class=\"breadcrumbs\" aria-label=\"Breadcrumb\">\n\
                     \x20\x20\x20\x20<a href=\"/\">Home</a> <span>/</span> <a href=\"/resources\">Resources</a> <span>/</span> <a href=\"/resources/<?php echo esc_attr($article['subsection']); ?>\"><?php echo esc_html($article['subsection_title']); ?></a> <span>/</span> <span><?php echo esc_html($article['title']); ?></span>\n\
                     \x20\x20</nav>\n\
                     \x20\x20<div class=\"article-layout\">\n\
                     \x20\x20\x20\x20<article class=\"article-prose\">\n\
                     \x20\x20\x20\x20\x20\x20<header>\n\
                     \x20\x20\x20\x20\x20\x20\x20\x20<span class=\"resource-badge\"><?php echo esc_html($article['subsection_title']); ?></span>\n\
                     \x20\x20\x20\x20\x20\x20\x20\x20<h1><?php echo esc_html($article['title']); ?></h1>\n\
                     \x20\x20\x20\x20\x20\x20\x20\x20<div class=\"article-meta\">By <?php echo esc_html($article['author']); ?> · Published <?php echo esc_html($article['published_at']); ?> · Updated <?php echo esc_html($article['updated_at']); ?></div>\n\
                     \x20\x20\x20\x20\x20\x20</header>\n\
                     \x20\x20\x20\x20\x20\x20<?php echo $article['body_html']; ?>\n\
                     \x20\x20\x20\x20\x20\x20<section class=\"resource-cta\"><h2>Explore <?php echo esc_html($site['brand_name']); ?></h2><p><?php echo esc_html($site['one_liner']); ?></p><a href=\"/\">Get started with <?php echo esc_html($site['brand_name']); ?></a></section>\n\
                     \x20\x20\x20\x20</article>\n\
                     \x20\x20\x20\x20<?php if ($show_toc): ?>\n\
                     \x20\x20\x20\x20\x20\x20<aside class=\"toc-sidebar\" aria-label=\"Table of Contents\"><h2>On this page</h2><ul>\n\
                     \x20\x20\x20\x20\x20\x20\x20\x20<?php foreach ($article['toc'] as $t): ?><li class=\"toc-l<?php echo intval($t['level']); ?>\"><a href=\"#<?php echo esc_attr($t['id']); ?>\"><?php echo esc_html($t['text']); ?></a></li><?php endforeach; ?>\n\
                     \x20\x20\x20\x20\x20\x20</ul></aside>\n\
                     \x20\x20\x20\x20<?php endif; ?>\n\
                     \x20\x20</div>\n\
                     \x20\x20<?php if (!empty($related)): ?>\n\
                     \x20\x20\x20\x20<section class=\"related-resources\"><h2>Related Resources</h2><div class=\"resource-grid\">\n\
                     \x20\x20\x20\x20\x20\x20<?php foreach ($related as $r): ?>\n\
                     \x20\x20\x20\x20\x20\x20\x20\x20<article class=\"resource-card\"><span class=\"resource-badge\"><?php echo esc_html($r['subsection_title']); ?></span><h3 class=\"resource-card-title\"><a href=\"/resources/<?php echo esc_attr($r['subsection'] . '/' . $r['slug']); ?>\"><?php echo esc_html($r['title']); ?></a></h3><p class=\"resource-card-excerpt\"><?php echo esc_html($r['description']); ?></p><time datetime=\"<?php echo esc_attr($r['published_at']); ?>\"><?php echo esc_html($r['published_at']); ?></time></article>\n\
                     \x20\x20\x20\x20\x20\x20<?php endforeach; ?>\n\
                     \x20\x20\x20\x20</div></section>\n\
                     \x20\x20<?php endif; ?>\n\
                     </main>\n\
                     <?php endif; get_footer(); ?>\n",
                    FilePatchAction::Create,
                ),
            ]
        }
        RemediationFramework::Hugo => vec![
            CodePrFile::new("static/css/resources.css", css, FilePatchAction::Create),
            CodePrFile::new("data/resources_manifest.json", manifest_json, FilePatchAction::Create),
            CodePrFile::new(
                "layouts/resources/list.html",
                format!(
                    "{{{{ define \"head\" }}}}\n\
                     \x20\x20<title>{{{{ if .Params.subsection }}}}{{{{ .Title }}}} | {brand_t} Resources{{{{ else }}}}Resources | {brand_t}{{{{ end }}}}</title>\n\
                     \x20\x20<meta name=\"description\" content=\"{{{{ with .Description }}}}{{{{ . }}}}{{{{ else }}}}{hub_desc_t}{{{{ end }}}}\" />\n\
                     \x20\x20<link rel=\"canonical\" href=\"{{{{ .Permalink }}}}\" />\n\
                     \x20\x20<link rel=\"stylesheet\" href=\"/css/resources.css\" />\n\
                     \x20\x20<meta property=\"og:title\" content=\"{{{{ .Title }}}}\" />\n\
                     \x20\x20<meta property=\"og:description\" content=\"{{{{ with .Description }}}}{{{{ . }}}}{{{{ else }}}}{hub_desc_t}{{{{ end }}}}\" />\n\
                     \x20\x20<meta property=\"og:type\" content=\"website\" />\n\
                     \x20\x20<meta property=\"og:url\" content=\"{{{{ .Permalink }}}}\" />\n\
                     \x20\x20<script type=\"application/ld+json\">{{{{ (dict \"@context\" \"https://schema.org\" \"@type\" \"CollectionPage\" \"name\" .Title \"description\" (or .Description {hub_desc_q}) \"url\" .Permalink) | jsonify | safeJS }}}}</script>\n\
                     {{{{ end }}}}\n\
                     {{{{ define \"main\" }}}}\n\
                     <main class=\"resources-shell\">\n\
                     \x20\x20{{{{ $sub := .Params.subsection }}}}\n\
                     \x20\x20<nav class=\"breadcrumbs\" aria-label=\"Breadcrumb\">\n\
                     \x20\x20\x20\x20<a href=\"/\">Home</a> <span>/</span>\n\
                     \x20\x20\x20\x20{{{{ if $sub }}}}<a href=\"/resources\">Resources</a> <span>/</span> <span>{{{{ .Title }}}}</span>{{{{ else }}}}<span>Resources</span>{{{{ end }}}}\n\
                     \x20\x20</nav>\n\
                     \x20\x20<h1>{{{{ if $sub }}}}{{{{ .Title }}}}{{{{ else }}}}{brand_t} Resource Center{{{{ end }}}}</h1>\n\
                     \x20\x20{{{{ if $sub }}}}<p><a href=\"/resources\">Back to Resources</a></p>{{{{ else }}}}\n\
                     \x20\x20<p>{hub_desc_t}</p>\n\
                     \x20\x20<nav class=\"section-tabs\" aria-label=\"Resource Sections\">\n\
                     \x20\x20\x20\x20<a class=\"section-tab\" href=\"/resources/learn\">Learn</a>\n\
                     \x20\x20\x20\x20<a class=\"section-tab\" href=\"/resources/guides\">Guides</a>\n\
                     \x20\x20\x20\x20<a class=\"section-tab\" href=\"/resources/blog\">Blog</a>\n\
                     \x20\x20\x20\x20<a class=\"section-tab\" href=\"/resources/comparisons\">Comparisons</a>\n\
                     \x20\x20</nav>{{{{ end }}}}\n\
                     \x20\x20<section class=\"resource-grid\">\n\
                     \x20\x20\x20\x20{{{{ range site.Data.resources_manifest }}}}\n\
                     \x20\x20\x20\x20\x20\x20{{{{ if or (not $sub) (eq .subsection $sub) }}}}\n\
                     \x20\x20\x20\x20\x20\x20<article class=\"resource-card\">\n\
                     \x20\x20\x20\x20\x20\x20\x20\x20<span class=\"resource-badge\">{{{{ .subsection_title }}}}</span>\n\
                     \x20\x20\x20\x20\x20\x20\x20\x20<h3 class=\"resource-card-title\"><a href=\"/resources/{{{{ .subsection }}}}/{{{{ .slug }}}}\">{{{{ .title }}}}</a></h3>\n\
                     \x20\x20\x20\x20\x20\x20\x20\x20<p class=\"resource-card-excerpt\">{{{{ .description }}}}</p>\n\
                     \x20\x20\x20\x20\x20\x20\x20\x20<time datetime=\"{{{{ .published_at }}}}\">{{{{ .published_at }}}}</time>\n\
                     \x20\x20\x20\x20\x20\x20</article>\n\
                     \x20\x20\x20\x20\x20\x20{{{{ end }}}}\n\
                     \x20\x20\x20\x20{{{{ end }}}}\n\
                     \x20\x20</section>\n\
                     </main>\n\
                     {{{{ end }}}}\n"
                ),
                FilePatchAction::Create,
            ),
            CodePrFile::new(
                "layouts/resources/single.html",
                format!(
                    "{{{{ define \"head\" }}}}\n\
                     \x20\x20{{{{ $slug := .Slug }}}}\n\
                     \x20\x20{{{{ $item := index (where site.Data.resources_manifest \"slug\" $slug) 0 }}}}\n\
                     \x20\x20<title>{{{{ with $item }}}}{{{{ .title_tag }}}}{{{{ else }}}}{{{{ .Title }}}}{{{{ end }}}}</title>\n\
                     \x20\x20<meta name=\"description\" content=\"{{{{ with $item }}}}{{{{ .description }}}}{{{{ else }}}}{{{{ .Description }}}}{{{{ end }}}}\" />\n\
                     \x20\x20<link rel=\"canonical\" href=\"{{{{ with $item }}}}{{{{ .canonical }}}}{{{{ else }}}}{{{{ .Permalink }}}}{{{{ end }}}}\" />\n\
                     \x20\x20<link rel=\"stylesheet\" href=\"/css/resources.css\" />\n\
                     \x20\x20<meta property=\"og:type\" content=\"article\" />\n\
                     \x20\x20<meta property=\"og:title\" content=\"{{{{ with $item }}}}{{{{ .title_tag }}}}{{{{ else }}}}{{{{ .Title }}}}{{{{ end }}}}\" />\n\
                     \x20\x20<meta property=\"og:description\" content=\"{{{{ with $item }}}}{{{{ .description }}}}{{{{ else }}}}{{{{ .Description }}}}{{{{ end }}}}\" />\n\
                     \x20\x20<meta property=\"og:url\" content=\"{{{{ with $item }}}}{{{{ .canonical }}}}{{{{ else }}}}{{{{ .Permalink }}}}{{{{ end }}}}\" />\n\
                     \x20\x20{{{{ with $item }}}}\n\
                     \x20\x20<meta property=\"article:published_time\" content=\"{{{{ .published_at }}}}\" />\n\
                     \x20\x20<meta property=\"article:modified_time\" content=\"{{{{ .updated_at }}}}\" />\n\
                     \x20\x20<meta property=\"article:author\" content=\"{{{{ .author }}}}\" />\n\
                     \x20\x20{{{{ range .jsonld_blocks }}}}<script type=\"application/ld+json\">{{{{ . | jsonify | safeJS }}}}</script>{{{{ end }}}}\n\
                     \x20\x20{{{{ end }}}}\n\
                     {{{{ end }}}}\n\
                     {{{{ define \"main\" }}}}\n\
                     {{{{ $slug := .Slug }}}}\n\
                     {{{{ $item := index (where site.Data.resources_manifest \"slug\" $slug) 0 }}}}\n\
                     <main class=\"resources-shell\">\n\
                     \x20\x20{{{{ with $item }}}}\n\
                     \x20\x20<nav class=\"breadcrumbs\" aria-label=\"Breadcrumb\">\n\
                     \x20\x20\x20\x20<a href=\"/\">Home</a> <span>/</span> <a href=\"/resources\">Resources</a> <span>/</span> <a href=\"/resources/{{{{ .subsection }}}}\">{{{{ .subsection_title }}}}</a> <span>/</span> <span>{{{{ .title }}}}</span>\n\
                     \x20\x20</nav>\n\
                     \x20\x20<div class=\"article-layout\">\n\
                     \x20\x20\x20\x20<article class=\"article-prose\">\n\
                     \x20\x20\x20\x20\x20\x20<header><span class=\"resource-badge\">{{{{ .subsection_title }}}}</span><h1>{{{{ .title }}}}</h1><div class=\"article-meta\">By {{{{ .author }}}} · Published {{{{ .published_at }}}} · Updated {{{{ .updated_at }}}}</div></header>\n\
                     \x20\x20\x20\x20\x20\x20{{{{ .body_html | safeHTML }}}}\n\
                     \x20\x20\x20\x20\x20\x20<section class=\"resource-cta\"><h2>Explore {brand_t}</h2><p>{one_liner_t}</p><a href=\"/\">Get started with {brand_t}</a></section>\n\
                     \x20\x20\x20\x20</article>\n\
                     \x20\x20\x20\x20{{{{ if and (or (eq .subsection \"guides\") (eq .subsection \"learn\")) (gt (len .toc) 0) }}}}\n\
                     \x20\x20\x20\x20\x20\x20<aside class=\"toc-sidebar\" aria-label=\"Table of Contents\"><h2>On this page</h2><ul>{{{{ range .toc }}}}<li class=\"toc-l{{{{ .level }}}}\"><a href=\"#{{{{ .id }}}}\">{{{{ .text }}}}</a></li>{{{{ end }}}}</ul></aside>\n\
                     \x20\x20\x20\x20{{{{ end }}}}\n\
                     \x20\x20</div>\n\
                     \x20\x20{{{{ if gt (len .related_slugs) 0 }}}}\n\
                     \x20\x20\x20\x20<section class=\"related-resources\"><h2>Related Resources</h2><div class=\"resource-grid\">\n\
                     \x20\x20\x20\x20\x20\x20{{{{ range .related_slugs }}}}\n\
                     \x20\x20\x20\x20\x20\x20\x20\x20{{{{ range where site.Data.resources_manifest \"slug\" . }}}}\n\
                     \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20<article class=\"resource-card\"><span class=\"resource-badge\">{{{{ .subsection_title }}}}</span><h3 class=\"resource-card-title\"><a href=\"/resources/{{{{ .subsection }}}}/{{{{ .slug }}}}\">{{{{ .title }}}}</a></h3><p class=\"resource-card-excerpt\">{{{{ .description }}}}</p><time datetime=\"{{{{ .published_at }}}}\">{{{{ .published_at }}}}</time></article>\n\
                     \x20\x20\x20\x20\x20\x20\x20\x20{{{{ end }}}}\n\
                     \x20\x20\x20\x20\x20\x20{{{{ end }}}}\n\
                     \x20\x20\x20\x20</div></section>\n\
                     \x20\x20{{{{ end }}}}\n\
                     \x20\x20{{{{ else }}}}\n\
                     \x20\x20<article class=\"article-prose\"><h1>{{{{ .Title }}}}</h1>{{{{ .Content }}}}</article>\n\
                     \x20\x20{{{{ end }}}}\n\
                     </main>\n\
                     {{{{ end }}}}\n"
                ),
                FilePatchAction::Create,
            ),
        ],
        RemediationFramework::Jekyll => vec![
            CodePrFile::new("assets/css/resources.css", css, FilePatchAction::Create),
            CodePrFile::new("_data/resources.json", manifest_json, FilePatchAction::Create),
            CodePrFile::new(
                "_layouts/resource-hub.html",
                format!(
                    "<!doctype html>\n<html lang=\"en\">\n<head>\n\
                     \x20\x20<meta charset=\"utf-8\" />\n\
                     \x20\x20<title>Resources | {brand_t}</title>\n\
                     \x20\x20<meta name=\"description\" content=\"{hub_desc_t}\" />\n\
                     \x20\x20<link rel=\"canonical\" href=\"{base_url}/resources\" />\n\
                     \x20\x20<link rel=\"stylesheet\" href=\"/assets/css/resources.css\" />\n\
                     \x20\x20<meta property=\"og:title\" content=\"Resources | {brand_t}\" />\n\
                     \x20\x20<meta property=\"og:description\" content=\"{hub_desc_t}\" />\n\
                     \x20\x20<meta property=\"og:type\" content=\"website\" />\n\
                     \x20\x20<meta property=\"og:url\" content=\"{base_url}/resources\" />\n\
                     \x20\x20<script type=\"application/ld+json\">{hub_jsonld_safe}</script>\n\
                     </head>\n<body>\n<main class=\"resources-shell\">\n\
                     \x20\x20<nav class=\"breadcrumbs\" aria-label=\"Breadcrumb\"><a href=\"/\">Home</a> <span>/</span> <span>Resources</span></nav>\n\
                     \x20\x20<h1>{brand_t} Resource Center</h1>\n\
                     \x20\x20<p>{hub_desc_t}</p>\n\
                     \x20\x20<nav class=\"section-tabs\" aria-label=\"Resource Sections\"><a class=\"section-tab\" href=\"/resources/learn\">Learn</a><a class=\"section-tab\" href=\"/resources/guides\">Guides</a><a class=\"section-tab\" href=\"/resources/blog\">Blog</a><a class=\"section-tab\" href=\"/resources/comparisons\">Comparisons</a></nav>\n\
                     \x20\x20<section class=\"resource-grid\">\n\
                     \x20\x20\x20\x20{{% for item in site.data.resources %}}\n\
                     \x20\x20\x20\x20<article class=\"resource-card\"><span class=\"resource-badge\">{{{{ item.subsection_title | escape }}}}</span><h3 class=\"resource-card-title\"><a href=\"/resources/{{{{ item.subsection }}}}/{{{{ item.slug }}}}\">{{{{ item.title | escape }}}}</a></h3><p class=\"resource-card-excerpt\">{{{{ item.description | escape }}}}</p><time datetime=\"{{{{ item.published_at | escape }}}}\">{{{{ item.published_at | escape }}}}</time></article>\n\
                     \x20\x20\x20\x20{{% endfor %}}\n\
                     \x20\x20</section>\n\
                     </main>\n</body>\n</html>\n"
                ),
                FilePatchAction::Create,
            ),
            CodePrFile::new(
                "_layouts/resource-section.html",
                format!(
                    "<!doctype html>\n<html lang=\"en\">\n<head>\n\
                     \x20\x20<meta charset=\"utf-8\" />\n\
                     \x20\x20<title>{{{{ page.title | escape }}}} | {brand_t} Resources</title>\n\
                     \x20\x20<meta name=\"description\" content=\"{{{{ page.description | escape }}}}\" />\n\
                     \x20\x20<link rel=\"canonical\" href=\"{base_url}/resources/{{{{ page.subsection }}}}\" />\n\
                     \x20\x20<link rel=\"stylesheet\" href=\"/assets/css/resources.css\" />\n\
                     \x20\x20<meta property=\"og:title\" content=\"{{{{ page.title | escape }}}} | {brand_t} Resources\" />\n\
                     \x20\x20<meta property=\"og:description\" content=\"{{{{ page.description | escape }}}}\" />\n\
                     \x20\x20<meta property=\"og:type\" content=\"website\" />\n\
                     \x20\x20<meta property=\"og:url\" content=\"{base_url}/resources/{{{{ page.subsection }}}}\" />\n\
                     \x20\x20<script type=\"application/ld+json\">{{\"@context\":\"https://schema.org\",\"@type\":\"CollectionPage\",\"name\":{{{{ page.title | jsonify | replace: '<', '\\u003c' | replace: '>', '\\u003e' | replace: '&', '\\u0026' }}}},\"description\":{{{{ page.description | jsonify | replace: '<', '\\u003c' | replace: '>', '\\u003e' | replace: '&', '\\u0026' }}}},\"url\":\"{base_url}/resources/{{{{ page.subsection }}}}\"}}</script>\n\
                     </head>\n<body>\n<main class=\"resources-shell\">\n\
                     \x20\x20<nav class=\"breadcrumbs\" aria-label=\"Breadcrumb\"><a href=\"/\">Home</a> <span>/</span> <a href=\"/resources\">Resources</a> <span>/</span> <span>{{{{ page.title | escape }}}}</span></nav>\n\
                     \x20\x20<h1>{{{{ page.title | escape }}}}</h1>\n\
                     \x20\x20<p>{{{{ page.description | escape }}}}</p>\n\
                     \x20\x20<p><a href=\"/resources\">Back to Resources</a></p>\n\
                     \x20\x20<section class=\"resource-grid\">\n\
                     \x20\x20\x20\x20{{% assign sub_items = site.data.resources | where: \"subsection\", page.subsection %}}\n\
                     \x20\x20\x20\x20{{% for item in sub_items %}}\n\
                     \x20\x20\x20\x20<article class=\"resource-card\"><span class=\"resource-badge\">{{{{ item.subsection_title | escape }}}}</span><h3 class=\"resource-card-title\"><a href=\"/resources/{{{{ item.subsection }}}}/{{{{ item.slug }}}}\">{{{{ item.title | escape }}}}</a></h3><p class=\"resource-card-excerpt\">{{{{ item.description | escape }}}}</p><time datetime=\"{{{{ item.published_at | escape }}}}\">{{{{ item.published_at | escape }}}}</time></article>\n\
                     \x20\x20\x20\x20{{% endfor %}}\n\
                     \x20\x20</section>\n\
                     </main>\n</body>\n</html>\n"
                ),
                FilePatchAction::Create,
            ),
            CodePrFile::new(
                "_layouts/resource-article.html",
                format!(
                    "{{% assign item = site.data.resources | where: \"slug\", page.slug | first %}}\n\
                     <!doctype html>\n<html lang=\"en\">\n<head>\n\
                     \x20\x20<meta charset=\"utf-8\" />\n\
                     \x20\x20<title>{{{{ item.title_tag | default: item.title | escape }}}}</title>\n\
                     \x20\x20<meta name=\"description\" content=\"{{{{ item.description | escape }}}}\" />\n\
                     \x20\x20<link rel=\"canonical\" href=\"{{{{ item.canonical }}}}\" />\n\
                     \x20\x20<link rel=\"stylesheet\" href=\"/assets/css/resources.css\" />\n\
                     \x20\x20<meta property=\"og:title\" content=\"{{{{ item.title_tag | default: item.title | escape }}}}\" />\n\
                     \x20\x20<meta property=\"og:description\" content=\"{{{{ item.description | escape }}}}\" />\n\
                     \x20\x20<meta property=\"og:type\" content=\"article\" />\n\
                     \x20\x20<meta property=\"og:url\" content=\"{{{{ item.canonical }}}}\" />\n\
                     \x20\x20<meta property=\"article:published_time\" content=\"{{{{ item.published_at | escape }}}}\" />\n\
                     \x20\x20<meta property=\"article:modified_time\" content=\"{{{{ item.updated_at | escape }}}}\" />\n\
                     \x20\x20<meta property=\"article:author\" content=\"{{{{ item.author | escape }}}}\" />\n\
                     \x20\x20{{% for block in item.jsonld_blocks %}}<script type=\"application/ld+json\">{{{{ block | jsonify | replace: '<', '\\u003c' | replace: '>', '\\u003e' | replace: '&', '\\u0026' }}}}</script>{{% endfor %}}\n\
                     </head>\n<body>\n<main class=\"resources-shell\">\n\
                     \x20\x20<nav class=\"breadcrumbs\" aria-label=\"Breadcrumb\"><a href=\"/\">Home</a> <span>/</span> <a href=\"/resources\">Resources</a> <span>/</span> <a href=\"/resources/{{{{ item.subsection }}}}\">{{{{ item.subsection_title | escape }}}}</a> <span>/</span> <span>{{{{ item.title | escape }}}}</span></nav>\n\
                     \x20\x20<div class=\"article-layout\">\n\
                     \x20\x20\x20\x20<article class=\"article-prose\">\n\
                     \x20\x20\x20\x20\x20\x20<header><span class=\"resource-badge\">{{{{ item.subsection_title | escape }}}}</span><h1>{{{{ item.title | escape }}}}</h1><div class=\"article-meta\">By {{{{ item.author | escape }}}} · Published {{{{ item.published_at | escape }}}} · Updated {{{{ item.updated_at | escape }}}}</div></header>\n\
                     \x20\x20\x20\x20\x20\x20{{{{ item.body_html | default: content }}}}\n\
                     \x20\x20\x20\x20\x20\x20<section class=\"resource-cta\"><h2>Explore {brand_t}</h2><p>{one_liner_t}</p><a href=\"/\">Get started with {brand_t}</a></section>\n\
                     \x20\x20\x20\x20</article>\n\
                     \x20\x20\x20\x20{{% if item.subsection == \"guides\" or item.subsection == \"learn\" %}}{{% if item.toc.size > 0 %}}\n\
                     \x20\x20\x20\x20\x20\x20<aside class=\"toc-sidebar\" aria-label=\"Table of Contents\"><h2>On this page</h2><ul>{{% for t in item.toc %}}<li class=\"toc-l{{{{ t.level }}}}\"><a href=\"#{{{{ t.id }}}}\">{{{{ t.text | escape }}}}</a></li>{{% endfor %}}</ul></aside>\n\
                     \x20\x20\x20\x20{{% endif %}}{{% endif %}}\n\
                     \x20\x20</div>\n\
                     \x20\x20{{% if item.related_slugs.size > 0 %}}\n\
                     \x20\x20<section class=\"related-resources\"><h2>Related Resources</h2><div class=\"resource-grid\">\n\
                     \x20\x20\x20\x20{{% for rslug in item.related_slugs %}}{{% assign rel = site.data.resources | where: \"slug\", rslug | first %}}{{% if rel %}}\n\
                     \x20\x20\x20\x20<article class=\"resource-card\"><span class=\"resource-badge\">{{{{ rel.subsection_title | escape }}}}</span><h3 class=\"resource-card-title\"><a href=\"/resources/{{{{ rel.subsection }}}}/{{{{ rel.slug }}}}\">{{{{ rel.title | escape }}}}</a></h3><p class=\"resource-card-excerpt\">{{{{ rel.description | escape }}}}</p><time datetime=\"{{{{ rel.published_at | escape }}}}\">{{{{ rel.published_at | escape }}}}</time></article>\n\
                     \x20\x20\x20\x20{{% endif %}}{{% endfor %}}\n\
                     \x20\x20</div></section>\n\
                     \x20\x20{{% endif %}}\n\
                     </main>\n</body>\n</html>\n"
                ),
                FilePatchAction::Create,
            ),
        ],
        RemediationFramework::Eleventy => vec![
            CodePrFile::new("css/resources.css", css, FilePatchAction::Create),
            CodePrFile::new("_data/resources.json", manifest_json, FilePatchAction::Create),
            CodePrFile::new(
                "resources/index.njk",
                format!(
                    "---\npermalink: /resources/index.html\n---\n\
                     <!doctype html>\n<html lang=\"en\">\n<head>\n\
                     \x20\x20<meta charset=\"utf-8\" />\n\
                     \x20\x20<title>Resources | {brand_t}</title>\n\
                     \x20\x20<meta name=\"description\" content=\"{hub_desc_t}\" />\n\
                     \x20\x20<link rel=\"canonical\" href=\"{base_url}/resources\" />\n\
                     \x20\x20<link rel=\"stylesheet\" href=\"/css/resources.css\" />\n\
                     \x20\x20<meta property=\"og:title\" content=\"Resources | {brand_t}\" />\n\
                     \x20\x20<meta property=\"og:description\" content=\"{hub_desc_t}\" />\n\
                     \x20\x20<meta property=\"og:type\" content=\"website\" />\n\
                     \x20\x20<meta property=\"og:url\" content=\"{base_url}/resources\" />\n\
                     \x20\x20<script type=\"application/ld+json\">{hub_jsonld_safe}</script>\n\
                     </head>\n<body>\n<main class=\"resources-shell\">\n\
                     \x20\x20<nav class=\"breadcrumbs\" aria-label=\"Breadcrumb\"><a href=\"/\">Home</a> <span>/</span> <span>Resources</span></nav>\n\
                     \x20\x20<h1>{brand_t} Resource Center</h1>\n\
                     \x20\x20<p>{hub_desc_t}</p>\n\
                     \x20\x20<nav class=\"section-tabs\" aria-label=\"Resource Sections\"><a class=\"section-tab\" href=\"/resources/learn\">Learn</a><a class=\"section-tab\" href=\"/resources/guides\">Guides</a><a class=\"section-tab\" href=\"/resources/blog\">Blog</a><a class=\"section-tab\" href=\"/resources/comparisons\">Comparisons</a></nav>\n\
                     \x20\x20<section class=\"resource-grid\">{{% for item in resources %}}<article class=\"resource-card\"><span class=\"resource-badge\">{{{{ item.subsection_title }}}}</span><h3 class=\"resource-card-title\"><a href=\"/resources/{{{{ item.subsection }}}}/{{{{ item.slug }}}}\">{{{{ item.title }}}}</a></h3><p class=\"resource-card-excerpt\">{{{{ item.description }}}}</p><time datetime=\"{{{{ item.published_at }}}}\">{{{{ item.published_at }}}}</time></article>{{% endfor %}}</section>\n\
                     </main>\n</body>\n</html>\n"
                ),
                FilePatchAction::Create,
            ),
            CodePrFile::new(
                "resources/section.njk",
                format!(
                    "---\npagination:\n  data: subsections\n  size: 1\n  alias: sub\nsubsections: {subsections_json}\npermalink: \"/resources/{{{{ sub.slug }}}}/index.html\"\n---\n\
                     <!doctype html>\n<html lang=\"en\">\n<head>\n\
                     \x20\x20<meta charset=\"utf-8\" />\n\
                     \x20\x20<title>{{{{ sub.title }}}} | {brand_t} Resources</title>\n\
                     \x20\x20<meta name=\"description\" content=\"{{{{ sub.description }}}}\" />\n\
                     \x20\x20<link rel=\"canonical\" href=\"{base_url}/resources/{{{{ sub.slug }}}}\" />\n\
                     \x20\x20<link rel=\"stylesheet\" href=\"/css/resources.css\" />\n\
                     \x20\x20<meta property=\"og:title\" content=\"{{{{ sub.title }}}} | {brand_t} Resources\" />\n\
                     \x20\x20<meta property=\"og:description\" content=\"{{{{ sub.description }}}}\" />\n\
                     \x20\x20<meta property=\"og:type\" content=\"website\" />\n\
                     \x20\x20<meta property=\"og:url\" content=\"{base_url}/resources/{{{{ sub.slug }}}}\" />\n\
                     \x20\x20<script type=\"application/ld+json\">{{\"@context\":\"https://schema.org\",\"@type\":\"CollectionPage\",\"name\":{{{{ (sub.title + \" | \" + {brand_q} + \" Resources\") | dump | replace(\"<\", \"\\\\u003c\") | replace(\">\", \"\\\\u003e\") | replace(\"&\", \"\\\\u0026\") | safe }}}},\"description\":{{{{ sub.description | dump | replace(\"<\", \"\\\\u003c\") | replace(\">\", \"\\\\u003e\") | replace(\"&\", \"\\\\u0026\") | safe }}}},\"url\":\"{base_url}/resources/{{{{ sub.slug }}}}\"}}</script>\n\
                     </head>\n<body>\n<main class=\"resources-shell\">\n\
                     \x20\x20<nav class=\"breadcrumbs\" aria-label=\"Breadcrumb\"><a href=\"/\">Home</a> <span>/</span> <a href=\"/resources\">Resources</a> <span>/</span> <span>{{{{ sub.title }}}}</span></nav>\n\
                     \x20\x20<h1>{{{{ sub.title }}}}</h1>\n\
                     \x20\x20<p>{{{{ sub.description }}}}</p>\n\
                     \x20\x20<p><a href=\"/resources\">Back to Resources</a></p>\n\
                     \x20\x20<section class=\"resource-grid\">{{% for item in resources %}}{{% if item.subsection == sub.slug %}}<article class=\"resource-card\"><span class=\"resource-badge\">{{{{ item.subsection_title }}}}</span><h3 class=\"resource-card-title\"><a href=\"/resources/{{{{ item.subsection }}}}/{{{{ item.slug }}}}\">{{{{ item.title }}}}</a></h3><p class=\"resource-card-excerpt\">{{{{ item.description }}}}</p><time datetime=\"{{{{ item.published_at }}}}\">{{{{ item.published_at }}}}</time></article>{{% endif %}}{{% endfor %}}</section>\n\
                     </main>\n</body>\n</html>\n"
                ),
                FilePatchAction::Create,
            ),
            CodePrFile::new(
                "resources/article.njk",
                format!(
                    "---\npagination:\n  data: resources\n  size: 1\n  alias: item\npermalink: \"/resources/{{{{ item.subsection }}}}/{{{{ item.slug }}}}/index.html\"\n---\n\
                     <!doctype html>\n<html lang=\"en\">\n<head>\n\
                     \x20\x20<meta charset=\"utf-8\" />\n\
                     \x20\x20<title>{{{{ item.title_tag or item.title }}}}</title>\n\
                     \x20\x20<meta name=\"description\" content=\"{{{{ item.description }}}}\" />\n\
                     \x20\x20<link rel=\"canonical\" href=\"{{{{ item.canonical }}}}\" />\n\
                     \x20\x20<link rel=\"stylesheet\" href=\"/css/resources.css\" />\n\
                     \x20\x20<meta property=\"og:title\" content=\"{{{{ item.title_tag or item.title }}}}\" />\n\
                     \x20\x20<meta property=\"og:description\" content=\"{{{{ item.description }}}}\" />\n\
                     \x20\x20<meta property=\"og:type\" content=\"article\" />\n\
                     \x20\x20<meta property=\"og:url\" content=\"{{{{ item.canonical }}}}\" />\n\
                     \x20\x20<meta property=\"article:published_time\" content=\"{{{{ item.published_at }}}}\" />\n\
                     \x20\x20<meta property=\"article:modified_time\" content=\"{{{{ item.updated_at }}}}\" />\n\
                     \x20\x20<meta property=\"article:author\" content=\"{{{{ item.author }}}}\" />\n\
                     \x20\x20{{% for block in item.jsonld_blocks %}}<script type=\"application/ld+json\">{{{{ block | dump | replace(\"<\", \"\\\\u003c\") | replace(\">\", \"\\\\u003e\") | replace(\"&\", \"\\\\u0026\") | safe }}}}</script>{{% endfor %}}\n\
                     </head>\n<body>\n<main class=\"resources-shell\">\n\
                     \x20\x20<nav class=\"breadcrumbs\" aria-label=\"Breadcrumb\"><a href=\"/\">Home</a> <span>/</span> <a href=\"/resources\">Resources</a> <span>/</span> <a href=\"/resources/{{{{ item.subsection }}}}\">{{{{ item.subsection_title }}}}</a> <span>/</span> <span>{{{{ item.title }}}}</span></nav>\n\
                     \x20\x20<div class=\"article-layout\">\n\
                     \x20\x20\x20\x20<article class=\"article-prose\">\n\
                     \x20\x20\x20\x20\x20\x20<header><span class=\"resource-badge\">{{{{ item.subsection_title }}}}</span><h1>{{{{ item.title }}}}</h1><div class=\"article-meta\">By {{{{ item.author }}}} · Published {{{{ item.published_at }}}} · Updated {{{{ item.updated_at }}}}</div></header>\n\
                     \x20\x20\x20\x20\x20\x20{{{{ item.body_html | safe }}}}\n\
                     \x20\x20\x20\x20\x20\x20<section class=\"resource-cta\"><h2>Explore {brand_t}</h2><p>{one_liner_t}</p><a href=\"/\">Get started with {brand_t}</a></section>\n\
                     \x20\x20\x20\x20</article>\n\
                     \x20\x20\x20\x20{{% if (item.subsection == \"guides\" or item.subsection == \"learn\") and item.toc.length > 0 %}}\n\
                     \x20\x20\x20\x20<aside class=\"toc-sidebar\" aria-label=\"Table of Contents\"><h2>On this page</h2><ul>{{% for t in item.toc %}}<li class=\"toc-l{{{{ t.level }}}}\"><a href=\"#{{{{ t.id }}}}\">{{{{ t.text }}}}</a></li>{{% endfor %}}</ul></aside>\n\
                     \x20\x20\x20\x20{{% endif %}}\n\
                     \x20\x20</div>\n\
                     \x20\x20{{% if item.related_slugs.length > 0 %}}\n\
                     \x20\x20<section class=\"related-resources\"><h2>Related Resources</h2><div class=\"resource-grid\">\n\
                     \x20\x20\x20\x20{{% for rslug in item.related_slugs %}}{{% for rel in resources %}}{{% if rel.slug == rslug %}}\n\
                     \x20\x20\x20\x20<article class=\"resource-card\"><span class=\"resource-badge\">{{{{ rel.subsection_title }}}}</span><h3 class=\"resource-card-title\"><a href=\"/resources/{{{{ rel.subsection }}}}/{{{{ rel.slug }}}}\">{{{{ rel.title }}}}</a></h3><p class=\"resource-card-excerpt\">{{{{ rel.description }}}}</p><time datetime=\"{{{{ rel.published_at }}}}\">{{{{ rel.published_at }}}}</time></article>\n\
                     \x20\x20\x20\x20{{% endif %}}{{% endfor %}}{{% endfor %}}\n\
                     \x20\x20</div></section>\n\
                     \x20\x20{{% endif %}}\n\
                     </main>\n</body>\n</html>\n"
                ),
                FilePatchAction::Create,
            ),
        ],
        RemediationFramework::Remix => vec![
            CodePrFile::new("app/styles/resources.css", css, FilePatchAction::Create),
            CodePrFile::new(
                "app/lib/resources.ts",
                format!(
                    "export const RESOURCES_SITE = {site_config_json};\n\
                     export const RESOURCE_SUBSECTIONS = {subsections_json};\n\
                     export const RESOURCES_MANIFEST = {manifest_json};\n\
                     export function safeJsonLd(data: unknown): string {{\n\
                     \x20\x20return JSON.stringify(data).replace(/</g, \"\\\\u003c\").replace(/>/g, \"\\\\u003e\").replace(/&/g, \"\\\\u0026\").replace(/\\u2028/g, \"\\\\u2028\").replace(/\\u2029/g, \"\\\\u2029\");\n\
                     }}\n\
                     export function getRelatedResources(item: any) {{\n\
                     \x20\x20const bySlug = new Map(RESOURCES_MANIFEST.map((r: any) => [r.slug, r]));\n\
                     \x20\x20return (item.related_slugs || []).map((s: string) => bySlug.get(s)).filter(Boolean).slice(0, 3);\n\
                     }}\n"
                ),
                FilePatchAction::Create,
            ),
            CodePrFile::new(
                "app/routes/resources._index.tsx",
                format!(
                    "import type {{ LinksFunction, MetaFunction }} from \"@remix-run/node\";\n\
                     import {{ Link }} from \"@remix-run/react\";\n\
                     import stylesHref from \"~/styles/resources.css?url\";\n\
                     import {{ RESOURCES_MANIFEST, RESOURCES_SITE, RESOURCE_SUBSECTIONS, safeJsonLd }} from \"~/lib/resources\";\n\n\
                     export const links: LinksFunction = () => [{{ rel: \"stylesheet\", href: stylesHref }}];\n\
                     export const meta: MetaFunction = () => [\n\
                     \x20\x20{{ title: {hub_title_q} }},\n\
                     \x20\x20{{ name: \"description\", content: {hub_desc_q} }},\n\
                     \x20\x20{{ property: \"og:title\", content: {hub_title_q} }},\n\
                     \x20\x20{{ property: \"og:description\", content: {hub_desc_q} }},\n\
                     \x20\x20{{ property: \"og:type\", content: \"website\" }},\n\
                     \x20\x20{{ tagName: \"link\", rel: \"canonical\", href: `${{RESOURCES_SITE.base_url}}/resources` }},\n\
                     ];\n\n\
                     export default function ResourcesHub() {{\n\
                     \x20\x20const hubDescription = `Guides, learning resources, comparisons, and product insights from ${{RESOURCES_SITE.brand_name}}.`;\n\
                     \x20\x20const hubJsonLd = {{ \"@context\": \"https://schema.org\", \"@type\": \"CollectionPage\", name: {hub_title_q}, description: hubDescription, url: `${{RESOURCES_SITE.base_url}}/resources` }};\n\
                     \x20\x20return (\n\
                     \x20\x20\x20\x20<main className=\"resources-shell\">\n\
                     \x20\x20\x20\x20\x20\x20<script type=\"application/ld+json\" dangerouslySetInnerHTML={{{{ __html: safeJsonLd(hubJsonLd) }}}} />\n\
                     \x20\x20\x20\x20\x20\x20<nav className=\"breadcrumbs\" aria-label=\"Breadcrumb\"><Link to=\"/\">Home</Link> <span>/</span> <span>Resources</span></nav>\n\
                     \x20\x20\x20\x20\x20\x20<h1>{{RESOURCES_SITE.brand_name}} Resource Center</h1>\n\
                     \x20\x20\x20\x20\x20\x20<p>{{hubDescription}}</p>\n\
                     \x20\x20\x20\x20\x20\x20<nav className=\"section-tabs\" aria-label=\"Resource Sections\">{{RESOURCE_SUBSECTIONS.map((s) => <Link key={{s.slug}} className=\"section-tab\" to={{`/resources/${{s.slug}}`}}>{{s.title}}</Link>)}}</nav>\n\
                     \x20\x20\x20\x20\x20\x20<section className=\"resource-grid\">\n\
                     \x20\x20\x20\x20\x20\x20\x20\x20{{RESOURCES_MANIFEST.map((r) => (\n\
                     \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20<article key={{`${{r.subsection}}-${{r.slug}}`}} className=\"resource-card\">\n\
                     \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20<span className=\"resource-badge\">{{r.subsection_title}}</span>\n\
                     \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20<h3 className=\"resource-card-title\"><Link to={{`/resources/${{r.subsection}}/${{r.slug}}`}}>{{r.title}}</Link></h3>\n\
                     \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20<p className=\"resource-card-excerpt\">{{r.description}}</p>\n\
                     \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20\x20<time dateTime={{r.published_at}}>{{r.published_at}}</time>\n\
                     \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20</article>\n\
                     \x20\x20\x20\x20\x20\x20\x20\x20))}}\n\
                     \x20\x20\x20\x20\x20\x20</section>\n\
                     \x20\x20\x20\x20</main>\n\
                     \x20\x20);\n\
                     }}\n"
                ),
                FilePatchAction::Create,
            ),
            CodePrFile::new(
                "app/routes/resources.$subsection._index.tsx",
                "import { json, type LinksFunction, type LoaderFunctionArgs, type MetaFunction } from \"@remix-run/node\";\n\
                 import { Link, useLoaderData } from \"@remix-run/react\";\n\
                 import stylesHref from \"~/styles/resources.css?url\";\n\
                 import { RESOURCES_MANIFEST, RESOURCES_SITE, RESOURCE_SUBSECTIONS, safeJsonLd } from \"~/lib/resources\";\n\n\
                 export const links: LinksFunction = () => [{ rel: \"stylesheet\", href: stylesHref }];\n\
                 export async function loader({ params }: LoaderFunctionArgs) {\n\
                 \x20\x20const sub = RESOURCE_SUBSECTIONS.find((s: any) => s.slug === params.subsection);\n\
                 \x20\x20if (!sub) throw new Response(\"Not Found\", { status: 404 });\n\
                 \x20\x20const items = RESOURCES_MANIFEST.filter((i: any) => i.subsection === sub.slug);\n\
                 \x20\x20return json({ sub, items });\n\
                 }\n\
                 export const meta: MetaFunction<typeof loader> = ({ data }) => {\n\
                 \x20\x20if (!data) return [];\n\
                 \x20\x20const title = `${data.sub.title} | ${RESOURCES_SITE.brand_name} Resources`;\n\
                 \x20\x20const canonical = `${RESOURCES_SITE.base_url}/resources/${data.sub.slug}`;\n\
                 \x20\x20return [{ title }, { name: \"description\", content: data.sub.description }, { property: \"og:title\", content: title }, { property: \"og:description\", content: data.sub.description }, { property: \"og:type\", content: \"website\" }, { tagName: \"link\", rel: \"canonical\", href: canonical }];\n\
                 };\n\
                 export default function SubsectionListing() {\n\
                 \x20\x20const { sub, items } = useLoaderData<typeof loader>();\n\
                 \x20\x20const listJsonLd = { \"@context\": \"https://schema.org\", \"@type\": \"CollectionPage\", name: `${sub.title} | ${RESOURCES_SITE.brand_name} Resources`, description: sub.description, url: `${RESOURCES_SITE.base_url}/resources/${sub.slug}` };\n\
                 \x20\x20return (\n\
                 \x20\x20\x20\x20<main className=\"resources-shell\">\n\
                 \x20\x20\x20\x20\x20\x20<script type=\"application/ld+json\" dangerouslySetInnerHTML={{ __html: safeJsonLd(listJsonLd) }} />\n\
                 \x20\x20\x20\x20\x20\x20<nav className=\"breadcrumbs\" aria-label=\"Breadcrumb\"><Link to=\"/\">Home</Link> <span>/</span> <Link to=\"/resources\">Resources</Link> <span>/</span> <span>{sub.title}</span></nav>\n\
                 \x20\x20\x20\x20\x20\x20<h1>{sub.title}</h1>\n\
                 \x20\x20\x20\x20\x20\x20<p>{sub.description}</p>\n\
                 \x20\x20\x20\x20\x20\x20<p><Link to=\"/resources\">Back to Resources</Link></p>\n\
                 \x20\x20\x20\x20\x20\x20<section className=\"resource-grid\">\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20{items.map((r: any) => (<article key={r.slug} className=\"resource-card\"><span className=\"resource-badge\">{r.subsection_title}</span><h3 className=\"resource-card-title\"><Link to={`/resources/${r.subsection}/${r.slug}`}>{r.title}</Link></h3><p className=\"resource-card-excerpt\">{r.description}</p><time dateTime={r.published_at}>{r.published_at}</time></article>))}\n\
                 \x20\x20\x20\x20\x20\x20</section>\n\
                 \x20\x20\x20\x20</main>\n\
                 \x20\x20);\n\
                 }\n",
                FilePatchAction::Create,
            ),
            CodePrFile::new(
                "app/routes/resources.$subsection.$slug.tsx",
                "import { json, type LinksFunction, type LoaderFunctionArgs, type MetaFunction } from \"@remix-run/node\";\n\
                 import { Link, useLoaderData } from \"@remix-run/react\";\n\
                 import stylesHref from \"~/styles/resources.css?url\";\n\
                 import { RESOURCES_MANIFEST, RESOURCES_SITE, getRelatedResources, safeJsonLd } from \"~/lib/resources\";\n\n\
                 export const links: LinksFunction = () => [{ rel: \"stylesheet\", href: stylesHref }];\n\
                 export async function loader({ params }: LoaderFunctionArgs) {\n\
                 \x20\x20const item = RESOURCES_MANIFEST.find((i: any) => i.subsection === params.subsection && i.slug === params.slug);\n\
                 \x20\x20if (!item) throw new Response(\"Not Found\", { status: 404 });\n\
                 \x20\x20return json({ item, related: getRelatedResources(item) });\n\
                 }\n\
                 export const meta: MetaFunction<typeof loader> = ({ data }) => {\n\
                 \x20\x20if (!data) return [];\n\
                 \x20\x20const { item } = data;\n\
                 \x20\x20const title = item.title_tag || item.title;\n\
                 \x20\x20return [\n\
                 \x20\x20\x20\x20{ title }, { name: \"description\", content: item.description },\n\
                 \x20\x20\x20\x20{ property: \"og:title\", content: title }, { property: \"og:description\", content: item.description }, { property: \"og:type\", content: \"article\" }, { property: \"og:url\", content: item.canonical },\n\
                 \x20\x20\x20\x20{ property: \"article:published_time\", content: item.published_at }, { property: \"article:modified_time\", content: item.updated_at }, { property: \"article:author\", content: item.author },\n\
                 \x20\x20\x20\x20{ tagName: \"link\", rel: \"canonical\", href: item.canonical },\n\
                 \x20\x20];\n\
                 };\n\
                 export default function ResourceArticle() {\n\
                 \x20\x20const { item, related } = useLoaderData<typeof loader>();\n\
                 \x20\x20const showToc = (item.subsection === \"guides\" || item.subsection === \"learn\") && item.toc.length > 0;\n\
                 \x20\x20return (\n\
                 \x20\x20\x20\x20<main className=\"resources-shell\">\n\
                 \x20\x20\x20\x20\x20\x20{item.jsonld_blocks.map((block: any, idx: number) => (<script key={idx} type=\"application/ld+json\" dangerouslySetInnerHTML={{ __html: safeJsonLd(block) }} />))}\n\
                 \x20\x20\x20\x20\x20\x20<nav className=\"breadcrumbs\" aria-label=\"Breadcrumb\"><Link to=\"/\">Home</Link> <span>/</span> <Link to=\"/resources\">Resources</Link> <span>/</span> <Link to={`/resources/${item.subsection}`}>{item.subsection_title}</Link> <span>/</span> <span>{item.title}</span></nav>\n\
                 \x20\x20\x20\x20\x20\x20<div className=\"article-layout\">\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20<article className=\"article-prose\">\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20<header><span className=\"resource-badge\">{item.subsection_title}</span><h1>{item.title}</h1><div className=\"article-meta\">By {item.author} · Published {item.published_at} · Updated {item.updated_at}</div></header>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20<div className=\"article-body\" dangerouslySetInnerHTML={{ __html: item.body_html }} />\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20\x20\x20<section className=\"resource-cta\"><h2>Explore {RESOURCES_SITE.brand_name}</h2><p>{RESOURCES_SITE.one_liner}</p><Link to=\"/\">Get started with {RESOURCES_SITE.brand_name}</Link></section>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20</article>\n\
                 \x20\x20\x20\x20\x20\x20\x20\x20{showToc && (<aside className=\"toc-sidebar\" aria-label=\"Table of Contents\"><h2>On this page</h2><ul>{item.toc.map((t: any) => <li key={t.id} className={`toc-l${t.level}`}><a href={`#${t.id}`}>{t.text}</a></li>)}</ul></aside>)}\n\
                 \x20\x20\x20\x20\x20\x20</div>\n\
                 \x20\x20\x20\x20\x20\x20{related.length > 0 && (<section className=\"related-resources\"><h2>Related Resources</h2><div className=\"resource-grid\">{related.map((r: any) => (<article key={r.slug} className=\"resource-card\"><span className=\"resource-badge\">{r.subsection_title}</span><h3 className=\"resource-card-title\"><Link to={`/resources/${r.subsection}/${r.slug}`}>{r.title}</Link></h3><p className=\"resource-card-excerpt\">{r.description}</p><time dateTime={r.published_at}>{r.published_at}</time></article>))}</div></section>)}\n\
                 \x20\x20\x20\x20</main>\n\
                 \x20\x20);\n\
                 }\n",
                FilePatchAction::Create,
            ),
        ],
        RemediationFramework::PlainHtml => {
            let mut out = vec![CodePrFile::new(
                "resources/resources.css",
                css,
                FilePatchAction::Create,
            )];
            for page in rendered_pages {
                let rel = page.route.trim_start_matches('/');
                out.push(CodePrFile::new(
                    format!("{rel}/index.html"),
                    page.html.clone(),
                    FilePatchAction::Create,
                ));
            }
            out
        }
    }
}

pub fn build_resource_center_bundle(
    input: &ResourceCenterInput,
) -> GtmResult<ResourceCenterBundle> {
    let base_url_parsed = validate_public_domain_url(&input.dna.domain)?;
    let base_url = base_url_parsed.as_str().trim_end_matches('/').to_string();

    if input.articles.is_empty() {
        return Err(GtmError::Validation(
            "build_resource_center_bundle requires at least one validated article".into(),
        ));
    }

    // Validate all articles upfront (never silently skip broken metadata or unsafe slugs)
    let mut seen_keys = HashSet::new();
    for a in &input.articles {
        if !is_safe_resource_slug(&a.slug) {
            return Err(GtmError::Validation(format!(
                "unsafe or invalid resource slug '{}'",
                a.slug
            )));
        }
        if a.title.trim().is_empty()
            || a.description.trim().is_empty()
            || a.published_at.trim().is_empty()
            || a.author.trim().is_empty()
        {
            return Err(GtmError::Validation(format!(
                "article '{}' missing required metadata (title/description/published_at/author)",
                a.slug
            )));
        }
        if !seen_keys.insert((a.subsection, a.slug.clone())) {
            return Err(GtmError::Validation(format!(
                "duplicate article route '/resources/{}/{}'",
                a.subsection.as_slug(),
                a.slug
            )));
        }
    }

    // Sort newest-first with optional priority editorial override
    let mut sorted_articles: Vec<&ResourceArticleInput> = input.articles.iter().collect();
    sorted_articles.sort_by(|a, b| {
        priority_rank(a.priority.as_deref())
            .cmp(&priority_rank(b.priority.as_deref()))
            .then_with(|| b.published_at.cmp(&a.published_at))
            .then_with(|| a.slug.cmp(&b.slug))
    });

    let mut rendered_pages = Vec::new();
    let mut routes_generated = Vec::new();

    // 1. Hub page /resources
    let (hub_html, hub_jsonld) = render_hub_html(&input.dna, &base_url, &sorted_articles);
    routes_generated.push("/resources".into());
    rendered_pages.push(RenderedResourcePage {
        route: "/resources".into(),
        page_kind: "hub".into(),
        subsection: None,
        title: format!("{} Resource Center", input.dna.brand_name),
        html: hub_html,
        jsonld_blocks: vec![hub_jsonld],
        related_slugs: Vec::new(),
        toc: Vec::new(),
    });

    // 2. All 4 section listing pages (/resources/{learn,guides,blog,comparisons})
    for sub in ResourceSubsection::ALL {
        let sub_articles: Vec<&ResourceArticleInput> = sorted_articles
            .iter()
            .copied()
            .filter(|a| a.subsection == sub)
            .collect();
        let (list_html, list_jsonld) =
            render_listing_html(&input.dna, &base_url, sub, &sub_articles);
        let route = format!("/resources/{}", sub.as_slug());
        routes_generated.push(route.clone());
        rendered_pages.push(RenderedResourcePage {
            route,
            page_kind: "listing".into(),
            subsection: Some(sub),
            title: sub.as_title().into(),
            html: list_html,
            jsonld_blocks: vec![list_jsonld],
            related_slugs: Vec::new(),
            toc: Vec::new(),
        });
    }

    // 3. Individual article pages (/resources/[subsection]/[slug])
    for article in &input.articles {
        let related = rank_related_articles(article, &input.articles);
        let page = render_article_html(&input.dna, &base_url, article, &related);
        routes_generated.push(page.route.clone());
        rendered_pages.push(page);
    }

    let css = build_resources_css(&input.dna);
    let mut files = generate_framework_resource_files(
        input.framework,
        &input.dna,
        &base_url,
        &rendered_pages,
        &input.articles,
        &css,
    );

    if input.framework != RemediationFramework::PlainHtml {
        // Also emit static rendered HTML snapshots under resources-snapshots/ only if plain HTML?
        // No, keep framework files clean! Let's ensure CSS file is always included.
        let _ = &mut files;
    }

    let today_iso = Utc::now().format("%Y-%m-%d").to_string();
    let slug_domain = input
        .dna
        .domain
        .chars()
        .map(|c| {
            if c.is_ascii_alphanumeric() {
                c.to_ascii_lowercase()
            } else {
                '-'
            }
        })
        .collect::<String>();

    let file_list: String = files
        .iter()
        .map(|f| format!("- `{}` ({} bytes)", f.path, f.bytes))
        .collect::<Vec<_>>()
        .join("\n");

    let pr_draft = CodePrDraft {
        domain: input.dna.domain.clone(),
        framework: input.framework,
        dispatch_mode: DispatchMode::CodePrDraft,
        risk_tier: ActionRiskTier::Tier2GatedExternal,
        base_branch: input.base_branch.clone().unwrap_or_else(|| "main".into()),
        head_branch: format!("marqit/resources-{slug_domain}-{today_iso}"),
        pr_title: format!(
            "feat(resources): {} resource center for {}",
            input.framework.as_label(),
            input.dna.domain
        ),
        pr_body: format!(
            "## Marqit Resource Center Pull Request ({})\n\n\
             Generates `/resources` hub, 4 section listings, and {} article routes.\n\n\
             ### Staged Files\n{}\n",
            input.framework.as_label(),
            input.articles.len(),
            file_list
        ),
        files,
        preview_markdown: format!(
            "### Resource Center CodePrDraft — {} ({})\n\nRoutes: {}\n\n{}",
            input.dna.domain,
            input.framework.as_label(),
            routes_generated.join(", "),
            file_list
        ),
        notes: vec![
            "No competing CSS framework injected; uses site visual tokens.".into(),
            "Zero debug panels or raw YAML frontmatter exposed.".into(),
            "Staged strictly as CodePrDraft (Tier2GatedExternal).".into(),
        ],
    };

    let checklist_passed = vec![
        "All content manifests validated with zero missing required fields".into(),
        "/resources hub and all 4 section listings (/learn, /guides, /blog, /comparisons) generated".into(),
        "Breadcrumbs, TOC on guides/learn, direct-answer blocks, responsive tables, and FAQ styling applied".into(),
        "Up to 3 related cards ranked by supports + shared keywords in same section".into(),
        "Head metadata, canonical, Open Graph, Article + BreadcrumbList + pass-through JSON-LD injected".into(),
        "Zero competing style systems, zero debug panels, zero raw frontmatter".into(),
    ];

    Ok(ResourceCenterBundle {
        domain: input.dna.domain.clone(),
        framework: input.framework,
        routes_generated,
        rendered_pages,
        pr_draft,
        checklist_passed,
    })
}
