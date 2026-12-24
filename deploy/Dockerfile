FROM node:22-slim AS build
WORKDIR /app/web
ENV NEXT_TELEMETRY_DISABLED=1
COPY web/package.json web/package-lock.json ./
RUN npm ci
COPY shared ../shared
COPY data/syria-locations.json ../data/syria-locations.json
COPY web ./
# عنوان الصور يدخل في سياسة أمان المحتوى وقت البناء
ARG S3_PUBLIC_URL=
RUN npx next build && cp -r .next/static .next/standalone/web/.next/ && cp -r public .next/standalone/web/

FROM node:22-slim AS web
WORKDIR /app
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000 UPLOAD_DIR=/data/uploads
COPY --from=build --chown=node:node /app/web/.next/standalone ./
RUN mkdir -p /data/uploads && chown -R node:node /data
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s CMD node -e "fetch('http://127.0.0.1:3000/healthz').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
CMD ["node", "web/server.js"]

# أوامر الإدارة: تهيئة القاعدة وتنظيف الصور وتعيين المدير
FROM build AS tools
ENV NODE_ENV=production UPLOAD_DIR=/data/uploads
RUN mkdir -p /data/uploads && chown -R node:node /data
USER node
CMD ["npm", "run", "db:setup"]
