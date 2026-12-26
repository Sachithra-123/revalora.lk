<?php

class User {
    private $conn;
    private $table = "users";

    public function __construct($db) {
        $this->conn = $db;
        $this->ensureStatusSchema();
    }

    private function ensureStatusSchema() {
        try {
            $this->conn->exec("ALTER TABLE {$this->table} ADD COLUMN account_status VARCHAR(30) DEFAULT 'Active'");
        } catch (Exception $e) {

        }
        try {
            $this->conn->exec("ALTER TABLE {$this->table} ALTER COLUMN verified SET DEFAULT 0");
        } catch (Exception $e) {

        }
        try {
            $this->conn->exec("CREATE TABLE IF NOT EXISTS deleted_users (
                email VARCHAR(191) PRIMARY KEY,
                deleted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
        } catch (Exception $e) {

        }
    }

    public function isEmailDeleted($email) {
        try {
            $stmt = $this->conn->prepare("SELECT email FROM deleted_users WHERE LOWER(email) = LOWER(:email) LIMIT 1");
            $stmt->execute([':email' => trim($email)]);
            return (bool)$stmt->fetch();
        } catch (Exception $e) {
            return false;
        }
    }

    public function clearDeletedEmail($email) {
        try {
            $stmt = $this->conn->prepare("DELETE FROM deleted_users WHERE LOWER(email) = LOWER(:email)");
            $stmt->execute([':email' => trim($email)]);
        } catch (Exception $e) {

        }
    }

    public function findByEmail($email) {
        $stmt = $this->conn->prepare("SELECT * FROM {$this->table} WHERE LOWER(email) = LOWER(:email) LIMIT 1");
        $stmt->execute([':email' => trim($email)]);
        return $stmt->fetch();
    }

    public function findById($id) {
        $stmt = $this->conn->prepare("SELECT id, name, email, role, district, phone, business_name, rating, review_count, avatar, verified, COALESCE(account_status, 'Active') as status, created_at FROM {$this->table} WHERE id = :id LIMIT 1");
        $stmt->execute([':id' => $id]);
        return $stmt->fetch();
    }

    public function create($data) {
        $this->clearDeletedEmail($data['email']);
        $sql = "INSERT INTO {$this->table} (name, email, password, role, district, phone, business_name, verified)
                VALUES (:name, :email, :password, :role, :district, :phone, :business_name, :verified)";
        $stmt = $this->conn->prepare($sql);
        $hashed = password_hash($data['password'], PASSWORD_BCRYPT);
        $stmt->execute([
            ':name' => $data['name'],
            ':email' => strtolower(trim($data['email'])),
            ':password' => $hashed,
            ':role' => $data['role'] ?? 'buyer',
            ':district' => $data['district'] ?? 'Colombo',
            ':phone' => $data['phone'] ?? '',
            ':business_name' => $data['business_name'] ?? '',
            ':verified' => !empty($data['verified']) ? 1 : 0
        ]);
        return $this->conn->lastInsertId();
    }

    public function updateProfile($id, $data) {
        $fields = [];
        $params = [':id' => $id];

        foreach (['name', 'phone', 'district', 'business_name', 'avatar', 'verified'] as $key) {
            if (isset($data[$key])) {
                $fields[] = "{$key} = :{$key}";
                $params[":{$key}"] = $key === 'verified' ? (!empty($data[$key]) ? 1 : 0) : $data[$key];
            }
        }

        if (empty($fields)) return true;

        $sql = "UPDATE {$this->table} SET " . implode(', ', $fields) . " WHERE id = :id";
        $stmt = $this->conn->prepare($sql);
        return $stmt->execute($params);
    }
}
