# ElectroPlan - Professional Electrical Project Management

<div align="center">

![ElectroPlan Logo](./assets/images/icon.png)

**A comprehensive mobile application for electrical contractors to manage projects, track installations, and synchronize data across teams.**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js Version](https://img.shields.io/badge/node-%3E%3D18.0.0-brightgreen.svg)](https://nodejs.org/)
[![React Native](https://img.shields.io/badge/react--native-0.81.5-blue.svg)](https://reactnative.dev/)
[![PostgreSQL](https://img.shields.io/badge/postgresql-15-blue.svg)](https://postgresql.org/)

[🚀 Quick Start](#quick-start) • [📱 Features](#features) • [🛠️ Setup](#installation) • [📚 API Docs](#api-documentation) • [🤝 Contributing](#contributing)

</div>

---

## 📋 Overview

ElectroPlan is a production-ready mobile application designed specifically for electrical contractors and project managers. It provides comprehensive project management tools with offline-first functionality, real-time synchronization, and robust data tracking.

### 🎯 Key Benefits

- **📱 Mobile-First**: Native iOS/Android app built with React Native & Expo
- **🔄 Offline-First**: Work without internet, sync when connected
- **👥 Team Collaboration**: Multi-user project sharing with role-based access
- **📊 Real-Time Sync**: Instant updates across all devices
- **🛡️ Secure**: JWT authentication with encrypted data storage
- **⚡ Performance**: Optimized for large projects with thousands of markers

---

## 🚀 Quick Start

### Option 1: Docker (Recommended)

```bash
# Clone the repository
git clone https://github.com/your-org/electrician-pro.git
cd electrician-pro

# Quick development setup
npm run docker:run

# View logs
npm run docker:logs

# Access the app
# API: http://localhost:5000
# Health Check: http://localhost:5000/api/health
```

### Option 2: PowerShell (Windows)

```powershell
# Run the automated deployment script
.\deploy.ps1 development

# Or for production
.\deploy.ps1 production
```

### Option 3: Bash (Linux/macOS)

```bash
# Make script executable
chmod +x deploy.sh

# Run deployment
./deploy.sh development

# Or for production
./deploy.sh production
```

---

## 📱 Features

### 🏗️ Project Management
- Create and manage multiple electrical projects
- Track project progress with real-time statistics
- Assign team members with role-based permissions
- Project timeline and milestone tracking

### 📐 Plan Management
- Import floor plans and electrical drawings
- Multiple plan sheets per project
- Revision control and version tracking
- PDF and image format support

### ⚡ Electrical Marker System
- Place markers for electrical components
- 50+ predefined electrical element types
- Custom marker types and categories
- Status tracking (planned → installed → tested → completed)

### 📸 Photo Documentation
- Attach photos to markers and issues
- Before/after installation photos
- Automatic photo compression and thumbnails
- Offline photo storage with sync

### 🚨 Issue Tracking
- Report problems and deviations
- Priority levels and assignment
- Resolution tracking
- Audit trail for all changes

### 👥 Team Collaboration
- Multi-user project access
- Role-based permissions (Owner, Foreman, Worker, Viewer)
- Real-time updates across devices
- Team member management

### 🔄 Offline-First Sync
- Work completely offline
- Local SQLite database
- Event-driven synchronization
- Conflict resolution strategies

---

## 🛠️ Installation

### Prerequisites

- **Node.js 18+** - [Download](https://nodejs.org/)
- **Docker & Docker Compose** - [Download](https://docs.docker.com/get-docker/)
- **PostgreSQL 15+** (if not using Docker)

### Development Setup

1. **Clone & Install**
   ```bash
   git clone <repository-url>
   cd electrician-pro
   npm install
   ```

2. **Environment Configuration**
   ```bash
   # Copy environment file
   cp .env.development .env
   
   # Edit environment variables
   nano .env
   ```

3. **Database Setup**
   ```bash
   # Start PostgreSQL (Docker)
   docker-compose up -d db
   
   # Run migrations
   npm run db:push
   ```

4. **Start Development Server**
   ```bash
   npm run server:dev
   ```

5. **Start Mobile App**
   ```bash
   npm run expo:dev
   ```

### Production Deployment

See [DEPLOYMENT.md](./DEPLOYMENT.md) for detailed production deployment instructions.

---

## 📚 API Documentation

### Authentication Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | User authentication |
| POST | `/api/auth/logout` | Session termination |
| GET | `/api/auth/me` | Get current user |

### Project Management

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/projects` | List user projects |
| POST | `/api/projects` | Create new project |
| GET | `/api/projects/:id` | Get project details |
| PATCH | `/api/projects/:id` | Update project |
| DELETE | `/api/projects/:id` | Delete project |

### Synchronization

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/sync/push` | Push local changes |
| GET | `/api/sync/pull` | Pull server changes |
| GET | `/api/projects/:id/sync` | Project-specific sync |

### Health Monitoring

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Application health check |

---

## 🏗️ Architecture

### Backend Stack
- **Node.js + Express** - REST API server
- **PostgreSQL** - Primary database
- **Drizzle ORM** - Type-safe database operations
- **JWT** - Authentication tokens
- **Docker** - Containerization

### Frontend Stack
- **React Native + Expo** - Cross-platform mobile app
- **SQLite** - Local offline database
- **React Navigation** - App navigation
- **React Query** - Data fetching and caching
- **Expo SecureStore** - Secure token storage

### DevOps & Infrastructure
- **Docker Compose** - Multi-container orchestration
- **Nginx** - Reverse proxy and load balancing
- **Let's Encrypt** - SSL certificate management
- **GitHub Actions** - CI/CD pipeline

### Data Flow
```
Mobile App (SQLite) ←→ Sync Engine ←→ REST API ←→ PostgreSQL
                 ↓                                    ↓
           Local Events Queue            Server Events Log
```

---

## 🔧 Development

### Project Structure

```
electrician-pro/
├── client/                 # React Native mobile app
│   ├── components/         # Reusable UI components
│   ├── contexts/          # React contexts (Auth, Language, etc.)
│   ├── hooks/             # Custom React hooks
│   ├── lib/               # Utilities and services
│   ├── navigation/        # App navigation structure
│   ├── screens/           # Application screens
│   └── utils/             # Helper functions
├── server/                # Express.js backend
│   ├── routes.ts          # API route definitions
│   ├── storage.ts         # Database operations
│   ├── db.ts             # Database connection
│   └── index.ts          # Server entry point
├── shared/               # Shared code between client/server
│   └── schema.ts         # Database schema definitions
├── scripts/              # Build and deployment scripts
└── docs/                 # Documentation
```

### Available Scripts

```bash
# Development
npm run server:dev         # Start development server
npm run expo:dev          # Start mobile app development

# Building
npm run server:build      # Build server for production
npm run expo:static:build # Build mobile app for production

# Database
npm run db:push           # Push schema changes
npm run db:migrate        # Run migrations

# Docker
npm run docker:build     # Build Docker image
npm run docker:run       # Run with Docker Compose
npm run docker:stop      # Stop Docker containers

# Testing & Quality
npm run lint              # Run linter
npm run check:types      # TypeScript type checking
npm run test             # Run tests
```

---

## 🔐 Security Features

### Authentication & Authorization
- **JWT-based authentication** with secure token storage
- **Role-based access control** (Owner, Foreman, Worker, Viewer)
- **Session management** with automatic expiry
- **Rate limiting** to prevent abuse

### Data Protection
- **Encrypted password storage** using bcrypt
- **Secure HTTP headers** with Helmet.js
- **SQL injection prevention** with parameterized queries
- **CORS protection** with configurable origins

### Infrastructure Security
- **HTTPS enforcement** with SSL certificates
- **Database connection encryption**
- **Container security** with non-root users
- **Network isolation** with Docker networks

---

## 📊 Performance & Monitoring

### Performance Features
- **Connection pooling** for database efficiency
- **Request caching** for frequently accessed data
- **Image compression** for photo uploads
- **Lazy loading** for large datasets

### Monitoring & Logging
- **Health check endpoints** for uptime monitoring
- **Comprehensive audit logs** for all changes
- **Error tracking** with detailed stack traces
- **Performance metrics** collection

---

## 🤝 Contributing

We welcome contributions from the community! Please read our [Contributing Guidelines](./CONTRIBUTING.md) for details.

### Development Process

1. **Fork** the repository
2. **Create** a feature branch: `git checkout -b feature/amazing-feature`
3. **Commit** your changes: `git commit -m 'Add amazing feature'`
4. **Push** to the branch: `git push origin feature/amazing-feature`
5. **Open** a Pull Request

### Code Style

- **ESLint** for JavaScript/TypeScript linting
- **Prettier** for code formatting
- **Conventional Commits** for commit messages
- **TypeScript** for type safety

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 📞 Support

- **Documentation**: [Implementation Guide](./IMPLEMENTATION_SUMMARY.md)
- **Deployment**: [Deployment Guide](./DEPLOYMENT.md)
- **Issues**: [GitHub Issues](https://github.com/your-org/electrician-pro/issues)
- **Discussions**: [GitHub Discussions](https://github.com/your-org/electrician-pro/discussions)

---

<div align="center">

**Built with ❤️ for electrical contractors worldwide**

[⭐ Star this repo](https://github.com/your-org/electrician-pro) if you find it helpful!

</div>