ARG UPSTREAM_IMAGE=evoapicloud/evolution-api@sha256:b2712c06caf333c7a7ade3bbbdd25f70c32abb74537ec75f786c24c99675deb3
FROM ${UPSTREAM_IMAGE}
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
    && grep -q "\['status', handleStatus\]" /evolution/node_modules/baileys/lib/Socket/messages-recv.js \
    && grep -q "ws.on('CB:status'" /evolution/node_modules/baileys/lib/Socket/messages-recv.js \
    && test ! -e /evolution/node_modules/cross-spawn \
    && test ! -e /evolution/node_modules/tsx \
    && test ! -e /evolution/node_modules/tsx/node_modules/@esbuild/linux-x64 \
    && rm -f /tmp/baileys-7.0.0-rc12.patch \
    && npm cache clean --force
COPY rootfs/usr/local/bin/evolution-config.js /usr/local/bin/evolution-config.js
COPY rootfs/usr/local/bin/evolution-start /usr/local/bin/evolution-start
COPY rootfs/usr/local/bin/evolution-proxy.js /usr/local/bin/evolution-proxy.js
RUN chmod 0755 /usr/local/bin/evolution-start
ENTRYPOINT ["/usr/local/bin/evolution-start"]
