<?php

ini_set('display_errors', 0);
error_reporting(E_ALL);

header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

$requestUri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
if (strpos($requestUri, '/uploads/') === 0) {
    $filePath = __DIR__ . $requestUri;
    if (file_exists($filePath)) {
        $mimeType = mime_content_type($filePath);
        header("Content-Type: " . $mimeType);
        readfile($filePath);
        exit();
    }
}

require_once __DIR__ . '/config/Database.php';
$db = (new Database())->getConnection();

require_once __DIR__ . '/controllers/AuthController.php';
require_once __DIR__ . '/controllers/MaterialController.php';
require_once __DIR__ . '/controllers/OrderController.php';
require_once __DIR__ . '/controllers/MessageController.php';
require_once __DIR__ . '/controllers/ReviewController.php';
require_once __DIR__ . '/controllers/AdminController.php';
require_once __DIR__ . '/controllers/WithdrawalController.php';
require_once __DIR__ . '/controllers/PaymentController.php';

$authController = new AuthController($db);
$materialController = new MaterialController($db);
$orderController = new OrderController($db);
$messageController = new MessageController($db);
$reviewController = new ReviewController($db);
$adminController = new AdminController($db);
$withdrawalController = new WithdrawalController($db);
$paymentController = new PaymentController($db);

$jsonInput = json_decode(file_get_contents('php://input'), true);
$bodyData = $jsonInput ?? $_POST;

$method = $_SERVER['REQUEST_METHOD'];

$path = preg_replace('#^/index\.php#', '', $requestUri);
$path = trim($path, '/');

parse_str($_SERVER['QUERY_STRING'] ?? '', $queryParams);

try {

    if ($path === '' || $path === 'api') {
        echo json_encode(["status" => "online", "message" => "Revalora PHP Backend API is running!"]);
        exit();
    }

    if ($path === 'api/auth/register' && $method === 'POST') {
        $authController->register($bodyData);
        exit();
    }
    if ($path === 'api/auth/login' && $method === 'POST') {
        $authController->login($bodyData);
        exit();
    }
    if ($path === 'api/auth/google' && $method === 'POST') {
        $authController->googleLogin($bodyData);
        exit();
    }
    if ($path === 'api/auth/profile' && $method === 'GET') {
        $authController->getProfile();
        exit();
    }
    if ($path === 'api/auth/profile' && ($method === 'PUT' || $method === 'POST')) {
        $authController->updateProfile($bodyData);
        exit();
    }

    if ($path === 'api/materials' && $method === 'GET') {
        $materialController->index(array_merge($queryParams, $_GET));
        exit();
    }
    if (preg_match('#^api/materials/(\d+)$#', $path, $matches)) {
        $matId = (int)$matches[1];
        if ($method === 'GET') {
            $materialController->show($matId);
            exit();
        }
        if ($method === 'PUT' || $method === 'PATCH') {
            $materialController->update($matId, $bodyData);
            exit();
        }
        if ($method === 'DELETE') {
            $materialController->destroy($matId);
            exit();
        }
    }
    if ($path === 'api/materials' && $method === 'POST') {
        $materialController->create($bodyData);
        exit();
    }

    if ($path === 'api/orders' && $method === 'GET') {
        $orderController->index($_GET);
        exit();
    }
    if ($path === 'api/orders' && $method === 'POST') {
        $orderController->create($bodyData);
        exit();
    }
    if (preg_match('#^api/orders/([A-Za-z0-9_-]+)/status$#', $path, $matches) && ($method === 'PATCH' || $method === 'POST')) {
        $orderController->updateStatus($matches[1], $bodyData);
        exit();
    }

    if ($path === 'api/messages/threads' && $method === 'GET') {
        $messageController->getThreads();
        exit();
    }
    if ($path === 'api/messages' && $method === 'POST') {
        $messageController->sendMessage($bodyData);
        exit();
    }

    if (preg_match('#^api/reviews/(\d+)$#', $path, $matches) && $method === 'GET') {
        $reviewController->getBySeller((int)$matches[1]);
        exit();
    }
    if ($path === 'api/reviews' && $method === 'POST') {
        $reviewController->create($bodyData);
        exit();
    }

    if ($path === 'api/promotions' && $method === 'GET') {
        $adminController->getPromotions();
        exit();
    }
    if ($path === 'api/admin/overview' && $method === 'GET') {
        $adminController->getOverview();
        exit();
    }
    if ($path === 'api/admin/users' && $method === 'GET') {
        $adminController->getUsers();
        exit();
    }
    if ($path === 'api/admin/admins' && $method === 'GET') {
        $adminController->getAdmins();
        exit();
    }
    if ($path === 'api/admin/create-admin' && $method === 'POST') {
        $adminController->createAdmin($bodyData);
        exit();
    }
    if (preg_match('#^api/admin/users/(\d+)/status$#', $path, $matches) && ($method === 'PATCH' || $method === 'POST')) {
        $adminController->updateUserStatus((int)$matches[1], $bodyData);
        exit();
    }
    if (preg_match('#^api/admin/users/(\d+)$#', $path, $matches) && $method === 'DELETE') {
        $adminController->deleteUser((int)$matches[1]);
        exit();
    }

    if ($path === 'api/payouts' && $method === 'GET') {
        $withdrawalController->index();
        exit();
    }
    if ($path === 'api/payouts' && $method === 'POST') {
        $withdrawalController->create($bodyData);
        exit();
    }
    if (preg_match('#^api/payouts/(\d+)/status$#', $path, $matches) && ($method === 'PATCH' || $method === 'POST')) {
        $withdrawalController->updateStatus((int)$matches[1], $bodyData);
        exit();
    }

    if ($path === 'api/payment/config' && $method === 'GET') {
        $paymentController->getConfig();
        exit();
    }
    if ($path === 'api/payment/payhere-hash' && $method === 'POST') {
        $paymentController->createPayHereHash($bodyData);
        exit();
    }
    if ($path === 'api/payment/notify' && $method === 'POST') {
        $paymentController->payhereNotify();
        exit();
    }
    if ($path === 'api/payment/gpay-process' && $method === 'POST') {
        $paymentController->processGPay($bodyData);
        exit();
    }

    http_response_code(404);
    echo json_encode(["success" => false, "message" => "Endpoint not found: [{$method}] /{$path}"]);

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(["success" => false, "message" => "Internal Server Error: " . $e->getMessage()]);
}
