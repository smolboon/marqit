use chrono::Utc;
use gtm_aeo::{
    AeoVeto, CheckResult, FeedItemInput, IntelligenceRubricInput, PageAuditInput, PhasePriority,
    RemediationFramework, RemediationPlanInput, ResourceCenterInput, ResourceSubsection,
    RubricDimensionScore, Site16AuditInput, aggregate_site_16_checks, build_resource_center_bundle,
    evaluate_page_16_checks, evaluate_robots_ai_matrix, generate_aeo_remediation_plan,
    parse_resource_manifest_markdown, render_aeo_16_audit_markdown, score_to_grade,
    site_16_input_from_snapshot,
};
use gtm_core::{
    ActionRiskTier, AuditorVerdict, BrandDna, BusinessModel, CrawledPageSummary, DispatchMode,
    ScoreState, SiteSnapshot, VisualTokens,
};
use std::collections::BTreeMap;
use uuid::Uuid;

fn fixture_brand_dna() -> BrandDna {
    BrandDna {
        workspace_id: Uuid::now_v7(),
        version: 1,
        brand_name: "Acme AEO".into(),
        domain: "acme-aeo.example".into(),
        one_liner: "Deterministic AI Search and Generative Engine Optimization platform for lean teams.".into(),
        category: "AEO & GEO Infrastructure".into(),
        business_model: BusinessModel::Saas,
        visual_tokens: VisualTokens {
            primary_hex: Some("#0f172a".into()),
            accent_hex: Some("#2563eb".into()),
            surface_hex: Some("#f8fafc".into()),
            ..VisualTokens::default()
        },
        icp_summary: "B2B SaaS growth engineering teams".into(),
        value_props: vec![
            "16-check deterministic AEO audit".into(),
            "Dual-runtime Rust and Cloudflare Workers parity".into(),
        ],
        voice_attributes: Vec::new(),
        banned_terms: vec!["revolutionary".into()],
        competitors: Vec::new(),
        detected_stack: vec!["Next.js".into()],
        verified_claims: Vec::new(),
        docs_ready: 1,
        updated_at: Utc::now(),
    }
}

const FIXTURE_INDEX_HTML: &str = r#"<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Fixture AEO Audit Site for GTM Engineer Skills</title>
    <meta
      name="description"
      content="A fixture website used to regression test the deterministic AEO audit script with strong metadata, structure, and AI-readable content."
    />
    <link rel="canonical" href="https://fixture.example/" />
    <meta property="og:title" content="Fixture AEO Audit Site for GTM Engineer Skills" />
    <meta
      property="og:description"
      content="A deterministic local website fixture for testing the AEO audit script and its machine-readable checks."
    />
    <link rel="alternate" type="application/rss+xml" title="Fixture Feed" href="/feed.xml" />
    <script type="application/ld+json">
      {
        "@context": "https://schema.org",
        "@type": "WebSite",
        "name": "Fixture AEO Audit Site",
        "url": "https://fixture.example/"
      }
    </script>
  </head>
  <body>
    <header>
      <nav>
        <a href="/">Home</a>
        <a href="/guide">Guide</a>
        <a href="/product">Product</a>
        <a href="/guide">FAQ Guide</a>
        <a href="/product">Platform</a>
        <a href="/">Overview</a>
      </nav>
    </header>
    <main>
      <h1>Answer-first AEO guidance for regression testing</h1>
      <p>
        AEO audit fixtures exist to prove that the crawler can find direct answers, structured content,
        metadata, internal links, and citation-friendly context without depending on a live website.
        This page explains the purpose of the fixture site in plain language so the audit can extract a
        usable answer immediately. The page is intentionally verbose because the script rewards content
        depth, direct explanation, and clear structure that survives HTML-to-text extraction.
      </p>
      <h2>Why this fixture exists</h2>
      <p>
        The GTM Engineer Skills repository needs deterministic test assets. Live websites change too often,
        and a regression suite that depends on production pages will fail for reasons unrelated to prompt or
        code quality. This fixture page acts like a controlled benchmark. It includes enough body text, strong
        metadata, semantic headings, and navigational signals to pass the deterministic portion of the audit.
        That lets contributors refactor the script with confidence while keeping the expected behavior fixed.
      </p>
      <h3>What the audit should observe</h3>
      <p>
        The crawler should detect one H1, a descriptive title, a substantial meta description, canonical
        markup, JSON-LD, and Open Graph tags. It should also see several internal links, a valid RSS feed,
        accessible robots rules for AI crawlers, and a valid llms.txt file. Each of those signals represents
        a requirement that real customer sites often miss. By preserving them in one local benchmark, the repo
        gains a stable regression target for future work on AEO-focused skills.
      </p>
      <p>
        The content also uses exact wording about agents, discoverability, quotability, and structure because
        those are the same concepts referenced throughout the skill set. A deterministic fixture does not need
        to be stylish, but it does need to mimic realistic prose density and heading usage. That is why these
        paragraphs are long enough to cross the word threshold and structured enough to support clean passage
        extraction by both the script and any future rubric-based evaluation.
      </p>
      <img src="/chart.svg" alt="Structured fixture chart showing that deterministic audits need stable content inputs" />
    </main>
  </body>
</html>"#;

const FIXTURE_GUIDE_HTML: &str = r#"<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Fixture Guide to AI-readable Website Structure</title>
    <meta
      name="description"
      content="A detailed fixture guide describing the structural elements that make websites easier for AI systems to crawl, parse, and cite."
    />
    <link rel="canonical" href="https://fixture.example/guide" />
    <meta property="og:title" content="Fixture Guide to AI-readable Website Structure" />
    <meta
      property="og:description"
      content="A local guide page used in deterministic tests for metadata, heading hierarchy, and answer-first copy."
    />
    <meta property="article:published_time" content="2026-05-20" />
    <meta property="article:modified_time" content="2026-05-24" />
    <meta name="author" content="Fixture Editorial Team" />
    <script type="application/ld+json">
      {
        "@context": "https://schema.org",
        "@type": "Article",
        "headline": "Fixture Guide to AI-readable Website Structure",
        "author": {
          "@type": "Person",
          "name": "Fixture Editorial Team"
        },
        "datePublished": "2026-05-20",
        "dateModified": "2026-05-24"
      }
    </script>
  </head>
  <body>
    <header>
      <nav>
        <a href="/">Home</a>
        <a href="/guide">Guide</a>
        <a href="/product">Product</a>
        <a href="/">Summary</a>
        <a href="/product">Implementation</a>
        <a href="/guide">Checklist</a>
      </nav>
    </header>
    <main>
      <h1>How to structure a page so AI systems can cite it</h1>
      <p>
        A page becomes easier for AI systems to cite when it opens with a direct answer, uses semantic headings,
        contains verifiable details, and provides enough context for a quote to stand alone. This fixture guide
        states that rule in the first paragraph because answer-first delivery is a core part of the audit rubric.
        The rest of the page expands on the idea using predictable sections and stable wording that should remain
        unchanged across test runs.
      </p>
      <h2>Direct answers come first</h2>
      <p>
        Search systems and AI assistants often extract the earliest passage that cleanly answers a user question.
        When a page delays the answer behind branding or filler, the odds of extraction drop. This fixture therefore
        leads with a clear definition and repeats the concept in supporting paragraphs. The goal is not literary flair.
        The goal is stable retrieval quality that can be measured consistently across script revisions and future eval
        harnesses.
      </p>
      <h3>Evidence and structure support quoting</h3>
      <p>
        Structured passages make quoting easier because the model can isolate a short unit without carrying along
        excess context. Evidence also matters. In a real article that means dates, measurements, named sources, and
        tables. In this benchmark it means explicit mentions of metadata, schema, headings, dates, and internal links.
        Those are the deterministic clues the current script can verify today, and they are the same signals a later
        rubric evaluator can inspect when scoring answer readiness and structural clarity.
      </p>
      <p>
        The guide also includes an author name and publication dates because freshness and attribution are part of the
        broader AEO story. Even though the deterministic script only uses those fields in heuristics, keeping them in the
        fixture gives the repo realistic content to evaluate. That keeps the benchmark useful for both the current script
        and the next layer of evals that will judge report quality or answer synthesis against saved crawl outputs.
      </p>
      <img src="/chart.svg" alt="Guide illustration showing answer first structure and semantic headings" />
    </main>
  </body>
