#!/bin/bash

# ElectroPlan Server Setup Script
# Run this script on the server after uploading project files

set -e  # Exit on any error

echo "🚀 Starting ElectroPlan Server Setup..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

log_info() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

log_warn() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if running as root
if [ "$EUID" -ne 0 ]; then 
    log_error "Please run as root (or use sudo)"
    exit 1
fi

# Update system
log_info "Updating system packages..."
apt update && apt upgrade -y

# Install required packages
log_info "Installing required packages..."
apt install -y curl wget unzip nginx ufw htop

# Install Docker
log_info "Installing Docker..."
if ! command -v docker &> /dev/null; then
    curl -fsSL https://get.docker.com -o get-docker.sh
    sh get-docker.sh
    rm get-docker.sh
    log_info "Docker installed successfully"
else
    log_info "Docker already installed"
fi

# Install Docker Compose
log_info "Installing Docker Compose..."
if ! command -v docker-compose &> /dev/null; then
    COMPOSE_VERSION=$(curl -s https://api.github.com/repos/docker/compose/releases/latest | grep 'tag_name' | cut -d\" -f4)
    curl -L "https://github.com/docker/compose/releases/download/${COMPOSE_VERSION}/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
    chmod +x /usr/local/bin/docker-compose
    log_info "Docker Compose installed successfully"
else
    log_info "Docker Compose already installed"
fi

# Create project directory
log_info "Setting up project directory..."
PROJECT_DIR="/opt/electroplan"
mkdir -p $PROJECT_DIR
cd $PROJECT_DIR

# Extract project files (assuming they're uploaded to /tmp/)
if [ -f "/tmp/ElectroPlan-Deploy.zip" ]; then
    log_info "Extracting project files..."
    unzip -o /tmp/ElectroPlan-Deploy.zip -d .
    rm /tmp/ElectroPlan-Deploy.zip
else
    log_warn "Project archive not found at /tmp/ElectroPlan-Deploy.zip"
    log_info "Please upload the project files manually"
fi

# Create environment file
log_info "Setting up environment configuration..."
if [ ! -f ".env" ]; then
    cat > .env << EOF
# Database Configuration
DATABASE_URL=postgresql://postgres:electroplan_db_password@db:5432/electroplan
POSTGRES_DB=electroplan
POSTGRES_USER=postgres
POSTGRES_PASSWORD=electroplan_db_password

# JWT Configuration
JWT_SECRET=$(openssl rand -base64 32)

# Application Configuration
NODE_ENV=production
PORT=3000
FRONTEND_URL=http://$(curl -s ifconfig.me):3000

# Cors
CORS_ORIGIN=http://$(curl -s ifconfig.me):3000

# Database connection for migrations
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_NAME=electroplan
DATABASE_USER=postgres
DATABASE_PASS=electroplan_db_password
EOF
    log_info "Environment file created"
else
    log_info "Environment file already exists"
fi

# Set proper permissions
log_info "Setting file permissions..."
chown -R root:root $PROJECT_DIR
chmod +x $PROJECT_DIR/deploy.sh

# Configure firewall
log_info "Configuring firewall..."
ufw --force reset
ufw default deny incoming
ufw default allow outgoing
ufw allow ssh
ufw allow 80/tcp
ufw allow 443/tcp
ufw allow 3000/tcp
ufw --force enable

# Create systemd service for auto-start
log_info "Creating systemd service..."
cat > /etc/systemd/system/electroplan.service << EOF
[Unit]
Description=ElectroPlan Application
Requires=docker.service
After=docker.service

[Service]
Type=oneshot
RemainAfterExit=yes
WorkingDirectory=$PROJECT_DIR
ExecStart=/usr/local/bin/docker-compose up -d
ExecStop=/usr/local/bin/docker-compose down
TimeoutStartSec=0

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable electroplan

# Start the application
log_info "Building and starting ElectroPlan..."
docker-compose build --no-cache
docker-compose up -d

# Wait for services to start
log_info "Waiting for services to start..."
sleep 30

# Run database migrations
log_info "Running database migrations..."
docker-compose exec -T backend npm run db:migrate || log_warn "Migration failed - database might not be ready yet"

# Check service status
log_info "Checking service status..."
docker-compose ps

# Get server IP
SERVER_IP=$(curl -s ifconfig.me)

# Display success message
echo
echo "================================================================="
echo "🎉 ElectroPlan deployment completed successfully!"
echo "================================================================="
echo
echo "📱 Application URL: http://${SERVER_IP}:3000"
echo "📊 Admin Panel: http://${SERVER_IP}:3000/admin (if available)"
echo
echo "📋 Service Management:"
echo "  Start:   systemctl start electroplan"
echo "  Stop:    systemctl stop electroplan"
echo "  Status:  systemctl status electroplan"
echo "  Logs:    docker-compose logs -f"
echo
echo "🔧 Project Location: $PROJECT_DIR"
echo "📄 Environment: $PROJECT_DIR/.env"
echo
echo "🛡️  Security Notes:"
echo "  - Change default passwords in .env file"
echo "  - Set up SSL certificate for production"
echo "  - Configure regular backups"
echo
echo "🐛 Troubleshooting:"
echo "  docker-compose ps              # Check container status"
echo "  docker-compose logs backend    # View backend logs"
echo "  docker-compose restart         # Restart all services"
echo
echo "================================================================="

# Show final status
log_info "Deployment script completed!"
echo "Access your application at: http://${SERVER_IP}:3000"