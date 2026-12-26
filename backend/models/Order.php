<?php

class Order {
    private $conn;
    private $table = "orders";

    public function __construct($db) {
        $this->conn = $db;
    }

    public function create($data) {
        $sql = "INSERT INTO {$this->table}
                (order_code, buyer_id, buyer_name, buyer_email, buyer_phone, seller_id, seller_name,
                 material_id, material_title, quantity, unit, unit_price, total_amount, platform_commission,
                 seller_payout, delivery_address, district, payment_method, status)
                VALUES
                (:order_code, :buyer_id, :buyer_name, :buyer_email, :buyer_phone, :seller_id, :seller_name,
                 :material_id, :material_title, :quantity, :unit, :unit_price, :total_amount, :platform_commission,
                 :seller_payout, :delivery_address, :district, :payment_method, 'pending')";

        $stmt = $this->conn->prepare($sql);
        $stmt->execute([
            ':order_code' => $data['order_code'],
            ':buyer_id' => $data['buyer_id'] ?? null,
            ':buyer_name' => $data['buyer_name'],
            ':buyer_email' => $data['buyer_email'],
            ':buyer_phone' => $data['buyer_phone'],
            ':seller_id' => $data['seller_id'],
            ':seller_name' => $data['seller_name'],
            ':material_id' => $data['material_id'],
            ':material_title' => $data['material_title'],
            ':quantity' => $data['quantity'],
            ':unit' => $data['unit'],
            ':unit_price' => $data['unit_price'],
            ':total_amount' => $data['total_amount'],
            ':platform_commission' => $data['platform_commission'],
            ':seller_payout' => $data['seller_payout'],
            ':delivery_address' => $data['delivery_address'],
            ':district' => $data['district'],
            ':payment_method' => $data['payment_method'] ?? 'Bank Transfer'
        ]);

        return $this->conn->lastInsertId();
    }

    public function getAll($filters = []) {
        $sql = "SELECT * FROM {$this->table} WHERE 1=1";
        $params = [];

        if (!empty($filters['buyer_id'])) {
            $sql .= " AND buyer_id = :buyer_id";
            $params[':buyer_id'] = $filters['buyer_id'];
        }

        if (!empty($filters['seller_id'])) {
            $sql .= " AND seller_id = :seller_id";
            $params[':seller_id'] = $filters['seller_id'];
        }

        $sql .= " ORDER BY order_date DESC";
        $stmt = $this->conn->prepare($sql);
        $stmt->execute($params);
        return array_map([$this, 'formatOrderRow'], $stmt->fetchAll());
    }

    public function getById($id) {
        if (is_numeric($id)) {
            $stmt = $this->conn->prepare("SELECT * FROM {$this->table} WHERE id = :id LIMIT 1");
            $stmt->execute([':id' => (int)$id]);
        } else {
            $stmt = $this->conn->prepare("SELECT * FROM {$this->table} WHERE order_code = :code LIMIT 1");
            $stmt->execute([':code' => (string)$id]);
        }
        $row = $stmt->fetch();
        return $row ? $this->formatOrderRow($row) : null;
    }

    public function updateStatus($id, $newStatus) {
        if (is_numeric($id)) {
            $stmt = $this->conn->prepare("UPDATE {$this->table} SET status = :status WHERE id = :id");
            return $stmt->execute([':status' => $newStatus, ':id' => (int)$id]);
        }
        $stmt = $this->conn->prepare("UPDATE {$this->table} SET status = :status WHERE order_code = :code");
        return $stmt->execute([':status' => $newStatus, ':code' => (string)$id]);
    }

    public function adjustStock($materialId, $delta) {
        $stmt = $this->conn->prepare("UPDATE materials SET stock = GREATEST(0, stock + :delta) WHERE id = :id");
        return $stmt->execute([':delta' => $delta, ':id' => $materialId]);
    }

    public function formatOrderRow($r) {
        return [
            'id' => (int)$r['id'],
            'orderCode' => $r['order_code'],
            'buyerId' => $r['buyer_id'] ? (int)$r['buyer_id'] : null,
            'buyerName' => $r['buyer_name'],
            'buyerEmail' => $r['buyer_email'],
            'buyerPhone' => $r['buyer_phone'],
            'sellerId' => (int)$r['seller_id'],
            'sellerName' => $r['seller_name'],
            'materialId' => $r['material_id'] ? (int)$r['material_id'] : null,
            'materialTitle' => $r['material_title'],
            'quantity' => (float)$r['quantity'],
            'unit' => $r['unit'],
            'unitPrice' => (float)$r['unit_price'],
            'totalAmount' => (float)$r['total_amount'],
            'platformCommission' => (float)$r['platform_commission'],
            'sellerPayout' => (float)$r['seller_payout'],
            'deliveryAddress' => $r['delivery_address'],
            'district' => $r['district'],
            'paymentMethod' => $r['payment_method'],
            'status' => $r['status'],
            'orderDate' => $r['order_date']
        ];
    }
}
