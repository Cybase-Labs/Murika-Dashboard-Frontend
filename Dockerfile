# Stage 1: Builder (pnpm install + Vite build)
FROM node:20-alpine AS builder

# Install pnpm globally (fastest package manager, fuck yarn/npm slowness)
WORKDIR /app

# These are the variables we usually want available at runtime too
ARG VITE_PUBLIC_API_BASE_URL
ARG VITE_PUBLIC_API_FILE_URL
ARG VITE_PUBLIC_GOOGLE_CLIENT_ID

ENV VITE_PUBLIC_API_BASE_URL=$VITE_PUBLIC_API_BASE_URL
ENV VITE_PUBLIC_API_FILE_URL=$VITE_PUBLIC_API_FILE_URL
ENV VITE_PUBLIC_GOOGLE_CLIENT_ID=$VITE_PUBLIC_GOOGLE_CLIENT_ID

RUN corepack enable && corepack prepare pnpm@latest --activate

# Copy only lockfile + package files FIRST (cache magic)
COPY pnpm-lock.yaml ./
COPY package.json ./

# Install deps (frozen lockfile = reproducible AF)
RUN pnpm install --frozen-lockfile

# Copy source code
COPY . .

# Build for prod (Vite crushes it)
RUN pnpm build

# --------------------------------------------------------------------------------------------

# Stage 2: Production (Nginx serves static files - Vite SPA ready)
FROM nginx:alpine AS production

# Copy Vite dist to nginx (auto-handles SPA routing)
COPY --from=builder /app/dist /usr/share/nginx/html

# Copy custom nginx.conf for SPA (redirect all to index.html)
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Expose port
EXPOSE 80

# Healthcheck (optional but boss-level)
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost/ || exit 1

# Production-ready, zero node bullshit
CMD ["nginx", "-g", "daemon off;"]