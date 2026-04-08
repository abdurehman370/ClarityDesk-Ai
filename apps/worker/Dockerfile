FROM node:20-alpine AS builder

WORKDIR /app
RUN npm i -g pnpm

COPY package.json pnpm-workspace.yaml turbo.json ./
COPY packages ./packages
COPY apps/worker ./apps/worker

RUN pnpm install

WORKDIR /app/apps/worker

FROM node:20-alpine AS runner
WORKDIR /app
RUN npm i -g pnpm ts-node

COPY --from=builder /app/package.json .
COPY --from=builder /app/pnpm-workspace.yaml .
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages ./packages
COPY --from=builder /app/apps/worker/node_modules ./apps/worker/node_modules
COPY --from=builder /app/apps/worker/src ./apps/worker/src
COPY --from=builder /app/apps/worker/package.json ./apps/worker/package.json

CMD ["pnpm", "--filter", "worker", "run", "start"]
