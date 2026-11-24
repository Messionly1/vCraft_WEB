FROM node:20-bookworm-slim AS base
RUN apt-get update && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app

FROM base AS build
COPY package*.json ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY apps/api/prisma/schema.prisma apps/api/prisma/
RUN npm ci
COPY apps/api/ apps/api/
RUN npm run build -w apps/api \
    && cp -r apps/api/prisma/seed/assets apps/api/dist/prisma/seed/

FROM base
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/apps/api ./apps/api
WORKDIR /app/apps/api
RUN install -d -o node -g node /srv/uploads
USER node
CMD ["sh", "-c", "npm run db:deploy && exec node dist/src/server.js"]
