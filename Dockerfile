FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json* ./
RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi

FROM node:22-alpine AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
ENV COOKIE_SECURE=false

RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs

COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/database ./database
COPY --from=builder --chown=nextjs:nodejs /app/.env.example ./.env.example

RUN mkdir -p .data/uploads && chown -R nextjs:nodejs .data
VOLUME ["/app/.data"]

USER nextjs
EXPOSE 3000
CMD ["sh", "-c", "APP_DIR=$(dirname $(find /app -name server.js -type f | head -n 1)); if [ -z \"$APP_DIR\" ] || [ ! -f \"$APP_DIR/server.js\" ]; then echo 'server.js not found' >&2; exit 1; fi; mkdir -p \"$APP_DIR/.next\" /app/.data/uploads; rm -rf \"$APP_DIR/.next/static\" \"$APP_DIR/public\" \"$APP_DIR/.data\"; ln -s /app/.next/static \"$APP_DIR/.next/static\"; ln -s /app/public \"$APP_DIR/public\"; ln -s /app/.data \"$APP_DIR/.data\"; node \"$APP_DIR/server.js\""]
