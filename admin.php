<?php
// admin.php
require_once __DIR__ . '/db.php';

$flash = '';
$error = '';
$active_tab = $_GET['tab'] ?? 'projects';

// Handle Logout
if (isset($_GET['action']) && $_GET['action'] === 'logout') {
    $_SESSION = [];
    session_destroy();
    header('Location: admin.php');
    exit;
}

// Handle Login
if ($_SERVER['REQUEST_METHOD'] === 'POST' && ($_POST['form_type'] ?? '') === 'login') {
    if (!verify_csrf($_POST['csrf_token'] ?? '')) {
        $error = 'Invalid session token. Please reload.';
    } else {
        $username = trim($_POST['username'] ?? '');
        $password = $_POST['password'] ?? '';

        $stmt = $pdo->prepare("SELECT id, password_hash FROM admins WHERE username = :u LIMIT 1");
        $stmt->execute([':u' => $username]);
        $admin = $stmt->fetch();

        if ($admin && password_verify($password, $admin['password_hash'])) {
            session_regenerate_id(true);
            $_SESSION['admin_id'] = $admin['id'];
            header('Location: admin.php');
            exit;
        } else {
            $error = 'Invalid username or password.';
        }
    }
}

$is_logged_in = !empty($_SESSION['admin_id']);

