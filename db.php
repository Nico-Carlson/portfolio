<?php
// db.php
declare(strict_types=1);

if (session_status() === PHP_SESSION_NONE) {
    session_start([
        'cookie_httponly' => true,
        'cookie_samesite' => 'Strict',
        'use_strict_mode' => true
    ]);
}

$db_path = __DIR__ . '/portfolio.db';
$uploads_dir = __DIR__ . '/uploads';

if (!is_dir($uploads_dir)) {
    mkdir($uploads_dir, 0755, true);
}

try {
    $pdo = new PDO('sqlite:' . $db_path, null, null, [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
    ]);
} catch (PDOException $e) {
    http_response_code(500);
    exit('Database connection failed.');
}

// HTML Escaping Helper
function e(?string $str): string {
    return htmlspecialchars($str ?? '', ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

// CSRF Token Generation & Validation
function csrf_token(): string {
    if (empty($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf_token'];
}

function verify_csrf(string $token): bool {
    return isset($_SESSION['csrf_token']) && hash_equals($_SESSION['csrf_token'], $token);
}

// Auto-initialize tables on first run
$pdo->exec("
    CREATE TABLE IF NOT EXISTS site_meta (
        meta_key TEXT PRIMARY KEY,
        meta_value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS projects (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        subtitle TEXT NOT NULL,
        tags TEXT NOT NULL,
        github_url TEXT DEFAULT '',
        embed_url TEXT DEFAULT '',
        description TEXT NOT NULL,
        featured INTEGER DEFAULT 1,
        sort_order INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS experience (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        role TEXT NOT NULL,
        organization TEXT NOT NULL,
        period TEXT NOT NULL,
        details TEXT NOT NULL,
        sort_order INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS admins (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL
    );
");

// Seed initial data if site_meta is empty
$count = (int)$pdo->query("SELECT COUNT(*) FROM site_meta")->fetchColumn();
if ($count === 0) {
    $default_meta = [
        'name'       => 'Nico Carlson',
        'headline'   => 'Software Developer & IT Systems Administrator',
        'location'   => 'Kalispell, MT',
        'email'      => 'carlson.nico@gmail.com',
        'phone'      => '(406) 617-2229',
        'github'     => 'https://github.com/Nico-Carlson',
        'linkedin'   => 'https://www.linkedin.com/in/nicholas-carlson-649ab039a/',
        'avatar_url' => '',
        'bio'        => 'IT Specialist and Software Developer experienced in relational database administration, enterprise Apple device deployment (MDM), and custom scripting. Background in building internal tooling, automating operational workflows, and managing multi-site infrastructure while pursuing a degree in Software Development.',
        'education'  => 'Flathead Valley Community College — A.A.S. in Software Development (2025 – Present | Expected Graduation: Summer 2027)',
        'certs'      => 'Claris FileMaker Pro Associate Certification | Claris FileMaker Pro Technician Certification',
        'lang_list'  => 'Python, Java, C++, Dart, SQL, PHP, Bash/Fish, JavaScript/p5.js',
        'tools_list' => 'FileMaker Pro, MySQL/phpMyAdmin, Git, GitHub, Neovim, REST APIs',
        'sys_list'   => 'Linux (Arch, Ubuntu Server), macOS, Windows, Mosyle MDM, Apple Business Manager/Essentials, ROS'
    ];

    $stmt = $pdo->prepare("INSERT INTO site_meta (meta_key, meta_value) VALUES (:k, :v)");
    foreach ($default_meta as $k => $v) {
        $stmt->execute([':k' => $k, ':v' => $v]);
    }

    // Seed Projects
    $seed_projects = [
        [
            'title'       => 'Autonomous Forest Monitoring Rover',
            'subtitle'    => 'ROS 2 navigation, LiDAR perception, and Gazebo/RViz2 simulation stack',
            'tags'        => 'Python, C++, ESP32, Raspberry Pi 5, ROS, LiDAR',
            'github_url'  => 'https://github.com/Nico-Carlson/ros_rover',
            'embed_url'   => 'embed_demo.php?sim=rover',
            'description' => "• Implemented ROS with Raspberry Pi 5, LiDAR, and ESP32 microcontrollers to control an autonomous forest monitoring rover.\n• Developed a full simulation environment using Gazebo and RViz2 to fine-tune navigation parameters with functioning IMU, GPS, LiDAR, and motor controllers.",
            'sort_order'  => 1
        ],
        [
            'title'       => 'Simulation Engines & Nature of Code',
            'subtitle'    => 'Lagrangian fluid physics, autonomous steering agents, and cellular automata',
            'tags'        => 'JavaScript, p5.js, Java, OOP, Physics Simulation',
            'github_url'  => 'https://github.com/Nico-Carlson/nature-of-code',
            'embed_url'   => 'embed_demo.php?sim=fluid',
            'description' => "• Built an interactive Lagrangian fluid simulation in JavaScript.\n• Implemented 2D/3D physics simulations in p5.js modeling autonomous steering forces and particle behaviors from The Nature of Code.\n• Developed a grid-based cellular automata sandbox game using object-oriented Java.",
            'sort_order'  => 2
        ],
        [
            'title'       => 'Cait Makes — Snail Mail Club',
            'subtitle'    => 'Flask art portfolio and monthly snail mail subscription signup',
            'tags'        => 'Python, Flask, SQLite, HTML, CSS',
            'github_url'  => 'https://github.com/Nico-Carlson/snail-mail',
            'embed_url'   => '',
            'description' => 'A Flask-powered art portfolio and monthly snail mail club. Visitors can browse artwork and sign up with their contact details and mailing address. The private dashboard manages subscribers, monthly reminders, Venmo payment status, and fulfillment; it does not process payments.',
            'sort_order'  => 3
        ]
    ];

    $p_stmt = $pdo->prepare("
        INSERT INTO projects (title, subtitle, tags, github_url, embed_url, description, sort_order)
        VALUES (:title, :subtitle, :tags, :github_url, :embed_url, :description, :sort_order)
    ");
    foreach ($seed_projects as $proj) {
        $p_stmt->execute($proj);
    }

    // Seed Experience
    $seed_exp = [
        [
            'role'         => 'IT Tech / Database Admin',
            'organization' => 'Glacier Clothing Company',
            'period'       => '2026 – Present',
            'details'      => "• Administer and maintain multi-site Claris FileMaker Pro databases across three retail/production locations, managing data integrity, schema updates, and order workflows.\n• Configure, deploy, and manage macOS devices enterprise-wide using Mosyle MDM integrated with Apple Business Manager/Essentials, enforcing security profiles and access controls.\n• Develop custom FileMaker layouts, calculation engines, and scripts to automate ticketing, inventory tracking, and operational tasks.",
            'sort_order'   => 1
        ],
        [
            'role'         => 'Data Annotator',
            'organization' => 'Handshake AI',
            'period'       => '2024 – 2026',
            'details'      => "• Audited model generations for logical consistency, syntax accuracy, and edge-case handling used for training AI models.",
            'sort_order'   => 2
        ]
    ];

    $e_stmt = $pdo->prepare("
        INSERT INTO experience (role, organization, period, details, sort_order)
        VALUES (:role, :organization, :period, :details, :sort_order)
    ");
    foreach ($seed_exp as $exp) {
        $e_stmt->execute($exp);
    }

    // Seed default admin account (Username: admin | Password: ChangeMe2026!)
    // Uses Bcrypt cost factor 12
    $hash = password_hash('ChangeMe2026!', PASSWORD_BCRYPT, ['cost' => 12]);
    $a_stmt = $pdo->prepare("INSERT INTO admins (username, password_hash) VALUES (:u, :p)");
    $a_stmt->execute([':u' => 'admin', ':p' => $hash]);
}

$pdo->prepare("
    UPDATE projects
    SET title = :title, subtitle = :subtitle, tags = :tags, github_url = :github_url,
        embed_url = :embed_url, description = :description
    WHERE title = :legacy_title
")->execute([
    ':title' => 'Cait Makes — Snail Mail Club',
    ':subtitle' => 'Flask art portfolio and monthly snail mail subscription signup',
    ':tags' => 'Python, Flask, SQLite, HTML, CSS',
    ':github_url' => 'https://github.com/Nico-Carlson/snail-mail',
    ':embed_url' => '',
    ':description' => 'A Flask-powered art portfolio and monthly snail mail club. Visitors can browse artwork and sign up with their contact details and mailing address. The private dashboard manages subscribers, monthly reminders, Venmo payment status, and fulfillment; it does not process payments.',
    ':legacy_title' => 'Custom Web Art Subscription App',
]);

function get_site_meta(PDO $pdo): array {
    return $pdo->query("SELECT meta_key, meta_value FROM site_meta")->fetchAll(PDO::FETCH_KEY_PAIR);
}
