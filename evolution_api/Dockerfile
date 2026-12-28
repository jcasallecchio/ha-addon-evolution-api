ARG UPSTREAM_IMAGE=evoapicloud/evolution-api@sha256:b2712c06caf333c7a7ade3bbbdd25f70c32abb74537ec75f786c24c99675deb3
FROM ${UPSTREAM_IMAGE} AS runtime-base
COPY security-overrides/baileys-7.0.0-rc12.patch /tmp/baileys-7.0.0-rc12.patch
COPY rootfs/usr/local/bin/evolution-security-dependencies.js /usr/local/bin/evolution-security-dependencies.js
RUN apk add --no-cache --upgrade ffmpeg=8.1.4-r0 \
    && mkdir -p /evolution/patches \
    && rm -f /evolution/patches/baileys+7.0.0-rc.9.patch \
    && cp /tmp/baileys-7.0.0-rc12.patch /evolution/patches/baileys+7.0.0-rc12.patch \
    && cd /evolution \
    && node /usr/local/bin/evolution-security-dependencies.js apply \
    && npm install --strict-allow-scripts --no-audit --no-fund \
    && node /usr/local/bin/evolution-security-dependencies.js verify \
    && npm prune --omit=dev --ignore-scripts --no-audit --no-fund \
    && find /evolution/node_modules -type d \( -name tsx -o -name esbuild -o -name @esbuild \) -prune -exec rm -rf {} + \
    && node /usr/local/bin/evolution-security-dependencies.js verify-runtime \
    && rm -f /tmp/baileys-7.0.0-rc12.patch \
    && npm cache clean --force
COPY rootfs/usr/local/bin/evolution-config.js /usr/local/bin/evolution-config.js
COPY rootfs/usr/local/bin/evolution-start /usr/local/bin/evolution-start
COPY rootfs/usr/local/bin/evolution-proxy.js /usr/local/bin/evolution-proxy.js
RUN chmod 0755 /usr/local/bin/evolution-start
ENTRYPOINT ["/usr/local/bin/evolution-start"]

FROM node:24-alpine AS builder
RUN apk add --no-cache git bash openssl ffmpeg
WORKDIR /evolution
RUN git init . \
    && git remote add origin https://github.com/evolution-foundation/evolution-api.git \
    && git fetch --depth=1 origin 182c255ae351ff31043d7d6b872799b809338c42 \
    && git checkout --detach FETCH_HEAD \
    && test "$(git rev-parse HEAD)" = 182c255ae351ff31043d7d6b872799b809338c42
COPY archive-patches/evolution-2.3.8-archive-r4.patch /tmp/archive.patch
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
