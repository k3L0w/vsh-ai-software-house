# VSH egress proxy - baseline (pin reviewed 2026-12-04; update with validation)
# Base image pinned by digest for reproducibility (review periodically).
FROM ubuntu:24.04@sha256:168a88cc61bdd95c8f871e3903d4e0a525e340c2b28a70dadd6d1503ecc7c391

ARG DEBIAN_FRONTEND=noninteractive

RUN apt-get update \
  && apt-get install -y --no-install-recommends squid ca-certificates \
  && rm -rf /var/lib/apt/lists/* \
  && mkdir -p /var/log/squid /var/spool/squid /var/run/squid \
  && chown -R proxy:proxy /var/log/squid /var/spool/squid /var/run/squid

# Config mounted read-only at runtime via compose.
EXPOSE 3128

USER proxy
ENTRYPOINT ["squid", "-N", "-f", "/etc/squid/squid.conf"]
