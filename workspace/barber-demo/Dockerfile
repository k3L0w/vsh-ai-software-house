# Base image pinned by digest for reproducibility (review periodically).
FROM node:24-alpine@sha256:c20202e30389495313c0525dea9595a486ff2b09dda6bdf40bf95706e2498a54

LABEL org.opencontainers.image.title="Navalha & Ouro — demo de agendamento"
LABEL org.opencontainers.image.description="Landing page + API de agendamento para barbearia, sem dependências npm."
LABEL org.opencontainers.image.licenses="MIT"

ENV NODE_ENV=production \
    PORT=8080 \
    DATA_FILE=/app/data/bookings.json

WORKDIR /app

COPY package.json ./
COPY config ./config
COPY public ./public
COPY src ./src

RUN mkdir -p /app/data && chown -R node:node /app

USER 1000:1000

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD ["wget", "-qO-", "http://127.0.0.1:8080/api/health"]

CMD ["node", "src/server.js"]
