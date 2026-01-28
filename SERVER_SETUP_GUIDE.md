# 🚀 ElectroPlan Server Deployment - Step by Step

## 📋 Server Information
- **IP**: 89.167.7.89
- **User**: root
- **Password**: LRm4K3cWxeWM9Uj3NwjH
- **Provider**: Hetzner Cloud

---

## 🔗 Step 1: Connect to Server

### Option A: PuTTY (Recommended for Windows)
1. Download PuTTY: https://www.putty.org/
2. Host Name: `89.167.7.89`
3. Port: `22`
4. Connection Type: `SSH`
5. Click "Open"
6. Username: `root`
7. Password: `LRm4K3cWxeWM9Uj3NwjH`

### Option B: Windows Terminal/PowerShell
```powershell
ssh root@89.167.7.89
# Enter password when prompted: LRm4K3cWxeWM9Uj3NwjH
```

---

## ⚙️ Step 2: System Setup

After connecting, run these commands:

```bash
# Update system
apt update && apt upgrade -y

# Install essential tools
apt install -y curl wget git unzip htop nano ufw

# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sh get-docker.sh
systemctl start docker
systemctl enable docker

# Install Docker Compose
curl -L "https://github.com/docker/compose/releases/download/v2.24.1/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
chmod +x /usr/local/bin/docker-compose
ln -s /usr/local/bin/docker-compose /usr/bin/docker-compose

# Verify installations
docker --version
docker-compose --version
```

---

## 🔐 Step 3: Security Setup

```bash
# Configure firewall
ufw allow 22/tcp   # SSH
ufw allow 80/tcp   # HTTP
ufw allow 443/tcp  # HTTPS  
ufw allow 5000/tcp # API
ufw --force enable

# Check firewall status
ufw status
```

---

## 📁 Step 4: Upload Project Files

### Option A: Using SCP (from your Windows machine)
```powershell
# Navigate to project directory
cd "C:\Users\Vasyl\OneDrive\Desktop\Electrician-Pro"

# Upload via SCP
scp -r . root@89.167.7.89:/opt/electricpro/
```

### Option B: Using WinSCP
1. Download WinSCP: https://winscp.net/
2. Host: `89.167.7.89`
3. Username: `root`
4. Password: `LRm4K3cWxeWM9Uj3NwjH`
5. Upload entire project folder to `/opt/electricpro/`

### Option C: Manual Git Clone (if you have GitHub repo)
```bash
cd /opt
git clone https://github.com/your-username/electricpro.git
cd electricpro
```

---

## 🌍 Step 5: Environment Configuration

```bash
# Navigate to project directory
cd /opt/electricpro

# Create production environment
cat > .env << 'EOF'
NODE_ENV=production
DATABASE_URL=postgresql://postgres:ElectroPro2024_SecureDB!@db:5432/electricpro
PORT=5000
HOST=0.0.0.0
SESSION_SECRET=ElectroPro_Session_Secret_2024_Super_Secure_32
JWT_SECRET=ElectroPro_JWT_Secret_Key_2024_Super_Secure_32chars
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
```

---

## 🚀 Step 6: Deploy Application

```bash
# Build and start application
npm run docker:run

# Or manually with docker-compose
docker-compose up -d

# Check logs
docker-compose logs -f app

# Check health
curl http://localhost:5000/api/health
```

---

## ✅ Step 7: Verification

```bash
# Check running containers
docker ps

# Check application logs
docker-compose logs app

# Check database
docker-compose logs db

# Test API endpoints
curl http://89.167.7.89:5000/api/health
```

---

## 🌐 Step 8: Access Your Application

- **API URL**: http://89.167.7.89:5000
- **Health Check**: http://89.167.7.89:5000/api/health
- **Database**: localhost:5432 (from server)

---

## 🔧 Troubleshooting

### If containers fail to start:
```bash
# Check Docker status
systemctl status docker

# Restart Docker
systemctl restart docker

# Check logs
docker-compose logs
```

### If port 5000 is not accessible:
```bash
# Check firewall
ufw status

# Check if process is listening
netstat -tlnp | grep 5000
```

### If database connection fails:
```bash
# Check PostgreSQL container
docker-compose exec db psql -U postgres -d electricpro

# Check environment variables
docker-compose exec app env | grep DATABASE_URL
```

---

## 📞 Next Steps

After successful deployment:
1. ✅ Test all API endpoints
2. ✅ Configure domain name (optional)
3. ✅ Set up SSL certificates  
4. ✅ Configure backup strategy
5. ✅ Set up monitoring

**Your ElectroPlan API will be running at: http://89.167.7.89:5000** 🎉