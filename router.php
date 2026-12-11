<?php
// router.php
$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$file = __DIR__ . $uri;

// If it's a real file on disk (and not a directory)
if ($uri !== '/' && file_exists($file) && !is_dir($file)) {
    $ext = strtolower(pathinfo($file, PATHINFO_EXTENSION));
    
    // If it's a PHP file, let PHP's built-in engine execute it normally
    if ($ext === 'php') {
        return false;
    }

    // For all static assets (CSS, JS, JAR, HTML, images), stream with Range & MIME headers
    $fp = fopen($file, 'rb');
    $size = filesize($file);
    $length = $size;
    $start = 0;
    $end = $size - 1;

    header('Accept-Ranges: bytes');
    header('Access-Control-Allow-Origin: *');

    // Handle Range requests (required for CheerpJ .jar streaming)
    if (isset($_SERVER['HTTP_RANGE'])) {
        $range = $_SERVER['HTTP_RANGE'];
        if (preg_match('/bytes=(\d+)-(\d*)/', $range, $matches)) {
            $start = intval($matches[1]);
            if ($matches[2] !== '') {
                $end = intval($matches[2]);
            }
            $length = $end - $start + 1;
            fseek($fp, $start);
            header('HTTP/1.1 206 Partial Content');
        }
    }

    header("Content-Range: bytes $start-$end/$size");
    header("Content-Length: $length");

    // Set correct Content-Type headers so the browser doesn't block styles or scripts
    $mimeTypes = [
        'css'  => 'text/css',
        'js'   => 'application/javascript',
        'html' => 'text/html',
        'jar'  => 'application/java-archive',
        'png'  => 'image/png',
        'jpg'  => 'image/jpeg',
        'jpeg' => 'image/jpeg',
        'webp' => 'image/webp',
        'svg'  => 'image/svg+xml'
    ];

    if (isset($mimeTypes[$ext])) {
        header('Content-Type: ' . $mimeTypes[$ext]);
    }

    $buffer = 1024 * 8;
    while (!feof($fp) && ($pos = ftell($fp)) <= $end) {
        if ($pos + $buffer > $end) {
            $buffer = $end - $pos + 1;
        }
        echo fread($fp, $buffer);
        flush();
    }
    fclose($fp);
    exit;
}

// Fallback for standard PHP execution (index.php, admin.php)
return false;
