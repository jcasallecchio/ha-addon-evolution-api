ARG UPSTREAM_IMAGE=evoapicloud/evolution-api@sha256:b2712c06caf333c7a7ade3bbbdd25f70c32abb74537ec75f786c24c99675deb3
FROM ${UPSTREAM_IMAGE}
COPY rootfs/usr/local/bin/evolution-config.js /usr/local/bin/evolution-config.js
COPY rootfs/usr/local/bin/evolution-start /usr/local/bin/evolution-start
COPY rootfs/usr/local/bin/evolution-proxy.js /usr/local/bin/evolution-proxy.js
RUN chmod 0755 /usr/local/bin/evolution-start
ENTRYPOINT ["/usr/local/bin/evolution-start"]
