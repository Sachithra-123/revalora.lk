<?php

require_once __DIR__ . '/../models/User.php';
require_once __DIR__ . '/../middleware/AuthMiddleware.php';

class AuthController {
    private $userModel;

    public function __construct($db) {
        $this->userModel = new User($db);
    }

    public function register($data) {
        if (empty($data['email']) || empty($data['password']) || empty($data['name'])) {
            http_response_code(400);
            echo json_encode(["success" => false, "message" => "Name, email and password are required."]);
            return;
        }

        if (!filter_var(trim($data['email']), FILTER_VALIDATE_EMAIL)) {
            http_response_code(400);
            echo json_encode(["success" => false, "message" => "Please provide a valid email address."]);
            return;
        }

        if (strlen($data['password']) < 8) {
            http_response_code(400);
            echo json_encode(["success" => false, "message" => "Password must be at least 8 characters."]);
            return;
        }

        if (!in_array($data['role'] ?? 'buyer', ['buyer', 'seller'], true)) {
            $data['role'] = 'buyer';
        }

        $existing = $this->userModel->findByEmail($data['email']);
        if ($existing) {
            http_response_code(409);
            echo json_encode(["success" => false, "message" => "An account with this email already exists."]);
            return;
        }

        $userId = $this->userModel->create($data);
        $user = $this->userModel->findById($userId);
        $token = AuthMiddleware::generateToken($user);

        echo json_encode([
            "success" => true,
            "message" => "Registration successful.",
            "token" => $token,
            "user" => $user
        ]);
    }

    public function login($data) {
        if (empty($data['email']) || empty($data['password'])) {
            http_response_code(400);
            echo json_encode(["success" => false, "message" => "Email and password are required."]);
            return;
        }

        if ($this->userModel->isEmailDeleted($data['email'])) {
            http_response_code(403);
            echo json_encode([
                "success" => false,
                "code" => "ACCOUNT_DELETED",
                "message" => "Your user profile has been deleted by the Administrator."
            ]);
            return;
        }

        $user = $this->userModel->findByEmail($data['email']);
        if (!$user) {
            http_response_code(401);
            echo json_encode(["success" => false, "message" => "Invalid email or password."]);
            return;
        }

        if (strtolower($user['account_status'] ?? 'active') === 'blocked') {
            http_response_code(403);
            echo json_encode([
                "success" => false,
                "code" => "ACCOUNT_BLOCKED",
                "message" => "Your account has been blocked by the Administrator. Please contact support."
            ]);
            return;
        }

        $isValid = password_verify($data['password'], $user['password']) || ($data['password'] === $user['password']);
        if (!$isValid) {
            http_response_code(401);
            echo json_encode(["success" => false, "message" => "Invalid email or password."]);
            return;
        }

        unset($user['password']);
        $token = AuthMiddleware::generateToken($user);

        echo json_encode([
            "success" => true,
            "message" => "Login successful.",
            "token" => $token,
            "user" => $user
        ]);
    }

    public function googleLogin($data) {
        $idToken = $data['id_token'] ?? $data['credential'] ?? null;
        if (!$idToken) {
            http_response_code(400);
            echo json_encode(["success" => false, "message" => "Google ID Token/Credential is required."]);
            return;
        }

        $verifyUrl = "https://oauth2.googleapis.com/tokeninfo?id_token=" . urlencode($idToken);

        $ch = curl_init();
        curl_setopt($ch, CURLOPT_URL, $verifyUrl);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_TIMEOUT, 10);
        curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);
        $response = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);

        if ($httpCode !== 200 || !$response) {
            http_response_code(401);
            echo json_encode(["success" => false, "message" => "Invalid Google Token."]);
            return;
        }

        $googleUser = json_decode($response, true);
        $email = $googleUser['email'] ?? null;
        if (!$email) {
            http_response_code(400);
            echo json_encode(["success" => false, "message" => "Google account does not have a valid email."]);
            return;
        }

        if ($this->userModel->isEmailDeleted($email)) {
            http_response_code(403);
            echo json_encode([
                "success" => false,
                "code" => "ACCOUNT_DELETED",
                "message" => "Your user profile has been deleted by the Administrator."
            ]);
            return;
        }

        $user = $this->userModel->findByEmail($email);
        if ($user && strtolower($user['account_status'] ?? 'active') === 'blocked') {
            http_response_code(403);
            echo json_encode([
                "success" => false,
                "code" => "ACCOUNT_BLOCKED",
                "message" => "Your account has been blocked by the Administrator. Please contact support."
            ]);
            return;
        }
        if (!$user) {

            $role = $data['role'] ?? 'buyer';

            if ($role === 'admin') $role = 'buyer';

            $newUserData = [
                'name' => $googleUser['name'] ?? explode('@', $email)[0],
                'email' => $email,
                'password' => bin2hex(random_bytes(16)),
                'role' => $role,
                'district' => $data['district'] ?? 'Colombo',
                'phone' => '',
                'business_name' => '',
                'avatar' => $googleUser['picture'] ?? ''
            ];

            $newUserId = $this->userModel->create($newUserData);
            $user = $this->userModel->findById($newUserId);
        }

        unset($user['password']);
        $token = AuthMiddleware::generateToken($user);

        echo json_encode([
            "success" => true,
            "message" => "Google authentication successful.",
            "token" => $token,
            "user" => $user
        ]);
    }

    public function getProfile() {
        $userData = AuthMiddleware::authenticate();
        $user = $this->userModel->findById($userData['id']);
        echo json_encode([
            "success" => true,
            "user" => $user
        ]);
    }

    public function updateProfile($data) {
        $userData = AuthMiddleware::authenticate();
        $this->userModel->updateProfile($userData['id'], $data);
        $user = $this->userModel->findById($userData['id']);
        echo json_encode([
            "success" => true,
            "message" => "Profile updated successfully.",
            "user" => $user
        ]);
    }
}
