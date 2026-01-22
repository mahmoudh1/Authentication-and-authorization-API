# Authentication & Authorization API

A secure Node.js/Express REST API featuring JWT authentication, role-based access control (RBAC), and AES-256 encryption for sensitive data.

## Features

- **JWT Authentication** - Access tokens (15 min) + Refresh tokens (7 days) with rotation
- **Role-Based Access Control** - Admin, Moderator, User, and Guest roles with granular permissions
- **Password Security** - Bcrypt hashing with 12 salt rounds
- **Data Encryption** - AES-256-GCM encryption for sensitive fields (phone numbers)
- **Rate Limiting** - Protection against brute force attacks
- **Account Lockout** - Automatic lockout after 5 failed login attempts
- **Security Headers** - Helmet.js for HSTS, CSP, X-Frame-Options
- **Input Validation** - express-validator for all inputs

## Tech Stack

- **Runtime:** Node.js with Express 5
- **Database:** SQLite (better-sqlite3)
- **Authentication:** JSON Web Tokens (jsonwebtoken)
- **Encryption:** Bcrypt + Node.js Crypto (AES-256-GCM)
- **Testing:** Jest + Supertest

## Installation

```bash
# Clone the repository
git clone <repository-url>
cd auth-api

# Install dependencies
npm install

# Create environment file
cp .env.example .env

# Start development server
npm run dev

# Or start production server
npm start
```

## Environment Variables

Create a `.env` file in the root directory:

```env
NODE_ENV=development
PORT=3000

# Database
DATABASE_PATH=./data/auth.db

# JWT Secrets (use strong random strings in production)
JWT_ACCESS_SECRET=your-access-secret-min-32-chars
JWT_REFRESH_SECRET=your-refresh-secret-min-32-chars
JWT_ACCESS_EXPIRY=15m
JWT_REFRESH_EXPIRY=7d

# Encryption Key (64 hex characters = 32 bytes)
ENCRYPTION_KEY=your-64-hex-character-encryption-key-here

# Bcrypt
BCRYPT_SALT_ROUNDS=12

# CORS
ALLOWED_ORIGINS=http://localhost:3000

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

## API Endpoints

### Base URL
```
http://localhost:3000/api/v1
```

---

## Authentication Endpoints

### Register User
Create a new user account.

```
POST /auth/register
```

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass123!",
  "firstName": "John",
  "lastName": "Doe",
  "phone": "+1234567890"
}
```

**Response (201 Created):**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": 1,
      "email": "user@example.com",
      "firstName": "John",
      "lastName": "Doe",
      "isActive": true,
      "createdAt": "2024-01-15T10:30:00.000Z"
    },
    "accessToken": "eyJhbGciOiJIUzI1NiIs...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIs..."
  },
  "meta": {
    "timestamp": "2024-01-15T10:30:00.000Z"
  }
}
```

**Validation Rules:**
- `email`: Valid email format, required
- `password`: Min 8 chars, requires uppercase, lowercase, number, and special character
- `firstName`: 2-50 characters, required
- `lastName`: 2-50 characters, required
- `phone`: Optional, valid phone format

---

### Login
Authenticate user and receive tokens.

```
POST /auth/login
```

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass123!"
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": 1,
      "email": "user@example.com",
      "firstName": "John",
      "lastName": "Doe",
      "roles": ["user"],
      "permissions": ["users:read:own", "profile:update"]
    },
    "accessToken": "eyJhbGciOiJIUzI1NiIs...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIs..."
  },
  "meta": {
    "timestamp": "2024-01-15T10:30:00.000Z"
  }
}
```

**Error Responses:**
- `401 Unauthorized` - Invalid credentials
- `423 Locked` - Account locked due to too many failed attempts
- `429 Too Many Requests` - Rate limit exceeded

---

### Refresh Token
Get a new access token using refresh token.

```
POST /auth/refresh-token
```

