<?php

class Review {
    private $conn;
    private $table = "reviews";

    public function __construct($db) {
        $this->conn = $db;
    }

    public function getForSeller($sellerId) {
        $sql = "SELECT id, seller_id as sellerId, buyer_id as buyerId, buyer_name as buyerName,
                       rating, comment, material_title as materialTitle, created_at as date
                FROM {$this->table}
                WHERE seller_id = :sid ORDER BY created_at DESC";
        $stmt = $this->conn->prepare($sql);
        $stmt->execute([':sid' => $sellerId]);
        return $stmt->fetchAll();
    }

    public function create($data) {
        $sql = "INSERT INTO {$this->table} (seller_id, buyer_id, buyer_name, rating, comment, material_title)
                VALUES (:seller_id, :buyer_id, :buyer_name, :rating, :comment, :material_title)";
        $stmt = $this->conn->prepare($sql);
        $stmt->execute([
            ':seller_id' => $data['seller_id'],
            ':buyer_id' => $data['buyer_id'] ?? null,
            ':buyer_name' => $data['buyer_name'],
            ':rating' => $data['rating'],
            ':comment' => $data['comment'],
            ':material_title' => $data['material_title'] ?? ''
        ]);

        $this->updateSellerRating($data['seller_id']);

        return $this->conn->lastInsertId();
    }

    private function updateSellerRating($sellerId) {
        $sql = "SELECT AVG(rating) as avg_rating, COUNT(id) as total_reviews FROM {$this->table} WHERE seller_id = :sid";
        $stmt = $this->conn->prepare($sql);
        $stmt->execute([':sid' => $sellerId]);
        $res = $stmt->fetch();

        if ($res) {
            $updateStmt = $this->conn->prepare("UPDATE users SET rating = :rating, review_count = :rc WHERE id = :sid");
            $updateStmt->execute([
                ':rating' => round($res['avg_rating'], 1),
                ':rc' => $res['total_reviews'],
                ':sid' => $sellerId
            ]);
        }
    }
}
