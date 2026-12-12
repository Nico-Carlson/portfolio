<?php
require __DIR__ . '/includes/db_connect.php';
/** @var PDO $pdo */

require __DIR__ . '/includes/auth.php';
requireAdmin();

$grinds = ['Fine', 'Medium-fine', 'Medium', 'Medium-coarse', 'Coarse'];
$errors = [];
$savedMessage = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!csrfValid()) {
        $_SESSION['errMessage'] = "Your form expired. Please try again.<br><a href='admin.php'>Back to Admin</a>";
        header('Location: errors.php');
        exit();
    }

    $methodId = filter_var(post('methodId'), FILTER_VALIDATE_INT);
    $coffeeGrams = filter_var(post('defaultCoffeeGrams'), FILTER_VALIDATE_INT, ['options' => ['min_range' => 1, 'max_range' => 200]]);
    $waterGrams = filter_var(post('defaultWaterGrams'), FILTER_VALIDATE_INT, ['options' => ['min_range' => 1, 'max_range' => 5000]]);
    $waterTemp = filter_var(post('defaultWaterTemp'), FILTER_VALIDATE_INT, ['options' => ['min_range' => 100, 'max_range' => 220]]);
    $grindSize = post('defaultGrindSize');
    $bloomTime = filter_var(post('defaultBloomTime'), FILTER_VALIDATE_INT, ['options' => ['min_range' => 0, 'max_range' => 300]]);
    $totalSeconds = parseBrewTime(post('defaultTotalTime'));

    if ($methodId === false) {
        $errors[] = 'Invalid brew method.';
    }
    if ($coffeeGrams === false) {
        $errors[] = 'Default coffee grams must be 1 to 200.';
    }
    if ($waterGrams === false) {
        $errors[] = 'Default water grams must be 1 to 5000.';
    }
    if ($waterTemp === false) {
        $errors[] = 'Default water temp must be 100 to 220.';
    }
    if (!in_array($grindSize, $grinds, true)) {
        $errors[] = 'Pick a valid default grind size.';
    }
    if ($bloomTime === false) {
        $errors[] = 'Default bloom time must be 0 to 300.';
    }
    if ($totalSeconds === null) {
        $errors[] = 'Default total time must look like 3:00.';
    }

    if (!$errors) {
        try {
            $stmt = $pdo->prepare(
                'UPDATE tblMethod
                 SET defaultCoffeeGrams = :coffeeGrams,
                     defaultWaterGrams = :waterGrams,
                     defaultWaterTemp = :waterTemp,
                     defaultGrindSize = :grindSize,
                     defaultBloomTime = :bloomTime,
                     defaultTotalSeconds = :totalSeconds
                 WHERE methodId = :methodId'
            );
            $stmt->execute([
                ':coffeeGrams'  => $coffeeGrams,
                ':waterGrams'   => $waterGrams,
                ':waterTemp'    => $waterTemp,
                ':grindSize'    => $grindSize,
                ':bloomTime'    => $bloomTime,
                ':totalSeconds' => $totalSeconds,
                ':methodId'     => $methodId,
            ]);
            $savedMessage = 'Method defaults updated.';
        } catch (PDOException $e) {
            error_log($e->getMessage());
            $_SESSION['errMessage'] = "Sorry, method defaults couldn't be saved.<br><a href='admin.php'>Back to Admin</a>";
            header('Location: errors.php');
            exit();
        }
    }
}

$methods = $pdo->query(
    'SELECT methodId, methodName, defaultCoffeeGrams, defaultWaterGrams,
            defaultWaterTemp, defaultGrindSize, defaultBloomTime, defaultTotalSeconds
     FROM tblMethod
     ORDER BY methodId'
)->fetchAll(PDO::FETCH_ASSOC);
?>
<!doctype html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <link rel="stylesheet" href="assets/coffee.css">
    <title>Admin Settings</title>
</head>
<body>

<?php
$activePage = 'admin';
require __DIR__ . '/includes/brewNav.php';
?>

<main>
    <div class="page-head">
        <h1>Admin settings</h1>
        <p class="admin-link"><a href="adminUsers.php">Manage users</a></p>
        <p>Configure default brew parameters for each brew method.</p>
    </div>

    <?php if ($savedMessage !== '') : ?>
        <div class="panel"><p><?= e($savedMessage) ?></p></div>
    <?php endif; ?>

    <?php if ($errors) : ?>
        <div class="panel error"><ul>
                <?php foreach ($errors as $err) : ?><li><?= e($err) ?></li><?php endforeach; ?>
            </ul></div>
    <?php endif; ?>

    <?php foreach ($methods as $method) : ?>
        <form class="panel" action="admin.php" method="POST">
            <?= csrfField() ?>
            <input type="hidden" name="methodId" value="<?= e($method['methodId']) ?>">
            <h2><?= e($method['methodName']) ?></h2>
            <div class="form-grid">
                <div class="field">
                    <label for="coffee-<?= e($method['methodId']) ?>">Coffee (g)</label>
                    <input type="number" id="coffee-<?= e($method['methodId']) ?>" name="defaultCoffeeGrams" value="<?= e($method['defaultCoffeeGrams']) ?>">
                </div>

                <div class="field">
                    <label for="water-<?= e($method['methodId']) ?>">Water (g)</label>
                    <input type="number" id="water-<?= e($method['methodId']) ?>" name="defaultWaterGrams" value="<?= e($method['defaultWaterGrams']) ?>">
                </div>

                <div class="field">
                    <label for="temp-<?= e($method['methodId']) ?>">Water temp (°F)</label>
                    <input type="number" id="temp-<?= e($method['methodId']) ?>" name="defaultWaterTemp" value="<?= e($method['defaultWaterTemp']) ?>">
                </div>

                <div class="field">
                    <label for="grind-<?= e($method['methodId']) ?>">Grind size</label>
                    <select id="grind-<?= e($method['methodId']) ?>" name="defaultGrindSize">
                        <?php foreach ($grinds as $g) : ?>
                            <option value="<?= e($g) ?>" <?= $method['defaultGrindSize'] === $g ? 'selected' : '' ?>><?= e($g) ?></option>
                        <?php endforeach; ?>
                    </select>
                </div>

                <div class="field">
                    <label for="bloom-<?= e($method['methodId']) ?>">Bloom (s)</label>
                    <input type="number" id="bloom-<?= e($method['methodId']) ?>" name="defaultBloomTime" value="<?= e($method['defaultBloomTime']) ?>">
                </div>

                <div class="field">
                    <label for="time-<?= e($method['methodId']) ?>">Total time</label>
                    <input type="text" id="time-<?= e($method['methodId']) ?>" name="defaultTotalTime" value="<?= e(formatBrewTime((int) $method['defaultTotalSeconds'])) ?>">
                </div>
            </div>

            <div class="form-actions">
                <button type="submit" class="btn">Save <?= e($method['methodName']) ?></button>
            </div>
        </form>
    <?php endforeach; ?>
</main>
</body>
</html>