**Request Body:**
```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIs..."
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIs...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIs..."
  },
  "meta": {
    "timestamp": "2024-01-15T10:30:00.000Z"
  }
}
```

> **Note:** Refresh token rotation is implemented. Each use generates a new refresh token and invalidates the old one.

---

### Get Current User
Get authenticated user's profile.

```
GET /auth/me
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "phone": "+1234567890",
    "isActive": true,
    "roles": ["user"],
    "permissions": ["users:read:own", "profile:update"],
    "createdAt": "2024-01-15T10:30:00.000Z"
  },
  "meta": {
    "timestamp": "2024-01-15T10:30:00.000Z"
  }
}
```

---

### Logout
Invalidate refresh token.

```
POST /auth/logout
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request Body:**
```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIs..."
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "message": "Logged out successfully"
  },
  "meta": {
    "timestamp": "2024-01-15T10:30:00.000Z"
  }
}
```

---

### Logout All Sessions
Invalidate all refresh tokens for the user.

```
POST /auth/logout-all
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "message": "Logged out from all devices successfully"
  },
  "meta": {
    "timestamp": "2024-01-15T10:30:00.000Z"
  }
}
```

---

## User Management Endpoints

> **Required Permission:** `users:read`, `users:create`, `users:update`, `users:delete`

### List All Users
Get paginated list of users.

```
GET /users
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Query Parameters:**
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| page | integer | 1 | Page number |
| limit | integer | 10 | Items per page (max 100) |
| search | string | - | Search by email or name |

**Response (200 OK):**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "email": "admin@example.com",
      "firstName": "Admin",
      "lastName": "User",
      "isActive": true,
      "createdAt": "2024-01-15T10:30:00.000Z"
    }
  ],
  "meta": {
    "timestamp": "2024-01-15T10:30:00.000Z",
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 50,
      "totalPages": 5
    }
  }
}
```

---

### Get User by ID
Get specific user details.

```
GET /users/:id
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "phone": "+1234567890",
    "isActive": true,
    "roles": ["user"],
    "createdAt": "2024-01-15T10:30:00.000Z",
    "updatedAt": "2024-01-15T10:30:00.000Z"
  },
  "meta": {
    "timestamp": "2024-01-15T10:30:00.000Z"
  }
}
```

---

### Create User
Create a new user (admin only).

```
POST /users
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request Body:**
```json
{
  "email": "newuser@example.com",
  "password": "SecurePass123!",
  "firstName": "Jane",
  "lastName": "Smith",
  "phone": "+1987654321",
  "roles": ["user"]
}
```

**Response (201 Created):**
```json
{
  "success": true,
  "data": {
    "id": 2,
    "email": "newuser@example.com",
    "firstName": "Jane",
    "lastName": "Smith",
    "isActive": true,
    "roles": ["user"],
    "createdAt": "2024-01-15T10:30:00.000Z"
  },
  "meta": {
    "timestamp": "2024-01-15T10:30:00.000Z"
  }
}
```

---

### Update User
Update user details.

```
PUT /users/:id
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request Body:**
```json
{
  "firstName": "Johnny",
  "lastName": "Doe",
  "phone": "+1555555555",
  "isActive": true
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "email": "user@example.com",
    "firstName": "Johnny",
    "lastName": "Doe",
    "isActive": true,
    "updatedAt": "2024-01-15T11:00:00.000Z"
  },
  "meta": {
    "timestamp": "2024-01-15T11:00:00.000Z"
  }
}
```

---

### Delete User
Soft delete a user.

```
DELETE /users/:id
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "message": "User deleted successfully"
  },
  "meta": {
    "timestamp": "2024-01-15T10:30:00.000Z"
  }
}
```

---

### Assign Role to User
Assign a role to a user.

```
POST /users/:id/roles
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request Body:**
```json
{
  "roleId": 2
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "message": "Role assigned successfully",
    "user": {
      "id": 1,
      "roles": ["user", "moderator"]
    }
  },
  "meta": {
    "timestamp": "2024-01-15T10:30:00.000Z"
  }
}
```

