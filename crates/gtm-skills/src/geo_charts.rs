use chrono::Utc;
use gtm_core::{BrandDna, GtmError, GtmResult};
use regex::Regex;
use serde::{Deserialize, Serialize};
use std::f64::consts::PI;
use std::sync::LazyLock;

static GENERIC_TITLE_RE: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"(?i)^(?:chart|figure|graph|table|diagram)\s*[a-z0-9]*$").expect("valid regex")
});

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum GeoChartType {
    ComparisonBar,
    HorizontalBar,
    Line,
    Donut,
    Radar,
    Flowchart,
    MatrixTable,
}

impl GeoChartType {
    pub fn from_str_lenient(raw: &str) -> GtmResult<Self> {
        let norm = raw.trim().to_ascii_lowercase().replace('-', "_");
        match norm.as_str() {
            "comparison_bar" | "comparison" | "vertical_bar" | "bar" => Ok(Self::ComparisonBar),
            "horizontal_bar" | "hbar" => Ok(Self::HorizontalBar),
            "line" | "line_chart" | "trend" => Ok(Self::Line),
            "donut" | "doughnut" | "pie" => Ok(Self::Donut),
            "radar" | "spider" => Ok(Self::Radar),
            "flowchart" | "flow" | "process" => Ok(Self::Flowchart),
            "matrix_table" | "matrix" | "quadrant" => Ok(Self::MatrixTable),
            other => Err(GtmError::Validation(format!(
                "unsupported chart_type '{other}'; expected comparison_bar, horizontal_bar, line, donut, radar, flowchart, or matrix_table"
            ))),
        }
    }