</html>"#;

const FIXTURE_PRODUCT_HTML: &str = r#"<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Fixture Product Page for AI Citation Optimization</title>
    <meta
      name="description"
      content="A fixture product page that demonstrates strong metadata, internal linking, structured data, and enough copy depth to pass the audit."
    />
    <link rel="canonical" href="https://fixture.example/product" />
    <meta property="og:title" content="Fixture Product Page for AI Citation Optimization" />
    <meta
      property="og:description"
      content="A local product page fixture designed to pass deterministic AEO checks in automated tests."
    />
    <script type="application/ld+json">
      {
        "@context": "https://schema.org",
        "@type": "Product",
        "name": "Fixture Citation Optimizer",
        "description": "A local benchmark product used to test AI discoverability checks."
      }
    </script>
  </head>
  <body>
    <header>
      <nav>
        <a href="/">Home</a>
        <a href="/guide">Guide</a>
        <a href="/product">Product</a>
        <a href="/guide">Docs</a>
        <a href="/">Resources</a>
        <a href="/product">Pricing</a>
      </nav>
    </header>
    <main>
      <h1>Fixture product page with machine-readable product signals</h1>
      <p>
        Product pages need to explain what the product does, who it is for, and why it matters in language that an AI
        system can quote without surrounding context. This fixture page exists to satisfy that standard. It contains a
        clear title, long description, canonical URL, Open Graph fields, and Product schema so the audit can verify that
        all of those machine-readable signals are present at once.
      </p>
      <h2>What this benchmark product represents</h2>
      <p>
        The product itself is fictional. Its job is to simulate a real SaaS page with stable semantics and enough body
        text to clear the depth threshold. It also links heavily to related resources because internal linking is part of
        the deterministic score. The wording intentionally references discoverability, answers, and citations so the page
        aligns with the larger repository theme instead of looking like generic lorem ipsum. That makes failures easier to
        interpret when contributors inspect the saved JSON report from the test run.
      </p>
      <h3>Why regression fixtures matter</h3>
      <p>
        Without fixtures, contributors would have to depend on external websites that can change structure, metadata, or
        crawl availability at any time. Regression tests would then fail noisily for reasons unrelated to code quality.
        By keeping the product page local, the suite can assert a stable foundational score and a stable set of passing
        checks. That is the right first milestone for this repo because it creates confidence in the deterministic layer
        before adding more expensive rubric-based or agent-based evaluation lanes.
      </p>
      <p>
        The final paragraph exists mainly to push the content above the minimum word count while preserving readable prose.
        Real product pages should of course include better proof, screenshots, and deeper buyer-facing content. For a test
        asset, the goal is simpler: keep enough structure and text in place that the crawler sees a healthy, well-linked,
        machine-readable page every time the test suite runs locally or in CI.
      </p>
      <img src="/chart.svg" alt="Product fixture diagram emphasizing structured data and internal linking" />
    </main>
  </body>
</html>"#;

const FIXTURE_LLMS_TXT: &str = r#"# Fixture AEO Audit Site

> This llms.txt file exists to help deterministic tests verify that the site publishes a machine-readable index for AI systems and retrieval tools.

