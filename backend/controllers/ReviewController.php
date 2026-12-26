<?php

require_once __DIR__ . '/../models/Review.php';
require_once __DIR__ . '/../middleware/AuthMiddleware.php';

class ReviewController {
    private $reviewModel;

    public function __construct($db) {
        $this->reviewModel = new Review($db);
    }

    public function getBySeller($sellerId) {
        $reviews = $this->reviewModel->getForSeller($sellerId);
        echo json_encode(["success" => true, "data" => $reviews]);
    }

    public function create($data) {
        $user = AuthMiddleware::authenticate();

        if (empty($data['seller_id']) || empty($data['rating'])) {
            http_response_code(400);
            echo json_encode(["success" => false, "message" => "Seller ID and Rating are required."]);
            return;
        }

        $data['rating'] = (int)$data['rating'];
        if ($data['rating'] < 1 || $data['rating'] > 5) {
            http_response_code(400);
            echo json_encode(["success" => false, "message" => "Rating must be between 1 and 5."]);
            return;
        }

        $data['buyer_id'] = $user['id'];
        $data['buyer_name'] = $user['name'];

        $reviewId = $this->reviewModel->create($data);

        echo json_encode([
            "success" => true,
            "message" => "Review submitted.",
            "data" => ['id' => $reviewId]
        ]);
    }
}
