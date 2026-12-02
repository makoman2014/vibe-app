# Production image for the admin panel. Build from the repository root:
#   docker build -f apps/admin/Dockerfile -t vibe-admin .
FROM node:22-alpine AS base
RUN corepack enable
WORKDIR /repo

FROM base AS build
ENV NEXT_TELEMETRY_DISABLED=1
COPY . .
RUN pnpm install --frozen-lockfile --filter @vibe/admin... \
 && pnpm --filter @vibe/shared build \
 && NODE_ENV=production pnpm --filter @vibe/admin build \
 && pnpm deploy --filter @vibe/admin --prod --legacy /out \
 && cp -r apps/admin/.next /out/.next \
 && rm -rf /out/.next/cache

FROM node:22-alpine AS runtime
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3001
WORKDIR /app
COPY --from=build /out ./
USER node
EXPOSE 3001
# API_URL (server-side only) must be set when the container starts.
CMD ["sh", "-c", "exec ./node_modules/.bin/next start --port ${PORT}"]
