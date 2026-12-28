# syntax=docker/dockerfile:1
FROM rust:1.94-bookworm AS builder

WORKDIR /app
COPY Cargo.toml Cargo.lock ./
COPY crates ./crates

RUN cargo build --release -p gtm-server

FROM debian:bookworm-slim AS runtime
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates curl \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --system --create-home --uid 10001 marqit \
    && mkdir -p /data \
    && chown -R marqit:marqit /data

COPY --from=builder /app/target/release/gtm-server /usr/local/bin/gtm-server

USER marqit
WORKDIR /data

ENV GTM_BIND=0.0.0.0:3000
ENV GTM_DB_PATH=/data/gtm.sqlite3
ENV GTM_BASE_URL=https://marqit.si

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD curl -fsS http://127.0.0.1:3000/health || exit 1

ENTRYPOINT ["/usr/local/bin/gtm-server"]
