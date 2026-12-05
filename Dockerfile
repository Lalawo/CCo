# One image that serves both the web interface and the API on a single port.
# Build:  docker build -t cco .
# Run:    docker run -p 8080:8080 --env-file .env cco

# ---------- build ----------
# Debian (glibc, x64) on purpose: pnpm-workspace.yaml only keeps the linux-x64-gnu native binaries
# of esbuild, rollup, lightningcss and tailwind, so an Alpine (musl) build stage would fail.
FROM node:22-bookworm-slim AS build
WORKDIR /src
RUN npm install -g pnpm@10.28.0
COPY . .
RUN pnpm install --frozen-lockfile \
      --filter "@workspace/jobconnect..." --filter "@workspace/api-server..."
# The web build peaks at about 1.1 GB of memory.
ENV NODE_ENV=production NODE_OPTIONS=--max-old-space-size=1536
RUN PORT=8080 BASE_PATH=/ pnpm --filter @workspace/jobconnect run build
RUN pnpm --filter @workspace/api-server run build

# ---------- runtime ----------
FROM node:22-alpine
RUN apk add --no-cache postgresql-client tini
WORKDIR /app
# The API bundle keeps only these two packages external.
RUN printf '{"name":"cco-runtime","private":true,"type":"module","dependencies":{"@google-cloud/storage":"8.4.0","nodemailer":"10.5.0"}}\n' > package.json \
 && npm install --omit=dev --no-audit --no-fund && npm cache clean --force
COPY --from=build /src/artifacts/api-server/dist ./dist
COPY --from=build /src/artifacts/jobconnect/dist/public ./public
COPY lib/db/drizzle ./migrations
COPY deploy/migrate.sh deploy/start.sh ./deploy/
RUN chmod +x deploy/*.sh && chown -R node:node /app
USER node
ENV NODE_ENV=production PORT=8080 STATIC_DIR=/app/public MIGRATIONS_DIR=/app/migrations \
    NODE_OPTIONS=--max-old-space-size=512
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
  CMD wget -qO- "http://127.0.0.1:${PORT}/api/healthz" >/dev/null || exit 1
ENTRYPOINT ["/sbin/tini", "--"]
CMD ["sh", "deploy/start.sh"]
