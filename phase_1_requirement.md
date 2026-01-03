# Backend Node.js Server Specification – Phase 1

## 1. Overview

This document defines the **technical specification** for the Phase 1 backend Node.js server. The backend will provide **reusable, product-agnostic services** for:

* User Authentication & Registration
* OTP Verification
* Single Active Session Management
* User Profile Management
* Subscription & Permission Management
* Payment Gateway Integration

This backend will act as a **platform service** that can be reused by multiple applications.

---

## 2. Technology Stack

### Runtime & Framework

* Node.js (LTS)
* **Express.js (mandatory)**

### Database

* PostgreSQL
* **ORM: Sequelize**

### Authentication & Security

* JWT (Access Token)
* Session validation via DB (`user_sessions`)
* Password hashing: bcrypt / argon2

### External Integrations

* Google OAuth 2.0
* Payment Gateway: Razorpay or Stripe
* OTP Provider: SMS / Email (pluggable)

---

## 3. High-Level Architecture

```
Client
  ↓
API Gateway / Load Balancer
  ↓
Node.js Backend
  ├── Auth Service
  ├── User Service
  ├── Subscription Service
  ├── Permission Middleware
  └── Payment Service
  ↓
PostgreSQL
```

---

## 4. Service Responsibilities

### 4.1 Auth Service

**Responsibilities**

* User registration via Google OAuth login
* Mobile number capture & verification
* OTP generation & verification (one-time mobile verification)
* Session creation & invalidation

**Login & Verification Rules**

* Users authenticate using **Google Login only**
* After successful Google authentication:

  * User must provide a **mobile number**
  * A **one-time OTP** is sent to the mobile number
* Mobile OTP verification is **mandatory** before accessing any dashboard or APIs
* Once mobile number is verified:

  * User is marked as `is_mobile_verified = true`
  * OTP verification is **not required again** unless mobile number is changed

**Session Rules**

* Only one active session per user is allowed
* On successful login:

  * All previous sessions are revoked
  * A new session is created

---

### 4.2 User Profile Service

**Responsibilities**

* Fetch authenticated user profile
* Update user profile details

---

### 4.3 Subscription Service

**Responsibilities**

* Fetch subscription plans
* Create and manage subscriptions
* Subscription lifecycle handling
* Trigger role updates based on status

---

### 4.4 Permission & Authorization Layer

**Model**: Role-Based Access Control (RBAC)

**Responsibilities**

* Resolve user role from DB
* Map role to permissions
* Enforce permission checks per API

**Implementation**

* Express middleware: `requirePermission(permission_name)`

---

### 4.5 Payment Service

**Responsibilities**

* Create payment orders
* Verify payment signatures
* Process payment webhooks
* Activate subscription post-payment

---

## 5. API Standards

### General Rules

* RESTful APIs
* JSON request/response
* Versioned endpoints (`/api/v1`)
* Idempotent payment & webhook APIs

### Error Response Format

```json
{
  "success": false,
  "error_code": "UNAUTHORIZED",
  "message": "Invalid or expired session"
}
```

---

## 6. Authentication Flow

1. User logs in / registers
2. OTP sent
3. OTP verified
4. Existing sessions invalidated
5. New session created
6. JWT issued

---

## 7. Session Management (Single Login)

* Session stored in `user_sessions`
* Only one active session allowed
* New login revokes all old sessions
* Every request validates:

  * JWT
  * Active session in DB

---

## 8. Subscription & Permission Flow

1. User subscribes
2. Payment successful
3. Webhook received
4. Subscription marked active
5. Role updated to `SUBSCRIBED`
6. Permissions resolved dynamically

---

## 9. Folder Structure (Recommended)

```
src/
 ├── config/
 │    ├── database.js   # Sequelize config
 │    └── env.js
 ├── models/            # Sequelize models
 ├── migrations/        # Sequelize migrations
 ├── seeders/
 ├── modules/
 │    ├── auth/
 │    ├── users/
 │    ├── subscriptions/
 │    ├── payments/
 │    └── permissions/
 ├── middleware/
 ├── routes/
 ├── utils/
 ├── app.js
 └── server.js
```

---

src/
├── config/
├── modules/
│    ├── auth/
│    ├── users/
│    ├── subscriptions/
│    ├── payments/
│    └── permissions/
├── middleware/
├── routes/
├── utils/
├── app.js
└── server.js

```

---

## 10. Security Requirements

- Hash passwords securely
- OTP rate limiting
- Secure cookie or Authorization header
- Validate payment webhooks
- Input validation (Joi / Zod)

---

## 11. Logging & Monitoring

- Structured logs (Winston / Pino)
- Request ID propagation
- Payment & auth audit logs

---

## 12. Environment Variables

- DATABASE_URL
- JWT_SECRET
- GOOGLE_CLIENT_ID
- PAYMENT_GATEWAY_KEYS
- OTP_PROVIDER_KEYS

---

## 13. Deployment Guidelines

- Stateless services
- Horizontal scaling supported
- Database migrations versioned

---

## 14. Phase 1 Deliverables

- Node.js backend service
- Database migrations
- OpenAPI / Swagger documentation
- Unit & integration tests

---

## 15. Non-Goals (Phase 1)

- Frontend
- Stock market business logic
- Admin UI

---

**Document Status:** Final
**Phase:** 1
**Owner:** Product & Engineering
**Version:** 1.0

```
