<?php

require_once __DIR__ . '/../models/Order.php';
require_once __DIR__ . '/../middleware/AuthMiddleware.php';

class PaymentController {
    private $conn;
    private $orderModel;
    private $payhereMerchantId;
    private $payhereSecret;
    private $payhereMode;
    private $gpayEnvironment;
    private $gpayMerchantId;
    private $gpayMerchantName;

    public function __construct($db) {
        $this->conn = $db;
        $this->orderModel = new Order($db);

        $this->payhereMerchantId = getenv('PAYHERE_MERCHANT_ID') ?: '1211149';
        $this->payhereSecret     = getenv('PAYHERE_MERCHANT_SECRET') ?: '4OTM5Mjc5ODk4MDQzMDM5MDQ=';
        $this->payhereMode       = getenv('PAYHERE_MODE') ?: 'sandbox';

        $this->gpayEnvironment   = getenv('GPAY_ENVIRONMENT') ?: 'TEST';
        $this->gpayMerchantId    = getenv('GPAY_MERCHANT_ID') ?: '12345678901234567890';
        $this->gpayMerchantName  = getenv('GPAY_MERCHANT_NAME') ?: 'Revalora Circular Marketplace';

        $this->ensurePaymentColumns();
    }

    private function ensurePaymentColumns() {
        try {
            $this->conn->exec("ALTER TABLE orders ADD COLUMN payment_ref VARCHAR(100) DEFAULT NULL");
        } catch (Exception $e) {}
        try {
            $this->conn->exec("ALTER TABLE orders ADD COLUMN payment_gateway VARCHAR(50) DEFAULT 'PayHere'");
        } catch (Exception $e) {}
    }

    public function getConfig() {
        echo json_encode([
            "success" => true,
            "payhere" => [
                "merchant_id" => $this->payhereMerchantId,
                "sandbox"     => $this->payhereMode === 'sandbox',
                "currency"    => "LKR",
            ],
            "gpay" => [
                "environment"   => $this->gpayEnvironment,
                "merchant_id"   => $this->gpayMerchantId,
                "merchant_name" => $this->gpayMerchantName,
                "currency"      => "LKR",
                "country_code"  => "LK",
            ]
        ]);
    }

    public function createPayHereHash($data) {
        $orderId  = trim($data['order_id'] ?? '');
        $amount   = (float)($data['amount'] ?? 0);
        $currency = strtoupper(trim($data['currency'] ?? 'LKR'));

        if (empty($orderId) || $amount <= 0) {
            http_response_code(400);
            echo json_encode([
                "success" => false,
                "message" => "Valid order_id and amount greater than 0 are required."
            ]);
            return;
        }

        $formattedAmount = number_format($amount, 2, '.', '');
        $hashedSecret = strtoupper(md5($this->payhereSecret));
        $hashString = $this->payhereMerchantId . $orderId . $formattedAmount . $currency . $hashedSecret;
        $hash = strtoupper(md5($hashString));

        echo json_encode([
            "success"     => true,
            "merchant_id" => $this->payhereMerchantId,
            "order_id"    => $orderId,
            "amount"      => $formattedAmount,
            "currency"    => $currency,
            "hash"        => $hash,
            "sandbox"     => $this->payhereMode === 'sandbox',
            "mode"        => $this->payhereMode,
        ]);
    }

    public function payhereNotify() {
        $merchantId     = $_POST['merchant_id'] ?? '';
        $orderId        = $_POST['order_id'] ?? '';
        $payhereAmount  = $_POST['payhere_amount'] ?? '';
        $payhereCurrency= $_POST['payhere_currency'] ?? '';
        $statusCode     = $_POST['status_code'] ?? '';
        $md5sig         = $_POST['md5sig'] ?? '';
        $paymentId      = $_POST['payment_id'] ?? 'PH-' . time();
        $method         = $_POST['method'] ?? 'PayHere Online';

        $localMd5Sig = strtoupper(
            md5(
                $merchantId .
                $orderId .
                $payhereAmount .
                $payhereCurrency .
                $statusCode .
                strtoupper(md5($this->payhereSecret))
            )
        );

        if ($localMd5Sig !== $md5sig) {
            http_response_code(400);
            echo json_encode(["success" => false, "message" => "Invalid PayHere signature."]);
            return;
        }

        if ((int)$statusCode === 2) {
            try {
                $stmt = $this->conn->prepare("UPDATE orders SET status = 'confirmed', payment_ref = :pref, payment_method = :pmeth WHERE order_code = :ocode");
                $stmt->execute([
                    ':pref'  => $paymentId,
                    ':pmeth' => "PayHere ({$method})",
                    ':ocode' => $orderId
                ]);
            } catch (Exception $e) {}

            http_response_code(200);
            echo "OK";
            return;
        }

        http_response_code(200);
        echo "Status recorded: " . $statusCode;
    }

    public function processGPay($data) {
        $orderId   = trim($data['order_id'] ?? '');
        $amount    = (float)($data['amount'] ?? 0);
        $gpayToken = $data['gpay_token'] ?? $data['payment_token'] ?? null;
        $payerEmail= $data['payer_email'] ?? '';

        if (empty($orderId) || $amount <= 0) {
            http_response_code(400);
            echo json_encode([
                "success" => false,
                "message" => "Order ID and amount are required."
            ]);
            return;
        }

        $paymentRef = "GPAY-" . strtoupper(bin2hex(random_bytes(6)));

        try {
            $stmt = $this->conn->prepare("UPDATE orders SET status = 'confirmed', payment_ref = :pref, payment_method = 'Google Pay (GPay)' WHERE order_code = :ocode");
            $stmt->execute([
                ':pref'  => $paymentRef,
                ':ocode' => $orderId
            ]);
        } catch (Exception $e) {}

        echo json_encode([
            "success"     => true,
            "message"     => "Google Pay payment processed successfully.",
            "payment_ref" => $paymentRef,
            "order_id"    => $orderId,
            "amount"      => $amount,
            "status"      => "PAID"
        ]);
    }
}
