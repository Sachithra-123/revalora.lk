<?php

class Material {
    private $conn;
    private $table = "materials";

    public function __construct($db) {
        $this->conn = $db;
        try {
            $this->conn->exec("ALTER TABLE {$this->table} MODIFY COLUMN image LONGTEXT");
        } catch (Exception $e) {}
    }

    public function getAll($filters = []) {
        $sql = "SELECT m.*,
                       u.name as seller_name,
                       u.email as seller_email,
                       u.phone as seller_phone,
                       u.rating as seller_rating,
                       u.review_count as seller_review_count,
                       u.verified as seller_verified
                FROM {$this->table} m
                JOIN users u ON m.seller_id = u.id
                WHERE m.id NOT IN (101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112)";

        $params = [];

        if (!empty($filters['category']) && $filters['category'] !== 'all') {
            $sql .= " AND m.category = :category";
            $params[':category'] = $filters['category'];
        }

        if (!empty($filters['district']) && $filters['district'] !== 'All Districts') {
            $sql .= " AND m.location = :district";
            $params[':district'] = $filters['district'];
        }

        if (!empty($filters['search'])) {
            $sql .= " AND (m.name LIKE :search1 OR m.description LIKE :search2 OR m.sub_type LIKE :search3)";
            $searchVal = '%' . $filters['search'] . '%';
            $params[':search1'] = $searchVal;
            $params[':search2'] = $searchVal;
            $params[':search3'] = $searchVal;
        }

        if (!empty($filters['seller_id'])) {
            $sql .= " AND m.seller_id = :seller_id";
            $params[':seller_id'] = $filters['seller_id'];
        }

        $sql .= " ORDER BY m.featured DESC, m.created_at DESC";

        $stmt = $this->conn->prepare($sql);
        $stmt->execute($params);
        $rows = $stmt->fetchAll();

        return array_map([$this, 'formatMaterialRow'], $rows);
    }

    public function getById($id) {
        $sql = "SELECT m.*,
                       u.name as seller_name,
                       u.email as seller_email,
                       u.phone as seller_phone,
                       u.rating as seller_rating,
                       u.review_count as seller_review_count,
                       u.verified as seller_verified
                FROM {$this->table} m
                JOIN users u ON m.seller_id = u.id
                WHERE m.id = :id LIMIT 1";
        $stmt = $this->conn->prepare($sql);
        $stmt->execute([':id' => $id]);
        $row = $stmt->fetch();
        return $row ? $this->formatMaterialRow($row) : null;
    }

    public function create($data) {
        $sql = "INSERT INTO {$this->table}
                (name, category, sub_type, price, unit, stock, min_order, location, grade, image, description, purity, moisture, source, packaging, seller_id, available, status)
                VALUES
                (:name, :category, :sub_type, :price, :unit, :stock, :min_order, :location, :grade, :image, :description, :purity, :moisture, :source, :packaging, :seller_id, 1, 'Approved')";
        $stmt = $this->conn->prepare($sql);
        $stmt->execute([
            ':name' => $data['name'] ?? $data['title'],
            ':category' => $data['category'],
            ':sub_type' => $data['sub_type'] ?? '',
            ':price' => $data['price'],
            ':unit' => $data['unit'] ?? 'kg',
            ':stock' => $data['stock'] ?? $data['qty'] ?? 0,
            ':min_order' => $data['min_order'] ?? $data['minOrder'] ?? 1,
            ':location' => $data['location'] ?? $data['district'] ?? 'Colombo',
            ':grade' => $data['grade'] ?? '',
            ':image' => $data['image'] ?? '/FeaturedMaterials/RecycledPlasticgGranules.jpg',
            ':description' => $data['description'] ?? $data['desc'] ?? '',
            ':purity' => $data['purity'] ?? '',
            ':moisture' => $data['moisture'] ?? '',
            ':source' => $data['source'] ?? '',
            ':packaging' => $data['packaging'] ?? '',
            ':seller_id' => $data['seller_id']
        ]);
        return $this->conn->lastInsertId();
    }

    public function update($id, $data, $sellerId) {
        $sql = "UPDATE {$this->table} SET
                name = COALESCE(:name, name),
                category = COALESCE(:category, category),
                price = COALESCE(:price, price),
                unit = COALESCE(:unit, unit),
                stock = COALESCE(:stock, stock),
                min_order = COALESCE(:min_order, min_order),
                location = COALESCE(:location, location),
                grade = COALESCE(:grade, grade),
                image = COALESCE(:image, image),
                status = COALESCE(:status, status),
                description = COALESCE(:description, description)
                WHERE id = :id AND seller_id = :seller_id";
        $stmt = $this->conn->prepare($sql);
        return $stmt->execute([
            ':name' => $data['name'] ?? $data['title'] ?? null,
            ':category' => $data['category'] ?? null,
            ':price' => isset($data['price']) ? $data['price'] : null,
            ':unit' => $data['unit'] ?? null,
            ':stock' => isset($data['stock']) ? $data['stock'] : (isset($data['qty']) ? $data['qty'] : null),
            ':min_order' => isset($data['min_order']) ? $data['min_order'] : (isset($data['minOrder']) ? $data['minOrder'] : null),
            ':location' => $data['location'] ?? $data['district'] ?? null,
            ':grade' => $data['grade'] ?? null,
            ':image' => $data['image'] ?? $data['photo'] ?? null,
            ':status' => $data['status'] ?? null,
            ':description' => $data['description'] ?? $data['desc'] ?? null,
            ':id' => $id,
            ':seller_id' => $sellerId
        ]);
    }

    public function delete($id, $sellerId) {
        $stmt = $this->conn->prepare("DELETE FROM {$this->table} WHERE id = :id AND seller_id = :seller_id");
        return $stmt->execute([':id' => $id, ':seller_id' => $sellerId]);
    }

    public function formatMaterialRow($r) {
        return [
            'id' => (int)$r['id'],
            'name' => $r['name'],
            'title' => $r['name'],
            'category' => $r['category'],
            'subType' => $r['sub_type'],
            'price' => (float)$r['price'],
            'unit' => $r['unit'],
            'stock' => (float)$r['stock'],
            'qty' => (float)$r['stock'],
            'minOrder' => (float)$r['min_order'],
            'location' => $r['location'],
            'district' => $r['location'],
            'grade' => $r['grade'],
            'image' => $r['image'],
            'photo' => $r['image'],
            'purity' => $r['purity'],
            'moisture' => $r['moisture'],
            'source' => $r['source'],
            'packaging' => $r['packaging'],
            'desc' => $r['description'],
            'description' => $r['description'],
            'featured' => (bool)$r['featured'],
            'available' => (bool)$r['available'],
            'status' => $r['status'],
            'sellerId' => (int)$r['seller_id'],
            'sellerEmail' => $r['seller_email'] ?? '',
            'seller' => [
                'id' => (int)$r['seller_id'],
                'name' => $r['seller_name'],
                'email' => $r['seller_email'] ?? '',
                'phone' => $r['seller_phone'],
                'rating' => (float)$r['seller_rating'],
                'reviewCount' => (int)$r['seller_review_count'],
                'verified' => (bool)$r['seller_verified']
            ]
        ];
    }
}
