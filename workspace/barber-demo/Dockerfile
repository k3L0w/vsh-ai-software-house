# Base image pinned by digest for reproducibility (review periodically).
FROM node:25-alpine@sha256:bdf2cca6fe3dabd014ea60163eca3f0f7015fbd5c7ee1b0e9ccb4ced6eb02ef4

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
