# ElectroPlan Deployment Script for Windows
# Usage: .\deploy.ps1 [development|production]

param(
    [Parameter(Position=0)]
    [ValidateSet("development", "production")]
    [string]$Environment = "development"
)

$ErrorActionPreference = "Stop"

Write-Host "🚀 Deploying ElectroPlan in $Environment mode..." -ForegroundColor Blue

# Helper functions
function Write-Step {
    param([string]$Message)
    Write-Host "📋 Step: $Message" -ForegroundColor Blue
}

function Write-Success {
    param([string]$Message)
    Write-Host "✅ $Message" -ForegroundColor Green
}

function Write-Warning {
    param([string]$Message)
    Write-Host "⚠️  $Message" -ForegroundColor Yellow
}

function Write-Error {
    param([string]$Message)
    Write-Host "❌ $Message" -ForegroundColor Red
}

# Check prerequisites
Write-Step "Checking prerequisites..."

try {
    docker --version | Out-Null
} catch {
    Write-Error "Docker is not installed or not in PATH"
    exit 1
}

try {
    docker-compose --version | Out-Null
} catch {
    Write-Error "Docker Compose is not installed or not in PATH"
    exit 1
}

Write-Success "Prerequisites check passed"

# Environment setup
Write-Step "Setting up environment..."

if ($Environment -eq "production") {
    if (-not $env:DB_PASSWORD) {
        Write-Warning "DB_PASSWORD not set, using default (change this in production!)"
        $env:DB_PASSWORD = "secure_production_password_$(Get-Date -Format 'yyyyMMddHHmmss')"
    }
    
    # Use production environment file
    Copy-Item .env.production .env -Force
    $ComposeFiles = "-f docker-compose.yml -f docker-compose.prod.yml"
} else {
    # Use development environment file
    Copy-Item .env.development .env -Force
    $ComposeFiles = "-f docker-compose.yml"
}

Write-Success "Environment configured for $Environment"

# Build application
Write-Step "Building application..."

npm install
if ($LASTEXITCODE -ne 0) {
    Write-Error "npm install failed"
    exit 1
}

npm run server:build
if ($LASTEXITCODE -ne 0) {
    Write-Error "Build failed"
    exit 1
}

Write-Success "Application built successfully"

# Database setup
Write-Step "Setting up database..."

# Stop existing containers
Invoke-Expression "docker-compose $ComposeFiles down"

# Start database first
Invoke-Expression "docker-compose $ComposeFiles up -d db"

# Wait for database to be ready
Write-Step "Waiting for database to be ready..."
Start-Sleep -Seconds 10

# Check database health
$retries = 0
do {
    $retries++
    Start-Sleep -Seconds 2
    try {
        $result = Invoke-Expression "docker-compose $ComposeFiles exec -T db pg_isready -U postgres" 2>$null
        if ($LASTEXITCODE -eq 0) { break }
    } catch {}
    Write-Host "Waiting for database... (attempt $retries)" -ForegroundColor Gray
} while ($retries -lt 30)

if ($retries -ge 30) {
    Write-Error "Database failed to start"
    exit 1
}

Write-Success "Database is ready"

# Run migrations
Write-Step "Running database migrations..."
if ($Environment -eq "production") {
    npm run db:push:prod
} else {
    npm run db:push
}

if ($LASTEXITCODE -ne 0) {
    Write-Error "Database migrations failed"
    exit 1
}

Write-Success "Database migrations completed"

# Start all services
Write-Step "Starting all services..."
Invoke-Expression "docker-compose $ComposeFiles up -d"

if ($LASTEXITCODE -ne 0) {
    Write-Error "Failed to start services"
    exit 1
}

# Wait for application to start
Write-Step "Waiting for application to be ready..."
Start-Sleep -Seconds 15

# Health check
Write-Step "Running health check..."
$healthRetries = 0
do {
    $healthRetries++
    try {
        $response = Invoke-WebRequest -Uri "http://localhost:5000/api/health" -UseBasicParsing -TimeoutSec 5
        if ($response.StatusCode -eq 200) {
            Write-Success "Application is healthy!"
            break
        }
    } catch {
        # Continue trying
    }
    
    if ($healthRetries -ge 30) {
        Write-Error "Health check failed"
        Write-Host "Checking logs..." -ForegroundColor Yellow
        Invoke-Expression "docker-compose $ComposeFiles logs app"
        exit 1
    }
    
    Write-Host "Attempt $healthRetries/30 - waiting for application..." -ForegroundColor Gray
    Start-Sleep -Seconds 2
} while ($healthRetries -lt 30)

# Show status
Write-Step "Deployment Status"
Invoke-Expression "docker-compose $ComposeFiles ps"

# Show useful information
Write-Host ""
Write-Host "🎉 Deployment completed successfully!" -ForegroundColor Green
Write-Host ""
Write-Host "📊 Application Information:" -ForegroundColor Cyan
Write-Host "  • Environment: $Environment"
Write-Host "  • API URL: http://localhost:5000"
Write-Host "  • Health Check: http://localhost:5000/api/health"
Write-Host ""
Write-Host "🔍 Useful Commands:" -ForegroundColor Cyan
Write-Host "  • View logs: npm run docker:logs"
Write-Host "  • Stop services: npm run docker:stop"
Write-Host "  • Access database: docker-compose exec db psql -U postgres electricpro"
Write-Host ""
Write-Host "📝 Logs:" -ForegroundColor Cyan
Write-Host "  • Application: docker-compose logs -f app"
Write-Host "  • Database: docker-compose logs -f db"
Write-Host "  • All: docker-compose logs -f"

if ($Environment -eq "production") {
    Write-Host ""
    Write-Warning "Production Deployment Notes:"
    Write-Host "  • Remember to change default passwords"
    Write-Host "  • Configure SSL certificates"
    Write-Host "  • Set up monitoring and backups"
    Write-Host "  • Review security settings"
}