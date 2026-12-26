<?php

require_once __DIR__ . '/../middleware/AuthMiddleware.php';

class AdminController {
    private $conn;

    public function __construct($db) {
        $this->conn = $db;
        try {
            $this->conn->exec("ALTER TABLE users ADD COLUMN account_status VARCHAR(30) DEFAULT 'Active'");
        } catch (Exception $e) {}
        try {
            $this->conn->exec("CREATE TABLE IF NOT EXISTS deleted_users (
                email VARCHAR(191) PRIMARY KEY,
                deleted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
        } catch (Exception $e) {}
    }

    public function getPromotions() {
        $stmt = $this->conn->query("SELECT * FROM promotions WHERE active = 1 ORDER BY priority ASC");
        $promotions = $stmt->fetchAll();
        echo json_encode(["success" => true, "data" => $promotions]);
    }

    public function getUsers() {
        $user = AuthMiddleware::authenticate();
        if ($user['role'] !== 'admin') {
            http_response_code(403);
            echo json_encode(["success" => false, "message" => "Admin only resource."]);
            return;
        }

        $stmt = $this->conn->query("SELECT id, name, email, role, district, phone, business_name, verified, COALESCE(account_status, 'Active') as status, created_at FROM users WHERE role != 'admin' AND email NOT IN ('seller@ecorecyclers.lk', 'buyer@industries.lk') ORDER BY created_at DESC");
        $users = $stmt->fetchAll();
        echo json_encode(["success" => true, "data" => $users]);
    }

    public function updateUserStatus($id, $data) {
        $user = AuthMiddleware::authenticate();
        if ($user['role'] !== 'admin') {
            http_response_code(403);
            echo json_encode(["success" => false, "message" => "Admin only resource."]);
            return;
        }

        $status = ($data['status'] ?? 'Active') === 'Blocked' ? 'Blocked' : 'Active';
        $stmt = $this->conn->prepare("UPDATE users SET account_status = :status WHERE id = :id AND role != 'admin'");
        $stmt->execute([':status' => $status, ':id' => $id]);

        echo json_encode([
            "success" => true,
            "message" => "User status updated to {$status}.",
            "status" => $status
        ]);
    }

    public function getAdmins() {
        $user = AuthMiddleware::authenticate();
        if ($user['role'] !== 'admin') {
            http_response_code(403);
            echo json_encode(["success" => false, "message" => "Admin only resource."]);
            return;
        }

        $stmt = $this->conn->query("SELECT id, name, email, role, district, phone, business_name, verified, COALESCE(account_status, 'Active') as status, created_at FROM users WHERE role = 'admin' ORDER BY id ASC");
        $admins = $stmt->fetchAll();
        echo json_encode(["success" => true, "data" => $admins]);
    }

    public function createAdmin($data) {
        $user = AuthMiddleware::authenticate();
        $currentEmail = strtolower(trim($user['email'] ?? ''));
        if ($currentEmail !== 'admin@revalora.lk') {
            http_response_code(403);
            echo json_encode(["success" => false, "message" => "Permission Denied: Only Super Admin has privilege to add new administrators."]);
            return;
        }

        $name = trim($data['name'] ?? '');
        $email = strtolower(trim($data['email'] ?? ''));
        $password = trim($data['password'] ?? '');

        if (!$name || !$email || !$password) {
            http_response_code(400);
            echo json_encode(["success" => false, "message" => "Name, email and password are required."]);
            return;
        }

        $checkStmt = $this->conn->prepare("SELECT id FROM users WHERE email = :email LIMIT 1");
        $checkStmt->execute([':email' => $email]);
        if ($checkStmt->fetch()) {
            http_response_code(400);
            echo json_encode(["success" => false, "message" => "An account with this email already exists."]);
            return;
        }

        try {
            $delClean = $this->conn->prepare("DELETE FROM deleted_users WHERE email = :email");
            $delClean->execute([':email' => $email]);
        } catch (Exception $e) {}

        $hashed = password_hash($password, PASSWORD_BCRYPT);
        $insStmt = $this->conn->prepare("INSERT INTO users (name, email, password, role, district, phone, business_name, account_status) VALUES (:name, :email, :password, 'admin', :district, :phone, :business_name, 'Active')");
        $insStmt->execute([
            ':name' => $name,
            ':email' => $email,
            ':password' => $hashed,
            ':district' => $data['district'] ?? 'Colombo',
            ':phone' => $data['phone'] ?? '+94 77 000 0000',
            ':business_name' => $data['business_name'] ?? 'Revalora Staff Admin'
        ]);

        $newId = $this->conn->lastInsertId();
        echo json_encode([
            "success" => true,
            "message" => "Administrator created successfully.",
            "data" => [
                "id" => $newId,
                "name" => $name,
                "email" => $email,
                "role" => "admin"
            ]
        ]);
    }

    public function deleteUser($id) {
        $user = AuthMiddleware::authenticate();
        if ($user['role'] !== 'admin') {
            http_response_code(403);
            echo json_encode(["success" => false, "message" => "Admin only resource."]);
            return;
        }

        $findStmt = $this->conn->prepare("SELECT id, email, role FROM users WHERE id = :id LIMIT 1");
        $findStmt->execute([':id' => $id]);
        $target = $findStmt->fetch();

        if (!$target) {
            http_response_code(404);
            echo json_encode(["success" => false, "message" => "User not found."]);
            return;
        }

        $targetEmail = strtolower(trim($target['email']));
        $currentEmail = strtolower(trim($user['email'] ?? ''));
        $isCurrentSuperAdmin = ($currentEmail === 'admin@revalora.lk');

        if ($targetEmail === 'admin@revalora.lk') {
            http_response_code(403);
            echo json_encode(["success" => false, "message" => "Permission Denied: Super Admin profile cannot be deleted."]);
            return;
        }

        if ($target['role'] === 'admin' && !$isCurrentSuperAdmin) {
            http_response_code(403);
            echo json_encode(["success" => false, "message" => "Permission Denied: Only Super Admin can delete administrator accounts."]);
            return;
        }

        try {
            $insStmt = $this->conn->prepare("INSERT INTO deleted_users (email) VALUES (:email) ON DUPLICATE KEY UPDATE deleted_at = CURRENT_TIMESTAMP");
            $insStmt->execute([':email' => $targetEmail]);
        } catch (Exception $e) {}

        $delStmt = $this->conn->prepare("DELETE FROM users WHERE id = :id");
        $delStmt->execute([':id' => $id]);

        echo json_encode([
            "success" => true,
            "message" => "User profile deleted successfully.",
            "deletedEmail" => $targetEmail
        ]);
    }

    public function getOverview() {
        $user = AuthMiddleware::authenticate();
        if ($user['role'] !== 'admin') {
            http_response_code(403);
            echo json_encode(["success" => false, "message" => "Admin only resource."]);
            return;
        }

        $userCount = $this->conn->query("SELECT COUNT(*) FROM users")->fetchColumn();
        $materialCount = $this->conn->query("SELECT COUNT(*) FROM materials")->fetchColumn();
        $orderCount = $this->conn->query("SELECT COUNT(*) FROM orders")->fetchColumn();

        $financials = $this->conn->query("SELECT
            COALESCE(SUM(total_amount), 0) as total_volume,
            COALESCE(SUM(platform_commission), 0) as total_commission,
            COALESCE(SUM(seller_payout), 0) as total_payouts
            FROM orders WHERE status != 'cancelled'")->fetch();

        echo json_encode([
            "success" => true,
            "data" => [
                "totalUsers" => (int)$userCount,
                "totalMaterials" => (int)$materialCount,
                "totalOrders" => (int)$orderCount,
                "totalVolume" => (float)$financials['total_volume'],
                "platformCommissionEarned" => (float)$financials['total_commission'],
                "sellerPayoutsDue" => (float)$financials['total_payouts']
            ]
        ]);
    }
}
