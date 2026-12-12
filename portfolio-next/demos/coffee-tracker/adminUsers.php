<?php

/*
 * adminUsers.php: admin-only page to list users, delete them, and
 * promote or demote admins.
 */
require __DIR__ . '/includes/db_connect.php';
/** @var PDO $pdo */

require __DIR__ . '/includes/auth.php';
requireAdmin();

$currentUserId = (int) $_SESSION['userID'];
$errors = [];
$savedMessage = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!csrfValid()) {
        $_SESSION['errMessage'] = "Your form expired. Please try again.<br><a href='adminUsers.php'>Back to Users</a>";
        header('Location: errors.php');
        exit();
    }

    $action = post('action');
    $targetId = filter_var(post('userID'), FILTER_VALIDATE_INT);

    if ($targetId === false) {
        $errors[] = 'Invalid user.';
    } elseif ($targetId === $currentUserId) {
        $errors[] = 'You cannot change your own account here.';
    } elseif (!in_array($action, ['delete', 'makeAdmin', 'removeAdmin'], true)) {
        $errors[] = 'Unknown action.';
    }

    if (!$errors) {
        try {
            $stmt = $pdo->prepare('SELECT username, isAdmin FROM tblUser WHERE userID = :userID');
            $stmt->execute([':userID' => $targetId]);
            $target = $stmt->fetch(PDO::FETCH_ASSOC);

            // safety net: never remove the last admin, even if the session is stale
            $adminCount = (int) $pdo->query('SELECT COUNT(*) FROM tblUser WHERE isAdmin = 1')->fetchColumn();

            if (!$target) {
                $errors[] = 'That user no longer exists.';
            } elseif ($target['isAdmin'] && $adminCount <= 1 && $action !== 'makeAdmin') {
                $errors[] = 'You cannot remove the last admin.';
            } elseif ($action === 'delete') {
                // ON DELETE CASCADE removes this user's coffees, brews and bag photos
                $stmt = $pdo->prepare('DELETE FROM tblUser WHERE userID = :userID');
                $stmt->execute([':userID' => $targetId]);
                $savedMessage = 'Deleted ' . $target['username'] . ' and all of their data.';
            } else {
                $newRole = $action === 'makeAdmin' ? 1 : 0;
                $stmt = $pdo->prepare('UPDATE tblUser SET isAdmin = :isAdmin WHERE userID = :userID');
                $stmt->execute([':isAdmin' => $newRole, ':userID' => $targetId]);
                $savedMessage = 'Updated the role for ' . $target['username'] . '.';
            }
        } catch (PDOException $e) {
            error_log($e->getMessage());
            $_SESSION['errMessage'] = "Sorry, that change couldn't be saved.<br><a href='adminUsers.php'>Back to Users</a>";
            header('Location: errors.php');
            exit();
        }
    }
}

// never select the password column on this page
$users = $pdo->query(
    'SELECT userID, firstName, lastName, username, isAdmin
     FROM tblUser
     ORDER BY userID'
)->fetchAll(PDO::FETCH_ASSOC);
?>
<!doctype html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <link rel="stylesheet" href="assets/coffee.css">
    <title>Manage Users</title>
</head>
<body>

<?php
$activePage = 'admin';
require __DIR__ . '/includes/brewNav.php';
?>

<main>
    <div class="page-head">
        <h1>Manage users</h1>
        <p class="admin-link"><a href="admin.php">Brew method defaults</a></p>
    </div>

    <?php if ($savedMessage !== '') : ?>
        <div class="panel"><p><?= e($savedMessage) ?></p></div>
    <?php endif; ?>

    <?php if ($errors) : ?>
        <div class="panel error"><ul>
                <?php foreach ($errors as $err) : ?><li><?= e($err) ?></li><?php endforeach; ?>
            </ul></div>
    <?php endif; ?>

    <div class="panel">
        <table>
            <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Username</th>
                <th>Role</th>
                <th>Actions</th>
            </tr>
            <?php foreach ($users as $user) : ?>
                <tr>
                    <td><?= e($user['userID']) ?></td>
                    <td><?= e($user['firstName'] . ' ' . $user['lastName']) ?></td>
                    <td><?= e($user['username']) ?></td>
                    <td><?= $user['isAdmin'] ? 'Admin' : 'User' ?></td>
                    <td>
                        <?php if ((int) $user['userID'] === $currentUserId) : ?>
                            (you)
                        <?php else : ?>
                            <form action="adminUsers.php" method="POST" style="display:inline">
                                <?= csrfField() ?>
                                <input type="hidden" name="userID" value="<?= e($user['userID']) ?>">
                                <input type="hidden" name="action" value="<?= $user['isAdmin'] ? 'removeAdmin' : 'makeAdmin' ?>">
                                <button type="submit" class="btn">
                                    <?= $user['isAdmin'] ? 'Remove admin' : 'Make admin' ?>
                                </button>
                            </form>
                            <form action="adminUsers.php" method="POST" style="display:inline"
                                  onsubmit="return confirm('Delete this user and ALL of their coffees, brews and photos?');">
                                <?= csrfField() ?>
                                <input type="hidden" name="userID" value="<?= e($user['userID']) ?>">
                                <input type="hidden" name="action" value="delete">
                                <button type="submit" class="btn">Delete</button>
                            </form>
                        <?php endif; ?>
                    </td>
                </tr>
            <?php endforeach; ?>
        </table>
    </div>
</main>
</body>
</html>