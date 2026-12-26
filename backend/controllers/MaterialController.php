<?php

require_once __DIR__ . '/../models/Material.php';
require_once __DIR__ . '/../middleware/AuthMiddleware.php';

class MaterialController {
    private $materialModel;

    public function __construct($db) {
        $this->materialModel = new Material($db);
    }

    public function index($params) {
        $materials = $this->materialModel->getAll($params);
        echo json_encode([
            "success" => true,
            "count" => count($materials),
            "data" => $materials
        ]);
    }

    public function show($id) {
        $material = $this->materialModel->getById($id);
        if (!$material) {
            http_response_code(404);
            echo json_encode(["success" => false, "message" => "Material listing not found."]);
            return;
        }
        echo json_encode(["success" => true, "data" => $material]);
    }

    public function create($data) {
        $user = AuthMiddleware::authenticate();
        if ($user['role'] !== 'seller' && $user['role'] !== 'admin') {
            http_response_code(403);
            echo json_encode(["success" => false, "message" => "Only sellers can add material listings."]);
            return;
        }

        $data['seller_id'] = $user['id'];

        if (!empty($_FILES['image']['name'])) {
            $data['image'] = $this->uploadImage($_FILES['image']);
        }

        $materialId = $this->materialModel->create($data);
        $newMaterial = $this->materialModel->getById($materialId);

        http_response_code(201);
        echo json_encode([
            "success" => true,
            "message" => "Material listed successfully.",
            "data" => $newMaterial
        ]);
    }

    public function update($id, $data) {
        $user = AuthMiddleware::authenticate();
        $material = $this->materialModel->getById($id);
        if (!$material) {
            http_response_code(404);
            echo json_encode(["success" => false, "message" => "Material not found."]);
            return;
        }

        if ($material['seller']['id'] !== $user['id'] && $user['role'] !== 'admin') {
            http_response_code(403);
            echo json_encode(["success" => false, "message" => "Unauthorized to edit this listing."]);
            return;
        }

        $this->materialModel->update($id, $data, $material['seller']['id']);
        $updated = $this->materialModel->getById($id);

        echo json_encode([
            "success" => true,
            "message" => "Material updated successfully.",
            "data" => $updated
        ]);
    }

    public function destroy($id) {
        $user = AuthMiddleware::authenticate();
        $material = $this->materialModel->getById($id);
        if (!$material) {
            http_response_code(404);
            echo json_encode(["success" => false, "message" => "Material not found."]);
            return;
        }

        if ($material['seller']['id'] !== $user['id'] && $user['role'] !== 'admin') {
            http_response_code(403);
            echo json_encode(["success" => false, "message" => "Unauthorized."]);
            return;
        }

        $this->materialModel->delete($id, $material['seller']['id']);
        echo json_encode(["success" => true, "message" => "Material removed successfully."]);
    }

    private function uploadImage($file) {
        $allowedExts = ['jpg', 'jpeg', 'png', 'webp', 'gif'];
        $ext = strtolower(pathinfo($file['name'] ?? '', PATHINFO_EXTENSION));
        if (!in_array($ext, $allowedExts, true)) {
            return '/FeaturedMaterials/RecycledPlasticgGranules.jpg';
        }
        if (!empty($file['tmp_name']) && function_exists('mime_content_type')) {
            $mime = mime_content_type($file['tmp_name']);
            if (strpos((string)$mime, 'image/') !== 0) {
                return '/FeaturedMaterials/RecycledPlasticgGranules.jpg';
            }
        }
        $targetDir = __DIR__ . '/../uploads/';
        if (!is_dir($targetDir)) {
            mkdir($targetDir, 0777, true);
        }
        $fileName = time() . '_' . bin2hex(random_bytes(4)) . '.' . $ext;
        $targetFilePath = $targetDir . $fileName;

        if (move_uploaded_file($file['tmp_name'], $targetFilePath)) {
            return '/uploads/' . $fileName;
        }
        return '/FeaturedMaterials/RecycledPlasticgGranules.jpg';
    }
}
