# --------------------------------------------------------------------------------------------------
# Stage 1: Build Vite app
# --------------------------------------------------------------------------------------------------

FROM node:20-alpine AS builder

# App directory
WORKDIR /app

# Build arguments
ARG VITE_PUBLIC_API_BASE_URL
ARG VITE_PUBLIC_API_FILE_URL
ARG VITE_PUBLIC_GOOGLE_CLIENT_ID

# Expose envs to Vite build
ENV VITE_PUBLIC_API_BASE_URL=$VITE_PUBLIC_API_BASE_URL
ENV VITE_PUBLIC_API_FILE_URL=$VITE_PUBLIC_API_FILE_URL
ENV VITE_PUBLIC_GOOGLE_CLIENT_ID=$VITE_PUBLIC_GOOGLE_CLIENT_ID

# Enable corepack and pin pnpm version compatible with Node 20
RUN corepack enable && corepack prepare pnpm@9.15.0 --activate

# Copy dependency files first for Docker layer caching
COPY package.json pnpm-lock.yaml ./

# Install dependencies
RUN pnpm install --frozen-lockfile

# Copy source code
COPY . .

# Build application
RUN pnpm build

# --------------------------------------------------------------------------------------------------
# Stage 2: Nginx production image
# --------------------------------------------------------------------------------------------------

FROM nginx:alpine AS production

# Install curl for healthcheck
RUN apk add --no-cache curl

# Copy built app
COPY --from=builder /app/dist /usr/share/nginx/html

# Copy nginx config
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Expose nginx port
EXPOSE 80

# Healthcheck
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD curl -f http://localhost/ || exit 1

# Start nginx
CMD ["nginx", "-g", "daemon off;"]
