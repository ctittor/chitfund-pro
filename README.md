# Chit Fund Management System

A comprehensive, production-ready chit fund management system built with Node.js, React, React Native, and PostgreSQL.

## Features

### 🔐 Multi-Role Authentication
- **Super Admin**: Complete system oversight and management
- **Admin**: Branch/region management, customer operations, auction control
- **Customer**: Personal dashboard, auction participation, EMI management

### 🏦 Core Functionality
- **Chit Management**: Create and manage chit schemes with flexible parameters
- **Real-time Auctions**: Live bidding with Socket.IO integration
- **EMI Tracking**: Automated EMI generation and payment tracking
- **Customer Management**: Comprehensive customer profiles and history
- **Analytics & Reporting**: Detailed insights and exportable reports

### 📱 Multi-Platform Support
- **Web Application**: Responsive customer portal
- **Admin Dashboard**: Comprehensive management interface
- **Mobile App**: React Native app with push notifications
- **Real-time Updates**: Live auction bidding and notifications

## Tech Stack

### Backend
- **Node.js** with Express.js
- **PostgreSQL** with Prisma ORM
- **Redis** for caching and sessions
- **Socket.IO** for real-time features
- **JWT** authentication with refresh tokens
- **Docker** containerization

### Frontend
- **React 18** with Vite
- **TailwindCSS** for styling
- **React Router** for navigation
- **Axios** for API calls
- **Socket.IO Client** for real-time updates

### Admin Dashboard
- **React 18** with Vite
- **Material-UI (MUI)** components
- **React Hook Form** for form management
- **Charts.js** for analytics visualization

### Mobile App
- **React Native** with Expo
- **Expo Notifications** for push notifications
- **React Navigation** for app navigation
- **AsyncStorage** for local data

## Quick Start

### Prerequisites
- Node.js 18+
- Docker and Docker Compose
- Git

### Development Setup

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd chit-fund-system
   ```

2. **Start with Docker Compose**
   ```bash
   docker-compose up --build
   ```

3. **Access the applications**
   - Customer Portal: http://localhost:5173
   - Admin Dashboard: http://localhost:5174
   - Backend API: http://localhost:3000
   - API Documentation: http://localhost:3000/api-docs

### Manual Setup

1. **Backend Setup**
   ```bash
   cd backend
   cp .env.example .env
   npm install
   npx prisma migrate dev
   npx prisma db seed
   npm run dev
   ```

2. **Frontend Setup**
   ```bash
   cd frontend
   cp .env.example .env.local
   npm install
   npm run dev
   ```

3. **Admin Dashboard Setup**
   ```bash
   cd admin-dashboard
   cp .env.example .env.local
   npm install
   npm run dev
   ```

4. **Mobile App Setup**
   ```bash
   cd mobile
   npm install
   npx expo start
   ```

## Default Users

After seeding the database:

- **Super Admin**: superadmin@chitfund.com / admin123
- **Admin**: admin@chitfund.com / admin123
- **Customer**: customer@example.com / admin123

## API Documentation

The API follows RESTful conventions with comprehensive error handling and validation.

### Authentication Endpoints
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/refresh-token` - Refresh access token
- `POST /api/auth/logout` - User logout

### Main Resources
- `/api/customers` - Customer management
- `/api/chits` - Chit fund schemes
- `/api/auctions` - Auction management
- `/api/bids` - Bidding operations
- `/api/emis` - EMI management
- `/api/notifications` - Notification system

## Real-time Features

### Socket.IO Events
- `join-auction` - Join an auction room
- `place-bid` - Place a bid in real-time
- `new-bid` - Receive bid updates
- `auction-started` - Auction start notification
- `auction-ended` - Auction completion notification

## Deployment

### Production with Docker
```bash
docker-compose -f docker-compose.prod.yml up -d
```

### Kubernetes
```bash
helm install chitfund ./k8s/charts/chit-fund-system
```

## Security Features

- JWT-based authentication with refresh tokens
- Role-based access control (RBAC)
- Input validation with Zod schemas
- Rate limiting and CORS protection
- Audit logging for sensitive operations
- Encrypted password storage with bcrypt

## Monitoring & Logging

- Winston logging with rotation
- Audit trail for all critical operations
- Health check endpoints
- Prometheus metrics (production)

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Submit a pull request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For support and questions, please contact the development team or create an issue in the repository.