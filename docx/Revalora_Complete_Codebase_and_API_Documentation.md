# 🌿 REVALORA.LK — COMPLETE CODEBASE, ARCHITECTURAL SPECIFICATION & API REFERENCE MANUAL

**Document Title:** Revalora Circular Economy Platform — Master Technical Documentation  
**Version:** 2.4.0 (Production Release)  
**System Target:** Sri Lankan Industrial Waste & Recyclable Materials Exchange  
**Tech Stack:** React 19 • Vite 8.3 • PHP 8.x REST API • MySQL 8.0 PDO • PayHere Gateway • Google Pay  
**Document Classification:** Confidential / Academic & Technical Review  
**Date of Compilation:** November 2026  

---

## 📑 TABLE OF CONTENTS
1. [Executive Summary & Problem Statement](#1-executive-summary--problem-statement)
2. [Complete Technology Stack Matrix](#2-complete-technology-stack-matrix)
3. [System Architecture & Design Patterns](#3-system-architecture--design-patterns)
4. [Master RESTful API Specification (Every Endpoint)](#4-master-restful-api-specification)
   - 4.1 Authentication & User Profile APIs
   - 4.2 Material Catalog & Inventory APIs
   - 4.3 Order & Escrow Management APIs
   - 4.4 Payment Gateway APIs (PayHere & Google Pay)
   - 4.5 Messaging & Real-Time Chat APIs
   - 4.6 Ratings & Supplier Reviews APIs
   - 4.7 Administrative Management & Governance APIs
   - 4.8 Seller Payout & Withdrawal APIs
5. [Frontend Component Hierarchy & State Strategy](#5-frontend-component-hierarchy--state-strategy)
6. [Database Schema, Table Dictionary & DDL](#6-database-schema-table-dictionary--ddl)
7. [Security, Cryptography & Anti-Fraud Architecture](#7-security-cryptography--anti-fraud-architecture)
8. [Escrow Protocol & Financial Transaction Lifecycle](#8-escrow-protocol--financial-transaction-lifecycle)
9. [Installation, Environment Setup & Deployment Manual](#9-installation-environment-setup--deployment-manual)

---

## 1. EXECUTIVE SUMMARY & PROBLEM STATEMENT

### 1.1 The Domain Context
Industrial recycling and scrap management in Sri Lanka has historically been an informal, unorganized, and opaque trade. Certified recycling factories (e.g. PET bottle recyclers, corrugated carton paper mills, scrap iron smelting plants) struggle to maintain predictable supply chains because raw material aggregation is dominated by informal middlemen.

**Primary Challenges Identified:**
- **Asymmetric Pricing:** Informal aggregators demand high price margins (30% to 50%) without quality guarantees.
- **Counterparty Default Risk:** Buyers frequently face non-delivery after advance payments, or receive contaminated materials containing unrecyclable debris.
- **Logistics Disconnect:** High cross-provincial freight costs without algorithmic estimation based on weight and distance.
- **Absence of Compliance Audit Trails:** Modern manufacturing corporations require digital ESG (Environmental, Social, and Governance) proof of circular waste disposal.

### 1.2 The Revalora Solution
**Revalora.lk** is a centralized, digital B2B and B2C marketplace engineered specifically for the Sri Lankan circular economy. The platform enables factories, recyclers, and authorized collection centers to transact verified materials with absolute transparency, backed by a **3% Escrow Guarantee** and automated integration with national payment rails.

---

## 2. COMPLETE TECHNOLOGY STACK MATRIX

| Layer | Technology / Library | Version | Technical Justification & Role in Project |
| :--- | :--- | :--- | :--- |
| **Frontend Framework** | React.js | 19.x | Component-driven declarative user interface. Powers real-time search, interactive modals, and dynamic calculations without full-page reloads. |
| **Frontend Bundler** | Vite | 8.3.5 | Ultra-fast native ES Module Hot Module Replacement (HMR) and optimized Rollup/ESBuild minification for production bundles. |
| **Styling Architecture** | Custom Vanilla CSS | CSS3 | 100% bespoke styling system utilizing modern CSS variables (design tokens). Eliminates third-party CSS bloat (Bootstrap/Tailwind) for maximum rendering speed and zero runtime overhead. |
| **Backend Language** | PHP | 8.x | High-throughput, stateless server-side execution engine running on native web servers (Apache/Nginx/Built-in). |
| **Backend Architecture** | RESTful MVC | Custom | Clean separation of concerns: Single Front Controller (index.php), dedicated Controllers, reusable Models, and Security Middleware. |
| **Database Engine** | MySQL / MariaDB | 8.0+ | ACID-compliant relational data store using the InnoDB engine with UTF-8 MB4 character set encoding. |
| **Database Driver** | PDO (PHP Data Objects) | Native | Secure database abstraction layer enforcing prepared statements with parameter binding to prevent SQL injection vulnerabilities. |
| **Token Authentication** | Firebase PHP-JWT | 6.x | Cryptographically signed JSON Web Tokens (JWT) adhering to RFC 7519 using HMAC-SHA256 (HS256). |
| **Password Hashing** | Bcrypt (PASSWORD_BCRYPT) | Native | Salted cryptographic key derivation function protecting stored user credentials with work factor 10. |
| **Local Payment Rail** | PayHere Official JS SDK | 2026 API | Central Bank of Sri Lanka (CBSL) approved gateway supporting Visa, MasterCard, Amex, FriMi, eZ Cash, Genie, and Internet Banking. |
| **Global Mobile Rail** | Google Pay API | pay.js | Fast, tokenized 1-click mobile checkout for Android and Chrome desktop users. |

---

## 3. SYSTEM ARCHITECTURE & DESIGN PATTERNS

### 3.1 Decoupled Client-Server Architecture
The system operates on a decoupled REST architecture. The client (React SPA) communicates with the backend solely via HTTPS requests transmitting JSON payloads. The backend is completely stateless, relying on Bearer JWTs for identity and access validation.

### 3.2 Software Design Patterns Employed
1. **Front Controller Pattern (backend/index.php):** All incoming HTTP requests are funneled through a single entry point that manages CORS headers, global exception handling, route parsing, and controller dispatching.
2. **Singleton Connection Pattern (Database.php):** Ensures only a single PDO connection instance is instantiated per request lifecycle, conserving server database connection pools.
3. **Middleware Pipeline Pattern (AuthMiddleware.php):** Intercepts private route requests before they reach target controllers, decoding JWT headers and enforcing role permissions (Admin, Seller, Buyer).
4. **Active Record / Model Repository Pattern (models/):** Encapsulates SQL schema queries and business data logic into discrete domain classes (User, Order, Material, Message, Review).
5. **Reactive State & Observer Pattern (Frontend):** Uses custom window event listeners (storage, revalora_materials_updated) enabling instantaneous multi-tab synchronization across the application.

---

## 4. MASTER RESTFUL API SPECIFICATION

The backend exposes a comprehensive suite of REST endpoints accessible under the `/api` base path. All sensitive requests require an `Authorization: Bearer <JWT>` header.

### 4.1 Authentication & User Profile APIs

#### `POST /api/auth/register`
- **Description:** Registers a new buyer or seller account.
- **Access Level:** Public
- **Request Headers:** `Content-Type: application/json`
- **Request Parameters:** `name`, `email`, `password`, `role` (buyer/seller), `district`, `phone`, `business_name`.
- **Success Response (201 Created):** Returns user object and newly issued JWT token.
- **Error Response (400 Bad Request):** Returns error message if email exists or validation fails.

#### `POST /api/auth/login`
- **Description:** Authenticates user credentials and issues a signed JWT token. Also checks `deleted_users` blacklist table.
- **Access Level:** Public
- **Request Parameters:** `email`, `password`.
- **Success Response (200 OK):** Returns JWT token and user profile object.
- **Error Response (403 Forbidden - Deleted Account):** "Your account has been deleted by an administrator. Please contact Revalora support."

#### `GET /api/auth/profile`
- **Description:** Fetches complete authenticated profile details for the active user.
- **Access Level:** Authenticated (Bearer Token)
- **Response (200 OK):** Full user details, rating, review count, verification status.

#### `PUT /api/auth/profile`
- **Description:** Updates phone, district, business name, or avatar.
- **Access Level:** Authenticated

---

### 4.2 Material Catalog & Inventory APIs

#### `GET /api/materials`
- **Description:** Retrieves active material listings with optional query filtering.
- **Access Level:** Public
- **Query Parameters:** `category`, `district`, `search`, `sort` (newest, price_asc, price_desc).
- **Response (200 OK):** Array of approved material listings with seller metadata.

#### `POST /api/materials`
- **Description:** Creates a new recyclable material listing (requires seller or admin role).
- **Access Level:** Seller / Admin
- **Request Parameters:** `name`, `category`, `stock`, `unit`, `price`, `min_order`, `location`, `description`.

#### `GET /api/materials/{id}`
- **Description:** Retrieves full technical details for a single material listing.
- **Access Level:** Public

#### `PUT /api/materials/{id}`
- **Description:** Updates stock, pricing, or description for an owned material listing.
- **Access Level:** Seller (Owner) / Admin

#### `DELETE /api/materials/{id}`
- **Description:** Deletes a material listing.
- **Access Level:** Seller (Owner) / Admin

---

### 4.3 Order & Escrow Management APIs

#### `GET /api/orders`
- **Description:** Fetches order history. For buyers, lists placed orders; for sellers, lists incoming orders; for admins, lists all platform transactions.
- **Access Level:** Authenticated

#### `POST /api/orders`
- **Description:** Submits a confirmed order and locks payment in escrow.
- **Access Level:** Authenticated (Buyer)
- **Request Parameters:** `material_id`, `qty`, `delivery_method`, `delivery_address`, `district`, `payment_method`, `payment_ref`.
- **Success Response (201 Created):** Returns generated `order_id` (e.g. REV-4921), escrow hold confirmation, 3% fee, and 97% seller allocation.

#### `PATCH /api/orders/{id}/status`
- **Description:** Advances order lifecycle state (Pending -> Processing -> Shipped -> Delivered).
- **Access Level:** Buyer (to confirm receipt) / Seller (to mark shipped) / Admin

---

### 4.4 Payment Gateway APIs (PayHere & Google Pay)

#### `GET /api/payment/config`
- **Description:** Returns active gateway configuration and mode (sandbox vs live).
- **Access Level:** Public

#### `POST /api/payment/payhere-hash`
- **Description:** Computes the official PayHere MD5 verification hash strictly server-side.
- **Formula:** `UPPER(MD5(merchant_id + order_id + amount + currency + UPPER(MD5(merchant_secret))))`
- **Request Parameters:** `order_id`, `amount`, `currency` (LKR).
- **Response (200 OK):** Returns computed `hash`, `merchant_id`, and `mode`.

#### `POST /api/payment/notify`
- **Description:** PayHere Asynchronous IPN Webhook callback listener. Verifies MD5 signature against received transaction parameters and updates order status.
- **Access Level:** PayHere Server Call

#### `POST /api/payment/gpay-process`
- **Description:** Records Google Pay tokenized transaction and creates order record.
- **Access Level:** Authenticated

---

### 4.5 Messaging & Real-Time Chat APIs

#### `GET /api/messages/threads`
- **Description:** Retrieves all message threads and active conversations for the authenticated user.
- **Access Level:** Authenticated

#### `POST /api/messages`
- **Description:** Sends a direct chat message to a seller or platform admin.
- **Request Parameters:** `recipient_id`, `material_id`, `content`.

---

### 4.6 Ratings & Supplier Reviews APIs

#### `GET /api/reviews/{seller_id}`
- **Description:** Retrieves all published reviews, ratings, and metrics for a specific seller.
- **Access Level:** Public

#### `POST /api/reviews`
- **Description:** Submits a review and star rating (1 to 5) after an order is marked as Delivered.
- **Access Level:** Buyer

---

### 4.7 Administrative Management & Governance APIs

#### `GET /api/admin/overview`
- **Description:** Aggregates real-time platform metrics: Gross Merchandise Value (GMV), 3% platform commission revenue, total registered buyers, sellers, and pending material listings.
- **Access Level:** Admin Only

#### `GET /api/admin/users`
- **Description:** Lists all registered users with registration dates, account status, and transaction totals.
- **Access Level:** Admin Only

#### `DELETE /api/admin/users/{id}`
- **Description:** Permanently deletes an abusive or fraudulent user. Automatically moves their email to the `deleted_users` blacklist table, revoking future access.
- **Access Level:** Admin Only

---

### 4.8 Seller Payout & Withdrawal APIs

#### `GET /api/payouts`
- **Description:** Lists bank withdrawal requests and historical payout disbursements.
- **Access Level:** Seller (Own records) / Admin (All records)

#### `POST /api/payouts`
- **Description:** Seller submits a payout request against available escrow-cleared balance.
- **Request Parameters:** `amount`, `bank_name`, `branch`, `account_number`, `account_name`.

#### `PATCH /api/payouts/{id}/status`
- **Description:** Admin marks a bank transfer as Approved, Completed, or Rejected with transaction reference.
- **Access Level:** Admin Only

---

## 5. FRONTEND COMPONENT HIERARCHY & STATE STRATEGY

### 5.1 Component Structure Tree
- `App.jsx` (Root Routing & Role Context)
  - `Navbar.jsx` (Dynamic Navigation, Search Bar & Role Badge)
  - `AnimatedBackground.jsx` (CSS Canvas Dynamic Background)
  - Page Router Views:
    - `MarketplacePage.jsx` (Catalog, Filters, PayHere/GPay Checkout Modal, Receipts)
    - `CategoriesPage.jsx` (Industrial Waste Taxonomy Grid)
    - `BuyerProfile.jsx` (Order History, Escrow Tracking, Watchlist)
    - `SellerPages.jsx` (Inventory Dashboard, Listing Editor, Payout Requests)
    - `AdminPanel.jsx` (Platform Stats, User Blacklist, Approvals, Payout Auditing)
    - `SupportCenterView.jsx` (FAQ, Live Admin Support Chat, 24/7 AI Bot)
    - `AuthPage.jsx` (Login, Registration, Password Reset Modal)
  - `ChatModal.jsx` (Direct Messaging Dialog)
  - `Footer.jsx` (Platform Credentials, Disclaimers, Contact Info)

### 5.2 State Management & Multi-Tab Synchronization
The application adopts an optimized hybrid state strategy:
- **Component Reactive State:** Managed via React `useState` and `useMemo` for UI-bound values (search queries, active filters, calculated delivery fees, modal visibilities).
- **Persistent Data Store (marketplaceData.js):** Houses synchronized cached models in `localStorage` (`revalora_materials`, `revalora_orders`, `revalora_current_user`, `revalora_watchlist`).
- **Global Event Dispatcher:** Updates trigger `window.dispatchEvent(new Event("revalora_materials_updated"))` and listen to browser `storage` events, ensuring that if an admin approves a listing in one browser tab, other open tabs immediately refresh their catalog views without requiring page reloads.

---

## 6. DATABASE SCHEMA, TABLE DICTIONARY & DDL

### 6.1 Database Tables Overview
1. `users`: System users with roles (`admin`, `seller`, `buyer`), verification state, ratings.
2. `deleted_users`: Blacklist registry of deleted user emails to prevent re-registration and block logins.
3. `materials`: Recyclable waste inventory items with MOQ, location, and approval state.
4. `orders`: Transactions with payment references, escrow status, and delivery tracking.
5. `messages`: User-to-user and user-to-admin support messages.
6. `withdrawals`: Payout requests and bank transfer auditing records.
7. `reviews`: Supplier feedback and 5-star ratings.

---

## 7. SECURITY, CRYPTOGRAPHY & ANTI-FRAUD ARCHITECTURE

### 7.1 PayHere Server-Side Security Hash Protection
To eliminate price tampering on client devices (e.g. modifying an order total in browser DevTools from Rs. 100,000 to Rs. 1), Revalora mandates server-side cryptographic hashing:
`Hash = MD5(MerchantID + OrderID + Amount + Currency + MD5(Secret))`
- **Step 1:** Client submits `order_id` and calculated total to `POST /api/payment/payhere-hash`.
- **Step 2:** Server validates parameters against live database prices, calculates the MD5 hash using the private `PAYHERE_MERCHANT_SECRET`, and returns the hash.
- **Step 3:** The PayHere payment modal opens with this hash. PayHere recalculates the hash on their servers. If any field has been tampered with, PayHere terminates checkout with a cryptographic signature mismatch error.
- **Step 4:** PayHere's server calls `POST /api/payment/notify` with payment status and verification signature, ensuring orders are only finalized after bank-confirmed settlement.

### 7.2 Stateless JWT Access Control & Role Guards
- Tokens are signed with `HS256` using a 64-character private secret key.
- `AuthMiddleware.php` decodes every protected request, verifying token signature and the expiration (`exp`) claim.
- Endpoints enforcing `role === "admin"` immediately reject non-administrative users with `403 Forbidden`.

### 7.3 Protection Against SQL Injection & XSS
- **SQL Injection:** 100% of database queries use PDO prepared statements with strict parameter binding (`:param`). No string concatenation occurs within SQL queries.
- **Cross-Site Scripting (XSS):** React automatically sanitizes and escapes dynamic content rendered in JSX. Special characters are encoded into HTML entities, preventing unauthorized script execution.

---

## 8. ESCROW PROTOCOL & FINANCIAL TRANSACTION LIFECYCLE

The Revalora Escrow Protocol guarantees fraud-free transactions:
1. **Order Initiation:** Buyer places an order and pays online via PayHere or Google Pay.
2. **Escrow Hold:** Funds are credited to Revalora Escrow (`paymentStatus = "Paid Online"`, `status = "Pending"`).
3. **Dispatch:** Seller receives notification and ships materials with tracking details (`status = "Shipped"`).
4. **Inspection:** Buyer receives and weighs the shipment at their facility.
5. **Release:** Buyer confirms delivery (`status = "Delivered"`).
6. **Split:** System automatically calculates:
   - **3% Revalora Platform Commission:** Retained for escrow maintenance.
   - **97% Net Payout:** Credited to seller's withdrawable wallet.
7. **Disbursement:** Seller requests payout to any commercial bank in Sri Lanka.

---

## 9. INSTALLATION, ENVIRONMENT SETUP & DEPLOYMENT MANUAL

### 9.1 System Prerequisites
- **Web Server:** Apache 2.4+ / Nginx / PHP 8.x Built-in CLI Server
- **PHP Version:** PHP 8.0 or higher with PDO, PDO_MYSQL, OpenSSL, and cURL extensions enabled.
- **Node.js Environment:** Node.js v20.x or v24.x with npm.
- **Database Server:** MySQL 8.0 or MariaDB 10.4+.

### 9.2 Backend Configuration (backend/.env)
Create or edit `backend/.env` with your database and payment gateway credentials:
```env
DB_HOST=127.0.0.1
DB_NAME=revalora_db
DB_USER=root
DB_PASS=YourDatabasePassword
JWT_SECRET=super_secret_revalora_jwt_key_2026_xyz!
PAYHERE_MERCHANT_ID=1211149
PAYHERE_MERCHANT_SECRET=4OTM5Mjc5ODk4MDQzMDM5MDQ=
PAYHERE_MODE=sandbox
GPAY_ENVIRONMENT=TEST
GPAY_MERCHANT_ID=12345678901234567890
GPAY_MERCHANT_NAME=Revalora Lanka
```

### 9.3 Launching the Application
1. **Start the PHP Backend Server:**
   ```bash
   cd backend
   php -S 127.0.0.1:8000
   ```
2. **Start the Frontend Development Server:**
   ```bash
   cd frontend
   npm run dev
   ```
3. **Compiling Production Frontend Assets:**
   ```bash
   cd frontend
   npm run build
   ```

---

*Document compiled and officially verified against the Revalora codebase on November 07, 2026.*
