# ElectroPlan - Deployment Guide

## 🚀 Quick Start (Docker)

### Prerequisites
- Docker and Docker Compose installed
- Git installed

### Development Deployment
```bash
# Clone the repository
git clone <your-repo-url>
cd Electrician-Pro

# Start the application
npm run docker:run

# Check logs
npm run docker:logs

# Stop the application
npm run docker:stop
```

### Production Deployment
```bash
# Set environment variables
export DB_PASSWORD=your-secure-database-password

# Deploy to production
npm run deploy:prod

# Monitor logs
docker-compose logs -f
```

## 📋 Environment Setup

### Required Environment Variables
```bash
# Database
DATABASE_URL=postgresql://user:pass@host:port/dbname

# Security
SESSION_SECRET=your-super-secure-session-secret
JWT_SECRET=your-super-secure-jwt-secret

# Server
PORT=5000
HOST=0.0.0.0
NODE_ENV=production
```

## 🔧 Manual Installation

### 1. Database Setup
```bash
# Install PostgreSQL
sudo apt update
sudo apt install postgresql postgresql-contrib

# Create database
sudo -u postgres createdb electricpro

# Create user
sudo -u postgres psql
CREATE USER electricpro WITH ENCRYPTED PASSWORD 'your-password';
GRANT ALL PRIVILEGES ON DATABASE electricpro TO electricpro;
```

### 2. Application Setup
```bash
# Install Node.js 18+
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install dependencies
npm install

# Build the application
npm run server:build

# Run database migrations
npm run db:push:prod

# Start the application
npm start
```

## 🌐 Nginx Configuration (Production)

### Install Nginx
```bash
sudo apt update
sudo apt install nginx
```

### SSL Setup with Let's Encrypt
```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d yourdomain.com
```

### Copy nginx configuration
```bash
sudo cp nginx.conf /etc/nginx/sites-available/electricpro
sudo ln -s /etc/nginx/sites-available/electricpro /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

## 📊 Monitoring & Maintenance

### Health Check
```bash
curl http://localhost:5000/api/health
```

### Database Backup
```bash
# Create backup
docker-compose exec db pg_dump -U postgres electricpro > backup.sql

# Restore backup
docker-compose exec -T db psql -U postgres electricpro < backup.sql
```

### Log Management
```bash
# View application logs
docker-compose logs -f app

# View database logs
docker-compose logs -f db

# View nginx logs
docker-compose logs -f nginx
```

## 🔒 Security Checklist

- [ ] Change default passwords
- [ ] Configure SSL/TLS certificates
- [ ] Set up firewall rules
- [ ] Enable rate limiting
- [ ] Configure secure headers
- [ ] Set up monitoring and alerting
- [ ] Regular security updates
- [ ] Database backup strategy

## 📱 Mobile App Configuration

### Update API endpoint in the mobile app:
```typescript
// client/lib/query-client.ts
const API_BASE_URL = "https://your-domain.com";
```

### Environment-specific builds:
```bash
# Development
npm run expo:dev

# Production
npm run expo:static:build
```

## 🐛 Troubleshooting

### Common Issues

**Database Connection Error:**
```bash
# Check database status
docker-compose ps db
# View database logs
docker-compose logs db
```

**Application Not Starting:**
```bash
# Check application logs
docker-compose logs app
# Verify environment variables
docker-compose exec app env | grep NODE_ENV
```

**SSL Certificate Issues:**
```bash
# Renew certificates
sudo certbot renew
# Check certificate status
sudo certbot certificates
```

## 📈 Performance Optimization

### Database Optimization
- Enable connection pooling
- Set appropriate indexes
- Regular VACUUM operations
- Monitor query performance

### Application Optimization
- Enable gzip compression
- Set up caching headers
- Monitor memory usage
- Use PM2 for process management

### Network Optimization
- CDN for static assets
- HTTP/2 support
- Optimize payload sizes
- Implement request caching

## 🔄 Updates & Maintenance

### Application Updates
```bash
# Pull latest changes
git pull origin main

# Rebuild and restart
npm run deploy:prod
```

### Database Migrations
```bash
# Run pending migrations
npm run db:migrate
```

### Security Updates
```bash
# Update system packages
sudo apt update && sudo apt upgrade

# Update Node.js dependencies
npm audit fix
```

---

For support and questions, please refer to the [documentation](./IMPLEMENTATION_SUMMARY.md) or create an issue.