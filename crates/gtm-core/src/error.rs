use thiserror::Error;

#[derive(Debug, Error)]
pub enum GtmError {
    #[error("invalid url: {0}")]
    InvalidUrl(String),

    #[error("ssrf blocked target: {0}")]
    SsrfBlocked(String),

    #[error("crawl error: {0}")]
    Crawl(String),

    #[error("illegal state transition: {0}")]
    IllegalTransition(String),

    #[error("autopilot halted by kill switch or circuit breaker: {0}")]
    AutopilotHalted(String),

    #[error("budget or balance cap exceeded (available={available_micro_usd}, needed={estimated_micro_usd})")]
    BudgetExceeded {
        available_micro_usd: i64,
        estimated_micro_usd: i64,
    },

    #[error("compliance gate blocked action: {0}")]
    ComplianceBlocked(String),

    #[error("not found: {0}")]
    NotFound(String),

    #[error("storage error: {0}")]
    Storage(String),

    #[error("validation error: {0}")]
    Validation(String),
}

pub type GtmResult<T> = Result<T, GtmError>;
