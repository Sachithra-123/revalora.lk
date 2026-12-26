-- ===================================================
-- Revalora Marketplace Database Schema
-- Database: revalora_db
-- ===================================================

CREATE DATABASE IF NOT EXISTS revalora_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE revalora_db;

-- 1. Users Table
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(191) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('buyer', 'seller', 'admin') NOT NULL DEFAULT 'buyer',
    district VARCHAR(100) DEFAULT 'Colombo',
    phone VARCHAR(50) DEFAULT '',
    business_name VARCHAR(255) DEFAULT '',
    rating DECIMAL(2,1) DEFAULT 5.0,
    review_count INT DEFAULT 0,
    avatar VARCHAR(255) DEFAULT '',
    verified TINYINT(1) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 2. Materials (Listings) Table
CREATE TABLE IF NOT EXISTS materials (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    category VARCHAR(100) NOT NULL,
    sub_type VARCHAR(100) DEFAULT '',
    price DECIMAL(10,2) NOT NULL,
    unit VARCHAR(50) NOT NULL DEFAULT 'kg',
    stock DECIMAL(10,2) NOT NULL DEFAULT 0,
    min_order DECIMAL(10,2) DEFAULT 1,
    location VARCHAR(100) NOT NULL DEFAULT 'Colombo',
    grade VARCHAR(150) DEFAULT '',
    image LONGTEXT,
    purity VARCHAR(50) DEFAULT '',
    moisture VARCHAR(50) DEFAULT '',
    source VARCHAR(255) DEFAULT '',
    packaging VARCHAR(255) DEFAULT '',
    description TEXT,
    seller_id INT NOT NULL,
    featured TINYINT(1) DEFAULT 0,
    available TINYINT(1) DEFAULT 1,
    status VARCHAR(50) DEFAULT 'Approved',
    views INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_materials_seller FOREIGN KEY (seller_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 3. Orders Table
CREATE TABLE IF NOT EXISTS orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_code VARCHAR(50) NOT NULL UNIQUE,
    buyer_id INT NULL,
    buyer_name VARCHAR(255) NOT NULL,
    buyer_email VARCHAR(191) NOT NULL,
    buyer_phone VARCHAR(50) NOT NULL,
    seller_id INT NOT NULL,
    seller_name VARCHAR(255) NOT NULL,
    material_id INT NULL,
    material_title VARCHAR(255) NOT NULL,
    quantity DECIMAL(10,2) NOT NULL,
    unit VARCHAR(50) NOT NULL,
    unit_price DECIMAL(10,2) NOT NULL,
    total_amount DECIMAL(12,2) NOT NULL,
    platform_commission DECIMAL(12,2) NOT NULL,
    seller_payout DECIMAL(12,2) NOT NULL,
    delivery_address TEXT NOT NULL,
    district VARCHAR(100) NOT NULL,
    payment_method VARCHAR(50) DEFAULT 'Bank Transfer',
    status ENUM('pending', 'confirmed', 'processing', 'shipped', 'completed', 'cancelled') DEFAULT 'pending',
    order_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_orders_buyer FOREIGN KEY (buyer_id) REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT fk_orders_seller FOREIGN KEY (seller_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_orders_material FOREIGN KEY (material_id) REFERENCES materials(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 4. Messages / Chat Messages Table
CREATE TABLE IF NOT EXISTS messages (
    id INT AUTO_INCREMENT PRIMARY KEY,
    seller_id INT NOT NULL,
    buyer_id INT NOT NULL,
    buyer_name VARCHAR(255) NOT NULL,
    buyer_district VARCHAR(100) DEFAULT '',
    material_id INT NULL,
    material_title VARCHAR(255) DEFAULT '',
    sender ENUM('buyer', 'seller') NOT NULL,
    text TEXT NOT NULL,
    is_read TINYINT(1) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_messages_seller FOREIGN KEY (seller_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_messages_buyer FOREIGN KEY (buyer_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 5. Reviews Table
CREATE TABLE IF NOT EXISTS reviews (
    id INT AUTO_INCREMENT PRIMARY KEY,
    seller_id INT NOT NULL,
    buyer_id INT NULL,
    buyer_name VARCHAR(255) NOT NULL,
    rating INT NOT NULL CHECK(rating BETWEEN 1 AND 5),
    comment TEXT,
    material_title VARCHAR(255) DEFAULT '',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_reviews_seller FOREIGN KEY (seller_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_reviews_buyer FOREIGN KEY (buyer_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 6. Seller Withdrawals Table
CREATE TABLE IF NOT EXISTS seller_withdrawals (
    id INT AUTO_INCREMENT PRIMARY KEY,
    seller_id INT NOT NULL,
    amount DECIMAL(12,2) NOT NULL,
    bank_name VARCHAR(100) NOT NULL,
    account_no VARCHAR(100) NOT NULL,
    account_holder VARCHAR(255) NOT NULL,
    branch VARCHAR(100) NOT NULL,
    status ENUM('pending', 'completed', 'rejected') DEFAULT 'pending',
    requested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP NULL,
    CONSTRAINT fk_withdrawals_seller FOREIGN KEY (seller_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 7. Promotions Banners Table
CREATE TABLE IF NOT EXISTS promotions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    subtitle VARCHAR(255) DEFAULT '',
    badge VARCHAR(100) DEFAULT '',
    discount VARCHAR(100) DEFAULT '',
    image VARCHAR(500) DEFAULT '',
    cta_text VARCHAR(100) DEFAULT 'Shop Now',
    cta_link VARCHAR(255) DEFAULT '/marketplace',
    active TINYINT(1) DEFAULT 1,
    priority INT DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 8. Notifications Table
CREATE TABLE IF NOT EXISTS notifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NULL,
    role VARCHAR(50) DEFAULT 'all',
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    is_read TINYINT(1) DEFAULT 0,
    type VARCHAR(50) DEFAULT 'system',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ===================================================
-- Initial Default Seed Data
-- ===================================================

-- Passwords are hashed with bcrypt for "password123":
-- $2y$10$e0MYzXyjpJS7Pd0RVvHwHeFj/bUj0dphqg.JcTjVv5Gj1qZ5n3p3K (bcrypt hash for "password123")
INSERT INTO users (id, name, email, password, role, district, phone, business_name, rating, review_count, verified)
VALUES
(1, 'Super Admin', 'admin@revalora.lk', '$2y$10$wOaA3qQ5/o4k5jL.5UqZ0.U6uU6GkJGqG6u9TjZtDkJqD8rQGzW6i', 'admin', 'Colombo', '+94 78 523 3869', 'Revalora HQ', 5.0, 0, 1),
(2, 'EcoPlast Lanka Pvt Ltd', 'seller@ecorecyclers.lk', '$2y$10$wOaA3qQ5/o4k5jL.5UqZ0.U6uU6GkJGqG6u9TjZtDkJqD8rQGzW6i', 'seller', 'Colombo', '+94 77 123 4567', 'EcoPlast Lanka', 4.9, 38, 1),
(3, 'Ceylon EcoPack Industries', 'buyer@industries.lk', '$2y$10$wOaA3qQ5/o4k5jL.5UqZ0.U6uU6GkJGqG6u9TjZtDkJqD8rQGzW6i', 'buyer', 'Colombo', '+94 77 341 9088', 'Ceylon EcoPack', 5.0, 0, 1)
ON DUPLICATE KEY UPDATE name=VALUES(name);

-- Initial Promotions
INSERT INTO promotions (id, title, subtitle, badge, discount, image, cta_text, cta_link, active, priority)
VALUES
(1, 'Industrial Plastics Mega Clearance', 'High-grade recycled HDPE & PET pellets at bulk warehouse rates.', 'Bulk Special', 'Save Up To 18%', '/PromoCarousel/1.jpg', 'Browse Plastics', '/marketplace?cat=Plastic', 1, 1),
(2, 'Ceylon Circular Economy Week', 'Connect directly with verified recyclers across all 25 districts.', 'Featured Sellers', 'Zero Listing Fees', '/PromoCarousel/2.jpg', 'Become a Seller', '/seller', 1, 2)
ON DUPLICATE KEY UPDATE title=VALUES(title);
