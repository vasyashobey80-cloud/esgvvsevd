#!/bin/bash

# ElectroPlan Deployment Script
# Usage: ./deploy.sh [development|production]

set -e

ENVIRONMENT=${1:-development}
echo "🚀 Deploying ElectroPlan in $ENVIRONMENT mode..."

# Color codes for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Helper functions
print_step() {
    echo -e "${BLUE}📋 Step: $1${NC}"
}

print_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

# Check prerequisites
print_step "Checking prerequisites..."

if ! command -v docker &> /dev/null; then
    print_error "Docker is not installed"
    exit 1
fi

if ! command -v docker-compose &> /dev/null; then
    print_error "Docker Compose is not installed"
    exit 1
fi

print_success "Prerequisites check passed"

# Environment setup
print_step "Setting up environment..."

if [ "$ENVIRONMENT" = "production" ]; then
    if [ -z "$DB_PASSWORD" ]; then
        print_warning "DB_PASSWORD not set, using default (change this in production!)"
        export DB_PASSWORD="secure_production_password_$(date +%s)"
    fi
    
    # Use production environment file
    cp .env.production .env
    COMPOSE_FILES="-f docker-compose.yml -f docker-compose.prod.yml"
else
    # Use development environment file
    cp .env.development .env
    COMPOSE_FILES="-f docker-compose.yml"
fi

print_success "Environment configured for $ENVIRONMENT"

# Build application
print_step "Building application..."

npm install
npm run server:build

print_success "Application built successfully"

# Database setup
print_step "Setting up database..."

# Stop existing containers
docker-compose $COMPOSE_FILES down

# Start database first
docker-compose $COMPOSE_FILES up -d db

# Wait for database to be ready
print_step "Waiting for database to be ready..."
sleep 10

# Check database health
while ! docker-compose $COMPOSE_FILES exec -T db pg_isready -U postgres > /dev/null 2>&1; do
    echo "Waiting for database..."
    sleep 2
done

print_success "Database is ready"

# Run migrations
print_step "Running database migrations..."
if [ "$ENVIRONMENT" = "production" ]; then
    npm run db:push:prod
else
    npm run db:push
fi

print_success "Database migrations completed"

# Start all services
print_step "Starting all services..."
docker-compose $COMPOSE_FILES up -d

# Wait for application to start
print_step "Waiting for application to be ready..."
sleep 15

# Health check
print_step "Running health check..."
for i in {1..30}; do
    if curl -f http://localhost:5000/api/health > /dev/null 2>&1; then
        print_success "Application is healthy!"
        break
    fi
    
    if [ $i -eq 30 ]; then
        print_error "Health check failed"
        echo "Checking logs..."
        docker-compose $COMPOSE_FILES logs app
        exit 1
    fi
    
    echo "Attempt $i/30 - waiting for application..."
    sleep 2
done

# Show status
print_step "Deployment Status"
docker-compose $COMPOSE_FILES ps

# Show useful information
echo
echo "🎉 Deployment completed successfully!"
echo
echo "📊 Application Information:"
echo "  • Environment: $ENVIRONMENT"
echo "  • API URL: http://localhost:5000"
echo "  • Health Check: http://localhost:5000/api/health"
echo
echo "🔍 Useful Commands:"
echo "  • View logs: npm run docker:logs"
echo "  • Stop services: npm run docker:stop"
echo "  • Access database: docker-compose exec db psql -U postgres electricpro"
echo
echo "📝 Logs:"
echo "  • Application: docker-compose logs -f app"
echo "  • Database: docker-compose logs -f db"
echo "  • All: docker-compose logs -f"

if [ "$ENVIRONMENT" = "production" ]; then
    echo
    print_warning "Production Deployment Notes:"
    echo "  • Remember to change default passwords"
    echo "  • Configure SSL certificates"
    echo "  • Set up monitoring and backups"
    echo "  • Review security settings"
fi