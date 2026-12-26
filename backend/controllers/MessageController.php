<?php

require_once __DIR__ . '/../models/Message.php';
require_once __DIR__ . '/../middleware/AuthMiddleware.php';

class MessageController {
    private $messageModel;

    public function __construct($db) {
        $this->messageModel = new Message($db);
    }

    public function getThreads() {
        $user = AuthMiddleware::authenticate();
        $threads = $this->messageModel->getThreadsForUser($user['id'], $user['role']);
        echo json_encode(["success" => true, "data" => $threads]);
    }

    public function sendMessage($data) {
        $user = AuthMiddleware::authenticate();

        if (empty($data['text']) || empty($data['seller_id'])) {
            http_response_code(400);
            echo json_encode(["success" => false, "message" => "Text and seller_id are required."]);
            return;
        }

        $payload = [
            'seller_id' => $data['seller_id'],
            'buyer_id' => $user['role'] === 'buyer' ? $user['id'] : $data['buyer_id'],
            'buyer_name' => $user['role'] === 'buyer' ? $user['name'] : ($data['buyer_name'] ?? 'Buyer'),
            'buyer_district' => $user['district'] ?? 'Colombo',
            'material_id' => $data['material_id'] ?? null,
            'material_title' => $data['material_title'] ?? '',
            'sender' => $user['role'] === 'seller' ? 'seller' : 'buyer',
            'text' => $data['text']
        ];

        $msgId = $this->messageModel->create($payload);

        echo json_encode([
            "success" => true,
            "message" => "Message sent.",
            "data" => ['id' => $msgId, 'sender' => $payload['sender'], 'text' => $payload['text']]
        ]);
    }
}
