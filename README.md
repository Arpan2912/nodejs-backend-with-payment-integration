# Viper Backend - Node.js Server

A reusable, product-agnostic backend service built with Node.js and Express.js, providing authentication, subscription management, and payment integration.

## 🚀 Features

- **User Authentication**
  - Email/Password registration and login
  - Google OAuth integration
  - OTP verification (mandatory)
  - Single active session management
  - JWT-based authentication

- **User Profile Management**
  - View and update user profile
  - Account status tracking

- **Subscription Management**
  - Multiple subscription plans
  - Subscription lifecycle handling
  - Automatic role updates based on subscription status

- **Payment Integration**
  - Razorpay integration
  - Payment order creation and verification
  - Webhook handling for payment events

- **Role-Based Access Control (RBAC)**
  - Role management (FREE, SUBSCRIBED, ADMIN)
  - Permission-based authorization
  - Dynamic permission resolution

## 📋 Prerequisites

- Node.js (v16 or higher)
- PostgreSQL (v12 or higher)
- npm or yarn

## 🛠️ Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd "Viper Backend"
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```
   Edit `.env` and update with your configuration values.

4. **Setup PostgreSQL database**
   ```bash
   # Create database
   psql -U postgres
   CREATE DATABASE viper_dev;
   \q
   ```

5. **Run database migrations**
   ```bash
   npm run migrate
   ```

## 🚀 Running the Server

### Development Mode
```bash
npm run dev
```

### Production Mode
```bash
npm start
```

The server will start on `http://localhost:3000` (or the PORT specified in .env)

## 📁 Project Structure

```
src/
├── config/
│   ├── database.js          # Sequelize configuration
│   └── env.js               # Environment variables
├── models/                  # Sequelize models
│   ├── User.js
│   ├── UserSession.js
│   ├── OTP.js
│   ├── SubscriptionPlan.js
│   ├── Subscription.js
│   ├── Payment.js
│   ├── Role.js
│   └── Permission.js
├── modules/
│   ├── auth/                # Authentication module
│   ├── users/               # User management module
│   ├── subscriptions/       # Subscription module
│   ├── payments/            # Payment module
│   └── permissions/         # Permission management
├── middleware/
│   ├── auth.js              # Authentication middleware
│   ├── permissions.js       # Permission middleware
│   ├── validator.js         # Request validation
│   ├── rateLimiter.js       # Rate limiting
│   └── errorHandler.js      # Error handling
├── routes/
│   └── index.js             # API routes
├── utils/
│   └── logger.js            # Winston logger
├── app.js                   # Express app setup
└── server.js                # Server entry point
```

## 🔌 API Endpoints

### Authentication
- `POST /api/v1/auth/register` - Register new user
- `POST /api/v1/auth/login` - Login user
- `POST /api/v1/auth/verify-otp` - Verify OTP
- `POST /api/v1/auth/send-otp` - Send OTP
- `POST /api/v1/auth/google` - Google OAuth
- `POST /api/v1/auth/logout` - Logout user

### User Profile
- `GET /api/v1/users/me` - Get current user profile
- `PUT /api/v1/users/me` - Update user profile

### Subscriptions
- `GET /api/v1/subscriptions/plans` - Get all subscription plans
- `POST /api/v1/subscriptions/subscribe` - Create subscription
- `GET /api/v1/subscriptions/status` - Get subscription status
- `POST /api/v1/subscriptions/:id/cancel` - Cancel subscription

### Payments
- `POST /api/v1/payments/create-order` - Create payment order
- `POST /api/v1/payments/verify` - Verify payment
- `POST /api/v1/payments/webhook` - Payment webhook (Razorpay)

## 🔐 Authentication

All protected endpoints require a Bearer token in the Authorization header:

```
Authorization: Bearer <your-jwt-token>
```

## 🔒 Security Features

- Password hashing with bcrypt
- JWT-based authentication
- Single active session enforcement
- Rate limiting on all endpoints
- Helmet.js for security headers
- Request validation with Joi
- CORS configuration
- Webhook signature verification

## 📊 Database Migrations

```bash
# Run migrations
npm run migrate

# Undo last migration
npm run migrate:undo

# Seed database
npm run seed
```

## 🧪 Testing

```bash
npm test
```

## 📝 Environment Variables

See `.env.example` for all required environment variables.

Key variables:
- `PORT` - Server port (default: 3000)
- `NODE_ENV` - Environment (development/production)
- `JWT_SECRET` - Secret key for JWT
- `DB_*` - PostgreSQL connection details
- `RAZORPAY_*` - Razorpay payment gateway credentials
- `GOOGLE_CLIENT_*` - Google OAuth credentials

## 🏗️ Development

### Code Structure
- Each module follows MVC pattern
- Services contain business logic
- Controllers handle HTTP requests/responses
- Routes define API endpoints
- Validators ensure data integrity

### Adding New Features
1. Create model in `src/models/`
2. Create service in `src/modules/<feature>/`
3. Create controller in `src/modules/<feature>/`
4. Create routes in `src/modules/<feature>/`
5. Add validators as needed
6. Register routes in `src/routes/index.js`

## 📦 Dependencies

### Core
- express - Web framework
- sequelize - ORM for PostgreSQL
- pg - PostgreSQL client

### Authentication & Security
- jsonwebtoken - JWT implementation
- bcryptjs - Password hashing
- helmet - Security headers
- cors - CORS middleware

### Validation & Utilities
- joi - Request validation
- winston - Logging
- dotenv - Environment variables

### Payment
- razorpay - Payment gateway SDK

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## 📄 License

ISC

## 👥 Authors

Product & Engineering Team

## 📞 Support

For support, please contact the development team.

---

**Version:** 1.0.0  
**Phase:** 1  
**Status:** Production Ready
