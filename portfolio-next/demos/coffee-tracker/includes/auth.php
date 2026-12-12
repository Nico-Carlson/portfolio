<?php

// $toRoot = path from the calling script back to the project root.
//   root pages:           requireLogin();
//   scripts in a folder:  requireLogin('../');
function requireLogin(string $toRoot = ''): void
{
    if (empty($_SESSION['loginStatus']) || empty($_SESSION['userID'])) {
        header('Location: ' . $toRoot . 'index.php?error=falseLoginStatus');
        exit();
    }
}

function requireAdmin(string $toRoot = ''): void
{
    requireLogin($toRoot);

    if (empty($_SESSION['isAdmin'])) {
        $_SESSION['errMessage'] = '<h3>Admin access required.</h3>';
        header('Location: ' . $toRoot . 'errors.php');
        exit();
    }
}