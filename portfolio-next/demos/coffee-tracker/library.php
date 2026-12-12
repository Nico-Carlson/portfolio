<?php
// Coffee Library: every logged-in user sees the coffees the admin has featured.
require __DIR__ . '/includes/db_connect.php';
/** @var PDO $pdo */

require __DIR__ . '/includes/auth.php';
requireLogin();

// keyword search: matches against the coffee name
$searchTerm = trim($_GET['q'] ?? '');

try {
    $sql = 'SELECT c.coffeeId, c.coffeeName, c.roaster, c.roast, c.process, c.notes,
                   MAX(i.imageId) IS NOT NULL AS hasImage
            FROM tblCoffee c
            LEFT JOIN tblCoffeeImage i ON i.coffeeId = c.coffeeId
            WHERE c.isFeatured = 1';
    $params = [];

    if ($searchTerm !== '') {
        $sql .= ' AND c.coffeeName LIKE :searchTerm';
        $params[':searchTerm'] = '%' . $searchTerm . '%';
    }

    $sql .= ' GROUP BY c.coffeeId ORDER BY c.coffeeName';

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $featuredCoffees = $stmt->fetchAll();
} catch (PDOException $e) {
    error_log($e->getMessage());
    $_SESSION['errMessage'] = "Sorry, the library couldn't be loaded.<br><a href='library.php'>Library</a>";
    header('Location: errors.php');
    exit();
}

$roastClass = ['Light' => 'light', 'Medium' => 'medium', 'Dark' => 'dark'];
?>
    <!doctype html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <link rel="stylesheet" href="assets/coffee.css">
        <title>Coffee Library</title>
    </head>
<body>
<?php
$activePage = 'library';
require __DIR__ . '/includes/brewNav.php';
?>

    <main>
        <div class="page-head">
            <h1>Coffee Library</h1>
            <p>Coffees the admin has picked to show off.</p>
        </div>

        <form method="get" action="library.php" class="panel">
            <div class="field">
                <label for="q">Search by coffee name</label>
                <input type="text" id="q" name="q" value="<?= e($searchTerm) ?>">
            </div>
            <div class="form-actions">
                <button type="submit" class="btn">Search</button>
            </div>
        </form>

        <div class="bag-grid">
            <?php foreach ($featuredCoffees as $c) : ?>
                <article class="bag <?= $roastClass[$c['roast']] ?? 'dark' ?>">
                    <div class="bag-head">
                        <h2><?= e($c['coffeeName']) ?></h2>
                        <p class="roaster"><?= e($c['roaster']) ?></p>
                    </div>

                    <?php if (!empty($c['hasImage'])) : ?>
                        <img class="bag-photo" src="image.php?id=<?= (int) $c['coffeeId'] ?>" alt="<?= e($c['coffeeName']) ?> bag">
                    <?php endif; ?>

                    <dl class="bag-meta">
                        <div><dt>Roast</dt><dd><?= e($c['roast']) ?></dd></div>
                        <div><dt>Process</dt><dd><?= e($c['process']) ?></dd></div>
                    </dl>

                    <?php if ($c['notes'] !== '' && $c['notes'] !== null) : ?>
                        <p class="bag-notes"><?= e($c['notes']) ?></p>
                    <?php endif; ?>
                </article>
            <?php endforeach; ?>
        </div>

        <?php if (!$featuredCoffees) : ?>
            <p>No featured coffees found.</p>
        <?php endif; ?>
    </main>
</body>
