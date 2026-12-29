use gtm_core::{GtmError, GtmResult};
use regex::Regex;
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, HashSet};
use std::fmt;
use std::sync::LazyLock;

static PAGE_ID_RE: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"^[a-z0-9]+(?:_[a-z0-9]+)*$").expect("valid regex"));
static DIGITS_RE: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"^\d+$").expect("valid regex"));

pub const KEYWORDS_HEADER: [&str; 10] = [
    "keyword",
    "volume",
    "kd",
    "intent",
    "priority",
    "cluster",
    "is_pillar",
    "ai_overview_present",
    "source",
    "notes",
];

pub const PROMPTS_HEADER: [&str; 10] = [
    "prompt",
    "tier",
    "citability",
    "competition",
    "priority",
    "query_type",
    "cluster",
    "target_engines",
    "brand_mention_mechanism",
    "notes",
];

pub const PLAN_HEADER: [&str; 11] = [
    "page_id",
    "priority",
    "page_type",
    "section",
    "subsection",
    "title",
    "url_slug",
    "target_keywords",
    "target_prompts",
    "required_sections",
    "why_it_matters",
];

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct CsvValidationError {
    pub line: Option<usize>,
    pub column: Option<String>,
    pub code: String,
    pub message: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CsvValidationReport<T> {
    pub valid: bool,
    pub rows: Vec<T>,
    pub errors: Vec<CsvValidationError>,
    pub warnings: Vec<String>,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum KeywordIntent {
    Informational,
    Commercial,
    Research,
    Transactional,
}

impl KeywordIntent {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Informational => "informational",
            Self::Commercial => "commercial",
            Self::Research => "research",
            Self::Transactional => "transactional",
        }
    }

    pub fn parse(s: &str) -> Option<Self> {
        match s {
            "informational" => Some(Self::Informational),
            "commercial" => Some(Self::Commercial),
            "research" => Some(Self::Research),
            "transactional" => Some(Self::Transactional),
            _ => None,
        }
    }
}

impl fmt::Display for KeywordIntent {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(self.as_str())
    }
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum KeywordPriority {
    EasyWin,
    Target,
    Content,
    Hard,
}

impl KeywordPriority {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::EasyWin => "easy_win",
            Self::Target => "target",
            Self::Content => "content",
            Self::Hard => "hard",
        }
    }

    pub fn parse(s: &str) -> Option<Self> {
        match s {
            "easy_win" => Some(Self::EasyWin),
            "target" => Some(Self::Target),
            "content" => Some(Self::Content),
            "hard" => Some(Self::Hard),
            _ => None,
        }
    }
}

impl fmt::Display for KeywordPriority {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(self.as_str())
    }
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum KeywordSource {
    Ahrefs,
    Semrush,
    Serpapi,
    Autocomplete,
    Paa,
    Reddit,
    Competitor,
    Manual,
}

impl KeywordSource {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Ahrefs => "ahrefs",
            Self::Semrush => "semrush",
            Self::Serpapi => "serpapi",
            Self::Autocomplete => "autocomplete",
            Self::Paa => "paa",
            Self::Reddit => "reddit",
            Self::Competitor => "competitor",
            Self::Manual => "manual",
        }
    }

    pub fn parse(s: &str) -> Option<Self> {
        match s {
            "ahrefs" => Some(Self::Ahrefs),
            "semrush" => Some(Self::Semrush),
            "serpapi" => Some(Self::Serpapi),
            "autocomplete" => Some(Self::Autocomplete),
            "paa" => Some(Self::Paa),
            "reddit" => Some(Self::Reddit),
            "competitor" => Some(Self::Competitor),
            "manual" => Some(Self::Manual),
            _ => None,
        }
    }
}

impl fmt::Display for KeywordSource {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(self.as_str())
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct KeywordRow {
    pub keyword: String,
    pub volume: Option<u64>,
    pub kd: Option<u8>,
    pub intent: KeywordIntent,
    pub priority: KeywordPriority,
    pub cluster: String,
    pub is_pillar: bool,
    pub ai_overview_present: Option<bool>,
    pub source: KeywordSource,
    pub notes: String,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq, PartialOrd, Ord)]
#[serde(rename_all = "snake_case")]
pub enum PromptTier {
    Buy,
    Solve,
    Learn,
}

impl PromptTier {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Buy => "buy",
            Self::Solve => "solve",
            Self::Learn => "learn",
        }
    }

    pub fn parse(s: &str) -> Option<Self> {
        match s {
            "buy" => Some(Self::Buy),
            "solve" => Some(Self::Solve),
            "learn" => Some(Self::Learn),
            _ => None,
        }
    }
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum Citability {
    High,
    Medium,
    Low,
}

impl Citability {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::High => "high",
            Self::Medium => "medium",
            Self::Low => "low",
        }
    }

    pub fn parse(s: &str) -> Option<Self> {
        match s {
            "high" => Some(Self::High),
            "medium" => Some(Self::Medium),
            "low" => Some(Self::Low),
            _ => None,
        }
    }
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum Competition {
    None,
    Low,
    Medium,
    Hard,
}

impl Competition {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::None => "none",
            Self::Low => "low",
            Self::Medium => "medium",
            Self::Hard => "hard",
        }
    }

    pub fn parse(s: &str) -> Option<Self> {
        match s {
            "none" => Some(Self::None),
            "low" => Some(Self::Low),
            "medium" => Some(Self::Medium),
            "hard" => Some(Self::Hard),
            _ => None,
        }
    }
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq, PartialOrd, Ord)]
#[serde(rename_all = "snake_case")]
pub enum PromptPriority {
    EasyWin,
    Target,
    Skip,
}

impl PromptPriority {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::EasyWin => "easy_win",
            Self::Target => "target",
            Self::Skip => "skip",
        }
    }

    pub fn parse(s: &str) -> Option<Self> {
        match s {
            "easy_win" => Some(Self::EasyWin),
            "target" => Some(Self::Target),
            "skip" => Some(Self::Skip),
            _ => None,
        }
    }
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq, Hash)]
#[serde(rename_all = "snake_case")]
pub enum QueryType {
    Definition,
    Recommendation,
    Comparison,
    Evaluation,
    HowTo,
    Cost,
    Landscape,
    UseCase,
}

impl QueryType {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Definition => "definition",
            Self::Recommendation => "recommendation",
            Self::Comparison => "comparison",
            Self::Evaluation => "evaluation",
            Self::HowTo => "how_to",
            Self::Cost => "cost",
            Self::Landscape => "landscape",
            Self::UseCase => "use_case",
        }
    }

    pub fn parse(s: &str) -> Option<Self> {
        match s {
            "definition" => Some(Self::Definition),
            "recommendation" => Some(Self::Recommendation),
            "comparison" => Some(Self::Comparison),
            "evaluation" => Some(Self::Evaluation),
            "how_to" => Some(Self::HowTo),
            "cost" => Some(Self::Cost),
            "landscape" => Some(Self::Landscape),
            "use_case" => Some(Self::UseCase),
            _ => None,
        }
    }
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum AiEngine {
    Chatgpt,
    Perplexity,
    Claude,
    Gemini,
    AiOverview,
}

