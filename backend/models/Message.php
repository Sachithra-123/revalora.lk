<?php

class Message {
    private $conn;
    private $table = "messages";

    public function __construct($db) {
        $this->conn = $db;
    }

    public function getThreadsForUser($userId, $role) {
        if ($role === 'seller') {
            $sql = "SELECT DISTINCT buyer_id, seller_id, buyer_name, buyer_district, material_id, material_title
                    FROM {$this->table} WHERE seller_id = :uid";
        } else {
            $sql = "SELECT DISTINCT buyer_id, seller_id, buyer_name, buyer_district, material_id, material_title
                    FROM {$this->table} WHERE buyer_id = :uid";
        }

        $stmt = $this->conn->prepare($sql);
        $stmt->execute([':uid' => $userId]);
        $threads = $stmt->fetchAll();

        $result = [];
        foreach ($threads as $t) {
            $msgStmt = $this->conn->prepare("SELECT id, sender, text, created_at as timestamp
                                             FROM {$this->table}
                                             WHERE buyer_id = :bid AND seller_id = :sid
                                             ORDER BY created_at ASC");
            $msgStmt->execute([':bid' => $t['buyer_id'], ':sid' => $t['seller_id']]);
            $messages = $msgStmt->fetchAll();

            $result[] = [
                'id' => (int)$t['buyer_id'],
                'buyerId' => (int)$t['buyer_id'],
                'sellerId' => (int)$t['seller_id'],
                'buyerName' => $t['buyer_name'],
                'buyerDistrict' => $t['buyer_district'],
                'materialId' => $t['material_id'] ? (int)$t['material_id'] : null,
                'materialTitle' => $t['material_title'],
                'lastUpdated' => end($messages)['timestamp'] ?? null,
                'messages' => $messages
            ];
        }

        return $result;
    }

    public function create($data) {
        $sql = "INSERT INTO {$this->table}
                (seller_id, buyer_id, buyer_name, buyer_district, material_id, material_title, sender, text)
                VALUES
                (:seller_id, :buyer_id, :buyer_name, :buyer_district, :material_id, :material_title, :sender, :text)";
        $stmt = $this->conn->prepare($sql);
        $stmt->execute([
            ':seller_id' => $data['seller_id'],
            ':buyer_id' => $data['buyer_id'],
            ':buyer_name' => $data['buyer_name'] ?? 'Buyer',
            ':buyer_district' => $data['buyer_district'] ?? 'Colombo',
            ':material_id' => $data['material_id'] ?? null,
            ':material_title' => $data['material_title'] ?? '',
            ':sender' => $data['sender'],
            ':text' => $data['text']
        ]);
        return $this->conn->lastInsertId();
    }
}
