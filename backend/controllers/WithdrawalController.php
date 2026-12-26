<?php

require_once __DIR__ . '/../middleware/AuthMiddleware.php';

class WithdrawalController {
    private $conn;

    public function __construct($db) {
        $this->conn = $db;
    }

    public function index() {
        $user = AuthMiddleware::authenticate();

        if ($user['role'] === 'seller') {
            $stmt = $this->conn->prepare("SELECT * FROM seller_withdrawals WHERE seller_id = :sid ORDER BY requested_at DESC");
            $stmt->execute([':sid' => $user['id']]);
        } else if ($user['role'] === 'admin') {
            $stmt = $this->conn->query("SELECT w.*, u.name as seller_name FROM seller_withdrawals w JOIN users u ON w.seller_id = u.id ORDER BY w.requested_at DESC");
        } else {
            http_response_code(403);
            echo json_encode(["success" => false, "message" => "Unauthorized"]);
            return;
        }

        echo json_encode([
            "success" => true,
            "data" => $stmt->fetchAll()
        ]);
    }

    public function create($data) {
        $user = AuthMiddleware::authenticate();
        if ($user['role'] !== 'seller') {
            http_response_code(403);
            echo json_encode(["success" => false, "message" => "Only sellers can request payouts."]);
            return;
        }

        if (empty($data['amount']) || empty($data['bank_name']) || empty($data['account_no'])) {
            http_response_code(400);
            echo json_encode(["success" => false, "message" => "Amount, Bank Name, and Account Number are required."]);
            return;
        }

        if ((float)$data['amount'] <= 0) {
            http_response_code(400);
            echo json_encode(["success" => false, "message" => "Amount must be greater than zero."]);
            return;
        }

        $sql = "INSERT INTO seller_withdrawals (seller_id, amount, bank_name, account_no, account_holder, branch, status)
                VALUES (:sid, :amount, :bank, :acc, :holder, :branch, 'pending')";
        $stmt = $this->conn->prepare($sql);
        $stmt->execute([
            ':sid' => $user['id'],
            ':amount' => (float)$data['amount'],
            ':bank' => $data['bank_name'],
            ':acc' => $data['account_no'],
            ':holder' => $data['account_holder'] ?? $user['name'],
            ':branch' => $data['branch'] ?? 'Main Branch'
        ]);

        echo json_encode([
            "success" => true,
            "message" => "Payout request submitted.",
            "data" => ["id" => $this->conn->lastInsertId()]
        ]);
    }

    public function updateStatus($id, $data) {
        $user = AuthMiddleware::authenticate();
        if ($user['role'] !== 'admin') {
            http_response_code(403);
            echo json_encode(["success" => false, "message" => "Only admins can approve or reject payouts."]);
            return;
        }

        $rawStatus = strtolower(trim($data['status'] ?? 'completed'));
        if ($rawStatus === 'paid' || $rawStatus === 'approved') {
            $status = 'completed';
        } else if (in_array($rawStatus, ['pending', 'completed', 'rejected'], true)) {
            $status = $rawStatus;
        } else {
            $status = 'pending';
        }
        $completedAt = $status === 'completed' ? date('Y-m-d H:i:s') : null;

        $stmt = $this->conn->prepare("UPDATE seller_withdrawals SET status = :status, completed_at = :completed_at WHERE id = :id");
        $stmt->execute([':status' => $status, ':completed_at' => $completedAt, ':id' => $id]);

        echo json_encode(["success" => true, "message" => "Payout status updated."]);
    }
}
