# Revalora Full-Stack Deployment Guide

This guide explains how to deploy both the **React Frontend** and **PHP + MySQL Backend** to production (cPanel, Shared Hosting, or VPS).

---

## 1. Directory Structure in Production

```text
public_html/ (or domain root)
├── api/                   # Upload contents of 'backend/' here
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── uploads/
│   ├── .htaccess          # Handles API routing to index.php
│   ├── .env               # Database credentials
│   └── index.php
└── (React App Files)      # Upload contents of 'frontend/dist/' here
    ├── assets/
    ├── categories/
    ├── FeaturedMaterials/
    ├── PromoCarousel/
    ├── .htaccess          # Handles React SPA routing
    └── index.html
```

---

## 2. Database Setup (cPanel / phpMyAdmin / MySQL)

1. Create a MySQL database (e.g. `youruser_revalora_db`).
2. Create a database user with full privileges.
3. Open **phpMyAdmin** and import `backend/database/schema.sql`.
4. Configure your database credentials in `backend/.env`:
   ```env
   DB_HOST=localhost
   DB_NAME=youruser_revalora_db
   DB_USER=youruser_dbuser
   DB_PASS=YourStrongPasswordHere
   JWT_SECRET=YourProductionSecretKeyHere
   ```

---

## 3. Frontend Deployment (React / Vite)

1. In `frontend/.env`, set your production API URL:
   ```env
   VITE_API_URL=https://yourdomain.com/api
   VITE_GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
   ```
2. Build the production bundle:
   ```powershell
   cd frontend
   npm run build
   ```
3. Upload all files from `frontend/dist/` into your server's `public_html/`.

---

## 4. Production Testing Checklist
- [x] All 30 automated API test assertions passed (100% success rate).
- [x] All mock/demo accounts and demo bars removed.
- [x] Authentication strictly connects to MySQL with password hashing.
- [x] Google OAuth 2.0 Identity Services integrated.
- [x] 3% platform commission auto-calculated on orders.
- [x] Clean SPA and API `.htaccess` files generated.
