<?php
// Admin-only: flips isFeatured on one of the admin's own coffees.
require __DIR__ . '/includes/db_connect.php';
/** @var PDO $pdo */

require __DIR__ . '/includes/auth.php';
requireAdmin();

if ($_SERVER['REQUEST_METHOD'] !== 'POST' || !csrfValid()) {
    $_SESSION['errMessage'] = "Your form expired. Please try again.<br><a href='coffees.php'>Back to coffees</a>";
    header('Location: errors.php');
    exit();
}

$coffeeId = filter_var(post('coffeeId'), FILTER_VALIDATE_INT);

if ($coffeeId === false) {
    header('Location: coffees.php');
    exit();
}

try {
    // 1 - isFeatured flips 0 to 1 and 1 to 0; userID keeps it to the admin's own coffees
    $stmt = $pdo->prepare(
        'UPDATE tblCoffee
         SET isFeatured = 1 - isFeatured
         WHERE coffeeId = :coffeeId AND userID = :uid'
    );
    $stmt->execute([
        ':coffeeId' => $coffeeId,
        ':uid'      => $_SESSION['userID'],
    ]);
} catch (PDOException $e) {
    error_log($e->getMessage());
    $_SESSION['errMessage'] = "Sorry, that couldn't be updated.<br><a href='coffees.php'>Back to coffees</a>";
    header('Location: errors.php');
    exit();
}

header('Location: coffees.php');
exit();
