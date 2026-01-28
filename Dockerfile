# Build stage
FROM node:18-alpine AS builder

WORKDIR /app

# Install build dependencies для Sharp
RUN apk add --no-cache \
    vips-dev \
    build-base \
    python3 \
    make \
    g++

# Copy package files
COPY package.json package-lock.json ./

# Install dependencies
RUN npm ci --only=production

# Copy source code
COPY . .

# Build the server
RUN npm run server:build

# Production stage
FROM node:18-alpine AS production

WORKDIR /app

# Install runtime dependencies для Sharp і image processing
RUN apk add --no-cache \
    vips \
    jpeg \
    libpng \
    giflib

# Create non-root user
RUN addgroup -g 1001 -S nodejs
RUN adduser -S nodeuser -u 1001

# Create upload directories з правильними permissions
RUN mkdir -p /app/uploads/tiles && \
    chown -R nodeuser:nodejs /app/uploads

# Copy package files and install production dependencies
COPY package.json package-lock.json ./
RUN npm ci --only=production && npm cache clean --force

# Copy built application
COPY --from=builder --chown=nodeuser:nodejs /app/server_dist ./server_dist
COPY --from=builder --chown=nodeuser:nodejs /app/shared ./shared

# Switch to non-root user
USER nodeuser

# Expose port
EXPOSE 5000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:5000/api/health || exit 1

# Start the application
CMD ["node", "server_dist/index.js"]