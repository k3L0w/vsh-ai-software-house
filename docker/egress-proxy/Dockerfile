# VSH egress proxy - baseline (pin reviewed 2026-12-04; update with validation)
# Base image pinned by digest for reproducibility (review periodically).
FROM ubuntu:26.04@sha256:a8417def3fc37c2d8cf513fe69ef871d415a45a27847779fae461c5047710edd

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
