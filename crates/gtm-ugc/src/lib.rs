use chrono::{DateTime, Utc};
use gtm_core::{BrandDna, GtmError, GtmResult, sha256_hex};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq, Hash)]
#[serde(rename_all = "snake_case")]
pub enum CreatorChannel {
    Youtube,
    Linkedin,
    X,
    Tiktok,
    InstagramReels,
    Newsletter,
    Podcast,
}

impl CreatorChannel {
    pub fn label(self) -> &'static str {
        match self {
            Self::Youtube => "YouTube",
            Self::Linkedin => "LinkedIn",
            Self::X => "X",
            Self::Tiktok => "TikTok UGC",
            Self::InstagramReels => "Instagram Reels",
            Self::Newsletter => "Newsletter",
            Self::Podcast => "Podcast",
        }
    }
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum DealStatus {
    Discovered,
    OutreachSent,
    Negotiating,
    Booked,
    BriefSent,
    DraftSubmitted,
    RevisionRequested,
    Approved,
    Published,
    Paid,
    Escalated,
    Cancelled,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum UsageRightsScope {
    OrganicOnly,
    OwnedEmbedOnly,
    PaidWhitelisting,
    FullOmnichannel,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CreatorStorefront {
    pub id: Uuid,
    pub handle: String,
    pub display_name: String,
    pub channel: CreatorChannel,
    pub niche: String,
    pub audience_size: u64,
    pub median_views_or_clicks: u64,
    pub steadiness_bps: u16, // >= 6000 passes Ryze steadiness bar
    pub hit_share_bps: u16,  // <= 5000 prevents viral-one-hit distortion
    pub comments_per_1k: f32,
    pub icp_fit_score: u8,
    pub deliverable_format: String,
    pub base_price_cents: i64,
    pub whitelisting_90d_addon_cents: i64,
    pub verified_cpm_usd: f32,
    pub opted_in_storefront: bool,
    pub illustrative_sample: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HookVariant {
    pub hook_id: Uuid,
    pub angle: String,
    pub opening_3s: String,
    pub visual_cue: String,
    pub ai_pretest_cost_micro_usd: i64, // ~$670,000 ($0.67/clip, 0% markup)
    pub ny_gbl_396b_label_required: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct StoryboardBeat {
    pub window: String,
    pub shot: String,
    pub voiceover: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ModularUgcBrief {
    pub id: Uuid,
    pub workspace_id: Uuid,
    pub brand_name: String,
    pub angle_slug: String,
    pub core_why: String,
    pub talking_points: Vec<String>,
    pub hook_variants_3s: Vec<HookVariant>,
    pub storyboard: Vec<StoryboardBeat>,
    pub ftc_disclosure_required: String,
    pub short_code: String,
    pub utm_query: String,
    pub promo_code: String,
    pub repurposing_targets: Vec<String>,
    pub created_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TransitionGuardCtx {
    pub creator_suppressed: bool,
    pub usage_rights_signed: bool,
    pub escrow_funded_cents: i64,
    pub agreed_total_cents: i64,
    pub tracking_provisioned: bool,
    pub ftc_and_star_passed: bool,
    pub live_post_verified_48h: bool,
    pub live_ftc_present: bool,
    pub tax_and_payout_ready: bool,
}

impl DealStatus {
    pub fn try_transition(self, next: Self, ctx: &TransitionGuardCtx) -> GtmResult<Self> {
        use DealStatus::*;
        if ctx.creator_suppressed && matches!(next, OutreachSent | Booked | BriefSent) {
            return Err(GtmError::ComplianceBlocked(
                "creator is suppressed in consent/DNC registry".into(),
            ));
        }
        match (self, next) {
            (Discovered, OutreachSent)
            | (OutreachSent, Negotiating)
            | (_, Cancelled)
            | (_, Escalated) => Ok(next),
            (Negotiating, Booked) if !ctx.usage_rights_signed => Err(GtmError::ComplianceBlocked(
                "signed usage rights agreement required before Booking".into(),
            )),
            (Negotiating, Booked) if ctx.escrow_funded_cents < ctx.agreed_total_cents => {
                Err(GtmError::Validation("deal escrow is underfunded".into()))
            }
            (Negotiating, Booked) => Ok(Booked),
            (Booked, BriefSent) if !ctx.tracking_provisioned => Err(GtmError::Validation(
                "shortlink, canonical UTM, and promo code must be provisioned before BriefSent".into(),
            )),
            (Booked, BriefSent) => Ok(BriefSent),
            (BriefSent | RevisionRequested, DraftSubmitted)
            | (DraftSubmitted, RevisionRequested) => Ok(next),
            (DraftSubmitted, Approved) if !ctx.ftc_and_star_passed => {
                Err(GtmError::ComplianceBlocked(
                    "STAR/FTC disclosure audit must pass before Approved".into(),
                ))
            }
            (DraftSubmitted, Approved) => Ok(Approved),
            (Approved, Published) if !ctx.live_ftc_present => Err(GtmError::ComplianceBlocked(
                "live post missing above-the-fold FTC #ad/#sponsored disclosure".into(),
            )),
            (Approved, Published) => Ok(Published),
            (Published, Paid) if !ctx.live_post_verified_48h || !ctx.live_ftc_present => {
                Err(GtmError::ComplianceBlocked(
                    "48h live verification + FTC check required before escrow payout".into(),
                ))
            }
            (Published, Paid) if !ctx.tax_and_payout_ready => Err(GtmError::ComplianceBlocked(
                "W-9/W-8BEN tax form and Stripe Connect Express required before payout".into(),
            )),
            (Published, Paid) => Ok(Paid),
            _ => Err(GtmError::IllegalTransition(format!(
                "illegal creator deal transition {:?} -> {:?}",
                self, next
            ))),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CreatorDeal {
    pub id: Uuid,
    pub workspace_id: Uuid,
    pub creator_handle: String,
    pub creator_name: String,
    pub channel: CreatorChannel,
    pub status: DealStatus,
    pub agreed_total_cents: i64,
    pub platform_markup_cents: i64, // Always 0 (0% escrow markup invariant)
    pub usage_rights: UsageRightsScope,
    pub short_code: String,
    pub utm_query: String,
    pub promo_code: String,
    pub ftc_verified: bool,
    pub updated_at: DateTime<Utc>,
}

/// Deterministic creator quality & fraud gate (Ryze `rank_creators.py` steadiness + hit-share rules).
pub fn passes_steadiness_screen(creator: &CreatorStorefront) -> bool {
    creator.steadiness_bps >= 6000
        && creator.hit_share_bps <= 5000
        && creator.comments_per_1k >= 1.0
}

/// Returns Passionfroot-style matched creator storefronts calibrated to Brand DNA
/// (transparently flagged `illustrative_sample: true` until live network sync is bound).
pub fn match_creators_for_brand(dna: &BrandDna) -> Vec<CreatorStorefront> {
    let cat = &dna.category;
    vec![
        CreatorStorefront {
            id: Uuid::now_v7(),
            handle: "@maya.builds".into(),
            display_name: "Maya Lin".into(),
            channel: CreatorChannel::Linkedin,
            niche: format!("{cat} · B2B Product & GTM Breakdowns"),
            audience_size: 84_000,
            median_views_or_clicks: 38_500,
            steadiness_bps: 7800,
            hit_share_bps: 2400,
            comments_per_1k: 3.4,
            icp_fit_score: 96,
            deliverable_format: "Visual Carousel + Live Teardown Post".into(),
            base_price_cents: 45_000,
            whitelisting_90d_addon_cents: 15_000,
            verified_cpm_usd: 11.69,
            opted_in_storefront: true,
            illustrative_sample: true,
        },
        CreatorStorefront {
            id: Uuid::now_v7(),
            handle: "@devonships".into(),
            display_name: "Devon Brooks".into(),
            channel: CreatorChannel::Youtube,
            niche: "Developer Tools · Deep-Dive Benchmarks & Demos".into(),
            audience_size: 112_000,
            median_views_or_clicks: 29_000,
            steadiness_bps: 7400,
            hit_share_bps: 3100,
            comments_per_1k: 4.8,
            icp_fit_score: 94,
            deliverable_format: "60s Mid-Roll Integration + Pinned Link".into(),
            base_price_cents: 85_000,
            whitelisting_90d_addon_cents: 25_000,
            verified_cpm_usd: 29.31,
            opted_in_storefront: true,
            illustrative_sample: true,
        },
        CreatorStorefront {
            id: Uuid::now_v7(),
            handle: "@clairegrowth".into(),
            display_name: "Claire Novak".into(),
            channel: CreatorChannel::Tiktok,
            niche: "Founder UGC · 30s Split-Screen SaaS Hooks".into(),
            audience_size: 31_500,
            median_views_or_clicks: 18_400,
            steadiness_bps: 7100,
            hit_share_bps: 3600,
            comments_per_1k: 2.9,
            icp_fit_score: 92,
            deliverable_format: "3x 30s Hook Variations + Raw 1080p Files".into(),
            base_price_cents: 30_000,
            whitelisting_90d_addon_cents: 12_000,
            verified_cpm_usd: 16.30,
            opted_in_storefront: true,
            illustrative_sample: true,
        },
        CreatorStorefront {
            id: Uuid::now_v7(),
            handle: "stackweekly.news".into(),
            display_name: "Stack Weekly".into(),
            channel: CreatorChannel::Newsletter,
            niche: "B2B SaaS & AI Operators Newsletter (Verified Clicks)".into(),
            audience_size: 62_000,
            median_views_or_clicks: 1_850, // Median sponsor clicks (never Apple MPP opens)
            steadiness_bps: 8500,
            hit_share_bps: 1800,
            comments_per_1k: 5.0,
            icp_fit_score: 95,
            deliverable_format: "Primary Dedicated Slot + Above-the-Fold CTA".into(),
            base_price_cents: 65_000,
            whitelisting_90d_addon_cents: 0,
            verified_cpm_usd: 10.48,
            opted_in_storefront: true,
            illustrative_sample: true,
        },
        CreatorStorefront {
            id: Uuid::now_v7(),
            handle: "@tomas_gtm".into(),
            display_name: "Tomas Vega".into(),
            channel: CreatorChannel::X,
            niche: "Build-in-Public · Launch Threads & Workflow Videos".into(),
            audience_size: 47_200,
            median_views_or_clicks: 41_000,
            steadiness_bps: 6900,
            hit_share_bps: 3900,
            comments_per_1k: 2.3,
            icp_fit_score: 91,
            deliverable_format: "Launch Thread + 45s Screen-Recorded Demo".into(),
            base_price_cents: 40_000,
            whitelisting_90d_addon_cents: 10_000,
            verified_cpm_usd: 9.76,
            opted_in_storefront: true,
            illustrative_sample: true,
        },
    ]
}

/// Compiles a hybrid AI-UGC ($0.67/clip pre-test) -> Human Creator brief bound to Brand DNA & FTC disclosures.
pub fn generate_modular_ugc_brief(dna: &BrandDna, primary_gap: &str) -> ModularUgcBrief {
    let brand = &dna.brand_name;
    let slug = format!(
        "{}-autopilot-teardown",
        brand.to_ascii_lowercase().replace(' ', "-")
    );
    let short_hash = &sha256_hex(format!("{}|{}", dna.domain, slug).as_bytes())[..7];
    let short_code = format!("c{short_hash}");
    let promo_code = format!(
        "{}20",
        brand
            .chars()
            .filter(|c| c.is_ascii_alphanumeric())
            .take(6)
            .collect::<String>()
            .to_ascii_uppercase()
    );
    let utm_query = format!(
        "utm_source=creator&utm_medium=ugc&utm_campaign={slug}&utm_content={short_code}"
    );

    let hooks = vec![
        HookVariant {
            hook_id: Uuid::now_v7(),
            angle: "Pain + Live Proof".into(),
            opening_3s: format!(
                "We ran {brand} on our live URL and found why AI search kept skipping us ({primary_gap})."
            ),
            visual_cue: "Over-the-shoulder screen recording of live audit diff ticking to green in 12s.".into(),
            ai_pretest_cost_micro_usd: 670_000,
            ny_gbl_396b_label_required: true,
        },
        HookVariant {
            hook_id: Uuid::now_v7(),
            angle: "Stack Replacement Economics".into(),
            opening_3s: format!(
                "Stop paying five disconnected subscriptions for {}—watch one workflow replace the glue.",
                dna.category
            ),
            visual_cue: "Printed thermal receipt tearing off next to laptop showing 0% markup.".into(),
            ai_pretest_cost_micro_usd: 670_000,
            ny_gbl_396b_label_required: true,
        },
        HookVariant {
            hook_id: Uuid::now_v7(),
            angle: "Contrarian Builder Take".into(),
            opening_3s: format!(
                "Most {} teams automate copy first and burn their domain. Here is the exact order {} enforces.",
                dna.business_model.as_label(),
                brand
            ),
            visual_cue: "Tight face-to-camera walking shot + crisp 3-step overlay card.".into(),
            ai_pretest_cost_micro_usd: 670_000,
            ny_gbl_396b_label_required: true,
        },
    ];

    let storyboard = vec![
        StoryboardBeat {
            window: "0–3s".into(),
            shot: "Hook frame (tested first via $0.67 AI-UGC pre-test)".into(),
            voiceover: hooks[0].opening_3s.clone(),
        },
        StoryboardBeat {
            window: "3–14s".into(),
            shot: "Live product screen showing real before/after fix on canonical URL".into(),
            voiceover: format!(
                "Instead of another blank dashboard, {brand} pulls your real Brand DNA and stages concrete fixes you approve with one keystroke."
            ),
        },
        StoryboardBeat {
            window: "14–24s".into(),
            shot: "Human creator perspective — keep your authentic voice, zero robotic script".into(),
            voiceover: format!("Highlight one verified workflow win tailored to {}.", dna.icp_summary),
        },
        StoryboardBeat {
            window: "24–30s".into(),
            shot: "Clean CTA card with tracked shortlink + FTC #ad disclosure visible".into(),
            voiceover: format!("Try the free instant audit at {} using code {promo_code}.", dna.domain),
        },
    ];

    let mut talking_points = dna.value_props.iter().take(3).cloned().collect::<Vec<_>>();
    if talking_points.is_empty() {
        talking_points.push(dna.one_liner.clone());
    }

    ModularUgcBrief {
        id: Uuid::now_v7(),
        workspace_id: dna.workspace_id,
        brand_name: brand.clone(),
        angle_slug: slug,
        core_why: format!("Turn verified {brand} product wins into high-trust creator breakdowns that lift both conversions and AI search citations."),
        talking_points,
        hook_variants_3s: hooks,
        storyboard,
        ftc_disclosure_required: "MANDATORY: Place #ad or #sponsored above the fold AND toggle native Paid Partnership label. Synthetic pre-test clips must also carry NY GBL 396-b on-screen AI disclosure.".into(),
        short_code,
        utm_query,
        promo_code,
        repurposing_targets: vec![
            "X Launch Thread (7-atom extraction)".into(),
            "LinkedIn Visual Comparison Carousel".into(),
            "Landing Page Social-Proof Embed (<video> + VideoObject JSON-LD)".into(),
            "Paused Spark/Meta Whitelisting Ad (gated on UsageRightsScope::PaidWhitelisting)".into(),
            "AEO Third-Party Citation Probe (T+7d / T+30d)".into(),
        ],
        created_at: Utc::now(),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn deal_fsm_blocks_missing_ftc_and_underfunded_escrow() {
        let mut ctx = TransitionGuardCtx {
            creator_suppressed: false,
            usage_rights_signed: true,
            escrow_funded_cents: 10_000,
            agreed_total_cents: 45_000,
            tracking_provisioned: true,
            ftc_and_star_passed: false,
            live_post_verified_48h: false,
            live_ftc_present: false,
            tax_and_payout_ready: false,
        };
        assert!(DealStatus::Negotiating.try_transition(DealStatus::Booked, &ctx).is_err());

        ctx.escrow_funded_cents = 45_000;
        assert_eq!(
            DealStatus::Negotiating.try_transition(DealStatus::Booked, &ctx).expect("booked"),
            DealStatus::Booked
        );
        assert!(DealStatus::DraftSubmitted.try_transition(DealStatus::Approved, &ctx).is_err());

        ctx.ftc_and_star_passed = true;
        assert_eq!(
            DealStatus::DraftSubmitted.try_transition(DealStatus::Approved, &ctx).expect("approved"),
            DealStatus::Approved
        );
        assert!(DealStatus::Published.try_transition(DealStatus::Paid, &ctx).is_err());

        ctx.live_post_verified_48h = true;
        ctx.live_ftc_present = true;
        ctx.tax_and_payout_ready = true;
        assert_eq!(
            DealStatus::Published.try_transition(DealStatus::Paid, &ctx).expect("paid"),
            DealStatus::Paid
        );
    }
}
