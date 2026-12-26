<?php

$baseUrl = "http://127.0.0.1:8000/api";
$passed = 0;
$failed = 0;
$testNum = 1;

function testAssert($name, $condition, $details = "") {
    global $passed, $failed, $testNum;
    echo "Test #" . str_pad($testNum++, 2, " ", STR_PAD_LEFT) . " - " . str_pad($name, 45, ".");
    if ($condition) {
        echo " [ PASS ]\n";
        $passed++;
    } else {
        echo " [ FAIL ] => " . $details . "\n";
        $failed++;
    }
}

function apiCall($method, $path, $data = null, $token = null) {
    global $baseUrl;
    $url = $baseUrl . $path;
    $ch = curl_init();

    $headers = ['Content-Type: application/json'];
    if ($token) {
        $headers[] = 'Authorization: Bearer ' . $token;
    }

    curl_setopt($ch, CURLOPT_URL, $url);
    curl_setopt($ch, CURLOPT_CUSTOMREQUEST, $method);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);
    curl_setopt($ch, CURLOPT_TIMEOUT, 10);

    if ($data !== null) {
        curl_setopt($ch, CURLOPT_POSTFIELDS, is_string($data) ? $data : json_encode($data));
    }

    $rawResponse = curl_exec($ch);
    $status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    $json = json_decode($rawResponse, true);
    return ['status' => $status, 'json' => $json, 'raw' => $rawResponse];
}

echo "=================================================================\n";
echo "       REVALORA API AUTOMATED BUG & REGRESSION TEST SUITE        \n";
echo "=================================================================\n\n";

$res = apiCall('GET', '');
testAssert("1. Health Check Endpoint", $res['status'] === 200 && ($res['json']['status'] ?? '') === 'online', "Status: {$res['status']}");

$res = apiCall('POST', '/auth/login', ['email' => 'seller@ecorecyclers.lk', 'password' => 'password123']);
$sellerToken = $res['json']['token'] ?? null;
testAssert("2. Seller Login & Token Generation", $res['status'] === 200 && !empty($sellerToken), "Status: {$res['status']}");

$res = apiCall('POST', '/auth/login', ['email' => 'buyer@industries.lk', 'password' => 'password123']);
$buyerToken = $res['json']['token'] ?? null;
testAssert("3. Buyer Login & Token Generation", $res['status'] === 200 && !empty($buyerToken), "Status: {$res['status']}");

$res = apiCall('POST', '/auth/login', ['email' => 'admin@revalora.lk', 'password' => 'password123']);
$adminToken = $res['json']['token'] ?? null;
testAssert("4. Admin Login & Token Generation", $res['status'] === 200 && !empty($adminToken), "Status: {$res['status']}");

$res = apiCall('POST', '/auth/login', ['email' => 'seller@ecorecyclers.lk', 'password' => 'wrongpass_1234']);
testAssert("5. Reject Invalid Password (401)", $res['status'] === 401, "Status: {$res['status']}");

$testEmail = "testuser_" . time() . "@revalora.lk";
$res = apiCall('POST', '/auth/register', [
    'name' => 'Auto Tester',
    'email' => $testEmail,
    'password' => 'testpass123',
    'role' => 'buyer',
    'district' => 'Kandy',
    'phone' => '+94 77 000 9999'
]);
testAssert("6. User Registration & Auto Token", $res['status'] === 200 && ($res['json']['success'] ?? false) === true, "Status: {$res['status']}");

$res = apiCall('POST', '/auth/register', [
    'name' => 'Duplicate Tester',
    'email' => $testEmail,
    'password' => 'testpass123'
]);
testAssert("7. Duplicate Email Rejection (409)", $res['status'] === 409, "Status: {$res['status']}");

$res = apiCall('GET', '/auth/profile', null, $sellerToken);
testAssert("8. Get Authenticated Profile", $res['status'] === 200 && ($res['json']['user']['email'] ?? '') === 'seller@ecorecyclers.lk', "Status: {$res['status']}");

$res = apiCall('GET', '/auth/profile');
testAssert("9. Reject Profile Without Token (401)", $res['status'] === 401, "Status: {$res['status']}");

$res = apiCall('PUT', '/auth/profile', ['phone' => '+94 77 123 9999'], $sellerToken);
testAssert("10. Update Profile Phone", $res['status'] === 200 && ($res['json']['user']['phone'] ?? '') === '+94 77 123 9999', "Status: {$res['status']}");

