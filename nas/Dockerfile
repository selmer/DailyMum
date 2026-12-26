FROM docker.io/oven/bun:1.3.10-debian AS bun
FROM docker.io/library/debian:trixie-slim

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
      ca-certificates fontconfig fonts-dejavu-core imagemagick-7.q16 librsvg2-bin \
      python3 python3-pil python3-google-auth python3-requests tzdata util-linux \
    && rm -rf /var/lib/apt/lists/*

COPY --from=bun /usr/local/bin/bun /usr/local/bin/bun
WORKDIR /app/nas
COPY agenda-layout.ts calendar-setup.ts calendar-publication.ts display-bundle.ts drive-publisher.ts photo-intake.ts album-config.ts album-source.ts photo-worker.ts publisher.ts ./
COPY src/ src/
RUN chmod -R a+rX /app/nas
ENV DAILYMUM_FONT=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf \
    DAILYMUM_BOLD_FONT=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf
USER 1000:1000
ENTRYPOINT ["bun", "/app/nas/publisher.ts"]
CMD ["watch", "/run/dailymum/publisher.json"]