// Process Authenticated Admin Actions
if ($is_logged_in && $_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!verify_csrf($_POST['csrf_token'] ?? '')) {
        $error = 'CSRF validation failed.';
    } else {
        $form_type = $_POST['form_type'] ?? '';

        // 1. Update Bio, Skills & Profile Image
        if ($form_type === 'update_bio') {
            $active_tab = 'bio';
            $fields = ['name', 'headline', 'location', 'email', 'github', 'linkedin', 'bio', 'education', 'certs', 'lang_list', 'tools_list', 'sys_list'];
            $stmt = $pdo->prepare("INSERT OR REPLACE INTO site_meta (meta_key, meta_value) VALUES (:k, :v)");
            foreach ($fields as $f) {
                if (isset($_POST[$f])) {
                    $stmt->execute([':k' => $f, ':v' => trim($_POST[$f])]);
                }
            }

            if (!empty($_FILES['avatar_file']['tmp_name']) && $_FILES['avatar_file']['error'] === UPLOAD_ERR_OK) {
                $finfo = new finfo(FILEINFO_MIME_TYPE);
                $mime = $finfo->file($_FILES['avatar_file']['tmp_name']);
                $allowed = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];

                if (isset($allowed[$mime]) && $_FILES['avatar_file']['size'] <= 4 * 1024 * 1024) {
                    $filename = 'avatar_' . bin2hex(random_bytes(8)) . '.' . $allowed[$mime];
                    $dest = __DIR__ . '/uploads/' . $filename;
                    if (move_uploaded_file($_FILES['avatar_file']['tmp_name'], $dest)) {
                        $stmt->execute([':k' => 'avatar_url', ':v' => 'uploads/' . $filename]);
                    }
                } else {
                    $error = 'Invalid image format or file larger than 4MB.';
                }
            } elseif (isset($_POST['avatar_url_text']) && $_POST['avatar_url_text'] !== '') {
                $stmt->execute([':k' => 'avatar_url', ':v' => trim($_POST['avatar_url_text'])]);
            }

            if (!$error) {
                $flash = 'Bio and site metadata updated.';
            }
        }

        // 2. Add or Edit Project
        if ($form_type === 'save_project') {
            $active_tab  = 'projects';
            $id          = (int)($_POST['project_id'] ?? 0);
            $title       = trim($_POST['title'] ?? '');
            $subtitle    = trim($_POST['subtitle'] ?? '');
            $tags        = trim($_POST['tags'] ?? '');
            $github_url  = trim($_POST['github_url'] ?? '');
            $embed_url   = trim($_POST['embed_url'] ?? '');
            $description = trim($_POST['description'] ?? '');
            $sort_order  = (int)($_POST['sort_order'] ?? 0);

            if ($title === '') {
                $error = 'Project title is required.';
            } elseif ($id > 0) {
                $stmt = $pdo->prepare("
                    UPDATE projects
                    SET title = :title, subtitle = :subtitle, tags = :tags,
                        github_url = :github_url, embed_url = :embed_url,
                        description = :description, sort_order = :sort_order
                    WHERE id = :id
                ");
                $stmt->execute([
                    ':title' => $title, ':subtitle' => $subtitle, ':tags' => $tags,
                    ':github_url' => $github_url, ':embed_url' => $embed_url,
                    ':description' => $description, ':sort_order' => $sort_order, ':id' => $id
                ]);
                $flash = 'Project updated.';
            } else {
                $stmt = $pdo->prepare("
                    INSERT INTO projects (title, subtitle, tags, github_url, embed_url, description, sort_order)
                    VALUES (:title, :subtitle, :tags, :github_url, :embed_url, :description, :sort_order)
                ");
                $stmt->execute([
                    ':title' => $title, ':subtitle' => $subtitle, ':tags' => $tags,
                    ':github_url' => $github_url, ':embed_url' => $embed_url,
                    ':description' => $description, ':sort_order' => $sort_order
                ]);
                $flash = 'New project added.';
            }
        }

        // 3. Delete Project
        if ($form_type === 'delete_project') {
            $active_tab = 'projects';
            $id = (int)($_POST['project_id'] ?? 0);
            $stmt = $pdo->prepare("DELETE FROM projects WHERE id = :id");
            $stmt->execute([':id' => $id]);
            $flash = 'Project deleted.';
        }

        // 4. One-Click Sync from GitHub API
        if ($form_type === 'sync_github') {
            $active_tab = 'sync';
            $gh_user = trim($_POST['gh_username'] ?? 'Nico-Carlson');
            $api_url = "https://api.github.com/users/" . rawurlencode($gh_user) . "/repos?per_page=100&sort=updated";
            $ctx = stream_context_create([
                'http' => [
                    'method' => 'GET',
                    'header' => "User-Agent: NicoCarlson-Portfolio-Sync\r\nAccept: application/vnd.github.v3+json\r\n",
                    'timeout' => 10
                ]
            ]);
            $json = @file_get_contents($api_url, false, $ctx);
            if ($json === false) {
                $error = 'Could not reach GitHub API. Check server internet connection.';
            } else {
                $repos = json_decode($json, true);
                if (is_array($repos)) {
                    $imported = 0;
                    $check = $pdo->prepare("SELECT COUNT(*) FROM projects WHERE github_url = :url");
                    $insert = $pdo->prepare("
                        INSERT INTO projects (title, subtitle, tags, github_url, embed_url, description, sort_order)
                        VALUES (:title, :subtitle, :tags, :github_url, :embed_url, :description, :sort_order)
                    ");

                    foreach ($repos as $r) {
                        if (!empty($r['fork'])) continue;
                        $html_url = $r['html_url'] ?? '';
                        $check->execute([':url' => $html_url]);
                        if ((int)$check->fetchColumn() === 0) {
                            $lang = $r['language'] ?: 'Repository';
                            $desc = $r['description'] ?: 'GitHub repository maintained by ' . $gh_user . '.';
                            $embed = !empty($r['homepage']) ? $r['homepage'] : '';
                            $insert->execute([
                                ':title'       => $r['name'],
                                ':subtitle'    => $desc,
                                ':tags'        => $lang . ', GitHub',
                                ':github_url'  => $html_url,
                                ':embed_url'   => $embed,
                                ':description' => "Repository: " . $r['full_name'] . "\nPrimary Language: " . $lang . "\n\n" . $desc,
                                ':sort_order'  => 10
                            ]);
                            $imported++;
                        }
                    }
                    $flash = "GitHub Sync complete: {$imported} new repositories imported.";
                    $active_tab = 'projects';
                }
            }
        }

        // 5. Update Admin Password
        if ($form_type === 'change_password') {
            $active_tab = 'sync';
            $new_pass = $_POST['new_password'] ?? '';
            if (strlen($new_pass) < 8) {
                $error = 'Password must be at least 8 characters.';
            } else {
                $hash = password_hash($new_pass, PASSWORD_BCRYPT, ['cost' => 12]);
                $stmt = $pdo->prepare("UPDATE admins SET password_hash = :h WHERE id = :id");
                $stmt->execute([':h' => $hash, ':id' => $_SESSION['admin_id']]);
                $flash = 'Admin password updated with Bcrypt (cost 12).';
            }
        }
    }
}

$meta = get_site_meta($pdo);
$projects = $pdo->query("SELECT * FROM projects ORDER BY sort_order ASC, id DESC")->fetchAll();
$edit_project = null;
if ($is_logged_in && isset($_GET['edit'])) {
    $active_tab = 'projects';
    $stmt = $pdo->prepare("SELECT * FROM projects WHERE id = :id");
    $stmt->execute([':id' => (int)$_GET['edit']]);
    $edit_project = $stmt->fetch();
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Portfolio Admin GUI</title>
    <link rel="stylesheet" href="style.css">
</head>
<body>

    <header class="top-nav">
        <div class="container nav-inner">
            <a href="index.php" class="brand-logo">
                <span class="brand-dot"></span> ← Back to Live Portfolio
            </a>
            <?php if ($is_logged_in): ?>
                <a href="admin.php?action=logout" class="btn btn-outline btn-sm">Sign Out</a>
            <?php endif; ?>
        </div>
    </header>

    <main class="container admin-container">
        <?php if ($flash): ?>
            <div class="alert alert-success"><?= e($flash) ?></div>
        <?php endif; ?>
        <?php if ($error): ?>
            <div class="alert alert-error"><?= e($error) ?></div>
        <?php endif; ?>

        <?php if (!$is_logged_in): ?>
            <section class="module login-card">
                <h2>Admin Sign In</h2>
                <p class="card-subtitle">Sign in to manage projects, embeds, and profile details.</p>
                <form method="post" action="admin.php" class="admin-form">
                    <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
                    <input type="hidden" name="form_type" value="login">
                    <label>Username
                        <input type="text" name="username" required autofocus>
                    </label>
                    <label>Password
                        <input type="password" name="password" required>
                    </label>
                    <button type="submit" class="btn btn-navy">Sign In</button>
                </form>
            </section>
        <?php else: ?>

            <!-- Tab Bar -->
            <div class="admin-tabs">
                <button type="button" class="tab-btn <?= $active_tab === 'projects' ? 'active' : '' ?>" data-tab="projects">
                    Projects & Embeds (<?= count($projects) ?>)
                </button>
                <button type="button" class="tab-btn <?= $active_tab === 'bio' ? 'active' : '' ?>" data-tab="bio">
                    Bio, Avatar & Tech Stack
                </button>
                <button type="button" class="tab-btn <?= $active_tab === 'sync' ? 'active' : '' ?>" data-tab="sync">
                    GitHub Sync & Security
                </button>
            </div>

            <!-- TAB 1: PROJECTS (Default Top View) -->
            <div id="tab-projects" class="tab-panel <?= $active_tab === 'projects' ? 'active' : '' ?>">
                <section id="project-form" class="module" style="margin-bottom: 24px;">
                    <h2><?= $edit_project ? 'Editing Project: ' . e($edit_project['title']) : 'Add New Project Module' ?></h2>
                    <form method="post" action="admin.php" class="admin-form">
                        <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
                        <input type="hidden" name="form_type" value="save_project">
                        <input type="hidden" name="project_id" value="<?= (int)($edit_project['id'] ?? 0) ?>">

                        <div class="form-row-2">
                            <label>Project Title
                                <input type="text" name="title" value="<?= e($edit_project['title'] ?? '') ?>" required>
                            </label>
                            <label>Sort Order (lower numbers show first)
                                <input type="number" name="sort_order" value="<?= (int)($edit_project['sort_order'] ?? 1) ?>">
                            </label>
                        </div>

                        <div class="form-row-2">
                            <label>Short Subtitle (shown on card)
                                <input type="text" name="subtitle" value="<?= e($edit_project['subtitle'] ?? '') ?>" required>
                            </label>
                            <label>Comma-Separated Tags
                                <input type="text" name="tags" value="<?= e($edit_project['tags'] ?? '') ?>" placeholder="Java, Swing, Cellular Automata">
                            </label>
                        </div>

                        <div class="form-row-2">
                            <label>Interactive Embed URL (leave blank if none)
                                <input type="text" name="embed_url" value="<?= e($edit_project['embed_url'] ?? '') ?>" placeholder="demos/falling_sand/index.html">
                            </label>
                            <label>GitHub Repository URL
                                <input type="url" name="github_url" value="<?= e($edit_project['github_url'] ?? '') ?>" placeholder="https://github.com/Nico-Carlson/...">
                            </label>
                        </div>

                        <label>Architecture & Bullet Notes
                            <textarea name="description" rows="4"><?= e($edit_project['description'] ?? '') ?></textarea>
                        </label>

                        <div class="action-bar">
                            <button type="submit" class="btn btn-navy"><?= $edit_project ? 'Save Changes' : 'Add Project Module' ?></button>
                            <?php if ($edit_project): ?>
                                <a href="admin.php" class="btn btn-outline">Cancel Edit</a>
                            <?php endif; ?>
                        </div>
                    </form>
                </section>

                <section class="module">
                    <h2>Existing Project Modules</h2>
                    <div class="admin-table-wrap">
                        <table class="admin-table">
                            <thead>
                                <tr>
                                    <th>Order</th>
                                    <th>Title</th>
                                    <th>Embed URL</th>
                                    <th>GitHub</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                <?php foreach ($projects as $p): ?>
                                    <tr>
                                        <td><?= (int)$p['sort_order'] ?></td>
                                        <td><strong><?= e($p['title']) ?></strong><br><small><?= e($p['tags']) ?></small></td>
                                        <td><code><?= e($p['embed_url'] ?: '—') ?></code></td>
                                        <td>
                                            <?php if ($p['github_url']): ?>
                                                <a href="<?= e($p['github_url']) ?>" target="_blank" rel="noopener">Repo ↗</a>
                                            <?php endif; ?>
                                        </td>
                                        <td class="table-actions">
                                            <a href="admin.php?edit=<?= (int)$p['id'] ?>#project-form" class="btn btn-outline btn-sm">Edit</a>
                                            <form method="post" action="admin.php" onsubmit="return confirm('Delete this project?');" style="display:inline;">
                                                <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
                                                <input type="hidden" name="form_type" value="delete_project">
                                                <input type="hidden" name="project_id" value="<?= (int)$p['id'] ?>">
                                                <button type="submit" class="btn btn-danger btn-sm">Delete</button>
                                            </form>
                                        </td>
                                    </tr>
                                <?php endforeach; ?>
                            </tbody>
                        </table>
                    </div>
                </section>
            </div>

            <!-- TAB 2: BIO & STACK -->
            <div id="tab-bio" class="tab-panel <?= $active_tab === 'bio' ? 'active' : '' ?>">
                <section class="module">
                    <h2>Edit Bio & Profile</h2>
                    <form method="post" action="admin.php" enctype="multipart/form-data" class="admin-form">
                        <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
                        <input type="hidden" name="form_type" value="update_bio">

                        <div class="form-row-2">
                            <label>Full Name
                                <input type="text" name="name" value="<?= e($meta['name'] ?? '') ?>" required>
                            </label>
                            <label>Headline
                                <input type="text" name="headline" value="<?= e($meta['headline'] ?? '') ?>">
                            </label>
                        </div>

                        <div class="form-row-2">
                            <label>Location
                                <input type="text" name="location" value="<?= e($meta['location'] ?? '') ?>">
                            </label>
                            <label>Email
                                <input type="email" name="email" value="<?= e($meta['email'] ?? '') ?>">
                            </label>
                        </div>

                        <label>Bio Text
                            <textarea name="bio" rows="4"><?= e($meta['bio'] ?? '') ?></textarea>
                        </label>

                        <div class="form-row-2">
                            <label>Upload Profile Image (JPG/PNG/WebP)
                                <input type="file" name="avatar_file" accept="image/*">
                            </label>
                            <label>Or Profile Image Path
                                <input type="text" name="avatar_url_text" value="<?= e($meta['avatar_url'] ?? '') ?>" placeholder="uploads/avatar.jpg">
                            </label>
                        </div>

                        <div class="form-row-2">
                            <label>GitHub URL
                                <input type="url" name="github" value="<?= e($meta['github'] ?? '') ?>">
                            </label>
                            <label>LinkedIn URL
                                <input type="url" name="linkedin" value="<?= e($meta['linkedin'] ?? '') ?>">
                            </label>
                        </div>

                        <label>Languages
                            <input type="text" name="lang_list" value="<?= e($meta['lang_list'] ?? '') ?>">
                        </label>
                        <label>Databases & Tools
                            <input type="text" name="tools_list" value="<?= e($meta['tools_list'] ?? '') ?>">
                        </label>
                        <label>Platforms & Systems
                            <input type="text" name="sys_list" value="<?= e($meta['sys_list'] ?? '') ?>">
                        </label>
                        <label>Education
                            <input type="text" name="education" value="<?= e($meta['education'] ?? '') ?>">
                        </label>
                        <label>Certifications
                            <input type="text" name="certs" value="<?= e($meta['certs'] ?? '') ?>">
                        </label>

                        <button type="submit" class="btn btn-navy">Save Bio & Stack</button>
                    </form>
                </section>
            </div>

            <!-- TAB 3: GITHUB SYNC & PASSWORD -->
            <div id="tab-sync" class="tab-panel <?= $active_tab === 'sync' ? 'active' : '' ?>">
                <div class="admin-grid">
                    <section class="module">
                        <h3>One-Click GitHub Repository Importer</h3>
                        <p class="card-subtitle">Imports public repositories from GitHub that are not yet in your project list.</p>
                        <form method="post" action="admin.php" class="admin-form">
                            <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
                            <input type="hidden" name="form_type" value="sync_github">
                            <label>GitHub Username
                                <input type="text" name="gh_username" value="Nico-Carlson" required>
                            </label>
                            <button type="submit" class="btn btn-navy">Sync GitHub Repos Now</button>
                        </form>
                    </section>

                    <section class="module">
                        <h3>Change Admin Password</h3>
                        <form method="post" action="admin.php" class="admin-form">
                            <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
                            <input type="hidden" name="form_type" value="change_password">
                            <label>New Password (min 8 chars)
                                <input type="password" name="new_password" minlength="8" required>
                            </label>
                            <button type="submit" class="btn btn-outline">Update Password</button>
                        </form>
                    </section>
                </div>
            </div>

            <script>
            document.querySelectorAll('.tab-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
                    document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
                    btn.classList.add('active');
                    document.getElementById('tab-' + btn.dataset.tab).classList.add('active');
                });
            });
            </script>
        <?php endif; ?>
    </main>
</body>
</html>
