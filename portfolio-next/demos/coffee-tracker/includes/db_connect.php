<?php

declare(strict_types=1);

$host = getenv('COFFEE_DB_HOST') ?: '127.0.0.1';
$db = getenv('COFFEE_DB_NAME') ?: 'coffee_tracker';
$user = getenv('COFFEE_DB_USER') ?: 'coffee_tracker';
$pass = getenv('COFFEE_DB_PASSWORD') ?: '';
$charset = 'utf8mb4';

$dsn = "mysql:host=$host;dbname=$db;charset=$charset";
$options = [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    PDO::ATTR_EMULATE_PREPARES => false,
];

try {
    $pdo = new PDO($dsn, $user, $pass, $options);
} catch (PDOException $e) {
    error_log('Coffee Tracker database connection failed: ' . $e->getMessage());
    http_response_code(503);
    exit('Coffee Tracker is temporarily unavailable.');
}

session_set_cookie_params([
    'samesite' => 'Lax',
    'httponly' => true,
    'secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
]);

session_start();
require_once __DIR__ . '/helpers.php';
