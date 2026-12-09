# VSH OpenCode Engine - baseline (pin reviewed 2026-12-04; update with validation)
# Base image pinned by digest for reproducibility (review periodically).
FROM node:26-bookworm-slim@sha256:c54438ba7af5c051f986abcbd084d07111a0c442343f3c27941806a4dddcb57c

ARG DEBIAN_FRONTEND=noninteractive
# Validated in ETAPA 9 runtime: opencode v2.4.4. Review before bumping.
ARG OPENCODE_VERSION=2.4.4

RUN apt-get update \
  && apt-get install -y --no-install-recommends \
    bash \
    ca-certificates \
    curl \
    git \
    jq \
    openssh-client \
    ripgrep \
  && rm -rf /var/lib/apt/lists/*

# Install OpenCode CLI (validate package/install method before ETAPA 5)
RUN if [ "$OPENCODE_VERSION" = "latest" ]; then \
      npm install -g @opencode/cli; \
    else \
      npm install -g "@opencode/cli@${OPENCODE_VERSION}"; \
    fi \
  && npm cache clean --force

# Remove npm/corepack from the runtime image: not required by the OpenCode CLI
# and it bundles its own dependency tree (e.g. cross-spawn), reducing surface.
RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack \
  && rm -f /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack

# Non-root user (handle base images that already define UID/GID 1000)
RUN if ! getent group 1000 >/dev/null; then groupadd -g 1000 opencode; fi \
  && if ! id -u 1000 >/dev/null 2>&1; then useradd -m -u 1000 -g 1000 -s /bin/bash opencode; fi \
  && mkdir -p /workspace /reports /home/opencode/.cache \
  && chown -R 1000:1000 /workspace /reports /home/opencode

ENV HOME=/home/opencode
ENV XDG_CONFIG_HOME=/home/opencode/.config
ENV XDG_CACHE_HOME=/home/opencode/.cache

WORKDIR /workspace
USER 1000:1000

# Default command is informational; runtime command defined by compose/operator.
CMD ["opencode", "--help"]
