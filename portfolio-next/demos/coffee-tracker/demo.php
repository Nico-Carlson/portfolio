<?php

declare(strict_types=1);

require __DIR__ . '/includes/db_connect.php';

$stmt = $pdo->prepare(
    'SELECT userID, username, isAdmin FROM tblUser WHERE username = :username'
);
$stmt->execute([':username' => 'demo']);
$user = $stmt->fetch();

if (!$user) {
    http_response_code(503);
    exit('The Coffee Tracker demo account is not available.');
}

session_regenerate_id(true);
$_SESSION['loginStatus'] = true;
$_SESSION['userID'] = (int) $user['userID'];
$_SESSION['username'] = $user['username'];
$_SESSION['isAdmin'] = (bool) $user['isAdmin'];

header('Location: coffees.php');
exit();
