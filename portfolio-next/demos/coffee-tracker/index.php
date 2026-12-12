<?php

/*
 * index.php: public landing page.
 * Introduces the site, explains how to get started, and links to
 * Create Account and Login.
 */

// require db_connection (also starts the session)
require __DIR__ . '/includes/db_connect.php';
/** @var PDO $pdo */

// if the user was sent here after trying to view a members page while logged out, show a specific error
$errormessage = '';
if (isset($_GET['error']) && $_GET['error'] === 'falseLoginStatus') {
    $errormessage = '<p class="error">You are not logged in yet. Please log in first or make a new user.</p>';
}
?>

<!doctype html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <link rel="stylesheet" href="assets/coffee.css">
    <title>Coffee Tracker</title>
</head>
<body>
<main class="center">
    <?php require __DIR__ . '/includes/signInNav.php'; ?>

    <div class="page-head">
        <h1>Coffee Tracker</h1>
        <p>A pour over journal for the coffees you love, and what you learn from every cup.</p>
    </div>

    <?php echo $errormessage; ?>

    <div class="cta-row">
        <a class="btn" href="newUser.php">Create account</a>
        <a class="btn btn-outline" href="login.php">Log in</a>
    </div>

    <div class="info-grid">
        <div class="info-card light">
            <h3>Save your coffees</h3>
            <p>Keep every bag you buy, with the roaster, roast, process and a photo.</p>
        </div>
        <div class="info-card medium">
            <h3>Log every brew</h3>
            <p>Record the method, grams, water, time and a rating while it's fresh.</p>
        </div>
        <div class="info-card dark">
            <h3>See what works</h3>
            <p>The dashboard turns your brews into average rating, brew ratio and flow rate.</p>
        </div>
    </div>

    <h2 class="section-title">How to get started</h2>
    <ol class="steps">
        <li>Create an account and log in.</li>
        <li>Add a coffee, with an optional photo of the bag.</li>
        <li>Log a brew: method, grams, water, time and a rating.</li>
        <li>Review your brew history and your metrics.</li>
        <li>Browse the Library for coffees picked by the admin.</li>
    </ol>
</main>
</body>
</html>