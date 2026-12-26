<?php

require_once __DIR__ . '/../models/Order.php';
require_once __DIR__ . '/../models/Material.php';
require_once __DIR__ . '/../middleware/AuthMiddleware.php';

class OrderController {
    private $orderModel;
    private $materialModel;

    public function __construct($db) {
        $this->orderModel = new Order($db);
        $this->materialModel = new Material($db);
    }

    public function create($data) {
        $user = AuthMiddleware::authenticate();

        if (empty($data['material_id']) || empty($data['quantity']) || empty($data['delivery_address'])) {
            http_response_code(400);
            echo json_encode(["success" => false, "message" => "Material, quantity, and delivery address are required."]);
            return;
        }

        $material = $this->materialModel->getById($data['material_id']);
        if (!$material) {
            http_response_code(404);
            echo json_encode(["success" => false, "message" => "Material not found."]);
            return;
        }

        $qty = (float)$data['quantity'];
        if ($qty <= 0) {
            http_response_code(400);
            echo json_encode(["success" => false, "message" => "Quantity must be greater than zero."]);
            return;
        }
        if (!$material['available'] || $qty > (float)$material['stock']) {
            http_response_code(400);
            echo json_encode(["success" => false, "message" => "Requested quantity exceeds available stock ({$material['stock']} {$material['unit']})."]);
            return;
        }
        $unitPrice = (float)$material['price'];
        $totalAmount = $qty * $unitPrice;
        $platformCommission = $totalAmount * 0.03;
        $sellerPayout = $totalAmount - $platformCommission;

        $orderPayload = [
            'order_code' => !empty($data['order_code']) ? $data['order_code'] : ('REV-' . strtoupper(substr(uniqid(), 7))),
            'buyer_id' => $user['id'],
            'buyer_name' => $user['name'],
            'buyer_email' => $user['email'],
            'buyer_phone' => $data['buyer_phone'] ?? $user['phone'] ?? '',
            'seller_id' => $material['seller']['id'],
            'seller_name' => $material['seller']['name'],
            'material_id' => $material['id'],
            'material_title' => $material['title'],
            'quantity' => $qty,
            'unit' => $material['unit'],
            'unit_price' => $unitPrice,
            'total_amount' => $totalAmount,
            'platform_commission' => $platformCommission,
            'seller_payout' => $sellerPayout,
            'delivery_address' => $data['delivery_address'],
            'district' => $data['district'] ?? $material['district'],
            'payment_method' => $data['payment_method'] ?? 'Bank Transfer'
        ];

        $orderId = $this->orderModel->create($orderPayload);
        $this->orderModel->adjustStock($material['id'], -$qty);
        $newOrder = $this->orderModel->getById($orderId);

        http_response_code(201);
        echo json_encode([
            "success" => true,
            "message" => "Order placed successfully.",
            "data" => $newOrder
        ]);
    }

    public function index($params) {
        $user = AuthMiddleware::authenticate();
        $filters = [];

        if ($user['role'] === 'buyer') {
            $filters['buyer_id'] = $user['id'];
        } else if ($user['role'] === 'seller') {
            $filters['seller_id'] = $user['id'];
        }

        $orders = $this->orderModel->getAll($filters);
        echo json_encode([
            "success" => true,
            "count" => count($orders),
            "data" => $orders
        ]);
    }

    public function updateStatus($id, $data) {
        $user = AuthMiddleware::authenticate();
        $order = $this->orderModel->getById($id);

        if (!$order) {
            http_response_code(404);
            echo json_encode(["success" => false, "message" => "Order not found."]);
            return;
        }

        $allowed = ['pending', 'confirmed', 'processing', 'shipped', 'completed', 'cancelled'];
        $rawStatus = strtolower(trim($data['status'] ?? ''));
        $statusAliases = [
            'dispatched' => 'shipped',
            'delivered' => 'completed',
        ];
        $newStatus = $statusAliases[$rawStatus] ?? $rawStatus;

        $isBuyerCancel = ($order['buyerId'] === $user['id'] && $newStatus === 'cancelled');
        if ($order['sellerId'] !== $user['id'] && $user['role'] !== 'admin' && !$isBuyerCancel) {
            http_response_code(403);
            echo json_encode(["success" => false, "message" => "Unauthorized to update this order."]);
            return;
        }

        if (!in_array($newStatus, $allowed, true)) {
            http_response_code(400);
            echo json_encode(["success" => false, "message" => "Invalid status. Allowed: " . implode(', ', $allowed)]);
            return;
        }

        $this->orderModel->updateStatus($order['id'], $newStatus);

        if ($newStatus === 'cancelled' && $order['status'] !== 'cancelled' && $order['materialId']) {
            $this->orderModel->adjustStock($order['materialId'], $order['quantity']);
        }
        $updated = $this->orderModel->getById($order['id']);

        echo json_encode([
            "success" => true,
            "message" => "Order status updated.",
            "data" => $updated
        ]);
    }
}
