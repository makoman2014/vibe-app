# Production image for the API. Build from the repository root:
#   docker build -f apps/api/Dockerfile -t vibe-api .
FROM node:22-alpine AS base
RUN corepack enable
WORKDIR /repo

FROM base AS build
COPY . .
RUN pnpm install --frozen-lockfile --filter @vibe/api... \
 && pnpm --filter @vibe/shared build \
 && pnpm --filter @vibe/api build \
 && pnpm deploy --filter @vibe/api --prod --legacy /out \
 && cp -r apps/api/dist apps/api/prisma /out/ \
 && cd /out && ./node_modules/.bin/prisma generate

FROM node:22-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /out ./
USER node
EXPOSE 3000
CMD ["node", "dist/main.js"]
