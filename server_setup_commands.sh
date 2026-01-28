# ElectroPlan Server Setup Script
# Server: 89.167.7.89
# User: root  
# Password: LRm4K3cWxeWM9Uj3NwjH

# ============================================================================
# MANUAL SERVER SETUP COMMANDS
# ============================================================================
# Use these commands after SSH connection to the server

# 1. System Update
apt update && apt upgrade -y

# 2. Install Essential Tools
apt install -y curl wget git unzip htop nano

# 3. Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sh get-docker.sh
systemctl start docker
systemctl enable docker

# 4. Install Docker Compose
curl -L "https://github.com/docker/compose/releases/download/v2.24.1/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
chmod +x /usr/local/bin/docker-compose
ln -s /usr/local/bin/docker-compose /usr/bin/docker-compose

# 5. Create Application Directory
mkdir -p /opt/electricpro
cd /opt/electricpro

# 6. Upload Project Files
# (Files will be uploaded separately)

# 7. Set Environment Variables
export DB_PASSWORD="ElectroPro2024_SecureDB!"
export JWT_SECRET="ElectroPro_JWT_Secret_Key_2024_Super_Secure_32chars"
export SESSION_SECRET="ElectroPro_Session_Secret_2024_Super_Secure_32"

# 8. Create .env file
cat > .env << EOF
NODE_ENV=production
DATABASE_URL=postgresql://postgres:\$DB_PASSWORD@db:5432/electricpro
PORT=5000
HOST=0.0.0.0
SESSION_SECRET=\$SESSION_SECRET
JWT_SECRET=\$JWT_SECRET
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
AUTH_RATE_LIMIT_MAX=10
ALLOWED_ORIGINS=*
MAX_FILE_SIZE=10485760
UPLOAD_PATH=/app/uploads
LOG_LEVEL=info
LOG_FORMAT=json
DB_POOL_MIN=2
DB_POOL_MAX=20
DB_POOL_IDLE_TIMEOUT=30000
HEALTH_CHECK_INTERVAL=30000
EOF

# 9. Configure Firewall
ufw allow 22/tcp
ufw allow 80/tcp  
ufw allow 443/tcp
ufw allow 5000/tcp
ufw --force enable

# 10. Start Application (after files upload)
# docker-compose up -d

# ============================================================================
# VERIFICATION COMMANDS
# ============================================================================

# Check Docker
docker --version
docker-compose --version

# Check System
free -h
df -h
netstat -tlnp

# Check Application (after deployment)
# curl http://localhost:5000/api/health