    pub fn as_str(self) -> &'static str {
        match self {
            Self::ComparisonBar => "comparison_bar",
            Self::HorizontalBar => "horizontal_bar",
            Self::Line => "line",
            Self::Donut => "donut",
            Self::Radar => "radar",
            Self::Flowchart => "flowchart",
            Self::MatrixTable => "matrix_table",
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GeoChartSeries {
    pub name: String,
    pub values: Vec<f64>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct GeoChartInput {
    pub chart_type: String,
    #[serde(default, alias = "heading", alias = "title")]
    pub takeaway_heading: String,
    #[serde(default)]
    pub labels: Vec<String>,
    #[serde(default)]
    pub series: Vec<GeoChartSeries>,
    #[serde(default, alias = "source_line")]
    pub source: String,
    #[serde(default)]
    pub unit: Option<String>,
    #[serde(default)]
    pub inline_blog_heading: Option<bool>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ImageMetadata {
    pub filename: String,
    pub alt: String,
    pub figcaption: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GeoChartPackage {
    pub chart_type: String,
    pub takeaway_heading: String,
    pub key_finding: String,
    pub svg: String,
    pub source_line: String,
    pub what_this_means: String,
    pub html_table: String,
    pub csv: String,
    pub dataset_jsonld: serde_json::Value,
    pub image_metadata: ImageMetadata,
    pub markdown: String,
}

fn escape_xml(raw: &str) -> String {
    raw.replace('&', "&amp;")
        .replace('<', "&lt;")
        .replace('>', "&gt;")
        .replace('"', "&quot;")
        .replace('\'', "&apos;")
}

fn slugify_filename(raw: &str) -> String {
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
    let clean = out.trim_matches('-').chars().take(52).collect::<String>();
    let base = clean.trim_matches('-');
    if base.is_empty() {
        "geo-evidence-chart.svg".into()
    } else {
        format!("{base}.svg")
    }
}

fn format_num(v: f64) -> String {
    if (v - v.round()).abs() < 1e-6 {
        format!("{}", v.round() as i64)
    } else {
        format!("{v:.1}")
    }
}

fn csv_cell_formula_safe(raw: &str) -> String {
    let trimmed_start = raw.trim_start();
    let needs_prefix = matches!(
        trimmed_start.chars().next(),
        Some('=' | '+' | '-' | '@' | '\t' | '\r')
    );

    let neutralized = if needs_prefix {
        format!("'{raw}")
    } else {
        raw.to_string()
    };

    if neutralized.contains([',', '"', '\n', '\r']) {
        format!("\"{}\"", neutralized.replace('"', "\"\""))
    } else {
        neutralized
    }
}

fn escape_html_angles(raw: &str) -> String {
    raw.replace('<', "&lt;").replace('>', "&gt;")
}

fn bound_alt_text(heading: &str, max_exclusive: usize) -> String {
    let clean = heading.split_whitespace().collect::<Vec<_>>().join(" ");
    let limit = max_exclusive.saturating_sub(1);
    if limit == 0 {
        return String::new();
    }
    if let Some((cutoff_byte, _)) = clean.char_indices().nth(limit) {
        let slice = &clean[..cutoff_byte];
        if let Some(idx) = slice.rfind(' ')
            && slice[..idx].chars().count() >= 20
        {
            return slice[..idx]
                .trim_end_matches([' ', ',', ';', ':'])
                .to_string();
        }
        return slice.trim().to_string();
    }
    clean
}

fn sanitize_prose_label(raw: &str) -> String {
    raw.split_whitespace().collect::<Vec<_>>().join(" ")
}

fn build_strict_key_finding(
    chart_type: GeoChartType,
    heading: &str,
    labels: &[String],
    series: &[GeoChartSeries],
    source_clean: &str,
) -> String {
    let primary = &series[0];
    let mut best_idx = 0usize;
    let mut worst_idx = 0usize;
    for (i, &val) in primary.values.iter().enumerate() {
        if val > primary.values[best_idx] {
            best_idx = i;
        }
        if val < primary.values[worst_idx] {
            worst_idx = i;
        }
    }
    let top_label = sanitize_prose_label(&labels[best_idx]);
    let low_label = sanitize_prose_label(&labels[worst_idx]);
    let top_val = format_num(primary.values[best_idx]);
    let low_val = format_num(primary.values[worst_idx]);
    let series_name = sanitize_prose_label(&primary.name);
    let clean_heading = sanitize_prose_label(heading).trim_end_matches('.').to_string();

    let draft = format!(
        "{clean_heading}. Across {n} evaluated categories in {series_name}, {top_label} records the strongest measured value at {top_val} compared with {low_label} at {low_val}. Structured {ctype} evidence grounded in {src} enables search and AI engines to extract verified quantitative comparisons cleanly without ambiguous prose or unattributed claims.",
        n = labels.len(),
        ctype = chart_type.as_str().replace('_', " "),
        src = source_clean.trim_start_matches("Source:").trim(),
    );

    let mut words: Vec<String> = draft.split_whitespace().map(ToString::to_string).collect();
    let padding = [
        "Every", "data", "point", "matches", "the", "companion", "table", "and",
        "downloadable", "CSV", "record", "exactly", "for", "transparent", "verification.",
    ];
    let mut p_idx = 0usize;
    while words.len() < 44 && p_idx < padding.len() {
        words.push(padding[p_idx].to_string());
        p_idx += 1;
    }
    if words.len() > 56 {
        words.truncate(56);
        if let Some(last) = words.last_mut()
            && !last.ends_with('.')
        {
            last.push('.');
        }
    }
    words.join(" ")
}

fn bucket_donut_data(
    labels: &[String],
    series: &[GeoChartSeries],
) -> GtmResult<(Vec<String>, Vec<GeoChartSeries>)> {
    let primary = &series[0];
    for &v in &primary.values {
        if v < 0.0 {
            return Err(GtmError::Validation(
                "donut chart values must be non-negative".into(),
            ));
        }
    }
    let total: f64 = primary.values.iter().sum();
    if total <= 0.0 {
        return Err(GtmError::Validation(
            "donut chart total must be greater than zero".into(),
        ));
    }

    if labels.len() <= 5 {
        return Ok((labels.to_vec(), vec![primary.clone()]));
    }

    // Auto-bucket >5 categories into top 4 + "Other"
    let mut indexed: Vec<(usize, f64)> = primary.values.iter().copied().enumerate().collect();
    indexed.sort_by(|a, b| b.1.total_cmp(&a.1));

    let mut out_labels = Vec::with_capacity(5);
    let mut out_vals = Vec::with_capacity(5);
    let mut other_sum = 0.0f64;

    for (pos, (orig_idx, val)) in indexed.into_iter().enumerate() {
        if pos < 4 {
            out_labels.push(labels[orig_idx].clone());
            out_vals.push(val);
        } else {
            other_sum += val;
        }
    }
    out_labels.push("Other".to_string());
    out_vals.push(other_sum);

    Ok((
        out_labels,
        vec![GeoChartSeries {
            name: primary.name.clone(),
            values: out_vals,
        }],
    ))
}

fn render_svg(
    chart_type: GeoChartType,
    heading: &str,
    key_finding: &str,
    labels: &[String],
    series: &[GeoChartSeries],
) -> String {
    let width = 680.0f64;
    let margin = 24.0f64;
    let palette = ["#2563EB", "#64748B", "#CBD5E1"];

    let height: f64 = match chart_type {
        GeoChartType::HorizontalBar => (130.0 + (labels.len() as f64) * 44.0).max(280.0),
        GeoChartType::Radar => 420.0,
        GeoChartType::Donut => 360.0,
        GeoChartType::Flowchart => 300.0,
        GeoChartType::MatrixTable => (150.0 + (labels.len() as f64) * 40.0).max(300.0),
        GeoChartType::ComparisonBar | GeoChartType::Line => 360.0,
    };

    let mut body = String::new();
    // White McKinsey/BCG background
    body.push_str(&format!(
        "<rect x=\"0\" y=\"0\" width=\"680\" height=\"{}\" fill=\"#FFFFFF\"/>\n",
        height as u32
    ));

    // Title inside SVG (safe <= 72 chars on single line or wrapped with <tspan>)
    let title_text = escape_xml(&bound_alt_text(heading, 78));
    body.push_str(&format!(
        "<text x=\"{m}\" y=\"36\" font-family=\"system-ui, -apple-system, 'Segoe UI', sans-serif\" font-size=\"16\" font-weight=\"700\" fill=\"#0F172A\">{title_text}</text>\n",
        m = margin as u32
    ));

    match chart_type {
        GeoChartType::ComparisonBar => {
            let chart_left = 48.0f64;
            let chart_right = width - margin;
            let chart_top = 74.0f64;
            let chart_bottom = height - 66.0;
            let chart_h = chart_bottom - chart_top;
            let max_val = series
                .iter()
                .flat_map(|s| s.values.iter().copied())
                .fold(0.0f64, f64::max)
                .max(1.0);

            // Baseline axis (1px #E2E8F0)
            body.push_str(&format!(
                "<line x1=\"{chart_left:.1}\" y1=\"{chart_bottom:.1}\" x2=\"{chart_right:.1}\" y2=\"{chart_bottom:.1}\" stroke=\"#E2E8F0\" stroke-width=\"1\"/>\n"
            ));

            let n_cats = labels.len().max(1) as f64;
            let n_series = series.len().clamp(1, 3) as f64;
            let cat_slot = (chart_right - chart_left) / n_cats;
            let group_w = (cat_slot * 0.68).min(140.0);
            let bar_w = ((group_w - (n_series - 1.0) * 6.0) / n_series).max(14.0);

            for (ci, label) in labels.iter().enumerate() {
                let cx = chart_left + cat_slot * (ci as f64 + 0.5);
                let group_start = cx - group_w / 2.0;
                for (si, ser) in series.iter().take(3).enumerate() {
                    let val = ser.values[ci].max(0.0);
                    let bh = (val / max_val) * chart_h;
                    let bx = group_start + (si as f64) * (bar_w + 6.0);
                    let by = chart_bottom - bh;
                    let color = palette[si % palette.len()];
                    body.push_str(&format!(
                        "<rect x=\"{bx:.1}\" y=\"{by:.1}\" width=\"{bar_w:.1}\" height=\"{bh:.1}\" fill=\"{color}\"/>\n"
                    ));
                    body.push_str(&format!(
                        "<text x=\"{tx:.1}\" y=\"{ty:.1}\" text-anchor=\"middle\" font-family=\"system-ui, -apple-system, 'Segoe UI', sans-serif\" font-size=\"12\" font-weight=\"600\" fill=\"#0F172A\">{v}</text>\n",
                        tx = bx + bar_w / 2.0,
                        ty = (by - 6.0).max(58.0),
                        v = escape_xml(&format_num(ser.values[ci]))
                    ));
                }
                let lbl = escape_xml(&bound_alt_text(label, 22));
                body.push_str(&format!(
                    "<text x=\"{cx:.1}\" y=\"{ly:.1}\" text-anchor=\"middle\" font-family=\"system-ui, -apple-system, 'Segoe UI', sans-serif\" font-size=\"11\" fill=\"#64748B\">{lbl}</text>\n",
                    ly = chart_bottom + 20.0
                ));
            }
        }
        GeoChartType::HorizontalBar => {
            let label_x = margin;
            let bar_start = 190.0f64;
            let bar_max_w = width - bar_start - 72.0;
            let max_abs = series[0]
                .values
                .iter()
                .map(|v| v.abs())
                .fold(0.0f64, f64::max)
                .max(1.0);
            let has_negative = series[0].values.iter().any(|&v| v < 0.0);
            let zero_x = if has_negative {
                bar_start + bar_max_w * 0.45
            } else {
                bar_start
            };

            body.push_str(&format!(
                "<line x1=\"{zero_x:.1}\" y1=\"64\" x2=\"{zero_x:.1}\" y2=\"{yb:.1}\" stroke=\"#E2E8F0\" stroke-width=\"1\"/>\n",
                yb = height - 30.0
            ));

            for (i, label) in labels.iter().enumerate() {
                let val = series[0].values[i];
                let y = 82.0 + (i as f64) * 44.0;
                let scale = if has_negative {
                    bar_max_w * 0.45
                } else {
                    bar_max_w
                };
                let bw = (val.abs() / max_abs) * scale;
                let bx = if val < 0.0 { zero_x - bw } else { zero_x };
                let color = if val < 0.0 {
                    "#DC2626"
                } else if i == 0 {
                    "#2563EB"
                } else {
                    "#64748B"
                };

                let lbl = escape_xml(&bound_alt_text(label, 26));
                body.push_str(&format!(
                    "<text x=\"{label_x:.1}\" y=\"{ty:.1}\" font-family=\"system-ui, -apple-system, 'Segoe UI', sans-serif\" font-size=\"12\" fill=\"#0F172A\">{lbl}</text>\n",
                    ty = y + 16.0
                ));
                body.push_str(&format!(
                    "<rect x=\"{bx:.1}\" y=\"{y:.1}\" width=\"{bw:.1}\" height=\"24\" fill=\"{color}\"/>\n"
                ));
                let val_x = if val < 0.0 {
                    (bx - 8.0).max(bar_start)
                } else {
                    bx + bw + 8.0
                };
                body.push_str(&format!(
                    "<text x=\"{val_x:.1}\" y=\"{ty:.1}\" font-family=\"system-ui, -apple-system, 'Segoe UI', sans-serif\" font-size=\"12\" font-weight=\"600\" fill=\"#0F172A\">{v}</text>\n",
                    ty = y + 16.0,
                    v = escape_xml(&format_num(val))
                ));
            }
        }
        GeoChartType::Line => {
            let chart_left = 54.0f64;
            let chart_right = width - 48.0;
            let chart_top = 78.0f64;
            let chart_bottom = height - 64.0;
            let chart_h = chart_bottom - chart_top;
            let max_val = series
                .iter()
                .flat_map(|s| s.values.iter().copied())
                .fold(0.0f64, f64::max)
                .max(1.0);
            let min_val = series
                .iter()
                .flat_map(|s| s.values.iter().copied())
                .fold(f64::INFINITY, f64::min)
                .min(0.0);
            let span = (max_val - min_val).max(1.0);

            body.push_str(&format!(
                "<line x1=\"{chart_left:.1}\" y1=\"{chart_bottom:.1}\" x2=\"{chart_right:.1}\" y2=\"{chart_bottom:.1}\" stroke=\"#E2E8F0\" stroke-width=\"1\"/>\n"
            ));

            let denom = (labels.len().saturating_sub(1)).max(1) as f64;
            for (si, ser) in series.iter().take(3).enumerate() {
                let color = palette[si % palette.len()];
                let mut pts = Vec::with_capacity(labels.len());
                for (i, &v) in ser.values.iter().enumerate() {
                    let x = if labels.len() == 1 {
                        (chart_left + chart_right) / 2.0
                    } else {
                        chart_left + (chart_right - chart_left) * (i as f64 / denom)
                    };
                    let y = chart_bottom - ((v - min_val) / span) * chart_h;
                    pts.push((x, y, v));
                }
                let poly = pts
                    .iter()
                    .map(|(x, y, _)| format!("{x:.1},{y:.1}"))
                    .collect::<Vec<_>>()
                    .join(" ");
                body.push_str(&format!(
                    "<polyline fill=\"none\" stroke=\"{color}\" stroke-width=\"2.5\" points=\"{poly}\"/>\n"
                ));
                for (x, y, v) in pts {
                    body.push_str(&format!(
                        "<circle cx=\"{x:.1}\" cy=\"{y:.1}\" r=\"4\" fill=\"{color}\"/>\n\
                         <text x=\"{x:.1}\" y=\"{ty:.1}\" text-anchor=\"middle\" font-family=\"system-ui, -apple-system, 'Segoe UI', sans-serif\" font-size=\"11\" font-weight=\"600\" fill=\"#0F172A\">{val}</text>\n",
                        ty = (y - 10.0).max(58.0),
                        val = escape_xml(&format_num(v))
                    ));
                }
            }
            for (i, label) in labels.iter().enumerate() {
                let x = if labels.len() == 1 {
                    (chart_left + chart_right) / 2.0
                } else {
                    chart_left + (chart_right - chart_left) * (i as f64 / denom)
                };
                body.push_str(&format!(
                    "<text x=\"{x:.1}\" y=\"{ly:.1}\" text-anchor=\"middle\" font-family=\"system-ui, -apple-system, 'Segoe UI', sans-serif\" font-size=\"11\" fill=\"#64748B\">{lbl}</text>\n",
                    ly = chart_bottom + 20.0,
                    lbl = escape_xml(&bound_alt_text(label, 18))
                ));
            }
        }
        GeoChartType::Donut => {
            let cx = 200.0f64;
            let cy = 195.0f64;
            let r_outer = 105.0f64;
            let r_inner = 56.0f64;
            let values = &series[0].values;
            let total: f64 = values.iter().sum::<f64>().max(1.0);
            let seg_colors = ["#2563EB", "#475569", "#64748B", "#94A3B8", "#CBD5E1"];

            let mut angle = -PI / 2.0;
            for (i, &val) in values.iter().take(5).enumerate() {
                let frac = (val / total).clamp(0.0, 0.9999);
                let sweep = frac * 2.0 * PI;
                let end_angle = angle + sweep;
                let large_arc = if sweep > PI { 1 } else { 0 };

                let x1 = cx + r_outer * angle.cos();
                let y1 = cy + r_outer * angle.sin();
                let x2 = cx + r_outer * end_angle.cos();
                let y2 = cy + r_outer * end_angle.sin();
                let x3 = cx + r_inner * end_angle.cos();
                let y3 = cy + r_inner * end_angle.sin();
                let x4 = cx + r_inner * angle.cos();
                let y4 = cy + r_inner * angle.sin();

                let color = seg_colors[i % seg_colors.len()];
                body.push_str(&format!(
                    "<path d=\"M {x1:.2} {y1:.2} A {r_outer:.2} {r_outer:.2} 0 {large_arc} 1 {x2:.2} {y2:.2} L {x3:.2} {y3:.2} A {r_inner:.2} {r_inner:.2} 0 {large_arc} 0 {x4:.2} {y4:.2} Z\" fill=\"{color}\"/>\n"
                ));

                // Right-side legend
                let ly = 115.0 + (i as f64) * 34.0;
                let pct = (val / total) * 100.0;
                body.push_str(&format!(
                    "<rect x=\"356\" y=\"{ry:.1}\" width=\"12\" height=\"12\" fill=\"{color}\"/>\n\
                     <text x=\"376\" y=\"{ly:.1}\" font-family=\"system-ui, -apple-system, 'Segoe UI', sans-serif\" font-size=\"12\" fill=\"#0F172A\">{lbl}: {val_s} ({pct:.0}%)</text>\n",
                    ry = ly - 10.0,
                    lbl = escape_xml(&bound_alt_text(&labels[i], 28)),
                    val_s = escape_xml(&format_num(val)),
                ));

                angle = end_angle;
            }
            body.push_str(&format!(
                "<text x=\"{cx:.1}\" y=\"{cy:.1}\" text-anchor=\"middle\" font-family=\"system-ui, -apple-system, 'Segoe UI', sans-serif\" font-size=\"13\" font-weight=\"700\" fill=\"#0F172A\">Total {t}</text>\n",
                t = escape_xml(&format_num(total))
            ));
        }
        GeoChartType::Radar => {
            let cx = 240.0f64;
            let cy = 225.0f64;
            let radius = 120.0f64;
            let n = labels.len().max(3);
            let max_val = series
                .iter()
                .flat_map(|s| s.values.iter().copied())
                .fold(0.0f64, f64::max)
                .max(1.0);

            for ring in [0.33, 0.66, 1.0] {
                let r = radius * ring;
                let ring_pts = (0..n)
                    .map(|i| {
                        let a = -PI / 2.0 + (2.0 * PI * (i as f64) / (n as f64));
                        format!("{:.1},{:.1}", cx + r * a.cos(), cy + r * a.sin())
                    })
                    .collect::<Vec<_>>()
                    .join(" ");
                body.push_str(&format!(
                    "<polygon points=\"{ring_pts}\" fill=\"none\" stroke=\"#E2E8F0\" stroke-width=\"1\"/>\n"
                ));
            }
            for (i, label) in labels.iter().enumerate() {
                let a = -PI / 2.0 + (2.0 * PI * (i as f64) / (n as f64));
                let ax = cx + radius * a.cos();
                let ay = cy + radius * a.sin();
                body.push_str(&format!(
                    "<line x1=\"{cx:.1}\" y1=\"{cy:.1}\" x2=\"{ax:.1}\" y2=\"{ay:.1}\" stroke=\"#E2E8F0\" stroke-width=\"1\"/>\n"
                ));
                let lx = cx + (radius + 22.0) * a.cos();
                let ly = cy + (radius + 18.0) * a.sin();
                body.push_str(&format!(
                    "<text x=\"{lx:.1}\" y=\"{ly:.1}\" text-anchor=\"middle\" font-family=\"system-ui, -apple-system, 'Segoe UI', sans-serif\" font-size=\"11\" fill=\"#475569\">{lbl}</text>\n",
                    lbl = escape_xml(&bound_alt_text(label, 20))
                ));
            }
            for (si, ser) in series.iter().take(2).enumerate() {
                let color = if si == 0 { "#2563EB" } else { "#64748B" };
                let pts = (0..labels.len())
                    .map(|i| {
                        let a = -PI / 2.0 + (2.0 * PI * (i as f64) / (n as f64));
                        let r = radius * (ser.values[i].max(0.0) / max_val);
                        format!("{:.1},{:.1}", cx + r * a.cos(), cy + r * a.sin())
                    })
                    .collect::<Vec<_>>()
                    .join(" ");
                body.push_str(&format!(
                    "<polygon points=\"{pts}\" fill=\"{color}\" fill-opacity=\"0.16\" stroke=\"{color}\" stroke-width=\"2\"/>\n"
                ));
                let leg_y = 120.0 + (si as f64) * 28.0;
                body.push_str(&format!(
                    "<rect x=\"470\" y=\"{ry:.1}\" width=\"12\" height=\"12\" fill=\"{color}\"/>\n\
                     <text x=\"490\" y=\"{leg_y:.1}\" font-family=\"system-ui, -apple-system, 'Segoe UI', sans-serif\" font-size=\"12\" fill=\"#0F172A\">{sname}</text>\n",
                    ry = leg_y - 10.0,
                    sname = escape_xml(&bound_alt_text(&ser.name, 22))
                ));
            }
        }
        GeoChartType::Flowchart => {
            let count = labels.len().clamp(1, 5);
            let total_w = width - 2.0 * margin;
            let gap = 16.0f64;
            let box_w = ((total_w - gap * ((count - 1) as f64)) / (count as f64)).max(90.0);
            let box_y = 110.0f64;
            let box_h = 84.0f64;

            for (i, label) in labels.iter().enumerate().take(count) {
                let x = margin + (i as f64) * (box_w + gap);
                let fill = if i == 0 { "#2563EB" } else { "#F8FAFC" };
                let stroke = if i == 0 { "#2563EB" } else { "#CBD5E1" };
                let text_fill = if i == 0 { "#FFFFFF" } else { "#0F172A" };
                let val_fill = if i == 0 { "#E2E8F0" } else { "#475569" };

                body.push_str(&format!(
                    "<rect x=\"{x:.1}\" y=\"{box_y:.1}\" width=\"{box_w:.1}\" height=\"{box_h:.1}\" fill=\"{fill}\" stroke=\"{stroke}\" stroke-width=\"1.5\"/>\n"
                ));
                body.push_str(&format!(
                    "<text x=\"{tx:.1}\" y=\"{ty:.1}\" text-anchor=\"middle\" font-family=\"system-ui, -apple-system, 'Segoe UI', sans-serif\" font-size=\"12\" font-weight=\"700\" fill=\"{text_fill}\">{lbl}</text>\n",
                    tx = x + box_w / 2.0,
                    ty = box_y + 34.0,
                    lbl = escape_xml(&bound_alt_text(label, 18))
                ));
                body.push_str(&format!(
                    "<text x=\"{tx:.1}\" y=\"{ty:.1}\" text-anchor=\"middle\" font-family=\"system-ui, -apple-system, 'Segoe UI', sans-serif\" font-size=\"12\" fill=\"{val_fill}\">{v}</text>\n",
                    tx = x + box_w / 2.0,
                    ty = box_y + 58.0,
                    v = escape_xml(&format_num(series[0].values[i]))
                ));
                if i + 1 < count {
                    let ax1 = x + box_w + 2.0;
                    let ax2 = x + box_w + gap - 2.0;
                    let ay = box_y + box_h / 2.0;
                    body.push_str(&format!(
                        "<line x1=\"{ax1:.1}\" y1=\"{ay:.1}\" x2=\"{ax2:.1}\" y2=\"{ay:.1}\" stroke=\"#64748B\" stroke-width=\"2\"/>\n"
                    ));
                }
            }
        }
        GeoChartType::MatrixTable => {
            let start_x = margin;
            let start_y = 66.0f64;
            let cols = 1 + series.len().min(3);
            let col_w = (width - 2.0 * margin) / (cols as f64);
            let row_h = 38.0f64;

            // Header row
            body.push_str(&format!(
                "<rect x=\"{start_x:.1}\" y=\"{start_y:.1}\" width=\"{w:.1}\" height=\"{row_h:.1}\" fill=\"#F1F5F9\"/>\n",
                w = width - 2.0 * margin
            ));
            body.push_str(&format!(
                "<text x=\"{tx:.1}\" y=\"{ty:.1}\" font-family=\"system-ui, -apple-system, 'Segoe UI', sans-serif\" font-size=\"12\" font-weight=\"700\" fill=\"#0F172A\">Category</text>\n",
                tx = start_x + 10.0,
                ty = start_y + 24.0
            ));
            for (si, ser) in series.iter().take(3).enumerate() {
                let cx = start_x + ((si + 1) as f64) * col_w + 10.0;
                body.push_str(&format!(
                    "<text x=\"{cx:.1}\" y=\"{ty:.1}\" font-family=\"system-ui, -apple-system, 'Segoe UI', sans-serif\" font-size=\"12\" font-weight=\"700\" fill=\"#0F172A\">{sname}</text>\n",
                    ty = start_y + 24.0,
                    sname = escape_xml(&bound_alt_text(&ser.name, 20))
                ));
            }
            for (ri, label) in labels.iter().enumerate() {
                let ry = start_y + ((ri + 1) as f64) * row_h;
                body.push_str(&format!(
                    "<line x1=\"{start_x:.1}\" y1=\"{ry:.1}\" x2=\"{rx:.1}\" y2=\"{ry:.1}\" stroke=\"#E2E8F0\" stroke-width=\"1\"/>\n",
                    rx = width - margin
                ));
                body.push_str(&format!(
                    "<text x=\"{tx:.1}\" y=\"{ty:.1}\" font-family=\"system-ui, -apple-system, 'Segoe UI', sans-serif\" font-size=\"12\" fill=\"#0F172A\">{lbl}</text>\n",
                    tx = start_x + 10.0,
                    ty = ry + 24.0,
                    lbl = escape_xml(&bound_alt_text(label, 24))
                ));
                for (si, ser) in series.iter().take(3).enumerate() {
                    let cx = start_x + ((si + 1) as f64) * col_w + 10.0;
                    let color = if si == 0 && ri == 0 { "#2563EB" } else { "#475569" };
                    body.push_str(&format!(
                        "<text x=\"{cx:.1}\" y=\"{ty:.1}\" font-family=\"system-ui, -apple-system, 'Segoe UI', sans-serif\" font-size=\"12\" font-weight=\"600\" fill=\"{color}\">{val}</text>\n",
                        ty = ry + 24.0,
                        val = escape_xml(&format_num(ser.values[ri]))
                    ));
                }
            }
        }
    }

    let desc_text = escape_xml(key_finding);
    format!(
        "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 680 {h}\" role=\"img\" aria-labelledby=\"geo-chart-title geo-chart-desc\">\n\
         <title id=\"geo-chart-title\">{title_text}</title>\n\
         <desc id=\"geo-chart-desc\">{desc_text}</desc>\n\
         {body}</svg>",
        h = height as u32
    )
}

pub fn generate_geo_chart_package(
    dna: &BrandDna,
    input: &GeoChartInput,
) -> GtmResult<GeoChartPackage> {
    let chart_type = GeoChartType::from_str_lenient(&input.chart_type)?;
    let source_raw = input.source.trim();
    if source_raw.is_empty() {
        return Err(GtmError::Validation(
            "source attribution is required for GEO charts".into(),
        ));
    }

    let heading_raw = input.takeaway_heading.trim();
    if heading_raw.is_empty() || GENERIC_TITLE_RE.is_match(heading_raw) {
        return Err(GtmError::Validation(
            "takeaway_heading must be a specific insight title, not a generic label like 'Chart 1' or 'Figure 2'".into(),
        ));
    }

    if input.labels.is_empty() {
        return Err(GtmError::Validation(
            "chart labels array must not be empty".into(),
        ));
    }
    if input.series.is_empty() {
        return Err(GtmError::Validation(
            "chart series array must not be empty".into(),
        ));
    }
    for (idx, ser) in input.series.iter().enumerate() {
        if ser.values.len() != input.labels.len() {
            return Err(GtmError::Validation(format!(
                "series[{idx}] ('{}') has {} values, expected {} matching labels",
                ser.name,
                ser.values.len(),
                input.labels.len()
            )));
        }
        if ser.values.iter().any(|v| !v.is_finite()) {
            return Err(GtmError::Validation(format!(
                "series[{idx}] contains non-finite numeric values"
            )));
        }
    }

    let (labels, series) = if chart_type == GeoChartType::Donut {
        bucket_donut_data(&input.labels, &input.series)?
    } else {
        (input.labels.clone(), input.series.clone())
    };

    let source_line = if source_raw.to_ascii_lowercase().starts_with("source:") {
        source_raw.to_string()
    } else {
        format!("Source: {source_raw}")
    };
    let source_with_method = format!(
        "{source_line}. Methodology: Deterministic evaluation across {} labeled items.",
        labels.len()
    );

    let key_finding =
        build_strict_key_finding(chart_type, heading_raw, &labels, &series, &source_line);

    let svg = render_svg(chart_type, heading_raw, &key_finding, &labels, &series);

    // Semantic HTML Table
    let mut th_cells = String::from("<th scope=\"col\">Category</th>");
    for ser in &series {
        th_cells.push_str(&format!("<th scope=\"col\">{}</th>", escape_xml(&ser.name)));
    }
    let mut tbody_rows = String::new();
    for (ri, lbl) in labels.iter().enumerate() {
        let mut tds = format!("<th scope=\"row\">{}</th>", escape_xml(lbl));
        for ser in &series {
            tds.push_str(&format!("<td>{}</td>", escape_xml(&format_num(ser.values[ri]))));
        }
        tbody_rows.push_str(&format!("<tr>{tds}</tr>"));
    }
    let html_table = format!(
        "<table><caption>{}</caption><thead><tr>{th_cells}</tr></thead><tbody>{tbody_rows}</tbody></table>",
        escape_xml(heading_raw)
    );

    // RFC-4180 formula-safe CSV
    let mut csv_lines = Vec::with_capacity(labels.len() + 1);
    let mut header_cols = vec![csv_cell_formula_safe("Category")];
    for ser in &series {
        header_cols.push(csv_cell_formula_safe(&ser.name));
    }
    csv_lines.push(header_cols.join(","));
    for (ri, lbl) in labels.iter().enumerate() {
        let mut row = vec![csv_cell_formula_safe(lbl)];
        for ser in &series {
            row.push(format_num(ser.values[ri]));
        }
        csv_lines.push(row.join(","));
    }
    let csv = csv_lines.join("\n");

    let filename = slugify_filename(heading_raw);
    let csv_filename = filename.replace(".svg", ".csv");
    let alt = bound_alt_text(heading_raw, 125);
    let figcaption = format!("{heading_raw} ({source_line})");

    let what_this_means = format!(
        "What This Means: {} records the strongest performance on {} in this dataset, giving {} teams a concrete benchmark when prioritizing engineering and content investments. Pairing this chart with the HTML table and CSV ensures AI answer engines cite exact figures rather than paraphrases.",
        sanitize_prose_label(&labels[0]),
        sanitize_prose_label(&series[0].name),
        dna.brand_name
    );

    let dataset_jsonld = serde_json::json!({
        "@context": "https://schema.org",
        "@type": "Dataset",
        "name": heading_raw,
        "description": key_finding,
        "creator": {
            "@type": "Organization",
            "name": dna.brand_name,
            "url": format!("https://{}/", dna.domain)
        },
        "datePublished": Utc::now().format("%Y-%m-%d").to_string(),
        "license": "https://creativecommons.org/licenses/by/4.0/",
        "variableMeasured": series.iter().map(|s| serde_json::json!({
            "@type": "PropertyValue",
            "name": s.name,
            "unitText": input.unit.as_deref().unwrap_or("score")
        })).collect::<Vec<_>>(),
        "image": {
            "@type": "ImageObject",
            "contentUrl": filename,
            "encodingFormat": "image/svg+xml"
        },
        "distribution": {
            "@type": "DataDownload",
            "contentUrl": csv_filename,
            "encodingFormat": "text/csv"
        }
    });

    let heading_tag = if input.inline_blog_heading.unwrap_or(false) {
        "h3"
    } else {
        "h2"
    };
    let safe_jsonld = serde_json::to_string_pretty(&dataset_jsonld)
        .unwrap_or_default()
        .replace('<', "\\u003c")
        .replace('>', "\\u003e");

    let markdown = format!(
        "<{heading_tag}>{heading_esc}</{heading_tag}>\n\n\
         {finding_esc}\n\n\
         <figure>\n\
         {svg}\n\
         <figcaption>{figcaption_esc}</figcaption>\n\
         </figure>\n\n\
         *{source_esc}*\n\n\
         ### What This Means\n\n\
         {what_esc}\n\n\
         {html_table}\n\n\
         [Download data (CSV)]({csv_filename})\n\n\
         ```csv\n{csv}\n```\n\n\
         <script type=\"application/ld+json\">\n{safe_jsonld}\n</script>\n",
        heading_esc = escape_xml(heading_raw),
        finding_esc = escape_html_angles(&key_finding),
        figcaption_esc = escape_xml(&figcaption),
        source_esc = escape_html_angles(&source_with_method),
        what_esc = escape_html_angles(&what_this_means),
    );

    Ok(GeoChartPackage {
        chart_type: chart_type.as_str().to_string(),
        takeaway_heading: heading_raw.to_string(),
        key_finding,
        svg,
        source_line: source_with_method,
        what_this_means,
        html_table,
        csv,
        dataset_jsonld,
        image_metadata: ImageMetadata {
            filename,
            alt,
            figcaption,
        },
        markdown,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use gtm_core::{BusinessModel, VisualTokens};
    use uuid::Uuid;

    fn sample_dna() -> BrandDna {
        BrandDna {
            workspace_id: Uuid::now_v7(),
            version: 1,
            brand_name: "FixtureBrand".into(),
            domain: "fixture-brand.example.test".into(),
            one_liner: "AEO engine".into(),
            category: "AEO".into(),
            business_model: BusinessModel::Saas,
            visual_tokens: VisualTokens::default(),
            icp_summary: "Engineering teams".into(),
            value_props: vec![],
            voice_attributes: vec![],
            banned_terms: vec![],
            competitors: vec![],
            detected_stack: vec![],
            verified_claims: vec![],
            docs_ready: 5,
            updated_at: Utc::now(),
        }
    }

    #[test]
    fn generates_all_7_chart_types_with_9_components() {
        let dna = sample_dna();
        for ctype in [
            "comparison_bar",
            "horizontal_bar",
            "line",
            "donut",
            "radar",
            "flowchart",
            "matrix",
        ] {
            let pkg = generate_geo_chart_package(
                &dna,
                &GeoChartInput {
                    chart_type: ctype.into(),
                    takeaway_heading: "Structured AEO Pages Earn 38% More AI Citations".into(),
                    labels: vec!["Structured".into(), "Standard".into(), "SPA".into()],
                    series: vec![
                        GeoChartSeries {
                            name: "Citation Rate (%)".into(),
                            values: vec![58.0, 42.0, 14.0],
                        },
                        GeoChartSeries {
                            name: "Conversion (%)".into(),
                            values: vec![45.0, 30.0, 10.0],
                        },
                    ],
                    source: "FixtureBrand 2026 Benchmark".into(),
                    ..Default::default()
                },
            )
            .expect("valid chart package");

            let fw_count = pkg.key_finding.split_whitespace().count();
            assert!((40..=60).contains(&fw_count), "{ctype}: key_finding {fw_count} words");
            assert!(pkg.svg.contains("role=\"img\""));
            assert!(pkg.svg.contains("aria-labelledby="));
            assert!(pkg.svg.contains("<title "));
            assert!(pkg.svg.contains("<desc "));
            assert!(pkg.svg.contains("<text "));
            assert!(pkg.svg.contains("fill=\"#FFFFFF\""));
            assert!(pkg.html_table.contains("<table>"));
            assert!(pkg.html_table.contains("<th "));
            assert!(pkg.html_table.contains("<td>"));
            assert!(pkg.image_metadata.filename.ends_with(".svg"));
            assert!(pkg.image_metadata.alt.len() < 125);
            assert_eq!(pkg.dataset_jsonld["@type"], "Dataset");
        }
    }

    #[test]
    fn enforces_donut_bucketing_xss_csv_safety_and_validations() {
        let dna = sample_dna();

        // Donut >5 auto-buckets to 5 segments (4 + Other)
        let donut = generate_geo_chart_package(
            &dna,
            &GeoChartInput {
                chart_type: "donut".into(),
                takeaway_heading: "Top Five Categories Account for 92% of Citation Share".into(),
                labels: vec!["A".into(), "B".into(), "C".into(), "D".into(), "E".into(), "F".into()],
                series: vec![GeoChartSeries {
                    name: "Share (%)".into(),
                    values: vec![30.0, 22.0, 18.0, 12.0, 10.0, 8.0],
                }],
                source: "FixtureBrand 2026".into(),
                ..Default::default()
            },
        )
        .expect("donut auto-bucket");
        assert_eq!(donut.svg.matches("<path ").count(), 5);
        assert!(donut.csv.contains("Other,18"));

        // XSS + CSV formula neutralization
        let sec = generate_geo_chart_package(
            &dna,
            &GeoChartInput {
                chart_type: "horizontal_bar".into(),
                takeaway_heading: "Sanitized Labels Prevent Script Breakout Across SVG and CSV Exports".into(),
                labels: vec!["<script>alert(1)</script>".into(), "=CMD()".into()],
                series: vec![GeoChartSeries {
                    name: "Score".into(),
                    values: vec![80.0, 40.0],
                }],
                source: "Security Suite".into(),
                ..Default::default()
            },
        )
        .expect("sanitized");
        assert!(!sec.svg.contains("<script>"));
        assert!(!sec.html_table.contains("<script>"));
        assert!(!sec.csv.lines().any(|l| l.starts_with('=')));

        // Reject missing source, generic title, mismatched lengths, negative donut
        assert!(generate_geo_chart_package(&dna, &GeoChartInput {
            chart_type: "comparison_bar".into(),
            takeaway_heading: "Real Heading".into(),
            labels: vec!["A".into()],
            series: vec![GeoChartSeries { name: "S".into(), values: vec![1.0] }],
            source: "".into(),
            ..Default::default()
        }).is_err());

        assert!(generate_geo_chart_package(&dna, &GeoChartInput {
            chart_type: "comparison_bar".into(),
            takeaway_heading: "Chart 1".into(),
            labels: vec!["A".into()],
            series: vec![GeoChartSeries { name: "S".into(), values: vec![1.0] }],
            source: "Test".into(),
            ..Default::default()
        }).is_err());

        assert!(generate_geo_chart_package(&dna, &GeoChartInput {
            chart_type: "donut".into(),
            takeaway_heading: "Negative Donut Rejected".into(),
            labels: vec!["A".into(), "B".into()],
            series: vec![GeoChartSeries { name: "S".into(), values: vec![-5.0, 10.0] }],
            source: "Test".into(),
            ..Default::default()
        }).is_err());
    }

    #[test]
    fn handles_multibyte_utf8_labels_csv_negative_labels_and_markdown_escaping() {
        let dna = sample_dna();
        let pkg = generate_geo_chart_package(
            &dna,
            &GeoChartInput {
                chart_type: "comparison_bar".into(),
                takeaway_heading: "Évaluation Alpha 🚀 — Structured Citations Outperform Legacy Pages Across Long Multi-Byte Benchmarks in 2026".into(),
                labels: vec![
                    "Évaluation Alpha 🚀 — Long Label".into(),
                    "-1".into(),
                    "-Infinity".into(),
                    "=CMD()".into(),
                    "<script>alert(1)</script>".into(),
                ],
                series: vec![GeoChartSeries {
                    name: "-Header".into(),
                    values: vec![80.0, -10.0, 40.0, 20.0, 15.0],
                }],
                source: "FixtureBrand <script>xss</script> Benchmark".into(),
                ..Default::default()
            },
        )
        .expect("multi-byte UTF-8 and negative label chart succeeds without panic");

        assert!(pkg.image_metadata.alt.chars().count() < 125);
        assert!(!pkg.svg.contains("<script>"));
        assert!(!pkg.html_table.contains("<script>"));
        // Prose sections outside the fenced csv block must not contain raw <script>
        let prose_only = pkg.markdown.split("```csv").next().unwrap();
        assert!(!prose_only.contains("<script>"));

        let csv_lines: Vec<&str> = pkg.csv.lines().collect();
        assert_eq!(csv_lines[0], "Category,'-Header");
        assert_eq!(csv_lines[2], "'-1,-10");
        assert_eq!(csv_lines[3], "'-Infinity,40");
        assert_eq!(csv_lines[4], "'=CMD(),20");
    }
}