---

### Remove Role from User
Remove a role from a user.

```
DELETE /users/:id/roles/:roleId
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "message": "Role removed successfully"
  },
  "meta": {
    "timestamp": "2024-01-15T10:30:00.000Z"
  }
}
```

---

## Role Management Endpoints

> **Required Permission:** `roles:read`, `roles:create`, `roles:update`, `roles:delete`, `roles:manage`

### List All Roles
Get all available roles.

```
GET /roles
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "admin",
      "description": "Full system access",
      "createdAt": "2024-01-15T10:30:00.000Z"
    },
    {
      "id": 2,
      "name": "moderator",
      "description": "Content moderation access",
      "createdAt": "2024-01-15T10:30:00.000Z"
    },
    {
      "id": 3,
      "name": "user",
      "description": "Standard user access",
      "createdAt": "2024-01-15T10:30:00.000Z"
    },
    {
      "id": 4,
      "name": "guest",
      "description": "Limited read-only access",
      "createdAt": "2024-01-15T10:30:00.000Z"
    }
  ],
  "meta": {
    "timestamp": "2024-01-15T10:30:00.000Z"
  }
}
```

---

### Get Role by ID
Get role details with permissions.

```
GET /roles/:id
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "admin",
    "description": "Full system access",
    "permissions": [
      {
        "id": 1,
        "name": "users:create",
        "resource": "users",
        "action": "create"
      },
      {
        "id": 2,
        "name": "users:read",
        "resource": "users",
        "action": "read"
      }
    ],
    "createdAt": "2024-01-15T10:30:00.000Z"
  },
  "meta": {
    "timestamp": "2024-01-15T10:30:00.000Z"
  }
}
```

---

### Create Role
Create a new role.

```
POST /roles
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request Body:**
```json
{
  "name": "editor",
  "description": "Content editing access"
}
```

**Response (201 Created):**
```json
{
  "success": true,
  "data": {
    "id": 5,
    "name": "editor",
    "description": "Content editing access",
    "createdAt": "2024-01-15T10:30:00.000Z"
  },
  "meta": {
    "timestamp": "2024-01-15T10:30:00.000Z"
  }
}
```

---

### Update Role
Update role details.

```
PUT /roles/:id
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request Body:**
```json
{
  "name": "content-editor",
  "description": "Full content editing access"
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "id": 5,
    "name": "content-editor",
    "description": "Full content editing access",
    "updatedAt": "2024-01-15T11:00:00.000Z"
  },
  "meta": {
    "timestamp": "2024-01-15T11:00:00.000Z"
  }
}
```

---

### Delete Role
Delete a role.

```
DELETE /roles/:id
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "message": "Role deleted successfully"
  },
  "meta": {
    "timestamp": "2024-01-15T10:30:00.000Z"
  }
}
```

---

### Assign Permission to Role
Add a permission to a role.

```
POST /roles/:id/permissions
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request Body:**
```json
{
  "permissionId": 5
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "message": "Permission assigned successfully"
  },
  "meta": {
    "timestamp": "2024-01-15T10:30:00.000Z"
  }
}
```

---

### Remove Permission from Role
Remove a permission from a role.

```
DELETE /roles/:id/permissions/:permissionId
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "message": "Permission removed successfully"
  },
  "meta": {
    "timestamp": "2024-01-15T10:30:00.000Z"
  }
}
```

---

## Default Roles and Permissions

### Roles

| Role | Description |
|------|-------------|
| admin | Full system access - all permissions |
| moderator | User management and content moderation |
| user | Standard user - own profile access |
| guest | Read-only access to public resources |

### Permissions

| Permission | Resource | Action | Description |
|------------|----------|--------|-------------|
| users:create | users | create | Create new users |
| users:read | users | read | View user details |
| users:update | users | update | Modify user data |
| users:delete | users | delete | Remove users |
| users:read:own | users | read:own | View own profile |
| profile:update | profile | update | Update own profile |
| roles:read | roles | read | View roles |
| roles:create | roles | create | Create roles |
| roles:update | roles | update | Modify roles |
| roles:delete | roles | delete | Remove roles |
| roles:manage | roles | manage | Assign/remove permissions |

---

## Error Responses

All errors follow a consistent format:

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error message"
  },
  "meta": {
    "timestamp": "2024-01-15T10:30:00.000Z"
  }
}
```

