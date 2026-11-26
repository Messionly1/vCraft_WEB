FROM node:20-bookworm-slim AS build
RUN apt-get update && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package*.json ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY apps/api/prisma/schema.prisma apps/api/prisma/
RUN npm ci
COPY apps/web/ apps/web/
RUN npm run build -w apps/web

FROM nginx:1.27-alpine
COPY --from=build /app/apps/web/dist/ /usr/share/nginx/html/
COPY deploy/nginx/ /etc/nginx/vcraft/
ENV NGINX_MODE=https NGINX_ENVSUBST_FILTER=^DOMAIN$
RUN printf '%s\n' 'case "${NGINX_MODE:-https}" in' \
    '  http|https|tunnel) export NGINX_ENVSUBST_TEMPLATE_DIR="/etc/nginx/vcraft/$NGINX_MODE" ;;' \
    '  *) echo "NGINX_MODE must be http, https or tunnel" >&2; exit 1 ;;' \
    'esac' > /docker-entrypoint.d/19-mode.envsh \
    && chmod +x /docker-entrypoint.d/19-mode.envsh