## Documentation
- [Guide](http://127.0.0.1/guide)
- [Product](http://127.0.0.1/product)

## Key Pages
- [Home](http://127.0.0.1/)
- [Guide](http://127.0.0.1/guide)
- [Product](http://127.0.0.1/product)
"#;

const FIXTURE_ROBOTS_TXT: &str = r#"User-agent: *
Allow: /

User-agent: GPTBot
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: Google-Extended
Allow: /

User-agent: OAI-SearchBot
Allow: /

User-agent: anthropic-ai
Allow: /

User-agent: ChatGPT-User
Allow: /

User-agent: Bytespider
Allow: /

User-agent: CCBot
Allow: /

Sitemap: /sitemap.xml
"#;

const FIXTURE_SITEMAP_XML: &str = r#"<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>http://127.0.0.1/</loc></url>
  <url><loc>http://127.0.0.1/guide</loc></url>
  <url><loc>http://127.0.0.1/product</loc></url>
</urlset>
"#;

const FIXTURE_FEED_XML: &str = r#"<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>Fixture Feed</title>
    <link>http://127.0.0.1/</link>
    <description>Fixture RSS feed for deterministic AEO tests.</description>
    <item>
      <title>Fixture guide update</title>
      <link>http://127.0.0.1/guide</link>
      <description>Stable feed entry for the audit regression suite.</description>
    </item>
  </channel>
</rss>
"#;

fn build_audit_site_input() -> Site16AuditInput {
    Site16AuditInput {
        domain: "127.0.0.1".into(),
        base_url: "http://127.0.0.1".into(),
        pages: vec![
            PageAuditInput {
                url: "http://127.0.0.1/".into(),
                status_code: 200,
                html: FIXTURE_INDEX_HTML.into(),
                headers: BTreeMap::new(),
            },
            PageAuditInput {
                url: "http://127.0.0.1/guide".into(),
                status_code: 200,
                html: FIXTURE_GUIDE_HTML.into(),
                headers: BTreeMap::new(),
            },
            PageAuditInput {
                url: "http://127.0.0.1/product".into(),
                status_code: 200,
                html: FIXTURE_PRODUCT_HTML.into(),
                headers: BTreeMap::new(),
            },
        ],
        robots_txt: Some(FIXTURE_ROBOTS_TXT.into()),
        llms_txt: Some(FIXTURE_LLMS_TXT.into()),
        well_known_llms_txt: None,
        llms_full_txt: None,
        sitemap_xml: Some(FIXTURE_SITEMAP_XML.into()),
        rss_feed: Some(FIXTURE_FEED_XML.into()),
        discovered_from_sitemap: Some(3),
        failed_pages: 0,
        max_pages: Some(3),
        llm_rubric: None,
    }
}

#[test]
fn f6_audit_site_fixture_matches_exact_baseline_and_partial_honesty() {
    let input = build_audit_site_input();
    let report = aggregate_site_16_checks(&input).expect("audit fixture passes");

    assert_eq!(report.page_audits.len(), 3);
    for p in &report.page_audits {
        assert_eq!(p.score, 112, "page {} should earn 112/112", p.url);
        assert_eq!(p.max_score, 112);
    }

    assert_eq!(report.foundational_earned, 142);
    assert_eq!(report.foundational_max, 142);
    assert_eq!(report.foundational_score, 100);
    assert!(report.llms_valid);
    assert!(report.ai_bot_blocked.is_empty());
    assert!(report.rss_feed_found);
    assert!(report.prioritized_fixes.is_empty());

    assert_eq!(report.heuristic_intelligence_score, 64);
    assert_eq!(report.provisional_score, 82);
    assert_eq!(report.provisional_grade, "B+");

    // Verify all 6 heuristic signal scores match exact baseline
    let sig_score = |id: &str| {
        report
            .intelligence_signals
            .iter()
            .find(|s| s.id == id)
            .expect("signal exists")
            .score
    };
    assert_eq!(sig_score("answer-readiness"), 50);
    assert_eq!(sig_score("evidence-density"), 50);
    assert_eq!(sig_score("quotability"), 58);
    assert_eq!(sig_score("content-depth"), 63);
    assert_eq!(sig_score("freshness"), 80);
    assert_eq!(sig_score("structural-clarity"), 80);

    // Honesty invariant: unbound LLM rubric MUST remain PartialTechnicalOnly
    assert_eq!(report.score_state, ScoreState::PartialTechnicalOnly);
    assert_eq!(report.intelligence_score, None);
    assert_eq!(report.overall_score, None);
    assert_eq!(report.letter_grade, None);
    assert_eq!(report.verdict, AuditorVerdict::Ship);
    assert!(report.vetoes.is_empty());

    let md = render_aeo_16_audit_markdown(&report);
    assert!(md.contains("# AEO/GEO Audit — 127.0.0.1"));
    assert!(md.contains("PartialTechnicalOnly"));
    assert!(md.contains("82 / 100 (B+)"));
}

#[test]
fn f6_rubric_evaluator_divergence_and_grade_scale() {
    let mut input = build_audit_site_input();
    input.llm_rubric = Some(IntelligenceRubricInput {
        dimensions: vec![
            RubricDimensionScore {
                dimension: "Answer Readiness".into(),
                rationale: "Leads with clear definitions on product and guide pages.".into(),
                score: 5, // 100 vs heuristic 50 -> delta 50 > 25!
                key_finding: "Strong opening definitions across key templates.".into(),
            },
            RubricDimensionScore {
                dimension: "Quotability".into(),
                rationale: "Concise paragraphs under descriptive headings.".into(),
                score: 4,
                key_finding: "Standalone sections support direct quoting.".into(),
            },
            RubricDimensionScore {
                dimension: "Evidence Density".into(),
                rationale: "Includes dates and schema attribution on guide page.".into(),
                score: 3,
                key_finding: "Could add more numeric statistics per section.".into(),
            },
            RubricDimensionScore {
                dimension: "Content Depth".into(),
                rationale: "Over 300 body words on every audited page.".into(),
                score: 4,
                key_finding: "Covers core topics without thin pages.".into(),
            },
            RubricDimensionScore {
                dimension: "Freshness".into(),
                rationale: "Guide carries explicit 2026 published and modified dates.".into(),
                score: 4,
                key_finding: "Timestamps and RSS feed signal active maintenance.".into(),
            },
            RubricDimensionScore {
                dimension: "Structural Clarity".into(),
                rationale: "Single H1 and clean H1->H2->H3 hierarchy on all pages.".into(),
                score: 4,
                key_finding: "Zero skipped heading levels detected.".into(),
            },
        ],
    });

    let report = aggregate_site_16_checks(&input).expect("scored audit");
    // sum = 24 -> (24/6)*20 = 80; composite = round(0.5*100 + 0.5*80) = 90 -> "A"
    assert_eq!(report.score_state, ScoreState::Scored);
    assert_eq!(report.intelligence_score, Some(80));
    assert_eq!(report.overall_score, Some(90));
    assert_eq!(report.letter_grade.as_deref(), Some("A"));
    assert_eq!(report.verdict, AuditorVerdict::Ship);
    assert!(
        report
            .divergence_warnings
            .iter()
            .any(|w| w.dimension == "Answer Readiness" && w.delta == 50)
    );

    // Reject empty rationale (rationale-before-score invariant)
    let mut bad_input = build_audit_site_input();
    bad_input.llm_rubric = Some(IntelligenceRubricInput {
        dimensions: input
            .llm_rubric
            .unwrap()
            .dimensions
            .into_iter()
            .enumerate()
            .map(|(i, mut d)| {
                if i == 0 {
                    d.rationale = "   ".into();
                }
                d
            })
            .collect(),
    });
    assert!(aggregate_site_16_checks(&bad_input).is_err());

    assert_eq!(score_to_grade(95), "A+");
    assert_eq!(score_to_grade(90), "A");
    assert_eq!(score_to_grade(85), "A-");
    assert_eq!(score_to_grade(80), "B+");
    assert_eq!(score_to_grade(75), "B");
    assert_eq!(score_to_grade(70), "B-");
    assert_eq!(score_to_grade(65), "C+");
    assert_eq!(score_to_grade(60), "C");
    assert_eq!(score_to_grade(55), "C-");
    assert_eq!(score_to_grade(40), "D");
    assert_eq!(score_to_grade(39), "F");
}

#[test]
fn f6_vetoes_distinguish_training_bots_vs_search_discovery_and_enforce_caps() {
    // 1. Blocking GPTBot (TrainingOptOut) fails `ai-bot-access` check WITHOUT triggering SearchBotRobotsBlocked veto!
    let mut training_blocked = build_audit_site_input();
    training_blocked.robots_txt = Some("User-agent: GPTBot\nDisallow: /\n\nUser-agent: *\nAllow: /\n".into());
    let rep1 = aggregate_site_16_checks(&training_blocked).expect("audit");
    assert_eq!(rep1.ai_bot_blocked, vec!["GPTBot".to_string()]);
    assert!(!rep1.checks.iter().find(|c| c.id == "ai-bot-access").unwrap().passed);
    assert!(!rep1.vetoes.contains(&AeoVeto::SearchBotRobotsBlocked));
    assert_eq!(rep1.verdict, AuditorVerdict::Ship);

    // 2. Blocking OAI-SearchBot (SearchDiscovery) triggers 1 veto -> technical_score capped <= 59, Fix
    let mut search_blocked = build_audit_site_input();
    search_blocked.robots_txt =
        Some("User-agent: OAI-SearchBot\nDisallow: /\n\nUser-agent: *\nAllow: /\n".into());
    let rep2 = aggregate_site_16_checks(&search_blocked).expect("audit");
    assert!(rep2.vetoes.contains(&AeoVeto::SearchBotRobotsBlocked));
    assert_eq!(rep2.technical_score, Some(59));
    assert_eq!(rep2.verdict, AuditorVerdict::Fix);

    // 3. Two vetoes (SearchBotRobotsBlocked + HomepageNoindexLeak) -> None & Block
    let mut two_vetoes = search_blocked;
    two_vetoes.pages[0].html = two_vetoes.pages[0]
        .html
        .replace("</head>", "<meta name=\"robots\" content=\"noindex, noai\" /></head>");
    let rep3 = aggregate_site_16_checks(&two_vetoes).expect("audit");
    assert!(rep3.vetoes.contains(&AeoVeto::SearchBotRobotsBlocked));
    assert!(rep3.vetoes.contains(&AeoVeto::HomepageNoindexLeak));
    assert_eq!(rep3.technical_score, None);
    assert_eq!(rep3.verdict, AuditorVerdict::Block);
    assert!(!rep3.checks.iter().find(|c| c.id == "ai-meta-tags").unwrap().passed);
}

#[test]
fn f6_multipage_threshold_well_known_llms_x_robots_and_snapshot_adapter() {
    // 4/5 = 0.80 passes; 3/5 = 0.60 fails
    let mut pages = Vec::new();
    for i in 0..5 {
        let html = if i < 4 {
            FIXTURE_GUIDE_HTML.to_string()
        } else {
            // 1 page missing canonical, heading-hierarchy skip (H1 -> H3), short text
            "<!doctype html><html><head><title>Short</title><meta name=\"robots\" content=\"nosnippet\" /></head><body><h1>Only H1</h1><h3>Skipped</h3><p>Thin body.</p></body></html>".to_string()
        };
        pages.push(PageAuditInput {
            url: format!("https://example.com/page-{i}"),
            status_code: 200,
            html,
            headers: BTreeMap::new(),
        });
    }
    // Check /.well-known/llms.txt fallback and /llms-full.txt tracking
    let mut headers = BTreeMap::new();
    headers.insert("X-Robots-Tag".into(), "noai".into());
    pages[0].headers = headers;

    let report = aggregate_site_16_checks(&Site16AuditInput {
        domain: "example.com".into(),
        base_url: "https://example.com".into(),
        pages,
        robots_txt: Some(FIXTURE_ROBOTS_TXT.into()),
        llms_txt: None,
        well_known_llms_txt: Some(FIXTURE_LLMS_TXT.into()),
        llms_full_txt: Some("# Full Context".into()),
        sitemap_xml: Some(FIXTURE_SITEMAP_XML.into()),
        rss_feed: Some(FIXTURE_FEED_XML.into()),
        discovered_from_sitemap: Some(5),
        failed_pages: 0,
        max_pages: Some(5),
        llm_rubric: None,
    })
    .expect("audit");

    assert!(report.llms_valid);
    assert_eq!(report.llms_txt_paths_found, vec!["/.well-known/llms.txt"]);
    assert!(report.llms_full_txt_found);
    // canonical passed on 4/5 (80%) -> passed!
    assert!(report.checks.iter().find(|c| c.id == "canonical").unwrap().passed);
    // ai-meta-tags failed on 2/5 (3/5 = 60% < 80%) -> failed!
    assert!(!report.checks.iter().find(|c| c.id == "ai-meta-tags").unwrap().passed);
    assert_eq!(report.worst_pages.len(), 5);
    assert_eq!(report.pages_for_review.len(), 5);

    // Snapshot adapter check
    let snap = SiteSnapshot {
        normalized_url: "https://acme.example/".into(),
        domain: "acme.example".into(),
        live_fetched: true,
        fetch_note: None,
        homepage: CrawledPageSummary {
            url: "https://acme.example/".into(),
            final_url: "https://acme.example/".into(),
            status_code: 200,
            ttfb_ms: 45,
            payload_bytes: 2048,
            title: Some("Acme Example Platform for AEO".into()),
            meta_description: Some("Acme Example helps teams publish structured AI-ready pages and citations reliably.".into()),
            canonical: Some("https://acme.example/".into()),
            meta_robots: None,
            og_title: Some("Acme".into()),
            og_description: Some("Acme description".into()),
            og_image: None,
            twitter_card: None,
            headings: vec![(1, "Acme Platform".into()), (2, "How it works".into())],
            visible_word_count: 280,
            images_total: 1,
            images_missing_alt: 0,
            cta_texts: Vec::new(),
            form_field_count: 0,
            jsonld_types: vec!["Organization".into()],
            jsonld_errors: Vec::new(),
            internal_links: vec!["/a".into(), "/b".into(), "/c".into(), "/d".into(), "/e".into()],
            social_links: Vec::new(),
            excerpt_text: "Acme is an AEO platform for B2B teams.".into(),
            needs_js_verification: false,
        },
        subpages: Vec::new(),
        robots_txt: Some(FIXTURE_ROBOTS_TXT.into()),
        sitemap_url_count: 1,
        llms_txt_present: true,
        llms_txt_bytes: 150,
        detected_stack: Vec::new(),
        visual_tokens: VisualTokens::default(),
        crawled_at: Utc::now(),
    };
    let adapted = site_16_input_from_snapshot(&snap);
    let snap_rep = aggregate_site_16_checks(&adapted).expect("adapted audit");
    assert_eq!(snap_rep.pages_crawled, 1);
    assert!(snap_rep.foundational_score >= 85);

    // Ensure CheckResult helper works
    let p_check: &CheckResult = &snap_rep.checks[0];
    assert_eq!(p_check.id, "title");

    // Direct evaluate_page_16_checks edge cases: reversed meta attrs & <script> fake <h1>
    let edge_page = evaluate_page_16_checks(&PageAuditInput {
        url: "https://example.com/edge".into(),
        status_code: 200,
        html: r#"<!doctype html><html><head>
            <title>Edge Case Page Title Here</title>
            <meta content="This meta description has reversed attribute order and is well over fifty characters long." name="description" />
            <meta content="Example OG Title" property="og:title" />
            <meta content="Example OG Description" property="og:description" />
            <link href="https://example.com/edge" rel="canonical" />
            <script>const h = "<h1>Fake H1 inside script</h1>";</script>
            <script type="application/ld+json">{broken</script>
        </head><body><div id="__next"></div><script src="/app.js"></script></body></html>"#
            .into(),
        headers: BTreeMap::new(),
    });
    assert!(edge_page.checks.iter().find(|c| c.id == "meta-description").unwrap().passed);
    assert!(edge_page.checks.iter().find(|c| c.id == "og").unwrap().passed);
    assert!(edge_page.checks.iter().find(|c| c.id == "canonical").unwrap().passed);
    assert_eq!(edge_page.ai_view.h1_count, 0);
    assert_eq!(edge_page.ai_view.jsonld_errors.len(), 1);
    assert!(edge_page.ai_view.needs_js_verification);

    // InvalidJsonLdSyntax + ZeroSsrContent vetoes trigger together -> None & Block
    let veto_rep = aggregate_site_16_checks(&Site16AuditInput {
        domain: "example.com".into(),
        base_url: "https://example.com".into(),
        pages: vec![PageAuditInput {
            url: "https://example.com/".into(),
            status_code: 200,
            html: edge_page.ai_view.url.replace("https://example.com/edge", "")
                + r#"<!doctype html><html><head><script type="application/ld+json">{bad</script></head><body><div id="root"></div><script src="/main.js"></script></body></html>"#,
            headers: BTreeMap::new(),
        }],
        ..Site16AuditInput::default()
    })
    .expect("veto audit");
    assert!(veto_rep.vetoes.contains(&AeoVeto::InvalidJsonLdSyntax));
    assert!(veto_rep.vetoes.contains(&AeoVeto::ZeroSsrContent));
    assert_eq!(veto_rep.verdict, AuditorVerdict::Block);
    assert_eq!(veto_rep.technical_score, None);
}

#[test]
fn f7_remediation_generates_p1_to_p4_and_code_pr_draft_for_all_10_frameworks() {
    let dna = fixture_brand_dna();
    let mut failing_input = build_audit_site_input();
    failing_input.robots_txt = Some("User-agent: GPTBot\nDisallow: /\nUser-agent: OAI-SearchBot\nDisallow: /\n".into());
    failing_input.llms_txt = None;
    failing_input.rss_feed = None;
    failing_input.pages[0].html = "<!doctype html><html><head><meta name=\"robots\" content=\"noindex, nosnippet\" /></head><body><h1>Hi</h1></body></html>".into();
    let audit = aggregate_site_16_checks(&failing_input).expect("failing audit");

    for fw in RemediationFramework::ALL {
        let plan = generate_aeo_remediation_plan(&RemediationPlanInput {
            dna: dna.clone(),
            framework: fw,
            audit: Some(audit.clone()),
            routes: vec!["/".into(), "/pricing".into(), "/resources".into()],
            include_training_opt_out: false,
            rss_items: vec![FeedItemInput {
                title: "Launch".into(),
                url: "/resources/guides/launch".into(),
                description: "Launch guide".into(),
                published_at: "2026-05-24".into(),
            }],
            base_branch: Some("main".into()),
        })
        .expect("remediation plan");

        assert_eq!(plan.pr_draft.dispatch_mode, DispatchMode::CodePrDraft);
        assert_eq!(plan.pr_draft.risk_tier, ActionRiskTier::Tier2GatedExternal);
        assert!(!plan.pr_draft.files.is_empty());

        // Generated robots.txt MUST pass all 14 bots & 9 AI bots
        let matrix = evaluate_robots_ai_matrix(Some(&plan.robots_txt));
        assert!(matrix.iter().all(|b| b.allowed), "all bots allowed for {:?}", fw);

        // Generated llms.txt & .well-known/llms.txt & llms-full.txt & sitemap <lastmod> & RSS
        assert!(plan.pr_draft.files.iter().any(|f| f.path.ends_with("llms.txt")));
        assert!(
            plan.pr_draft
                .files
                .iter()
                .any(|f| f.path.ends_with(".well-known/llms.txt"))
        );
        assert!(plan.pr_draft.files.iter().any(|f| f.path.ends_with("llms-full.txt")));
        assert!(plan.sitemap_xml.contains("<lastmod>"));
        assert!(plan.rss_xml.contains("<rss version=\"2.0\""));

        // P1-P4 phases populated
        assert_eq!(plan.phases.len(), 4);
        assert_eq!(plan.phases[0].priority, PhasePriority::P1);
        assert!(!plan.phases[0].tasks.is_empty());
        assert!(!plan.phases[3].tasks.is_empty());
    }

    // Also test lenient framework parser including "11ty"
    assert_eq!(
        RemediationFramework::from_str_lenient("11ty"),
        Some(RemediationFramework::Eleventy)
    );
    assert_eq!(
        RemediationFramework::from_str_lenient("Next.js"),
        Some(RemediationFramework::NextJsAppRouter)
    );
}

#[test]
fn f8_resource_manifest_validation_and_10_framework_bundle_builder() {
    let valid_md = r#"---
title: "How to Audit Website AEO in 2026"
title_tag: "How to Audit Website AEO in 2026 | Acme AEO"
meta_description: "A deterministic step-by-step guide to auditing AI search readiness across 16 technical and content checks."
slug: "how-to-audit-website-aeo"
url: "/resources/guides/how-to-audit-website-aeo"
primary_keyword: "website aeo audit"
secondary_keywords: ["llms.txt", "robots.txt", "json-ld"]
target_geo_prompts: ["How do I audit my site for AI search citations?"]
page_type: "guide"
section: "resources"
subsection: "guides"
supports: ["aeo-checklist"]
date: "2026-05-20"
modified_date: "2026-05-24"
author: "Acme Research"
priority: "p1"
---

AEO auditing evaluates whether AI search engines can crawl, extract, and attribute your site accurately.

## Deterministic Checklist

| Check | Points | Threshold |
|---|---:|---|
| llms.txt | 10 | >100 chars |
| AI Bots | 12 | 9 bots |

## Frequently Asked Questions

### How long does an AEO audit take?

A deterministic 16-check crawl completes in seconds.

<script type="application/ld+json">
{"@context":"https://schema.org","@type":"FAQPage","mainEntity":[{"@type":"Question","name":"How long does an AEO audit take?","acceptedAnswer":{"@type":"Answer","text":"Seconds."}}]}
</script>
"#;

    let a1 = parse_resource_manifest_markdown(valid_md).expect("valid manifest");
    assert_eq!(a1.slug, "how-to-audit-website-aeo");
    assert_eq!(a1.subsection, ResourceSubsection::Guides);
    assert_eq!(a1.embedded_jsonld.len(), 1);
    assert!(!a1.body_markdown.contains("application/ld+json"));

    // Reject missing required frontmatter fields
    let missing_fm = "---\ntitle: \"Only Title\"\nslug: \"only-title\"\n---\nBody text.\n";
    let err = parse_resource_manifest_markdown(missing_fm).expect_err("must reject missing fields");
    assert!(err.to_string().contains("missing required frontmatter field"));

    // Reject traversal slug
    let traversal_md = valid_md.replace("how-to-audit-website-aeo", "../etc/passwd");
    assert!(parse_resource_manifest_markdown(&traversal_md).is_err());

    // Build 5 articles to verify <=3 related cards ranked by `supports` + shared keywords
    let mut a2 = a1.clone();
    a2.slug = "aeo-checklist".into();
    a2.title = "Complete AEO Checklist".into();
    a2.subsection = ResourceSubsection::Learn;
    a2.keywords = vec!["llms.txt".into()];

    let mut a3 = a1.clone();
    a3.slug = "robots-txt-for-ai".into();
    a3.title = "Configuring robots.txt for AI".into();
    a3.subsection = ResourceSubsection::Guides;
    a3.keywords = vec!["robots.txt".into(), "json-ld".into()];

    let mut a4 = a1.clone();
    a4.slug = "aeo-platform-comparison".into();
    a4.title = "AEO Platform Comparison".into();
    a4.subsection = ResourceSubsection::Comparisons;
    a4.keywords = vec!["json-ld".into()];

    let mut a5 = a1.clone();
    a5.slug = "may-2026-release".into();
    a5.title = "May 2026 Release Notes".into();
    a5.subsection = ResourceSubsection::Blog;
    a5.keywords = vec!["changelog".into()];

    let dna = fixture_brand_dna();
    for fw in RemediationFramework::ALL {
        let bundle = build_resource_center_bundle(&ResourceCenterInput {
            dna: dna.clone(),
            framework: fw,
            articles: vec![a1.clone(), a2.clone(), a3.clone(), a4.clone(), a5.clone()],
            base_branch: None,
        })
        .expect("resource bundle");

        assert_eq!(bundle.pr_draft.dispatch_mode, DispatchMode::CodePrDraft);
        assert_eq!(bundle.pr_draft.risk_tier, ActionRiskTier::Tier2GatedExternal);
        assert!(bundle.routes_generated.contains(&"/resources".to_string()));
        assert!(bundle.routes_generated.contains(&"/resources/learn".to_string()));
        assert!(bundle.routes_generated.contains(&"/resources/guides".to_string()));
        assert!(bundle.routes_generated.contains(&"/resources/blog".to_string()));
        assert!(bundle.routes_generated.contains(&"/resources/comparisons".to_string()));

        let guide_page = bundle
            .rendered_pages
            .iter()
            .find(|p| p.route == "/resources/guides/how-to-audit-website-aeo")
            .expect("guide page");
        assert!(guide_page.html.contains("class=\"breadcrumbs\""));
        assert!(guide_page.html.contains("class=\"toc-sidebar\""));
        assert!(guide_page.html.contains("class=\"direct-answer\""));
        assert!(guide_page.html.contains("class=\"table-scroll\""));
        assert!(guide_page.html.contains("class=\"faq-question\""));
        assert!(guide_page.html.contains("FAQPage"));
        assert!(!guide_page.html.contains("target_geo_prompts")); // zero raw frontmatter
        assert_eq!(guide_page.related_slugs.len(), 3);
        // `supports: ["aeo-checklist"]` must rank first!
        assert_eq!(guide_page.related_slugs[0], "aeo-checklist");
    }
}

#[test]
fn f8_all_10_frameworks_stage_non_stub_routes_without_raw_frontmatter() {
    let valid_md = r#"---
title: "How to Audit Website AEO"
title_tag: "How to Audit Website AEO | Acme AEO"
meta_description: "Step-by-step guide to auditing AI search readiness."
slug: "how-to-audit-aeo"
url: "/resources/guides/how-to-audit-aeo"
primary_keyword: "aeo audit"
secondary_keywords: ["llms.txt", "json-ld"]
target_geo_prompts: ["How do I audit my site?"]
page_type: "guide"
section: "resources"
subsection: "guide"
supports: ["aeo-checklist"]
date: "2026-05-20"
modified_date: "2026-05-24"
author: "Acme Research"
---

Direct answer first paragraph before ordered list.
1. Check robots.txt
2. Publish llms.txt

## Checklist

See [Guide](/resources/guides) and [Anchor](#checklist).
"#;

    let a1 = parse_resource_manifest_markdown(valid_md).expect("singular guide accepted");
    assert_eq!(a1.subsection, ResourceSubsection::Guides);

    let mut a2 = a1.clone();
    a2.slug = "aeo-checklist".into();
    a2.title = "AEO Checklist".into();
    a2.subsection = ResourceSubsection::Learn;

    let dna = fixture_brand_dna();
    for fw in RemediationFramework::ALL {
        let bundle = build_resource_center_bundle(&ResourceCenterInput {
            dna: dna.clone(),
            framework: fw,
            articles: vec![a1.clone(), a2.clone()],
            base_branch: None,
        })
        .expect("bundle");

        // Ordered list broke paragraph cleanly
        let guide = bundle
            .rendered_pages
            .iter()
            .find(|p| p.route == "/resources/guides/how-to-audit-aeo")
            .unwrap();
        assert!(guide.html.contains("<div class=\"direct-answer\"><p>Direct answer first paragraph before ordered list.</p></div>"));
        assert!(guide.html.contains("<ol class=\"resource-list\"><li>Check robots.txt</li><li>Publish llms.txt</li></ol>"));

        assert!(bundle.pr_draft.files.len() >= 4);
        for f in &bundle.pr_draft.files {
            assert!(!f.content.contains("return null;"), "stub in {:?}", fw);
            assert!(
                !f.content.contains("<main class=\"resources-shell\"></main>"),
                "empty shell in {:?}: {}",
                fw,
                f.path
            );
            assert!(
                !f.content.contains("<?php /* Resource Hub */ ?>"),
                "php stub in {:?}",
                fw
            );
            assert!(
                !f.content.contains("target_geo_prompts"),
                "raw frontmatter leaked in {:?}: {}",
                fw,
                f.path
            );
        }

        let combined: String = bundle
            .pr_draft
            .files
            .iter()
            .map(|f| f.content.as_str())
            .collect::<Vec<_>>()
            .join("\n");
        assert!(combined.contains("breadcrumbs"), "missing breadcrumbs in {:?}", fw);
        assert!(combined.contains("resource-grid"), "missing resource-grid in {:?}", fw);
        assert!(combined.contains("toc-sidebar"), "missing toc-sidebar in {:?}", fw);
        assert!(combined.contains("related-resources"), "missing related-resources in {:?}", fw);
        assert!(combined.contains("application/ld+json"), "missing JSON-LD in {:?}", fw);
        assert!(
            combined.contains("article:published_time") || combined.contains("articlePublishedTime"),
            "missing article:published_time in {:?}",
            fw
        );
        assert!(combined.contains("Back to Resources"), "missing Back to Resources in {:?}", fw);
    }
}

#[test]
fn f7_f8_security_xss_scheme_css_hex_ssrf_and_escaping_hardening() {
    let mut evil_dna = fixture_brand_dna();
    evil_dna.brand_name = r#"Evil</script><script>alert(1)</script> & O'Reilly \"Co\" `${x}` \"#.into();
    evil_dna.visual_tokens.primary_hex = Some("#000; } </style><script>alert(3)</script>".into());
    evil_dna.visual_tokens.accent_hex = Some("#16a34a".into());
    evil_dna.visual_tokens.surface_hex = Some("red; background:url(javascript:alert(1))".into());

    // F7 rejects SSRF domains
    for bad_domain in [
        "http://100.64.0.1",
        "http://0.0.0.0",
        "https://example.com:8443",
        "http://169.254.169.254",
        "http://[::ffff:169.254.169.254]/",
        "http://localhost:8080",
        "https://user:pass@example.com",
    ] {
        let mut bad_dna = fixture_brand_dna();
        bad_dna.domain = bad_domain.into();
        assert!(
            generate_aeo_remediation_plan(&RemediationPlanInput {
                dna: bad_dna,
                framework: RemediationFramework::NextJsAppRouter,
                audit: None,
                routes: vec![],
                include_training_opt_out: false,
                rss_items: vec![],
                base_branch: None,
            })
            .is_err(),
            "F7 must block SSRF domain {bad_domain}"
        );
    }

    // F7 escapes </script>, quotes, backticks, backslashes across all 10 frameworks
    for fw in RemediationFramework::ALL {
        let plan = generate_aeo_remediation_plan(&RemediationPlanInput {
            dna: evil_dna.clone(),
            framework: fw,
            audit: None,
            routes: vec![],
            include_training_opt_out: false,
            rss_items: vec![],
            base_branch: None,
        })
        .expect("f7 plan");

        for f in &plan.pr_draft.files {
            if f.path.ends_with(".txt") {
                continue;
            }
            assert!(
                !f.content.contains("</script><script>alert(1)"),
                "raw </script> breakout in F7 {:?} {}",
                fw,
                f.path
            );
            assert!(
                !f.content.contains("<script>alert(1)"),
                "raw <script>alert(1) in F7 {:?} {}",
                fw,
                f.path
            );
        }
        if fw == RemediationFramework::WordPress {
            let php = &plan
                .pr_draft
                .files
                .iter()
                .find(|f| f.path == "functions.php")
                .unwrap()
                .content;
            assert!(php.contains("JSON_HEX_TAG"));
            assert!(php.contains(r#"O\'Reilly"#));
            assert!(php.contains(r#"\\"#));
        }
    }

    // F8 rejects empty required lists
    let empty_kw = r#"---
title: "Title"
title_tag: "Title | Brand"
meta_description: "Desc over nothing."
slug: "empty-kw"
url: "/resources/guides/empty-kw"
primary_keyword: "kw"
secondary_keywords: []
target_geo_prompts: ["What is kw?"]
page_type: "guide"
section: "resources"
subsection: "guides"
date: "2026-05-20"
author: "Author"
---
Body.
"#;
    assert!(parse_resource_manifest_markdown(empty_kw).is_err());

    let empty_block_prompts = r#"---
title: "Title"
title_tag: "Title | Brand"
meta_description: "Desc."
slug: "empty-prompts"
url: "/resources/guides/empty-prompts"
primary_keyword: "kw"
secondary_keywords: ["a"]
target_geo_prompts:
page_type: "guide"
section: "resources"
subsection: "guides"
date: "2026-05-20"
author: "Author"
---
Body.
"#;
    assert!(parse_resource_manifest_markdown(empty_block_prompts).is_err());

    // F8 XSS, vbscript:, CSS injection across all 10 frameworks
    let xss_md = r#"---
title: "Title </script><script>alert(1)</script>"
title_tag: "Tag </script><script>alert(1)</script>"
meta_description: "Desc </script><script>alert(1)</script>"
slug: "xss-test"
url: "/resources/guides/xss-test"
primary_keyword: "xss"
secondary_keywords: ["security"]
target_geo_prompts: ["Is XSS blocked?"]
page_type: "guide"
section: "resources"
subsection: "guides"
date: "2026-05-20"
author: "Author </script><script>alert(1)</script>"
---

Read [evil](vbscript:msgbox(1)) and [js](javascript:alert(1)) and [data](data:text/html,hi) vs [safe](https://example.com) and [rel](/resources/learn) and [anc](#top).
"#;
    let xss_art = parse_resource_manifest_markdown(xss_md).expect("parsed");
    for fw in RemediationFramework::ALL {
        let bundle = build_resource_center_bundle(&ResourceCenterInput {
            dna: evil_dna.clone(),
            framework: fw,
            articles: vec![xss_art.clone()],
            base_branch: None,
        })
        .expect("bundle");

        for p in &bundle.rendered_pages {
            assert!(!p.html.contains("</script><script>alert(1)"));
            assert!(!p.html.contains("href=\"vbscript:"));
            assert!(!p.html.contains("href=\"javascript:"));
            assert!(!p.html.contains("href=\"data:"));
        }
        let art_page = bundle
            .rendered_pages
            .iter()
            .find(|p| p.page_kind == "article")
            .unwrap();
        assert!(art_page.html.contains("href=\"https://example.com\""));
        assert!(art_page.html.contains("href=\"/resources/learn\""));
        assert!(art_page.html.contains("href=\"#top\""));

        for f in &bundle.pr_draft.files {
            assert!(
                !f.content.contains("</script><script>alert(1)"),
                "raw </script> in F8 {:?} {}",
                fw,
                f.path
            );
            assert!(
                !f.content.contains("</style>"),
                "CSS breakout in F8 {:?} {}",
                fw,
                f.path
            );
            if f.path.ends_with(".css") {
                assert!(f.content.contains("--res-ink: #111827;"));
                assert!(f.content.contains("--res-accent: #16a34a;"));
                assert!(f.content.contains("--res-surface: #f8fafc;"));
            }
        }
    }
}

#[test]
fn f6_port_parity_comment_script_and_gt5_worst_and_review_ordering() {
    // Port mismatch on internal-links
    let port_page = evaluate_page_16_checks(&PageAuditInput {
        url: "https://example.com/links".into(),
        status_code: 200,
        html: r##"<!doctype html><html><head><title>Links Port Test Page</title></head><body>
            <a href="/one">1</a><a href="/two">2</a>
            <a href="https://example.com/three">3</a><a href="sub/four">4</a>
            <a href="https://example.com:8443/five-diff-port">5</a>
            <a href="#top">top</a><a href="mailto:a@b.co">mail</a>
        </body></html>"##
            .into(),
        headers: BTreeMap::new(),
    });
    assert_eq!(port_page.ai_view.internal_link_count, 4);
    assert!(!port_page.checks.iter().find(|c| c.id == "internal-links").unwrap().passed);

    // >5 pages worstPages & pagesForReview truncation + ordering
    let mut pages = vec![PageAuditInput {
        url: "https://example.com/".into(),
        status_code: 200,
        html: FIXTURE_INDEX_HTML.into(),
        headers: BTreeMap::new(),
    }];
    for i in 1..=6 {
        let html = if i <= 2 {
            FIXTURE_GUIDE_HTML.to_string()
        } else {
            format!("<!doctype html><html><head><title>Page {i}</title></head><body><h1>Page {i}</h1></body></html>")
        };
        pages.push(PageAuditInput {
            url: format!("https://example.com/p{i}"),
            status_code: 200,
            html,
            headers: BTreeMap::new(),
        });
    }
    let rep = aggregate_site_16_checks(&Site16AuditInput {
        domain: "example.com".into(),
        base_url: "https://example.com".into(),
        pages,
        robots_txt: Some(FIXTURE_ROBOTS_TXT.into()),
        llms_txt: Some(FIXTURE_LLMS_TXT.into()),
        ..Site16AuditInput::default()
    })
    .expect("7-page audit");

    assert_eq!(rep.pages_crawled, 7);
    assert_eq!(rep.worst_pages.len(), 5);
    assert_eq!(rep.pages_for_review.len(), 5);
    // Home page is always first in pages_for_review
    assert_eq!(rep.pages_for_review[0].url, "https://example.com/");
    // Lowest-scoring thin pages (/p3../p6) come first in worst_pages
    assert!(rep.worst_pages[0].score < rep.worst_pages[4].score);
    assert_eq!(rep.worst_pages[0].url, "https://example.com/p3");
}

#[test]
fn iteration3_remediation_template_ssti_backslash_redirect_ssrf_and_unicode_parity() {
    // 1. Template expression & SSTI neutralization ({alert(2)}, ${x}, {{7*7}}) across all 10 F7 & F8 frameworks
    let mut ssti_dna = fixture_brand_dna();
    ssti_dna.brand_name =
        r#"Evil</script><script>alert(1)</script> & O'Reilly "Co" `${x}` {alert(2)} {{7*7}} {% if 1 %} \"#
            .into();
    ssti_dna.one_liner = "One-liner with {alert(2)} `${x}` and {{7*7}} payload over fifty characters long.".into();

    for fw in RemediationFramework::ALL {
        let plan = generate_aeo_remediation_plan(&RemediationPlanInput {
            dna: ssti_dna.clone(),
            framework: fw,
            audit: None,
            routes: vec![],
            include_training_opt_out: false,
            rss_items: vec![],
            base_branch: None,
        })
        .expect("f7 ssti plan");

        for f in &plan.pr_draft.files {
            if f.path.ends_with(".txt") || f.path.ends_with(".xml") {
                continue;
            }
            assert!(
                !f.content.contains("{alert(2)}"),
                "F7 raw {{alert(2)}} in {:?}: {}",
                fw,
                f.path
            );
            assert!(
                !f.content.contains("${x}"),
                "F7 raw ${{x}} in {:?}: {}",
                fw,
                f.path
            );
            assert!(
                !f.content.contains("{{7*7}}"),
                "F7 raw {{{{7*7}}}} in {:?}: {}",
                fw,
                f.path
            );
        }
    }

    // 2. Backslash open-redirect /\evil.com rejection + F8 template expression/SSTI safety across all 10 frameworks
    let redirect_md = r#"---
title: "Title {alert(2)} {{7*7}}"
title_tag: "Tag {alert(2)} {{7*7}}"
meta_description: "Desc {alert(2)} {{7*7}} `${x}`"
slug: "redirect-ssti-test"
url: "/resources/guides/redirect-ssti-test"
primary_keyword: "security"
secondary_keywords: ["ssti", "redirect"]
target_geo_prompts: ["Is SSTI blocked?"]
page_type: "guide"
section: "resources"
subsection: "guides"
date: "2026-05-20"
author: "Author {alert(2)} {{7*7}}"
---

Links: [bad1](/\evil.com) [bad2](./\evil.com) [bad3](../\evil.com) [bad4](//evil.com) vs [ok](/resources/learn).
"#;
    let redirect_art = parse_resource_manifest_markdown(redirect_md).expect("parsed");
    for fw in RemediationFramework::ALL {
        let bundle = build_resource_center_bundle(&ResourceCenterInput {
            dna: ssti_dna.clone(),
            framework: fw,
            articles: vec![redirect_art.clone()],
            base_branch: None,
        })
        .expect("f8 bundle");

        for p in &bundle.rendered_pages {
            assert!(!p.html.contains("href=\"/\\evil.com"), "raw /\\ redirect in {}", p.route);
            assert!(!p.html.contains("href=\"./\\evil.com"), "raw ./\\ redirect in {}", p.route);
            assert!(!p.html.contains("href=\"../\\evil.com"), "raw ../\\ redirect in {}", p.route);
            assert!(!p.html.contains("href=\"//evil.com"), "raw // redirect in {}", p.route);
            assert!(!p.html.contains("{alert(2)}"), "raw {{alert(2)}} in {}", p.route);
            assert!(!p.html.contains("${x}"), "raw ${{x}} in {}", p.route);
            assert!(!p.html.contains("{{7*7}}"), "raw {{{{7*7}}}} in {}", p.route);
        }
        let art_page = bundle
            .rendered_pages
            .iter()
            .find(|p| p.page_kind == "article")
            .unwrap();
        assert!(art_page.html.contains("href=\"/resources/learn\""));

        for f in &bundle.pr_draft.files {
            assert!(
                !f.content.contains("{alert(2)}"),
                "F8 raw {{alert(2)}} in {:?}: {}",
                fw,
                f.path
            );
            assert!(
                !f.content.contains("${x}"),
                "F8 raw ${{x}} in {:?}: {}",
                fw,
                f.path
            );
            assert!(
                !f.content.contains("{{7*7}}"),
                "F8 raw {{{{7*7}}}} in {:?}: {}",
                fw,
                f.path
            );
        }
    }

    // 3. M2-local SSRF parity alignment: 0.1.2.3, ::ffff:0.1.2.3, .arpa blocked; HTTP:// allowed
    for bad_domain in ["http://0.1.2.3", "http://[::ffff:0.1.2.3]/", "http://foo.arpa/"] {
        let mut bad_dna = fixture_brand_dna();
        bad_dna.domain = bad_domain.into();
        assert!(
            generate_aeo_remediation_plan(&RemediationPlanInput {
                dna: bad_dna.clone(),
                framework: RemediationFramework::NextJsAppRouter,
                audit: None,
                routes: vec![],
                include_training_opt_out: false,
                rss_items: vec![],
                base_branch: None,
            })
            .is_err(),
            "F7 must block {bad_domain}"
        );
        assert!(
            build_resource_center_bundle(&ResourceCenterInput {
                dna: bad_dna,
                framework: RemediationFramework::NextJsAppRouter,
                articles: vec![redirect_art.clone()],
                base_branch: None,
            })
            .is_err(),
            "F8 must block {bad_domain}"
        );
    }

    let mut upper_dna = fixture_brand_dna();
    upper_dna.domain = "HTTP://example.com/".into();
    let upper_plan = generate_aeo_remediation_plan(&RemediationPlanInput {
        dna: upper_dna.clone(),
        framework: RemediationFramework::PlainHtml,
        audit: None,
        routes: vec![],
        include_training_opt_out: false,
        rss_items: vec![],
        base_branch: None,
    })
    .expect("HTTP://example.com/ normalized & allowed");
    assert!(upper_plan.sitemap_xml.contains("http://example.com/"));

    // 4. F6 parser edge cases: '>' inside attributes, </SCRIPT >, and 9-emoji <title>
    let attr_gt_page = evaluate_page_16_checks(&PageAuditInput {
        url: "https://example.com/gt-attrs".into(),
        status_code: 200,
        html: r#"<!doctype html><html><head>
            <title>🚀🚀🚀🚀🚀🚀🚀🚀🚀</title>
            <meta name="description" content="A > B description that is at least fifty characters long for testing." />
            <script type="application/ld+json" data-x="a > b">{"@context":"https://schema.org","@type":"Article"}</SCRIPT >
        </head><body>
            <h1 data-cmp="a > b">Real H1 Text</h1>
            <h2 data-cmp="c > d">Real H2 Text</h2>
        </body></html>"#
            .into(),
        headers: BTreeMap::new(),
    });
    assert!(!attr_gt_page.checks.iter().find(|c| c.id == "title").unwrap().passed);
    assert!(attr_gt_page.checks.iter().find(|c| c.id == "meta-description").unwrap().passed);
    assert!(attr_gt_page.checks.iter().find(|c| c.id == "schema").unwrap().passed);
    assert!(attr_gt_page.checks.iter().find(|c| c.id == "schema-types").unwrap().passed);
    assert!(attr_gt_page.ai_view.jsonld_errors.is_empty());
    assert_eq!(attr_gt_page.ai_view.h1, vec!["Real H1 Text".to_string()]);
    assert_eq!(attr_gt_page.ai_view.headings, vec!["Real H2 Text".to_string()]);
}
