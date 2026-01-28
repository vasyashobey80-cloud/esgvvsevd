# Manual Deployment Instructions for ElectroPlan

## Server Details
- **IP Address**: 89.167.7.89
- **Username**: root
- **Password**: LRm4K3cWxeWM9Uj3NwjH

## Step 1: Connect to Server

### Option A: Using PuTTY (Recommended)
1. Download PuTTY from: https://www.putty.org/
2. Open PuTTY
3. Enter Host Name: `89.167.7.89`
4. Port: `22`
5. Connection type: SSH
6. Click "Open"
7. Login as: `root`
8. Password: `LRm4K3cWxeWM9Uj3NwjH`

### Option B: Using Windows SSH (if working)
```bash
ssh root@89.167.7.89
# Enter password when prompted: LRm4K3cWxeWM9Uj3NwjH
```

## Step 2: Upload Project Files

### Using SCP (if SSH works)
```bash
scp ElectroPlan-Deploy.zip root@89.167.7.89:/tmp/
```

### Using WinSCP (Recommended)
1. Download WinSCP from: https://winscp.net/
2. File protocol: SFTP
3. Host name: `89.167.7.89`
4. Port: `22`
5. User name: `root`
6. Password: `LRm4K3cWxeWM9Uj3NwjH`
7. Upload `ElectroPlan-Deploy.zip` to `/tmp/`

## Step 3: Server Setup Commands

Once connected to the server via SSH, run these commands:

```bash
# Update system
apt update && apt upgrade -y

# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sh get-docker.sh

# Install Docker Compose
curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
chmod +x /usr/local/bin/docker-compose

# Install unzip
apt install unzip -y

# Create project directory
mkdir -p /opt/electroplan
cd /opt/electroplan

# Extract project files
unzip /tmp/ElectroPlan-Deploy.zip -d .

# Set up environment variables
cp .env.example .env
nano .env  # Edit the following variables:
```

## Step 4: Environment Configuration

Edit the `.env` file with these values:

```env
# Database
DATABASE_URL=postgresql://postgres:postgres@db:5432/electroplan
POSTGRES_DB=electroplan
POSTGRES_USER=postgres
POSTGRES_PASSWORD=your_strong_password_here

# JWT
JWT_SECRET=your_jwt_secret_key_here_at_least_32_chars

# App
NODE_ENV=production
PORT=3000
FRONTEND_URL=http://89.167.7.89:3000
```

## Step 5: SSL Setup (Optional but Recommended)

```bash
# Install Certbot
apt install certbot python3-certbot-nginx -y

# Get SSL certificate (replace with your domain)
# certbot --nginx -d yourdomain.com
```

## Step 6: Start Application

```bash
# Build and start containers
docker-compose up -d

# Check if containers are running
docker-compose ps

# View logs
docker-compose logs -f
```

## Step 7: Configure Firewall

```bash
# Allow necessary ports
ufw allow 22/tcp    # SSH
ufw allow 80/tcp    # HTTP
ufw allow 443/tcp   # HTTPS
ufw allow 3000/tcp  # App port (temporary)
ufw --force enable
```

## Step 8: Database Initialization

```bash
# Run database migrations
docker-compose exec backend npm run db:migrate

# Seed initial data (if needed)
docker-compose exec backend npm run db:seed
```

## Step 9: Test Application

1. Open browser and navigate to: `http://89.167.7.89:3000`
2. Test login functionality
3. Test sync features

## Troubleshooting

### Check Container Status
```bash
docker-compose ps
docker-compose logs backend
docker-compose logs frontend
docker-compose logs db
```

### Restart Services
```bash
docker-compose restart
# or restart specific service
docker-compose restart backend
```

### View System Resources
```bash
htop
df -h
free -h
```

### Port Check
```bash
netstat -tlnp | grep :3000
```

## Important Notes

1. **Security**: Change default passwords in production
2. **Backups**: Set up regular database backups
3. **Monitoring**: Consider setting up monitoring tools
4. **Updates**: Keep system and Docker images updated
5. **Logs**: Monitor application logs regularly

## Access Information

After successful deployment:
- Application URL: http://89.167.7.89:3000
- Admin access: Create admin user through the app
- Database: PostgreSQL accessible only within Docker network

## Support

If you encounter issues:
1. Check container logs: `docker-compose logs`
2. Verify environment variables in `.env`
3. Ensure all ports are open
4. Check system resources (RAM, disk space)