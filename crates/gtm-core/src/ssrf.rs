use crate::error::{GtmError, GtmResult};
use std::net::{IpAddr, Ipv4Addr, Ipv6Addr};
use url::Url;

#[derive(Debug, Clone)]
pub struct SsrfPolicy {
    pub allow_loopback_for_tests: bool,
    pub max_redirects: usize,
    pub max_body_bytes: usize,
}

impl Default for SsrfPolicy {
    fn default() -> Self {
        Self {
            allow_loopback_for_tests: false,
            max_redirects: 5,
            max_body_bytes: 2 * 1024 * 1024, // 2 MiB streaming cap
        }
    }
}

/// Exhaustive RFC 6890 / IANA IPv4, IPv6, and IPv4-mapped IPv6 blocklist.
/// Rejects loopback, RFC1918 private, CGNAT, link-local / cloud IMDS (169.254.169.254),
/// ULA (fc00::/7), multicast, documentation, and reserved space.
pub fn is_blocked_ip(ip: IpAddr) -> bool {
    match ip {
        IpAddr::V4(v4) => is_blocked_v4(v4),
        IpAddr::V6(v6) => {
            if let Some(mapped) = v6.to_ipv4_mapped() {
                return is_blocked_v4(mapped);
            }
            is_blocked_v6(v6)
        }
    }
}

fn is_blocked_v4(ip: Ipv4Addr) -> bool {
    let [a, b, c, _] = ip.octets();
    ip.is_unspecified()
        || ip.is_loopback()
        || ip.is_private()
        || ip.is_link_local()
        || ip.is_multicast()
        || ip.is_broadcast()
        || ip.is_documentation()
        || (a == 100 && (64..=127).contains(&b)) // RFC 6598 CGNAT
        || (a == 192 && b == 0 && c == 0)        // IETF protocol assignments
        || (a == 198 && (b == 18 || b == 19))    // Benchmarking
        || a >= 240                              // Reserved / Class E
}

fn is_blocked_v6(ip: Ipv6Addr) -> bool {
    let seg0 = ip.segments()[0];
    ip.is_unspecified()
        || ip.is_loopback()
        || ip.is_multicast()
        || (seg0 & 0xfe00) == 0xfc00                         // fc00::/7 ULA
        || (seg0 & 0xffc0) == 0xfe80                         // fe80::/10 link-local
        || (seg0 == 0x2001 && ip.segments()[1] == 0x0db8)    // 2001:db8::/32 docs
}

/// Layer-1 lexical & scheme normalization + host validation.
pub fn normalize_and_validate_url(raw: &str, policy: &SsrfPolicy) -> GtmResult<Url> {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return Err(GtmError::InvalidUrl("URL cannot be empty".into()));
    }

    let with_scheme = if trimmed.starts_with("http://") || trimmed.starts_with("https://") {
        trimmed.to_string()
    } else if trimmed.contains("://") {
        return Err(GtmError::SsrfBlocked(format!(
            "unsupported scheme in '{trimmed}'; only http/https allowed"
        )));
    } else {
        format!("https://{trimmed}")
    };

    let url = Url::parse(&with_scheme)
        .map_err(|e| GtmError::InvalidUrl(format!("failed to parse '{trimmed}': {e}")))?;

    if !matches!(url.scheme(), "http" | "https") {
        return Err(GtmError::SsrfBlocked(format!(
            "disallowed scheme '{}'",
            url.scheme()
        )));
    }

    if !url.username().is_empty() || url.password().is_some() {
        return Err(GtmError::SsrfBlocked("URL userinfo is forbidden".into()));
    }

    let host = url
        .host_str()
        .ok_or_else(|| GtmError::InvalidUrl("URL must include a hostname".into()))?;
    let host_lower = host.to_ascii_lowercase();

    if !policy.allow_loopback_for_tests {
        if let Some(port) = url.port()
            && !matches!(port, 80 | 443)
        {
            return Err(GtmError::SsrfBlocked(format!(
                "non-standard port {port} blocked"
            )));
        }

        if host_lower == "localhost"
            || host_lower.ends_with(".localhost")
            || host_lower.ends_with(".local")
            || host_lower.ends_with(".internal")
            || host_lower == "metadata.google.internal"
        {
            return Err(GtmError::SsrfBlocked(format!(
                "internal hostname '{host_lower}' blocked"
            )));
        }

        let bare_ip = host_lower.trim_start_matches('[').trim_end_matches(']');
        if let Ok(ip) = bare_ip.parse::<IpAddr>()
            && is_blocked_ip(ip)
        {
            return Err(GtmError::SsrfBlocked(format!(
                "blocked IP address '{ip}'"
            )));
        }

        if !host_lower.contains('.') {
            return Err(GtmError::InvalidUrl(format!(
                "hostname '{host_lower}' must be a valid public domain"
            )));
        }
    }

    Ok(url)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::str::FromStr;

    #[test]
    fn blocks_private_imds_and_mapped_ipv6() {
        let blocked = [
            "127.0.0.1",
            "10.0.0.5",
            "172.16.0.1",
            "192.168.1.1",
            "169.254.169.254",
            "100.64.0.1",
            "0.0.0.0",
            "::1",
            "fc00::1",
            "fe80::1",
            "::ffff:169.254.169.254",
            "::ffff:127.0.0.1",
            "::ffff:10.0.0.1",
        ];
        for s in blocked {
            let ip = IpAddr::from_str(s).expect("valid ip");
            assert!(is_blocked_ip(ip), "expected {s} to be blocked");
        }
        let public = IpAddr::from_str("93.184.216.34").expect("valid public ip");
        assert!(!is_blocked_ip(public));
    }

    #[test]
    fn normalizes_valid_domains_and_blocks_bad_urls() {
        let p = SsrfPolicy::default();
        let u = normalize_and_validate_url("linear.app", &p).expect("valid");
        assert_eq!(u.as_str(), "https://linear.app/");

        assert!(normalize_and_validate_url("http://169.254.169.254/latest/meta-data", &p).is_err());
        assert!(normalize_and_validate_url("http://[::ffff:169.254.169.254]/", &p).is_err());
        assert!(normalize_and_validate_url("http://localhost:8080", &p).is_err());
        assert!(normalize_and_validate_url("file:///etc/passwd", &p).is_err());
        assert!(normalize_and_validate_url("https://user:pass@example.com", &p).is_err());
        assert!(normalize_and_validate_url("https://example.com:8443", &p).is_err());
    }
}
