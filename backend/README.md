# Revalora PHP + MySQL Backend Documentation

## 1. Database Configuration
* **Database Name:** `revalora_db`
* **MySQL User:** `root`
* **MySQL Password:** `Sachi2001@`
* **Host:** `127.0.0.1:3306`
* **Database Schema Script:** `backend/database/schema.sql`

## 2. Seeded Test Accounts
All test accounts have password: `password123`

| Role | Email | Password |
|---|---|---|
| **Admin** | `admin@revalora.lk` | `password123` |
| **Seller** | `seller@ecorecyclers.lk` | `password123` |
| **Buyer** | `buyer@industries.lk` | `password123` |

## 3. Running the Backend Server
Run the batch file in the project root:
```powershell
.\start-backend.bat
```
Or run directly with PHP CLI:
```powershell
php -S 127.0.0.1:8000 -t backend backend/index.php
```

## 4. API Endpoints Reference (`http://127.0.0.1:8000`)

### Authentication
* `POST /api/auth/register` - Create a new user (buyer/seller)
* `POST /api/auth/login` - Authenticate user & retrieve JWT token
* `GET  /api/auth/profile` - Get logged in user profile (Requires `Authorization: Bearer <token>`)
* `PUT  /api/auth/profile` - Update user profile

### Materials / Marketplace
* `GET    /api/materials` - List materials with filters (`category`, `district`, `search`, `seller_id`)
* `GET    /api/materials/{id}` - Get single material details
* `POST   /api/materials` - Create new listing (Seller/Admin)
* `PUT    /api/materials/{id}` - Update listing
* `DELETE /api/materials/{id}` - Delete listing

### Orders
* `GET   /api/orders` - View orders (filtered by buyer/seller role)
* `POST  /api/orders` - Create order (auto calculates 3% commission)
* `PATCH /api/orders/{id}/status` - Update order status (Pending, Confirmed, Shipped, Completed, Cancelled)

### Chat & Messages
* `GET  /api/messages/threads` - Get active chat conversations
* `POST /api/messages` - Send a message

### Reviews
* `GET  /api/reviews/{sellerId}` - Get seller reviews & ratings
* `POST /api/reviews` - Submit review

### Admin & Promotions
* `GET /api/promotions` - Get active homepage banners
* `GET /api/admin/overview` - Platform revenue, materials & order analytics
