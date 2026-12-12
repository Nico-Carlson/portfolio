<?php
require __DIR__ . '/includes/db_connect.php';
/** @var PDO $pdo */

require __DIR__ . '/includes/auth.php';
requireLogin();

$coffeeId = filter_input(INPUT_GET, 'id', FILTER_VALIDATE_INT);
if ($coffeeId === false || $coffeeId === null || $coffeeId <= 0) {
    http_response_code(400);
    exit();
}

$stmt = $pdo->prepare(
    'SELECT i.mimeType, i.byteSize, i.imageData
     FROM tblCoffeeImage i
     INNER JOIN tblCoffee c ON c.coffeeId = i.coffeeId
     WHERE i.coffeeId = :coffeeId AND (c.userID = :uid OR c.isFeatured = 1)'
);
$stmt->execute([
    ':coffeeId' => $coffeeId,
    ':uid'      => $_SESSION['userID'],
]);
$image = $stmt->fetch(PDO::FETCH_ASSOC);

if (!$image) {
    http_response_code(404);
    exit();
}

$allowedMimes = ['image/jpeg', 'image/png', 'image/webp'];
if (!in_array($image['mimeType'], $allowedMimes, true)) {
    http_response_code(415);
    exit();
}

header('Content-Type: ' . $image['mimeType']);
header('Content-Length: ' . (int) $image['byteSize']);
header('X-Content-Type-Options: nosniff');
header('Cache-Control: private, max-age=3600');

echo $image['imageData'];
exit();