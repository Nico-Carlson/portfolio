<?php
// index.php
require_once __DIR__ . '/db.php';

$meta = get_site_meta($pdo);
$projects = $pdo->query("SELECT * FROM projects ORDER BY sort_order ASC, id DESC")->fetchAll();
$experiences = $pdo->query("SELECT * FROM experience ORDER BY sort_order ASC, id DESC")->fetchAll();
$is_admin = !empty($_SESSION['admin_id']);
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?= e($meta['name'] ?? 'Portfolio') ?> — <?= e($meta['headline'] ?? '') ?></title>
    <link rel="stylesheet" href="style.css">
</head>
<body>

    <!-- Top Navigation Bar -->
    <header class="top-nav">
        <div class="container nav-inner">
            <a href="#" class="brand-logo">
                <span class="brand-dot"></span>
                <?= e($meta['name'] ?? 'Nico Carlson') ?>
            </a>
            <nav class="nav-links">
                <a href="#bio">Bio</a>
                <a href="#projects">Projects</a>
                <a href="#experience">Experience</a>
                <a href="#stack">Tech Stack</a>
                <a href="admin.php" class="nav-admin-btn"><?= $is_admin ? 'Admin GUI (Active)' : 'Admin Login' ?></a>
            </nav>
        </div>
    </header>

    <main class="container bento-layout">

        <!-- Module 1: Bio & Quick Links -->
        <section id="bio" class="module bio-module">
            <div class="bio-grid">
                <div class="bio-avatar-wrap">
                    <?php if (!empty($meta['avatar_url'])): ?>
                        <img src="<?= e($meta['avatar_url']) ?>" alt="Profile Portrait" class="bio-avatar">
                    <?php else: ?>
                        <div class="bio-avatar-placeholder">NC</div>
                    <?php endif; ?>
                </div>
                <div class="bio-content">
                    <div class="status-pill">
                        <span class="pulse-dot"></span> <?= e($meta['location'] ?? 'Kalispell, MT') ?>
                    </div>
                    <h1><?= e($meta['name'] ?? 'Nico Carlson') ?></h1>
                    <p class="headline"><?= e($meta['headline'] ?? '') ?></p>
                    <p class="bio-paragraph"><?= nl2br(e($meta['bio'] ?? '')) ?></p>

                    <div class="action-bar">
                        <?php if (!empty($meta['github'])): ?>
                            <a href="<?= e($meta['github']) ?>" target="_blank" rel="noopener" class="btn btn-navy">GitHub Profile ↗</a>
                        <?php endif; ?>
                        <?php if (!empty($meta['linkedin'])): ?>
                            <a href="<?= e($meta['linkedin']) ?>" target="_blank" rel="noopener" class="btn btn-outline">LinkedIn ↗</a>
                        <?php endif; ?>
                        <?php if (!empty($meta['email'])): ?>
                            <a href="mailto:<?= e($meta['email']) ?>" class="btn btn-outline"><?= e($meta['email']) ?></a>
                        <?php endif; ?>
                    </div>
                </div>
            </div>
        </section>

        <!-- Module 2: Expandable Interactive Projects Grid -->
        <section id="projects" class="module-group">
            <div class="section-banner">
                <div>
                    <span class="section-kicker">INTERACTIVE MODULES</span>
                    <h2>Projects & Repositories</h2>
                </div>
                <p class="section-hint">Click any project module to expand full-screen with its live embedded simulation or repo view.</p>
            </div>

            <div class="projects-grid">
                <?php foreach ($projects as $proj): ?>
                    <?php
                        $tag_items = array_filter(array_map('trim', explode(',', $proj['tags'])));
                    ?>
                    <article class="module project-card"
                             tabindex="0"
                             role="button"
                             aria-label="Expand project <?= e($proj['title']) ?>"
                             data-title="<?= e($proj['title']) ?>"
                             data-subtitle="<?= e($proj['subtitle']) ?>"
                             data-tags="<?= e($proj['tags']) ?>"
                             data-github="<?= e($proj['github_url']) ?>"
                             data-embed="<?= e($proj['embed_url']) ?>"
                             data-description="<?= e($proj['description']) ?>">
                        <div class="card-top">
                            <span class="module-badge"><?= !empty($proj['embed_url']) ? 'Interactive Embed' : 'Repository Module' ?></span>
                            <span class="expand-icon" title="Click to expand full screen">⛶ Expand</span>
                        </div>
                        <h3><?= e($proj['title']) ?></h3>
                        <p class="card-subtitle"><?= e($proj['subtitle']) ?></p>

                        <div class="tag-row">
                            <?php foreach ($tag_items as $t): ?>
                                <span class="tech-tag"><?= e($t) ?></span>
                            <?php endforeach; ?>
                        </div>
                    </article>
                <?php endforeach; ?>
            </div>
        </section>

        <!-- Module 3: Technical Stack & Certifications -->
        <section id="stack" class="module-group">
            <div class="section-banner">
                <div>
                    <span class="section-kicker">SYSTEMS & TOOLING</span>
                    <h2>Technical Stack & Certifications</h2>
                </div>
            </div>

            <div class="stack-grid">
                <div class="module stack-card">
                    <h3>Languages</h3>
                    <p><?= e($meta['lang_list'] ?? '') ?></p>
                </div>
                <div class="module stack-card">
                    <h3>Databases & Tools</h3>
                    <p><?= e($meta['tools_list'] ?? '') ?></p>
                </div>
                <div class="module stack-card">
                    <h3>Platforms & Systems</h3>
                    <p><?= e($meta['sys_list'] ?? '') ?></p>
                </div>
                <div class="module stack-card highlight-warm">
                    <h3>Education & Certifications</h3>
                    <p><strong><?= e($meta['education'] ?? '') ?></strong></p>
                    <p class="cert-line"><?= e($meta['certs'] ?? '') ?></p>
                </div>
            </div>
        </section>

        <!-- Module 4: Professional Experience -->
        <section id="experience" class="module-group">
            <div class="section-banner">
                <div>
                    <span class="section-kicker">CAREER TIMELINE</span>
                    <h2>Professional Experience</h2>
                </div>
            </div>

            <div class="exp-list">
                <?php foreach ($experiences as $exp): ?>
                    <div class="module exp-card">
                        <div class="exp-header">
                            <div>
                                <h3><?= e($exp['role']) ?></h3>
                                <span class="exp-org"><?= e($exp['organization']) ?></span>
                            </div>
                            <span class="exp-period"><?= e($exp['period']) ?></span>
                        </div>
                        <div class="exp-details"><?= nl2br(e($exp['details'])) ?></div>
                    </div>
                <?php endforeach; ?>
            </div>
        </section>

    </main>

    <!-- Full-Screen Expanding Project Overlay -->
    <div id="project-overlay" class="overlay-backdrop" aria-hidden="true">
        <div class="expanded-module" role="dialog" aria-modal="true" aria-labelledby="exp-title">
            <div class="expanded-topbar">
                <div class="expanded-title-group">
                    <span id="exp-tags" class="expanded-kicker"></span>
                    <h2 id="exp-title">Project Title</h2>
                </div>
                <div class="expanded-controls">
                    <a id="exp-github" href="#" target="_blank" rel="noopener" class="btn btn-navy btn-sm">View Source on GitHub ↗</a>
                    <button id="exp-close" class="btn-close-module" aria-label="Close expanded module">× Close [Esc]</button>
                </div>
            </div>

            <div class="expanded-split">
                <!-- Interactive Embed Viewport -->
                <div class="expanded-viewport" id="exp-viewport-wrap">
                    <iframe id="exp-iframe"
                            src="about:blank"
                            sandbox="allow-scripts allow-same-origin allow-forms"
                            loading="lazy"
                            title="Embedded Interactive Project"></iframe>
                    <div id="exp-no-embed" class="no-embed-notice" style="display:none;">
                        <h3>Repository Overview</h3>
                        <p>This module points directly to a source code repository. Click <strong>View Source on GitHub</strong> above to inspect the code, or attach a live embed URL in the Admin GUI.</p>
                    </div>
                </div>

                <!-- Project Architecture & Notes Sidebar -->
                <aside class="expanded-sidebar">
                    <h3>Overview & Architecture</h3>
                    <p id="exp-subtitle" class="sidebar-lead"></p>
                    <hr class="warm-divider">
                    <div id="exp-description" class="sidebar-body"></div>
                </aside>
            </div>
        </div>
    </div>

    <footer class="site-footer">
        <div class="container footer-inner">
            <span><?= e($meta['name'] ?? 'Nico Carlson') ?> · <?= e($meta['location'] ?? 'Kalispell, MT') ?></span>
            <span>Self-Hosted on Ubuntu Server · <a href="admin.php">Admin GUI</a></span>
        </div>
    </footer>

    <script src="script.js"></script>
</body>
</html>