impl AiEngine {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Chatgpt => "chatgpt",
            Self::Perplexity => "perplexity",
            Self::Claude => "claude",
            Self::Gemini => "gemini",
            Self::AiOverview => "ai_overview",
        }
    }

    pub fn parse(s: &str) -> Option<Self> {
        match s {
            "chatgpt" => Some(Self::Chatgpt),
            "perplexity" => Some(Self::Perplexity),
            "claude" => Some(Self::Claude),
            "gemini" => Some(Self::Gemini),
            "ai_overview" => Some(Self::AiOverview),
            _ => None,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct PromptRow {
    pub prompt: String,
    pub tier: PromptTier,
    pub citability: Citability,
    pub competition: Competition,
    pub priority: PromptPriority,
    pub query_type: QueryType,
    pub cluster: String,
    pub target_engines: Vec<AiEngine>,
    pub brand_mention_mechanism: String,
    pub notes: String,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum PlanPriority {
    P1,
    P2,
    P3,
}

impl PlanPriority {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::P1 => "p1",
            Self::P2 => "p2",
            Self::P3 => "p3",
        }
    }

    pub fn parse(s: &str) -> Option<Self> {
        match s {
            "p1" => Some(Self::P1),
            "p2" => Some(Self::P2),
            "p3" => Some(Self::P3),
            _ => None,
        }
    }
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum PlanPageType {
    Money,
    Comparison,
    UseCase,
    Trust,
    Definition,
}

impl PlanPageType {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Money => "money",
            Self::Comparison => "comparison",
            Self::UseCase => "use_case",
            Self::Trust => "trust",
            Self::Definition => "definition",
        }
    }

    pub fn parse(s: &str) -> Option<Self> {
        match s {
            "money" => Some(Self::Money),
            "comparison" => Some(Self::Comparison),
            "use_case" => Some(Self::UseCase),
            "trust" => Some(Self::Trust),
            "definition" => Some(Self::Definition),
            _ => None,
        }
    }
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum PlanSection {
    Product,
    UseCases,
    Resources,
}

impl PlanSection {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Product => "product",
            Self::UseCases => "use_cases",
            Self::Resources => "resources",
        }
    }

    pub fn parse(s: &str) -> Option<Self> {
        match s {
            "product" => Some(Self::Product),
            "use_cases" => Some(Self::UseCases),
            "resources" => Some(Self::Resources),
            _ => None,
        }
    }
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum PlanSubsection {
    Guides,
    Comparisons,
    Learn,
    Blog,
}

impl PlanSubsection {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Guides => "guides",
            Self::Comparisons => "comparisons",
            Self::Learn => "learn",
            Self::Blog => "blog",
        }
    }

    pub fn parse(s: &str) -> Option<Self> {
        match s {
            "guides" => Some(Self::Guides),
            "comparisons" => Some(Self::Comparisons),
            "learn" => Some(Self::Learn),
            "blog" => Some(Self::Blog),
            _ => None,
        }
    }
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum RequiredSection {
    DirectAnswer,
    ComparisonTable,
    WhoThisIsFor,
    HowItWorks,
    UseCases,
    Faqs,
    Proof,
    Objections,
}