$createRes = apiCall('POST', '/materials', [
    'name' => 'Auto-Test High Grade LDPE Film Rolls',
    'category' => 'Plastic',
    'sub_type' => 'LDPE Film Rolls',
    'price' => 195.00,
    'unit' => 'kg',
    'stock' => 1000,
    'min_order' => 100,
    'location' => 'Gampaha',
    'grade' => 'Grade A Clean Industrial',
    'image' => '/FeaturedMaterials/RecycledPlasticgGranules.jpg',
    'description' => 'Test listing with Bottles & LDPE created by automated test suite.'
], $sellerToken);
$createdMaterialId = $createRes['json']['data']['id'] ?? null;

$res = apiCall('GET', '/materials');
$initialCount = count($res['json']['data'] ?? []);
testAssert("11. Get All Materials", $res['status'] === 200 && $initialCount >= 1, "Count: {$initialCount}");

$res = apiCall('GET', '/materials?category=Plastic');
$plasticOnly = true;
foreach ($res['json']['data'] ?? [] as $m) {
    if ($m['category'] !== 'Plastic') $plasticOnly = false;
}
testAssert("12. Filter Materials by Category", $res['status'] === 200 && $plasticOnly, "Status: {$res['status']}");

$res = apiCall('GET', '/materials?search=Bottles');
testAssert("13. Search Materials by Keyword", $res['status'] === 200 && count($res['json']['data'] ?? []) >= 1, "Status: {$res['status']}");

$res = apiCall('GET', '/materials/101');
testAssert("14. Get Single Material (ID: 101)", $res['status'] === 200 && ($res['json']['data']['id'] ?? 0) === 101, "Status: {$res['status']}");

$res = apiCall('GET', '/materials/999999');
testAssert("15. Non-existent Material Returns 404", $res['status'] === 404, "Status: {$res['status']}");

testAssert("16. Create Listing by Seller", $createRes['status'] === 201 && !empty($createdMaterialId), "Status: {$createRes['status']}");

$res = apiCall('POST', '/materials', [
    'name' => 'Illegal Buyer Listing',
    'category' => 'Plastic',
    'price' => 100
], $buyerToken);
testAssert("17. Prevent Buyer from Listing (403)", $res['status'] === 403, "Status: {$res['status']}");

$res = apiCall('PUT', "/materials/{$createdMaterialId}", [
    'name' => 'Auto-Test LDPE Film Rolls (Updated)',
    'category' => 'Plastic',
    'price' => 190.00,
    'unit' => 'kg',
    'stock' => 900,
    'min_order' => 50,
    'location' => 'Gampaha',
    'grade' => 'Grade A Clean',
    'description' => 'Updated price.'
], $sellerToken);
testAssert("18. Update Listing Details", $res['status'] === 200 && ($res['json']['data']['name'] ?? '') === 'Auto-Test LDPE Film Rolls (Updated)', "Status: {$res['status']}");

$res = apiCall('POST', '/orders', [
    'material_id' => 101,
    'quantity' => 100,
    'delivery_address' => 'No. 12, Industrial Avenue, Sapugaskanda',
    'district' => 'Gampaha',
    'buyer_phone' => '+94 77 341 9088',
    'payment_method' => 'Bank Transfer'
], $buyerToken);
$order = $res['json']['data'] ?? [];
$expectedTotal = 18000.00;
$expectedComm = 540.00;
$expectedPayout = 17460.00;
$mathAccurate = (abs(($order['totalAmount'] ?? 0) - $expectedTotal) < 0.01) &&
                 (abs(($order['platformCommission'] ?? 0) - $expectedComm) < 0.01) &&
                 (abs(($order['sellerPayout'] ?? 0) - $expectedPayout) < 0.01);
$createdOrderId = $order['id'] ?? null;
testAssert("19. Order Placement & 3% Commission Math", $res['status'] === 201 && $mathAccurate, "Math check failed: total={$order['totalAmount']}, comm={$order['platformCommission']}");

$res = apiCall('GET', '/orders', null, $buyerToken);
testAssert("20. Buyer Can Fetch Own Orders", $res['status'] === 200 && count($res['json']['data'] ?? []) >= 1, "Status: {$res['status']}");

$res = apiCall('PATCH', "/orders/{$createdOrderId}/status", ['status' => 'confirmed'], $sellerToken);
testAssert("21. Seller Updates Order Status", $res['status'] === 200 && ($res['json']['data']['status'] ?? '') === 'confirmed', "Status: {$res['status']}");

$res = apiCall('POST', '/messages', [
    'seller_id' => 2,
    'material_id' => 101,
    'material_title' => 'Recycled HDPE Plastic Granules',
    'text' => 'Hello from automated bug test suite!'
], $buyerToken);
testAssert("22. Send Message from Buyer to Seller", $res['status'] === 200 && ($res['json']['success'] ?? false) === true, "Status: {$res['status']}");