### Common Error Codes

| Code | HTTP Status | Description |
|------|-------------|-------------|
| VALIDATION_ERROR | 400 | Invalid input data |
| UNAUTHORIZED | 401 | Missing or invalid token |
| FORBIDDEN | 403 | Insufficient permissions |
| NOT_FOUND | 404 | Resource not found |
| CONFLICT | 409 | Resource already exists |
| ACCOUNT_LOCKED | 423 | Account temporarily locked |
| RATE_LIMITED | 429 | Too many requests |
| INTERNAL_ERROR | 500 | Server error |

---

## Rate Limiting

| Endpoint | Limit | Window |
|----------|-------|--------|
| POST /auth/login | 10 requests | 15 minutes |
| POST /auth/register | 5 requests | 1 hour |
| POST /auth/refresh-token | 20 requests | 1 hour |
| All other endpoints | 100 requests | 15 minutes |

---

## Security Features

### Password Requirements
- Minimum 8 characters
- At least one uppercase letter
- At least one lowercase letter
- At least one number
- At least one special character

### Token Security
- Access tokens expire in 15 minutes
- Refresh tokens expire in 7 days
- Refresh token rotation on each use
- Token family tracking for suspicious reuse detection

### Account Protection
- Account lockout after 5 failed login attempts
- Lockout duration: 15 minutes
- All sessions can be invalidated via logout-all

---

## Running Tests

```bash
# Run all tests with coverage
npm test

# Run only unit tests
npm run test:unit

# Run only integration tests
npm run test:integration

# Run tests in watch mode
npm run test:watch
```

---

## Project Structure

```
auth-api/
├── src/
│   ├── config/
│   │   └── index.js              # Environment configuration
│   ├── controllers/
│   │   ├── authController.js     # Authentication handlers
│   │   ├── userController.js     # User CRUD handlers
│   │   └── roleController.js     # Role management handlers
│   ├── middleware/
│   │   ├── authMiddleware.js     # JWT verification
│   │   ├── rbacMiddleware.js     # Permission checking
│   │   ├── rateLimiter.js        # Rate limiting
│   │   ├── validator.js          # Input validation
│   │   └── errorHandler.js       # Global error handling
│   ├── models/
│   │   ├── User.js               # User data model
│   │   ├── Role.js               # Role data model
│   │   ├── Permission.js         # Permission data model
│   │   └── RefreshToken.js       # Refresh token model
│   ├── routes/
│   │   ├── authRoutes.js         # Auth endpoints
│   │   ├── userRoutes.js         # User endpoints
│   │   ├── roleRoutes.js         # Role endpoints
│   │   └── index.js              # Route aggregator
│   ├── services/
│   │   ├── authService.js        # Auth business logic
│   │   ├── userService.js        # User business logic
│   │   ├── roleService.js        # Role business logic
│   │   └── tokenService.js       # JWT handling
│   ├── utils/
│   │   ├── encryption.js         # AES-256 encryption
│   │   ├── passwordUtils.js      # Bcrypt utilities
│   │   ├── responseHelper.js     # Response formatting
│   │   └── logger.js             # Winston logger
│   ├── database/
│   │   └── db.js                 # SQLite connection
│   └── app.js                    # Express configuration
├── tests/
│   ├── unit/                     # Unit tests
│   ├── integration/              # Integration tests
│   └── setup.js                  # Test configuration
├── .env                          # Environment variables
├── .env.example                  # Example environment file
├── package.json
├── server.js                     # Entry point
└── README.md
```

---

## License

ISC
