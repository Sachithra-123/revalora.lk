<?php

require_once __DIR__ . '/../vendor/autoload.php';
use Firebase\JWT\JWT;
use Firebase\JWT\Key;

class AuthMiddleware {
    private static function secret() {
        return getenv('JWT_SECRET') ?: ($_ENV['JWT_SECRET'] ?? "Revalora_Secure_Marketplace_JWT_Key_2026!");
    }

    public static function generateToken($user) {
        $issuedAt = time();
        $expire = $issuedAt + (60 * 60 * 24 * 7);

        $payload = [
            'iat' => $issuedAt,
            'exp' => $expire,
            'data' => [
                'id' => (int)$user['id'],
                'name' => $user['name'],
                'email' => $user['email'],
                'role' => $user['role'],
                'district' => $user['district'] ?? 'Colombo'
            ]
        ];

        return JWT::encode($payload, self::secret(), 'HS256');
    }

    public static function authenticate() {
        $headers = getallheaders();
        $authHeader = $headers['Authorization'] ?? $headers['authorization'] ?? null;

        if (!$authHeader) {
            http_response_code(401);
            echo json_encode(["success" => false, "message" => "Authorization token missing."]);
            exit();
        }

        if (preg_match('/Bearer\s(\S+)/', $authHeader, $matches)) {
            $jwt = $matches[1];
            try {
                $decoded = JWT::decode($jwt, new Key(self::secret(), 'HS256'));
                return (array)$decoded->data;
            } catch (Exception $e) {
                http_response_code(401);
                echo json_encode(["success" => false, "message" => "Invalid or expired token: " . $e->getMessage()]);
                exit();
            }
        }

        http_response_code(401);
        echo json_encode(["success" => false, "message" => "Malformed authorization header."]);
        exit();
    }
}
