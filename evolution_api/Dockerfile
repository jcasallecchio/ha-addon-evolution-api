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
    && npm run build \
    && npm prune --omit=dev --ignore-scripts --no-audit --no-fund \
    && find /evolution/node_modules -type d \( -name tsx -o -name esbuild -o -name @esbuild \) -prune -exec rm -rf {} +
COPY --from=upstream /evolution/public/ /evolution/public/
COPY --from=upstream /evolution/manager/dist/ /evolution/manager/dist/
COPY rootfs/usr/local/bin/evolution-config.js rootfs/usr/local/bin/evolution-start rootfs/usr/local/bin/evolution-proxy.js /usr/local/bin/
RUN chmod 0755 /usr/local/bin/evolution-start
ENV NODE_ENV=production
ENTRYPOINT ["/usr/local/bin/evolution-start"]
