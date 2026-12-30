# Build the Vite application.
FROM node:24-bookworm-slim AS build
WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
ARG VITE_API_BASE_URL=
ARG VITE_SAFESIGN_API_URL=
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}
ENV VITE_SAFESIGN_API_URL=${VITE_SAFESIGN_API_URL}
RUN npm run build

# Serve the static SPA from Nginx on Render's standard web-service port.
FROM nginx:1.27-alpine AS runtime
COPY nginx.conf /etc/nginx/nginx.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 10000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:10000/healthz || exit 1
