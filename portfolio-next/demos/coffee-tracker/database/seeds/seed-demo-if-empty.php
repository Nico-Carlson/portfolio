<?php

declare(strict_types=1);

$host = getenv('COFFEE_DB_HOST') ?: '127.0.0.1';
$db = getenv('COFFEE_DB_NAME') ?: 'coffee_tracker';
$user = getenv('COFFEE_DB_USER') ?: 'coffee_tracker';
$pass = getenv('COFFEE_DB_PASSWORD') ?: '';
$pdo = new PDO(
    "mysql:host=$host;dbname=$db;charset=utf8mb4",
    $user,
    $pass,
    [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]
);

$stmt = $pdo->prepare('SELECT COUNT(*) FROM tblUser WHERE username = :username');
$stmt->execute([':username' => 'demo']);

if ((int) $stmt->fetchColumn() === 0) {
    require __DIR__ . '/DemoSeeder.php';
}