$res = apiCall('GET', '/messages/threads', null, $sellerToken);
testAssert("23. Seller Fetches Inbox Threads", $res['status'] === 200 && count($res['json']['data'] ?? []) >= 1, "Status: {$res['status']}");

$res = apiCall('POST', '/reviews', [
    'seller_id' => 2,
    'rating' => 5,
    'comment' => 'Automated test 5-star review - pristine quality.',
    'material_title' => 'Recycled HDPE Plastic Granules'
], $buyerToken);
testAssert("24. Submit Review", $res['status'] === 200 && ($res['json']['success'] ?? false) === true, "Status: {$res['status']}");

$res = apiCall('GET', '/reviews/2');
testAssert("25. Fetch Seller Reviews List", $res['status'] === 200 && count($res['json']['data'] ?? []) >= 1, "Status: {$res['status']}");

$res = apiCall('POST', '/payouts', [
    'amount' => 15000.00,
    'bank_name' => 'Commercial Bank of Ceylon',
    'account_no' => '8004928172',
    'account_holder' => 'EcoPlast Lanka Pvt Ltd',
    'branch' => 'Colombo Fort'
], $sellerToken);
$payoutId = $res['json']['data']['id'] ?? null;
testAssert("26. Seller Requests Bank Payout", $res['status'] === 200 && !empty($payoutId), "Status: {$res['status']}");

$res = apiCall('PATCH', "/payouts/{$payoutId}/status", ['status' => 'completed'], $adminToken);
testAssert("27. Admin Approves Payout", $res['status'] === 200 && ($res['json']['success'] ?? false) === true, "Status: {$res['status']}");

$res = apiCall('GET', '/promotions');
testAssert("28. Public Promotions List", $res['status'] === 200 && count($res['json']['data'] ?? []) >= 2, "Status: {$res['status']}");

$res = apiCall('GET', '/admin/overview', null, $adminToken);
$overview = $res['json']['data'] ?? [];
$validOverview = ($overview['totalUsers'] ?? 0) >= 3 &&
                 ($overview['totalMaterials'] ?? 0) >= 4 &&
                 ($overview['totalOrders'] ?? 0) >= 1 &&
                 ($overview['platformCommissionEarned'] ?? 0) >= 540.00;
testAssert("29. Admin Platform Financial Analytics", $res['status'] === 200 && $validOverview, "Commission: {$overview['platformCommissionEarned']}");

$res = apiCall('DELETE', "/materials/{$createdMaterialId}", null, $sellerToken);
testAssert("30. Delete Test Material Listing", $res['status'] === 200 && ($res['json']['success'] ?? false) === true, "Status: {$res['status']}");

try {
    require_once __DIR__ . '/../config/Database.php';
    $db = (new Database())->getConnection();
    if (!empty($createdOrderId)) {
        $db->prepare("DELETE FROM orders WHERE id = :id")->execute([':id' => $createdOrderId]);
    }
    $db->exec("DELETE FROM users WHERE email LIKE 'testuser\\_%@revalora.lk'");
    $db->exec("DELETE FROM reviews WHERE comment LIKE 'Automated test%'");
    $db->exec("DELETE FROM messages WHERE text LIKE '%automated bug test%'");
    $db->exec("DELETE FROM seller_withdrawals WHERE bank_name='Commercial Bank of Ceylon'");
    $db->exec("UPDATE materials SET stock=2400 WHERE id=101");
    $db->exec("UPDATE users SET name='EcoPlast Lanka Pvt Ltd', rating=4.9, review_count=38, phone='+94 77 123 4567' WHERE id=2");
} catch (Exception $e) {}

echo "\n=================================================================\n";
echo "                      TEST SUMMARY REPORT                        \n";
echo "=================================================================\n";
echo "Total Tests Run : " . ($passed + $failed) . "\n";
echo "Passed          : {$passed}\n";
echo "Failed          : {$failed}\n";
echo "Success Rate    : " . round(($passed / ($passed + $failed)) * 100, 2) . "%\n";
echo "=================================================================\n";

if ($failed === 0) {
    echo "\n>>> ALL 30 ENDPOINT & BUSINESS LOGIC TESTS PASSED PERFECTLY! <<<\n";
    exit(0);
} else {
    echo "\n>>> SOME TESTS FAILED! PLEASE CHECK THE LOG ABOVE. <<<\n";
    exit(1);
}
