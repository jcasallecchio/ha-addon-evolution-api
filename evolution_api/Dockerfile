ARG UPSTREAM_IMAGE=evoapicloud/evolution-api@sha256:b2712c06caf333c7a7ade3bbbdd25f70c32abb74537ec75f786c24c99675deb3
FROM ${UPSTREAM_IMAGE} AS upstream
FROM node:24-bookworm-slim@sha256:57701ab7c5e907b8a28c043c4ae5dad66156fc2016bc05602f07d688cf2c0202
RUN apt-get update && apt-get install -y --no-install-recommends git ca-certificates openssl ffmpeg && rm -rf /var/lib/apt/lists/*
WORKDIR /evolution
COPY upstream/package.json upstream/package-lock.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund
COPY archive-read.inc /opt/archive-read.inc
COPY install-archive.cjs /opt/install-archive.cjs
RUN node /opt/install-archive.cjs
COPY upstream/ ./
RUN npx prisma generate --schema prisma/mysql-schema.prisma \
    && cp -a node_modules/.prisma/client /opt/prisma-mysql \
    && npx prisma generate --schema prisma/postgresql-schema.prisma \
    && cp -a node_modules/.prisma/client /opt/prisma-postgresql \
    && npm run build
COPY --from=upstream /evolution/public/ /evolution/public/
COPY rootfs/usr/local/bin/evolution-config.js rootfs/usr/local/bin/evolution-start rootfs/usr/local/bin/evolution-proxy.js /usr/local/bin/
RUN chmod 0755 /usr/local/bin/evolution-start
ENV NODE_ENV=production
ENTRYPOINT ["/usr/local/bin/evolution-start"]

FROM node:24-alpine AS builder
RUN apk add --no-cache git bash openssl ffmpeg
WORKDIR /evolution
RUN git init . \
    && git remote add origin https://github.com/evolution-foundation/evolution-api.git \
    && git fetch --depth=1 origin 182c255ae351ff31043d7d6b872799b809338c42 \
    && git checkout --detach FETCH_HEAD \
    && test "$(git rev-parse HEAD)" = 182c255ae351ff31043d7d6b872799b809338c42
COPY archive-patches/evolution-2.3.8-archive-r5.patch /tmp/archive.patch
COPY rootfs/usr/local/bin/evolution-security-dependencies.js /tmp/security.js
COPY security-overrides/baileys-7.0.0-rc12.patch /tmp/baileys.patch
RUN git apply --check /tmp/archive.patch && git apply /tmp/archive.patch \
    && mkdir -p patches && rm -f patches/baileys+7.0.0-rc.9.patch \
    && cp /tmp/baileys.patch patches/baileys+7.0.0-rc12.patch \
    && node /tmp/security.js apply \
    && npm install --strict-allow-scripts --no-audit --no-fund \
    && node /tmp/security.js verify \
    && DATABASE_CONNECTION_URI=postgresql://test:test@localhost:5432/test npx prisma generate --schema prisma/postgresql-schema.prisma \
    && npm run build

FROM runtime-base
COPY --from=builder /evolution/dist /evolution/dist
COPY --from=builder /evolution/prisma /evolution/prisma