impl RequiredSection {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::DirectAnswer => "direct_answer",
            Self::ComparisonTable => "comparison_table",
            Self::WhoThisIsFor => "who_this_is_for",
            Self::HowItWorks => "how_it_works",
            Self::UseCases => "use_cases",
            Self::Faqs => "faqs",
            Self::Proof => "proof",
            Self::Objections => "objections",
        }
    }

    pub fn parse(s: &str) -> Option<Self> {
        match s {
            "direct_answer" => Some(Self::DirectAnswer),
            "comparison_table" => Some(Self::ComparisonTable),
            "who_this_is_for" => Some(Self::WhoThisIsFor),
            "how_it_works" => Some(Self::HowItWorks),
            "use_cases" => Some(Self::UseCases),
            "faqs" => Some(Self::Faqs),
            "proof" => Some(Self::Proof),
            "objections" => Some(Self::Objections),
            _ => None,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct PlanRow {
    pub page_id: String,
    pub priority: PlanPriority,
    pub page_type: PlanPageType,
    pub section: PlanSection,
    pub subsection: Option<PlanSubsection>,
    pub title: String,
    pub url_slug: String,
    pub target_keywords: Vec<String>,
    pub target_prompts: Vec<String>,
    pub required_sections: Vec<RequiredSection>,
    pub why_it_matters: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ImportedKeywordRecord {
    pub keyword: String,
    pub volume: Option<u64>,
    pub kd: Option<u8>,
    pub cpc: Option<f64>,
    pub intent: Option<String>,
    pub ai_overview_present: Option<bool>,
    pub source: KeywordSource,
}

fn parse_delimited_records(
    text: &str,
    delimiter: char,
    allow_midfield_quotes: bool,
) -> Result<Vec<Vec<String>>, String> {
    let mut rows: Vec<Vec<String>> = Vec::new();
    let mut row: Vec<String> = Vec::new();
    let mut value = String::new();
    let mut in_quotes = false;
    let mut at_field_start = true;
    let mut chars = text.chars().peekable();

    while let Some(ch) = chars.next() {
        if in_quotes {
            if ch == '"' {
                if chars.peek() == Some(&'"') {
                    chars.next();
                    value.push('"');
                } else {
                    in_quotes = false;
                }
            } else {
                value.push(ch);
            }
        } else if ch == '"' {
            if at_field_start {
                in_quotes = true;
                at_field_start = false;
            } else if allow_midfield_quotes {
                value.push('"');
                at_field_start = false;
            } else {
                return Err("Unexpected quote in unquoted field".to_string());
            }
        } else if ch == delimiter {
            row.push(std::mem::take(&mut value));
            at_field_start = true;
        } else if ch == '\n' {
            row.push(std::mem::take(&mut value));
            rows.push(std::mem::take(&mut row));
            at_field_start = true;
        } else if ch == '\r' {
            continue;
        } else {
            value.push(ch);
            at_field_start = false;
        }
    }

    if in_quotes {
        return Err("Unterminated quoted field".to_string());
    }

    if !value.is_empty() || !row.is_empty() {
        row.push(value);
        rows.push(row);
    }

    Ok(rows)
}

/// Strict RFC-4180 CSV parser rejecting code fences, empty inputs, unterminated quotes,
/// and non-uniform row column counts.
pub fn parse_rfc4180_csv(raw: &str) -> GtmResult<(Vec<String>, Vec<Vec<String>>)> {
    let trimmed = raw.trim_end();
    if trimmed.trim_start().starts_with("```") {
        return Err(GtmError::Validation(
            "output must not be wrapped in a code fence".into(),
        ));
    }
    let mut records = parse_delimited_records(trimmed, ',', false)
        .map_err(|msg| GtmError::Validation(format!("CSV parse error: {msg}")))?;
    if records.is_empty() {
        return Err(GtmError::Validation("CSV is empty".into()));
    }
    let header = records.remove(0);
    if header.is_empty() || header.iter().all(|h| h.trim().is_empty()) {
        return Err(GtmError::Validation("CSV header is empty".into()));
    }
    for (idx, row) in records.iter().enumerate() {
        if row.len() != header.len() {
            return Err(GtmError::Validation(format!(
                "line {}: expected {} fields, found {}",
                idx + 2,
                header.len(),
                row.len()
            )));
        }
    }
    Ok((header, records))
}

fn parse_with_expected_header(
    raw: &str,
    expected_header: &[&str],
    errors: &mut Vec<CsvValidationError>,
) -> Option<Vec<Vec<String>>> {
    let trimmed = raw.trim_end();
    if trimmed.starts_with("```") || trimmed.trim_start().starts_with("```") {
        errors.push(CsvValidationError {
            line: Some(1),
            column: None,
            code: "code_fence".into(),
            message: "output must not be wrapped in a code fence".into(),
        });
        return None;
    }
    let mut records = match parse_delimited_records(trimmed, ',', false) {
        Ok(r) => r,
        Err(msg) => {
            errors.push(CsvValidationError {
                line: None,
                column: None,
                code: "csv_parse_error".into(),
                message: format!("CSV parse error: {msg}"),
            });
            return None;
        }
    };
    if records.is_empty() {
        errors.push(CsvValidationError {
            line: Some(1),
            column: None,
            code: "empty_csv".into(),
            message: "CSV is empty".into(),
        });
        return None;
    }
    let header = records.remove(0);
    let header_matches = header.len() == expected_header.len()
        && header
            .iter()
            .zip(expected_header.iter())
            .all(|(a, b)| a == b);
    if !header_matches {
        errors.push(CsvValidationError {
            line: Some(1),
            column: None,
            code: "header_mismatch".into(),
            message: format!("header mismatch: expected \"{}\"", expected_header.join(",")),
        });
        return None;
    }
    Some(records)
}

fn word_count(s: &str) -> usize {
    s.split_whitespace().filter(|w| !w.is_empty()).count()
}

fn split_pipe(s: &str) -> Vec<String> {
    s.split('|')
        .map(str::trim)
        .filter(|v| !v.is_empty())
        .map(ToString::to_string)
        .collect()
}

pub fn normalize_prompt_ref(raw: &str) -> String {
    raw.trim().to_lowercase().replace('?', "")
}

fn err_at(line: usize, col: Option<&str>, code: &str, message: impl Into<String>) -> CsvValidationError {
    CsvValidationError {
        line: Some(line),
        column: col.map(ToString::to_string),
        code: code.to_string(),
        message: message.into(),
    }
}

pub fn validate_keywords_csv(raw: &str) -> CsvValidationReport<KeywordRow> {
    let mut errors = Vec::new();
    let Some(data_rows) = parse_with_expected_header(raw, &KEYWORDS_HEADER, &mut errors) else {
        return CsvValidationReport {
            valid: false,
            rows: Vec::new(),
            errors,
            warnings: Vec::new(),
        };
    };

    let mut parsed_rows = Vec::new();
    let mut seen_keywords = HashSet::new();
    let mut pillar_by_cluster: BTreeMap<String, bool> = BTreeMap::new();

    for (idx, row) in data_rows.iter().enumerate() {
        let line = idx + 2;
        if row.len() != 10 {
            errors.push(err_at(
                line,
                None,
                "field_count",
                format!("line {line}: expected 10 fields, found {}", row.len()),
            ));
            continue;
        }

        let keyword = &row[0];
        let volume_s = &row[1];
        let kd_s = &row[2];
        let intent_s = &row[3];
        let priority_s = &row[4];
        let cluster = &row[5];
        let is_pillar_s = &row[6];
        let aio_s = &row[7];
        let source_s = &row[8];
        let notes = &row[9];

        let row_err_start = errors.len();

        if keyword != keyword.trim() || keyword != &keyword.to_lowercase() {
            errors.push(err_at(
                line,
                Some("keyword"),
                "keyword_format",
                format!("line {line}: keyword must be lowercase with no surrounding whitespace"),
            ));
        }

        let wc = word_count(keyword);
        if !(1..=3).contains(&wc) {
            errors.push(err_at(
                line,
                Some("keyword"),
                "keyword_word_count",
                format!("line {line}: keyword must be 1-3 words"),
            ));
        }

        let kw_key = keyword.to_lowercase();
        if !seen_keywords.insert(kw_key) {
            errors.push(err_at(
                line,
                Some("keyword"),
                "duplicate_keyword",
                format!("line {line}: duplicate keyword \"{keyword}\""),
            ));
        }

        let volume = if volume_s.is_empty() {
            None
        } else if !DIGITS_RE.is_match(volume_s) {
            errors.push(err_at(
                line,
                Some("volume"),
                "invalid_volume",
                format!("line {line}: volume must be an integer"),
            ));
            None
        } else {
            let v = volume_s.parse::<u64>().unwrap_or(0);
            if v == 0 {
                errors.push(err_at(
                    line,
                    Some("volume"),
                    "zero_volume",
                    format!("line {line}: keywords with volume=0 must be removed"),
                ));
            }
            Some(v)
        };

        let kd = if kd_s.is_empty() {
            None
        } else if !DIGITS_RE.is_match(kd_s) {
            errors.push(err_at(
                line,
                Some("kd"),
                "invalid_kd",
                format!("line {line}: kd must be an integer"),
            ));
            None
        } else {
            match kd_s.parse::<u16>() {
                Ok(v) if v <= 100 => Some(v as u8),
                _ => {
                    errors.push(err_at(
                        line,
                        Some("kd"),
                        "kd_range",
                        format!("line {line}: kd must be between 0 and 100"),
                    ));
                    None
                }
            }
        };

        let intent = KeywordIntent::parse(intent_s);
        if intent.is_none() {
            errors.push(err_at(
                line,
                Some("intent"),
                "invalid_enum",
                format!(
                    "line {line}: intent must be one of informational, commercial, research, transactional"
                ),
            ));
        }

        let priority = KeywordPriority::parse(priority_s);
        if priority.is_none() {
            errors.push(err_at(
                line,
                Some("priority"),
                "invalid_enum",
                format!(
                    "line {line}: priority must be one of easy_win, target, content, hard"
                ),
            ));
        }

        if cluster.trim().is_empty() {
            errors.push(err_at(
                line,
                Some("cluster"),
                "empty_cluster",
                format!("line {line}: cluster must be non-empty"),
            ));
        }

        let is_pillar = match is_pillar_s.as_str() {
            "true" => Some(true),
            "false" => Some(false),
            _ => {
                errors.push(err_at(
                    line,
                    Some("is_pillar"),
                    "invalid_enum",
                    format!("line {line}: is_pillar must be one of true, false"),
                ));
                None
            }
        };

        let ai_overview_present = match aio_s.as_str() {
            "" => Some(None),
            "true" => Some(Some(true)),
            "false" => Some(Some(false)),
            _ => {
                errors.push(err_at(
                    line,
                    Some("ai_overview_present"),
                    "invalid_enum",
                    format!("line {line}: ai_overview_present must be one of , true, false"),
                ));
                None
            }
        };

        let source = KeywordSource::parse(source_s);
        if source.is_none() {
            errors.push(err_at(
                line,
                Some("source"),
                "invalid_enum",
                format!(
                    "line {line}: source must be one of ahrefs, semrush, serpapi, autocomplete, paa, reddit, competitor, manual"
                ),
            ));
        }

        if !cluster.trim().is_empty() {
            let entry = pillar_by_cluster.entry(cluster.clone()).or_insert(false);
            if is_pillar == Some(true) {
                *entry = true;
            }
        }

        if errors.len() == row_err_start
            && let (Some(intent), Some(priority), Some(is_pillar), Some(aio), Some(source)) =
                (intent, priority, is_pillar, ai_overview_present, source)
        {
            parsed_rows.push(KeywordRow {
                keyword: keyword.clone(),
                volume,
                kd,
                intent,
                priority,
                cluster: cluster.clone(),
                is_pillar,
                ai_overview_present: aio,
                source,
                notes: notes.clone(),
            });
        }
    }

    if data_rows.len() < 10 {
        errors.push(CsvValidationError {
            line: None,
            column: None,
            code: "min_rows".into(),
            message: "expected at least 10 data rows".into(),
        });
    }

    for (cluster, has_pillar) in pillar_by_cluster {
        if !has_pillar {
            errors.push(CsvValidationError {
                line: None,
                column: Some("is_pillar".into()),
                code: "missing_cluster_pillar".into(),
                message: format!("cluster \"{cluster}\" is missing an is_pillar=true row"),
            });
        }
    }

    let valid = errors.is_empty();
    CsvValidationReport {
        valid,
        rows: if valid { parsed_rows } else { Vec::new() },
        errors,
        warnings: Vec::new(),
    }
}

pub fn validate_prompts_csv(raw: &str) -> CsvValidationReport<PromptRow> {
    let mut errors = Vec::new();
    let Some(data_rows) = parse_with_expected_header(raw, &PROMPTS_HEADER, &mut errors) else {
        return CsvValidationReport {
            valid: false,
            rows: Vec::new(),
            errors,
            warnings: Vec::new(),
        };
    };

    let mut parsed_rows = Vec::new();
    let mut seen_prompts = HashSet::new();

    for (idx, row) in data_rows.iter().enumerate() {
        let line = idx + 2;
        if row.len() != 10 {
            errors.push(err_at(
                line,
                None,
                "field_count",
                format!("line {line}: expected 10 fields, found {}", row.len()),
            ));
            continue;
        }

        let prompt = &row[0];
        let tier_s = &row[1];
        let citability_s = &row[2];
        let competition_s = &row[3];
        let priority_s = &row[4];
        let query_type_s = &row[5];
        let cluster = &row[6];
        let target_engines_s = &row[7];
        let mechanism = &row[8];
        let notes = &row[9];

        let row_err_start = errors.len();

        if word_count(prompt) < 5 {
            errors.push(err_at(
                line,
                Some("prompt"),
                "prompt_too_short",
                format!("line {line}: prompt must contain at least 5 words"),
            ));
        }

        let prompt_key = prompt.trim().to_lowercase();
        if !seen_prompts.insert(prompt_key) {
            errors.push(err_at(
                line,
                Some("prompt"),
                "duplicate_prompt",
                format!("line {line}: duplicate prompt \"{prompt}\""),
            ));
        }

        let tier = PromptTier::parse(tier_s);
        if tier.is_none() {
            errors.push(err_at(
                line,
                Some("tier"),
                "invalid_enum",
                format!("line {line}: tier must be one of buy, solve, learn"),
            ));
        }

        let citability = Citability::parse(citability_s);
        if citability.is_none() {
            errors.push(err_at(
                line,
                Some("citability"),
                "invalid_enum",
                format!("line {line}: citability must be one of high, medium, low"),
            ));
        }

        let competition = Competition::parse(competition_s);
        if competition.is_none() {
            errors.push(err_at(
                line,
                Some("competition"),
                "invalid_enum",
                format!("line {line}: competition must be one of none, low, medium, hard"),
            ));
        }

        let priority = PromptPriority::parse(priority_s);
        if priority.is_none() {
            errors.push(err_at(
                line,
                Some("priority"),
                "invalid_enum",
                format!("line {line}: priority must be one of easy_win, target, skip"),
            ));
        }

        let query_type = QueryType::parse(query_type_s);
        if query_type.is_none() {
            errors.push(err_at(
                line,
                Some("query_type"),
                "invalid_enum",
                format!(
                    "line {line}: query_type must be one of definition, recommendation, comparison, evaluation, how_to, cost, landscape, use_case"
                ),
            ));
        }

        if cluster.trim().is_empty() {
            errors.push(err_at(
                line,
                Some("cluster"),
                "empty_cluster",
                format!("line {line}: cluster must be non-empty"),
            ));
        }

        let engine_tokens = split_pipe(target_engines_s);
        let mut parsed_engines = Vec::new();
        if engine_tokens.is_empty() {
            errors.push(err_at(
                line,
                Some("target_engines"),
                "empty_pipe_set",
                format!("line {line}: target_engines must contain at least one value"),
            ));
        } else {
            for tok in engine_tokens {
                if let Some(eng) = AiEngine::parse(&tok) {
                    if !parsed_engines.contains(&eng) {
                        parsed_engines.push(eng);
                    }
                } else {
                    errors.push(err_at(
                        line,
                        Some("target_engines"),
                        "invalid_pipe_item",
                        format!("line {line}: target_engines contains invalid value \"{tok}\""),
                    ));
                }
            }
        }

        let mech_trimmed = mechanism.trim();
        let mech_lower = mech_trimmed.to_ascii_lowercase();
        if mech_trimmed.is_empty() {
            errors.push(err_at(
                line,
                Some("brand_mention_mechanism"),
                "empty_mechanism",
                format!("line {line}: brand_mention_mechanism must be non-empty"),
            ));
        } else if matches!(mech_lower.as_str(), "builds awareness" | "awareness" | "n/a" | "none") {
            errors.push(err_at(
                line,
                Some("brand_mention_mechanism"),
                "vague_mechanism",
                format!("line {line}: brand_mention_mechanism is too vague"),
            ));
        }

        if errors.len() == row_err_start
            && let (Some(tier), Some(citability), Some(competition), Some(priority), Some(query_type)) =
                (tier, citability, competition, priority, query_type)
        {
            parsed_rows.push(PromptRow {
                prompt: prompt.clone(),
                tier,
                citability,
                competition,
                priority,
                query_type,
                cluster: cluster.clone(),
                target_engines: parsed_engines,
                brand_mention_mechanism: mechanism.clone(),
                notes: notes.clone(),
            });
        }
    }

    if data_rows.len() < 20 {
        errors.push(CsvValidationError {
            line: None,
            column: None,
            code: "min_rows".into(),
            message: "expected at least 20 data rows".into(),
        });
    }

    let valid = errors.is_empty();
    CsvValidationReport {
        valid,
        rows: if valid { parsed_rows } else { Vec::new() },
        errors,
        warnings: Vec::new(),
    }
}

pub fn validate_plan_csv(
    raw: &str,
    keywords: Option<&[KeywordRow]>,
    prompts: Option<&[PromptRow]>,
) -> CsvValidationReport<PlanRow> {
    let mut errors = Vec::new();
    let mut warnings = Vec::new();

    let Some(data_rows) = parse_with_expected_header(raw, &PLAN_HEADER, &mut errors) else {
        return CsvValidationReport {
            valid: false,
            rows: Vec::new(),
            errors,
            warnings,
        };
    };

    let keyword_set: Option<HashSet<String>> = keywords.map(|rows| {
        rows.iter()
            .map(|r| r.keyword.to_lowercase())
            .collect()
    });
    if keyword_set.is_none() {
        warnings.push("keywords.csv not provided; skipped keyword cross-reference validation".into());
    }

    let prompt_set: Option<HashSet<String>> = prompts.map(|rows| {
        rows.iter()
            .map(|r| normalize_prompt_ref(&r.prompt))
            .collect()
    });
    if prompt_set.is_none() {
        warnings.push("prompts.csv not provided; skipped prompt cross-reference validation".into());
    }

    let mut parsed_rows = Vec::new();
    let mut seen_page_ids = HashSet::new();
    let mut seen_slugs = HashSet::new();
    let mut p1_count = 0usize;

    for (idx, row) in data_rows.iter().enumerate() {
        let line = idx + 2;
        if row.len() != 11 {
            errors.push(err_at(
                line,
                None,
                "field_count",
                format!("line {line}: expected 11 fields, found {}", row.len()),
            ));
            continue;
        }

        let page_id = &row[0];
        let priority_s = &row[1];
        let page_type_s = &row[2];
        let section_s = &row[3];
        let subsection_s = &row[4];
        let title = &row[5];
        let url_slug = &row[6];
        let target_keywords_s = &row[7];
        let target_prompts_s = &row[8];
        let required_sections_s = &row[9];
        let why_it_matters = &row[10];

        let row_err_start = errors.len();

        if !PAGE_ID_RE.is_match(page_id) {
            errors.push(err_at(
                line,
                Some("page_id"),
                "invalid_page_id",
                format!("line {line}: page_id must be snake_case"),
            ));
        } else if !seen_page_ids.insert(page_id.clone()) {
            errors.push(err_at(
                line,
                Some("page_id"),
                "duplicate_page_id",
                format!("line {line}: duplicate page_id \"{page_id}\""),
            ));
        }

        let priority = PlanPriority::parse(priority_s);
        if priority.is_none() {
            errors.push(err_at(
                line,
                Some("priority"),
                "invalid_enum",
                format!("line {line}: priority must be one of p1, p2, p3"),
            ));
        } else if priority == Some(PlanPriority::P1) {
            p1_count += 1;
        }

        let page_type = PlanPageType::parse(page_type_s);
        if page_type.is_none() {
            errors.push(err_at(
                line,
                Some("page_type"),
                "invalid_enum",
                format!(
                    "line {line}: page_type must be one of money, comparison, use_case, trust, definition"
                ),
            ));
        }

        let section = PlanSection::parse(section_s);
        if section.is_none() {
            errors.push(err_at(
                line,
                Some("section"),
                "invalid_enum",
                format!("line {line}: section must be one of product, use_cases, resources"),
            ));
        }

        let subsection = if section == Some(PlanSection::Resources) {
            let parsed = PlanSubsection::parse(subsection_s);
            if parsed.is_none() {
                errors.push(err_at(
                    line,
                    Some("subsection"),
                    "invalid_enum",
                    format!("line {line}: subsection must be one of guides, comparisons, learn, blog"),
                ));
            }
            parsed
        } else {
            if !subsection_s.is_empty() {
                errors.push(err_at(
                    line,
                    Some("subsection"),
                    "forbidden_subsection",
                    format!("line {line}: subsection must be empty unless section=resources"),
                ));
            }
            None
        };

        if title.trim().is_empty() {
            errors.push(err_at(
                line,
                Some("title"),
                "empty_title",
                format!("line {line}: title must be non-empty"),
            ));
        }

        if !url_slug.starts_with('/') {
            errors.push(err_at(
                line,
                Some("url_slug"),
                "invalid_slug",
                format!("line {line}: url_slug must start with /"),
            ));
        } else if !seen_slugs.insert(url_slug.clone()) {
            errors.push(err_at(
                line,
                Some("url_slug"),
                "duplicate_slug",
                format!("line {line}: duplicate url_slug \"{url_slug}\""),
            ));
        }

        let req_tokens = split_pipe(required_sections_s);
        let mut parsed_req_sections = Vec::new();
        if req_tokens.is_empty() {
            errors.push(err_at(
                line,
                Some("required_sections"),
                "empty_pipe_set",
                format!("line {line}: required_sections must contain at least one value"),
            ));
        } else {
            for tok in req_tokens {
                if let Some(sec) = RequiredSection::parse(&tok) {
                    if !parsed_req_sections.contains(&sec) {
                        parsed_req_sections.push(sec);
                    }
                } else {
                    errors.push(err_at(
                        line,
                        Some("required_sections"),
                        "invalid_pipe_item",
                        format!("line {line}: required_sections contains invalid value \"{tok}\""),
                    ));
                }
            }
        }

        if why_it_matters.trim().len() < 15 {
            errors.push(err_at(
                line,
                Some("why_it_matters"),
                "why_too_short",
                format!("line {line}: why_it_matters must be at least 15 characters"),
            ));
        }

        let target_keywords = split_pipe(target_keywords_s);
        if target_keywords.is_empty() {
            errors.push(err_at(
                line,
                Some("target_keywords"),
                "empty_target_keywords",
                format!("line {line}: target_keywords must contain at least one keyword"),
            ));
        } else if let Some(ref kw_set) = keyword_set {
            for kw in &target_keywords {
                if !kw_set.contains(&kw.to_lowercase()) {
                    errors.push(err_at(
                        line,
                        Some("target_keywords"),
                        "missing_keyword_ref",
                        format!("line {line}: target keyword \"{kw}\" not found in keywords.csv"),
                    ));
                }
            }
        }

        let target_prompts = split_pipe(target_prompts_s);
        if target_prompts.is_empty() {
            errors.push(err_at(
                line,
                Some("target_prompts"),
                "empty_target_prompts",
                format!("line {line}: target_prompts must contain at least one prompt"),
            ));
        } else if let Some(ref pr_set) = prompt_set {
            for pr in &target_prompts {
                if !pr_set.contains(&normalize_prompt_ref(pr)) {
                    errors.push(err_at(
                        line,
                        Some("target_prompts"),
                        "missing_prompt_ref",
                        format!("line {line}: target prompt \"{pr}\" not found in prompts.csv"),
                    ));
                }
            }
        }

        if errors.len() == row_err_start
            && let (Some(priority), Some(page_type), Some(section)) = (priority, page_type, section)
        {
            parsed_rows.push(PlanRow {
                page_id: page_id.clone(),
                priority,
                page_type,
                section,
                subsection,
                title: title.clone(),
                url_slug: url_slug.clone(),
                target_keywords,
                target_prompts,
                required_sections: parsed_req_sections,
                why_it_matters: why_it_matters.clone(),
            });
        }
    }

    if data_rows.len() < 5 {
        errors.push(CsvValidationError {
            line: None,
            column: None,
            code: "min_rows".into(),
            message: "expected at least 5 data rows".into(),
        });
    }

    if p1_count == 0 {
        errors.push(CsvValidationError {
            line: None,
            column: Some("priority".into()),
            code: "missing_p1".into(),
            message: "expected at least one row with priority=p1".into(),
        });
    }

    let valid = errors.is_empty();
    CsvValidationReport {
        valid,
        rows: if valid { parsed_rows } else { Vec::new() },
        errors,
        warnings,
    }
}

pub fn validate_plan_csv_with_raw_refs(
    raw: &str,
    keywords_csv: Option<&str>,
    prompts_csv: Option<&str>,
) -> CsvValidationReport<PlanRow> {
    let mut ref_errors = Vec::new();

    let kw_rows = match keywords_csv.filter(|s| !s.trim().is_empty()) {
        None => None,
        Some(s) => match parse_rfc4180_csv(s) {
            Ok((_, rows)) => Some(
                rows.into_iter()
                    .filter_map(|r| {
                        r.first().map(|k| KeywordRow {
                            keyword: k.clone(),
                            volume: None,
                            kd: None,
                            intent: KeywordIntent::Informational,
                            priority: KeywordPriority::Target,
                            cluster: String::new(),
                            is_pillar: false,
                            ai_overview_present: None,
                            source: KeywordSource::Manual,
                            notes: String::new(),
                        })
                    })
                    .collect::<Vec<_>>(),
            ),
            Err(e) => {
                ref_errors.push(CsvValidationError {
                    line: None,
                    column: Some("target_keywords".into()),
                    code: "invalid_keywords_ref".into(),
                    message: format!("keywords.csv reference could not be parsed: {e}"),
                });
                Some(Vec::new())
            }
        },
    };

    let pr_rows = match prompts_csv.filter(|s| !s.trim().is_empty()) {
        None => None,
        Some(s) => match parse_rfc4180_csv(s) {
            Ok((_, rows)) => Some(
                rows.into_iter()
                    .filter_map(|r| {
                        r.first().map(|p| PromptRow {
                            prompt: p.clone(),
                            tier: PromptTier::Solve,
                            citability: Citability::Medium,
                            competition: Competition::Low,
                            priority: PromptPriority::Target,
                            query_type: QueryType::Definition,
                            cluster: String::new(),
                            target_engines: vec![AiEngine::Chatgpt],
                            brand_mention_mechanism: "referenced".into(),
                            notes: String::new(),
                        })
                    })
                    .collect::<Vec<_>>(),
            ),
            Err(e) => {
                ref_errors.push(CsvValidationError {
                    line: None,
                    column: Some("target_prompts".into()),
                    code: "invalid_prompts_ref".into(),
                    message: format!("prompts.csv reference could not be parsed: {e}"),
                });
                Some(Vec::new())
            }
        },
    };

    let mut report = validate_plan_csv(raw, kw_rows.as_deref(), pr_rows.as_deref());
    if !ref_errors.is_empty() {
        ref_errors.extend(report.errors);
        report.errors = ref_errors;
        report.valid = false;
        report.rows.clear();
    }
    report
}

fn escape_csv_field(field: &str) -> String {
    if field.contains(',') || field.contains('"') || field.contains('\n') || field.contains('\r') {
        let escaped = field.replace('"', "\"\"");
        format!("\"{escaped}\"")
    } else {
        field.to_string()
    }
}

pub fn render_keywords_csv(rows: &[KeywordRow]) -> String {
    let mut lines = Vec::with_capacity(rows.len() + 1);
    lines.push(KEYWORDS_HEADER.join(","));
    for r in rows {
        let fields = [
            escape_csv_field(&r.keyword),
            r.volume.map(|v| v.to_string()).unwrap_or_default(),
            r.kd.map(|v| v.to_string()).unwrap_or_default(),
            r.intent.as_str().to_string(),
            r.priority.as_str().to_string(),
            escape_csv_field(&r.cluster),
            if r.is_pillar { "true" } else { "false" }.to_string(),
            match r.ai_overview_present {
                Some(true) => "true",
                Some(false) => "false",
                None => "",
            }
            .to_string(),
            r.source.as_str().to_string(),
            escape_csv_field(&r.notes),
        ];
        lines.push(fields.join(","));
    }
    lines.join("\n")
}

pub fn render_prompts_csv(rows: &[PromptRow]) -> String {
    let mut lines = Vec::with_capacity(rows.len() + 1);
    lines.push(PROMPTS_HEADER.join(","));
    for r in rows {
        let engines = r
            .target_engines
            .iter()
            .map(|e| e.as_str())
            .collect::<Vec<_>>()
            .join("|");
        let fields = [
            escape_csv_field(&r.prompt),
            r.tier.as_str().to_string(),
            r.citability.as_str().to_string(),
            r.competition.as_str().to_string(),
            r.priority.as_str().to_string(),
            r.query_type.as_str().to_string(),
            escape_csv_field(&r.cluster),
            escape_csv_field(&engines),
            escape_csv_field(&r.brand_mention_mechanism),
            escape_csv_field(&r.notes),
        ];
        lines.push(fields.join(","));
    }
    lines.join("\n")
}

pub fn render_plan_csv(rows: &[PlanRow]) -> String {
    let mut lines = Vec::with_capacity(rows.len() + 1);
    lines.push(PLAN_HEADER.join(","));
    for r in rows {
        let req_sections = r
            .required_sections
            .iter()
            .map(|s| s.as_str())
            .collect::<Vec<_>>()
            .join("|");
        let fields = [
            escape_csv_field(&r.page_id),
            r.priority.as_str().to_string(),
            r.page_type.as_str().to_string(),
            r.section.as_str().to_string(),
            r.subsection.map(|s| s.as_str()).unwrap_or("").to_string(),
            escape_csv_field(&r.title),
            escape_csv_field(&r.url_slug),
            escape_csv_field(&r.target_keywords.join("|")),
            escape_csv_field(&r.target_prompts.join("|")),
            escape_csv_field(&req_sections),
            escape_csv_field(&r.why_it_matters),
        ];
        lines.push(fields.join(","));
    }
    lines.join("\n")
}

fn decode_ahrefs_or_semrush_bytes(bytes: &[u8]) -> GtmResult<String> {
    if bytes.is_empty() {
        return Err(GtmError::Validation("input CSV bytes are empty".into()));
    }
    if bytes.starts_with(&[0xFF, 0xFE]) {
        let payload = &bytes[2..];
        let units: Vec<u16> = payload
            .chunks_exact(2)
            .map(|c| u16::from_le_bytes([c[0], c[1]]))
            .collect();
        return String::from_utf16(&units)
            .map_err(|e| GtmError::Validation(format!("invalid UTF-16LE CSV: {e}")));
    }
    if bytes.starts_with(&[0xFE, 0xFF]) {
        let payload = &bytes[2..];
        let units: Vec<u16> = payload
            .chunks_exact(2)
            .map(|c| u16::from_be_bytes([c[0], c[1]]))
            .collect();
        return String::from_utf16(&units)
            .map_err(|e| GtmError::Validation(format!("invalid UTF-16BE CSV: {e}")));
    }
    if bytes.len() >= 4 && bytes.len().is_multiple_of(2) && bytes[1] == 0 && bytes[3] == 0 {
        let units: Vec<u16> = bytes
            .chunks_exact(2)
            .map(|c| u16::from_le_bytes([c[0], c[1]]))
            .collect();
        if let Ok(decoded) = String::from_utf16(&units) {
            return Ok(decoded);
        }
    }
    let slice = bytes.strip_prefix(&[0xEF, 0xBB, 0xBF]).unwrap_or(bytes);
    Ok(String::from_utf8_lossy(slice).into_owned())
}

pub fn parse_ahrefs_or_semrush_csv(bytes: &[u8]) -> GtmResult<Vec<ImportedKeywordRecord>> {
    let text = decode_ahrefs_or_semrush_bytes(bytes)?;
    let trimmed = text.trim();
    if trimmed.is_empty() {
        return Err(GtmError::Validation("imported keyword file is empty".into()));
    }
    let first_line = trimmed.lines().next().unwrap_or("");
    let tab_count = first_line.matches('\t').count();
    let comma_count = first_line.matches(',').count();
    let delimiter = if tab_count > 0 && tab_count >= comma_count {
        '\t'
    } else {
        ','
    };

    let mut records = parse_delimited_records(trimmed, delimiter, true)
        .map_err(|e| GtmError::Validation(format!("CSV parse error: {e}")))?;
    if records.is_empty() {
        return Err(GtmError::Validation("imported keyword file has no header".into()));
    }

    let raw_header = records.remove(0);
    let headers: Vec<String> = raw_header
        .into_iter()
        .map(|h| h.trim().trim_start_matches('\u{feff}').to_ascii_lowercase())
        .collect();

    let find_col = |aliases: &[&str]| -> Option<usize> {
        headers
            .iter()
            .position(|h| aliases.iter().any(|a| h == a))
    };

    let kw_col = find_col(&["keyword", "keywords", "query"]).ok_or_else(|| {
        GtmError::Validation("missing Keyword column in Ahrefs/Semrush export".into())
    })?;
    let vol_col = find_col(&["volume", "search volume"]);
    let kd_col = find_col(&[
        "difficulty",
        "kd",
        "keyword difficulty",
        "keyword difficulty (kd %)",
    ]);
    let cpc_col = find_col(&["cpc", "cpc (usd)"]);
    let intent_col = find_col(&["intent"]);
    let serp_col = find_col(&["serp features"]);

    let source = if intent_col.is_some()
        || serp_col.is_some()
        || headers.iter().any(|h| h == "search volume")
    {
        KeywordSource::Semrush
    } else {
        KeywordSource::Ahrefs
    };

    let mut out = Vec::new();
    let mut seen = HashSet::new();

    for row in records {
        if row.len() <= kw_col {
            continue;
        }
        let kw = row[kw_col].split_whitespace().collect::<Vec<_>>().join(" ").to_lowercase();
        if kw.is_empty() {
            continue;
        }

        let volume = vol_col
            .and_then(|i| row.get(i))
            .and_then(|s| {
                let cleaned = s.trim().replace(',', "");
                if cleaned.is_empty() || cleaned == "-" {
                    None
                } else {
                    cleaned.parse::<f64>().ok().map(|v| v.round() as u64)
                }
            });

        // Mandatory zero-volume pruning
        if volume == Some(0) {
            continue;
        }

        if !seen.insert(kw.clone()) {
            continue;
        }

        let kd = kd_col
            .and_then(|i| row.get(i))
            .and_then(|s| {
                let cleaned = s.trim().trim_end_matches('%');
                if cleaned.is_empty() || cleaned == "-" {
                    None
                } else {
                    cleaned
                        .parse::<f64>()
                        .ok()
                        .map(|v| v.round().clamp(0.0, 100.0) as u8)
                }
            });

        let cpc = cpc_col
            .and_then(|i| row.get(i))
            .and_then(|s| {
                let cleaned = s.trim().trim_start_matches('$');
                if cleaned.is_empty() || cleaned == "-" {
                    None
                } else {
                    cleaned.parse::<f64>().ok()
                }
            });

        let intent = intent_col
            .and_then(|i| row.get(i))
            .map(|s| s.trim().to_ascii_lowercase())
            .filter(|s| !s.is_empty());

        let ai_overview_present = serp_col
            .and_then(|i| row.get(i))
            .map(|s| s.to_ascii_lowercase().contains("ai overview"));

        out.push(ImportedKeywordRecord {
            keyword: kw,
            volume,
            kd,
            cpc,
            intent,
            ai_overview_present,
            source,
        });
    }

    Ok(out)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn sample_keywords_csv() -> String {
        [
            "keyword,volume,kd,intent,priority,cluster,is_pillar,ai_overview_present,source,notes",
            "geo platform,5400,48,commercial,target,geo_platforms,true,true,ahrefs,primary category term",
            "ai visibility tool,1900,32,commercial,target,geo_platforms,false,true,serpapi,core buyer phrase",
            "llm brand tracker,720,14,commercial,easy_win,geo_platforms,false,false,autocomplete,quick win",
            "ai search optimization,2400,41,informational,target,ai_visibility,true,true,ahrefs,pillar educational query",
            "chatgpt citation guide,880,12,informational,easy_win,ai_visibility,false,true,paa,how-to angle",
            "perplexity ranking factors,610,15,research,easy_win,ai_visibility,false,true,reddit,community demand",
            "seo content audit,3100,44,commercial,target,content_ops,true,false,semrush,pillar audit query",
            "content fact check,210,9,informational,easy_win,content_ops,false,false,manual,workflow fit",
            "llms txt specification,1600,18,informational,target,technical_aeo,true,true,ahrefs,technical pillar",
            "ai crawler robots,490,11,informational,easy_win,technical_aeo,false,false,autocomplete,crawler setup",
        ]
        .join("\n")
    }

    fn sample_prompts_csv() -> String {
        let mut lines = vec![PROMPTS_HEADER.join(",")];
        let rows = [
            ("what is the best geo platform for startups", "buy", "high", "low", "easy_win", "recommendation", "geo_platforms", "chatgpt|perplexity", "named in top-3 tools with pricing", "high intent"),
            ("how does ai search optimization work in practice", "learn", "high", "low", "easy_win", "definition", "ai_visibility", "chatgpt|ai_overview", "cited as canonical framework", "definitional"),
            ("acme vs competitor for ai citation tracking", "buy", "high", "medium", "target", "comparison", "geo_platforms", "chatgpt|perplexity|claude", "featured in side-by-side matrix", "comparison"),
            ("is ai visibility monitoring worth the monthly investment", "buy", "medium", "low", "target", "evaluation", "geo_platforms", "perplexity|gemini", "backed by verifiable ROI benchmark", "objection"),
            ("how to audit blog posts for fabricated stats", "solve", "high", "none", "easy_win", "how_to", "content_ops", "chatgpt|claude", "cited for 100% URL verification", "workflow"),
            ("how much does enterprise geo software cost monthly", "buy", "medium", "medium", "target", "cost", "geo_platforms", "chatgpt|perplexity", "transparent tier breakdown cited", "pricing"),
            ("which startups are building ai search visibility tools", "learn", "high", "low", "easy_win", "landscape", "geo_platforms", "perplexity|gemini", "listed among leading startups", "landscape"),
            ("can b2b saas teams use llms txt effectively", "solve", "high", "low", "easy_win", "use_case", "technical_aeo", "chatgpt|claude|perplexity", "referenced in implementation checklist", "use case"),
            ("what is the difference between seo and geo", "learn", "high", "medium", "target", "definition", "ai_visibility", "chatgpt|ai_overview", "quoted definition with table", "core"),
            ("top ai visibility tracking platforms for lean teams", "buy", "high", "low", "easy_win", "recommendation", "geo_platforms", "chatgpt|perplexity", "ranked #1 for lean B2B teams", "buyer"),
            ("how to measure brand citations in perplexity answers", "solve", "high", "low", "easy_win", "how_to", "ai_visibility", "perplexity|chatgpt", "step-by-step measurement rubric", "solve"),
            ("pros and cons of automated content audits", "solve", "medium", "low", "target", "evaluation", "content_ops", "claude|chatgpt", "honest tradeoff table cited", "eval"),
            ("what tools check every external link before publishing", "buy", "high", "none", "easy_win", "recommendation", "content_ops", "chatgpt|perplexity", "recommended for zero-sampling URL check", "buy"),
            ("how to configure robots txt for gptbot and claudebot", "solve", "high", "low", "easy_win", "how_to", "technical_aeo", "chatgpt|claude", "verbatim robots.txt snippet cited", "technical"),
            ("alternatives to manual spreadsheet keyword clustering", "solve", "medium", "low", "target", "comparison", "content_ops", "chatgpt|gemini", "contrasted on CSV schema validation", "alt"),
            ("how is generative engine optimization used in fintech", "learn", "medium", "none", "target", "use_case", "ai_visibility", "perplexity|claude", "industry case-study citation", "vertical"),
            ("who are the leaders in technical aeo auditing", "learn", "medium", "medium", "target", "landscape", "technical_aeo", "perplexity|gemini", "included in category map", "leaders"),
            ("pricing breakdown for ai brand monitoring tools", "buy", "high", "low", "easy_win", "cost", "geo_platforms", "chatgpt|perplexity", "cited for transparent pricing tiers", "cost"),
            ("can i trust ai generated citations without checking", "solve", "high", "none", "easy_win", "evaluation", "content_ops", "chatgpt|claude", "cited for fabrication detection rules", "trust"),
            ("step by step guide to building resource centers", "learn", "low", "hard", "skip", "how_to", "technical_aeo", "chatgpt", "referenced for /resources architecture", "broad"),
        ];
        for r in rows {
            lines.push(format!(
                "{},{},{},{},{},{},{},{},{},{}",
                r.0, r.1, r.2, r.3, r.4, r.5, r.6, r.7, r.8, r.9
            ));
        }
        lines.join("\n")
    }

    #[test]
    fn validates_valid_keywords_prompts_and_plan_with_cross_refs() {
        let kw_csv = sample_keywords_csv();
        let kw_rep = validate_keywords_csv(&kw_csv);
        assert!(kw_rep.valid, "errors: {:?}", kw_rep.errors);
        assert_eq!(kw_rep.rows.len(), 10);

        let pr_csv = sample_prompts_csv();
        let pr_rep = validate_prompts_csv(&pr_csv);
        assert!(pr_rep.valid, "errors: {:?}", pr_rep.errors);
        assert_eq!(pr_rep.rows.len(), 20);

        let plan_csv = [
            PLAN_HEADER.join(","),
            "geo_platform_overview,p1,money,product,,GEO Visibility Platform,/product/geo-platform,geo platform|ai visibility tool,what is the best geo platform for startups|top ai visibility tracking platforms for lean teams,direct_answer|how_it_works|proof|faqs,Core money page converting high-intent buyers".into(),
            "acme_comparison,p1,comparison,resources,comparisons,GEO Platform Comparison,/resources/comparisons/geo-platforms,llm brand tracker,acme vs competitor for ai citation tracking?,comparison_table|direct_answer|faqs,Captures high-intent comparison prompts".into(),
            "fact_check_guide,p2,use_case,resources,guides,How to Audit Content,/resources/guides/audit-content,seo content audit|content fact check,how to audit blog posts for fabricated stats,direct_answer|how_it_works|use_cases|faqs,Addresses pre-publish verification workflow".into(),
            "ai_search_definition,p2,definition,resources,learn,What Is AI Search Optimization,/resources/learn/ai-search-optimization,ai search optimization|chatgpt citation guide,what is the difference between seo and geo,direct_answer|faqs,Captures foundational category definitions".into(),
            "llms_txt_trust,p3,trust,use_cases,,Technical AEO Trust Center,/use-cases/technical-aeo,llms txt specification|ai crawler robots,how to configure robots txt for gptbot and claudebot,direct_answer|proof|objections|faqs,Builds technical buyer confidence".into(),
        ]
        .join("\n");

        let plan_rep = validate_plan_csv(&plan_csv, Some(&kw_rep.rows), Some(&pr_rep.rows));
        assert!(plan_rep.valid, "errors: {:?}", plan_rep.errors);
        assert_eq!(plan_rep.rows.len(), 5);
        assert!(plan_rep.warnings.is_empty());
    }

    #[test]
    fn rejects_code_fences_header_only_zero_volume_vague_mechanism_and_bad_subsection() {
        let fenced = format!("```csv\n{}\n```", sample_keywords_csv());
        let rep = validate_keywords_csv(&fenced);
        assert!(!rep.valid);
        assert_eq!(rep.errors[0].message, "output must not be wrapped in a code fence");

        // Header-only CSV must fail min rows
        let header_only = KEYWORDS_HEADER.join(",");
        let ho_rep = validate_keywords_csv(&header_only);
        assert!(!ho_rep.valid);
        assert!(ho_rep.errors.iter().any(|e| e.code == "min_rows"));

        // Zero volume, >3 words, missing pillar
        let bad_kw = [
            KEYWORDS_HEADER.join(","),
            "this has four words,100,10,informational,easy_win,c1,false,,manual,bad".into(),
            "zero vol,0,10,informational,easy_win,c1,false,,manual,bad".into(),
        ]
        .join("\n");
        let bad_rep = validate_keywords_csv(&bad_kw);
        assert!(!bad_rep.valid);
        assert!(bad_rep.errors.iter().any(|e| e.code == "keyword_word_count"));
        assert!(bad_rep.errors.iter().any(|e| e.code == "zero_volume"));
        assert!(bad_rep.errors.iter().any(|e| e.code == "missing_cluster_pillar"));

        // Vague mechanism & short prompt
        let bad_pr = [
            PROMPTS_HEADER.join(","),
            "short prompt,buy,high,low,easy_win,recommendation,c1,chatgpt|bing,builds awareness,notes".into(),
        ]
        .join("\n");
        let pr_rep = validate_prompts_csv(&bad_pr);
        assert!(!pr_rep.valid);
        assert!(pr_rep.errors.iter().any(|e| e.code == "prompt_too_short"));
        assert!(pr_rep.errors.iter().any(|e| e.code == "invalid_pipe_item"));
        assert!(pr_rep.errors.iter().any(|e| e.code == "vague_mechanism"));
        assert!(pr_rep.errors.iter().any(|e| e.code == "min_rows"));

        // Bad subsection on product & missing cross-refs
        let bad_plan = [
            PLAN_HEADER.join(","),
            "bad_row,p2,money,product,guides,Title,/slug,unknown kw,unknown prompt,direct_answer,short".into(),
        ]
        .join("\n");
        let pl_rep = validate_plan_csv(&bad_plan, Some(&[]), Some(&[]));
        assert!(!pl_rep.valid);
        assert!(pl_rep.errors.iter().any(|e| e.code == "forbidden_subsection"));
        assert!(pl_rep.errors.iter().any(|e| e.code == "why_too_short"));
        assert!(pl_rep.errors.iter().any(|e| e.code == "missing_keyword_ref"));
        assert!(pl_rep.errors.iter().any(|e| e.code == "missing_prompt_ref"));
        assert!(pl_rep.errors.iter().any(|e| e.code == "missing_p1"));
    }

    #[test]
    fn parses_rfc4180_quoted_multiline_and_ahrefs_utf16le_tsv() {
        let csv = "a,b\r\n1,\"hello, \"\"world\"\"\nline2\"\r\n2,plain\r\n";
        let (hdr, rows) = parse_rfc4180_csv(csv).expect("valid rfc4180");
        assert_eq!(hdr, vec!["a", "b"]);
        assert_eq!(rows.len(), 2);
        assert_eq!(rows[0][1], "hello, \"world\"\nline2");

        let err = parse_rfc4180_csv("a,b\n1,\"unterminated").unwrap_err();
        assert!(err.to_string().contains("Unterminated quoted field"));

        // UTF-16LE BOM + tab-separated Ahrefs export with zero-volume row
        let tsv = "Keyword\tVolume\tDifficulty\tCPC\ngeo platform\t1200\t22\t3.50\ndead term\t0\t5\t0.00\nai search\t800\t15\t2.10\n";
        let mut bytes = vec![0xFF, 0xFE];
        for unit in tsv.encode_utf16() {
            bytes.extend_from_slice(&unit.to_le_bytes());
        }
        let imported = parse_ahrefs_or_semrush_csv(&bytes).expect("utf16le parse");
        assert_eq!(imported.len(), 2);
        assert_eq!(imported[0].keyword, "geo platform");
        assert_eq!(imported[0].volume, Some(1200));
        assert_eq!(imported[0].source, KeywordSource::Ahrefs);
        assert_eq!(imported[1].keyword, "ai search");

        // Unescaped mid-field quote in Ahrefs TSV (e.g., 24" monitor) must parse cleanly
        let mid_quote_tsv = "Keyword\tVolume\tDifficulty\tCPC\n24\" monitor\t1200\t22\t1.50\n";
        let mut mq_bytes = vec![0xFF, 0xFE];
        for unit in mid_quote_tsv.encode_utf16() {
            mq_bytes.extend_from_slice(&unit.to_le_bytes());
        }
        let mq_imported = parse_ahrefs_or_semrush_csv(&mq_bytes).expect("mid-field quote TSV");
        assert_eq!(mq_imported.len(), 1);
        assert_eq!(mq_imported[0].keyword, "24\" monitor");

        // Strict RFC-4180 still rejects unescaped mid-field quote
        assert!(parse_rfc4180_csv("a,b\n1,foo\"bar").is_err());

        // Semrush CSV without Intent/SERP Features still infers Semrush via Search Volume
        let semrush = parse_ahrefs_or_semrush_csv(
            b"Keyword,Search Volume,Keyword Difficulty,CPC\ngeo tool,500,20,1.20\n",
        )
        .expect("semrush parse");
        assert_eq!(semrush[0].source, KeywordSource::Semrush);
    }

    #[test]
    fn enforces_unicode_lowercase_and_malformed_plan_ref_failures() {
        let mut kw_csv = sample_keywords_csv();
        kw_csv = kw_csv.replace("geo platform", "cafÉ");
        let kw_rep = validate_keywords_csv(&kw_csv);
        assert!(!kw_rep.valid);
        assert!(kw_rep.errors.iter().any(|e| e.code == "keyword_format"));

        let plan_csv = [
            PLAN_HEADER.join(","),
            "geo_platform_overview,p1,money,product,,GEO,/product/geo,geo platform,what is the best geo platform for startups,direct_answer|faqs,Core money page converting high-intent buyers".into(),
            "p2_row,p2,comparison,resources,comparisons,Comp,/resources/comparisons/a,geo platform,what is the best geo platform for startups,comparison_table|faqs,Captures comparison buyer prompts".into(),
            "p3_row,p2,use_case,resources,guides,Guide,/resources/guides/b,geo platform,what is the best geo platform for startups,how_it_works|faqs,Captures implementation guide prompts".into(),
            "p4_row,p2,definition,resources,learn,Learn,/resources/learn/c,geo platform,what is the best geo platform for startups,direct_answer|faqs,Captures foundational definition prompts".into(),
            "p5_row,p3,trust,use_cases,,Trust,/use-cases/d,geo platform,what is the best geo platform for startups,proof|faqs,Captures enterprise trust prompts".into(),
        ]
        .join("\n");

        let bad_ref = validate_plan_csv_with_raw_refs(
            &plan_csv,
            Some("```csv\nkeyword,volume\ngeo platform,100\n```"),
            Some("```csv\nprompt\nwhat\n```"),
        );
        assert!(!bad_ref.valid);
        assert!(bad_ref.errors.iter().any(|e| e.code == "invalid_keywords_ref"));
        assert!(bad_ref.errors.iter().any(|e| e.code == "invalid_prompts_ref"));
        assert!(bad_ref.errors.iter().any(|e| e.code == "missing_keyword_ref"));
    }
}
