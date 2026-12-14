FROM node:20-alpine
WORKDIR /app/server
COPY server/package.json server/package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund
COPY server/server.js server/driveStore.js ./
COPY server/public ./public
RUN mkdir -p data uploads && chown -R node:node /app/server
USER node
ENV NODE_ENV=production PORT=3000
EXPOSE 3000
VOLUME ["/app/server/data", "/app/server/uploads"]
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/api/health >/dev/null || exit 1
CMD ["node", "server.js"]
