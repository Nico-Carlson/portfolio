<?php

function post(string $key): string
{
    return trim($_POST[$key] ?? '');
}

// short alias for escaping on output
function e($v): string
{
    return htmlspecialchars((string) $v, ENT_QUOTES, 'UTF-8');
}

// "3:05" -> 185, or null if invalid
function parseBrewTime(string $s): ?int
{
    return preg_match('/^(\d{1,2}):([0-5]\d)$/', $s, $m) ? $m[1] * 60 + $m[2] : null;
}

function formatBrewTime(?int $sec): string
{
    return $sec === null ? '—' : sprintf('%d:%02d', intdiv($sec, 60), $sec % 60);
}

// validates the brew form; returns [params ready for execute(), errors]
function readBrewInput(array $allowedCoffeeIds, array $allowedMethodIds): array
{
    $errors = [];
    $grinds = ['Fine', 'Medium-fine', 'Medium', 'Medium-coarse', 'Coarse'];

    $int = function (string $key, int $min, int $max, bool $required, string $label) use (&$errors) {
        $v = post($key);
        if ($v === '') {
            if ($required) {
                $errors[] = "$label is required.";
            }
            return null;
        }
        $n = filter_var($v, FILTER_VALIDATE_INT, ['options' => ['min_range' => $min, 'max_range' => $max]]);
        if ($n === false) {
            $errors[] = "$label must be $min to $max.";
            return null;
        }
        return $n;
    };

    $coffeeId = filter_var(post('coffeeId'), FILTER_VALIDATE_INT);
    if ($coffeeId === false || !in_array($coffeeId, $allowedCoffeeIds, true)) {
        $errors[] = 'Pick a coffee from the list.';
    }
    $methodId = filter_var(post('methodId'), FILTER_VALIDATE_INT);
    if ($methodId === false || !in_array($methodId, $allowedMethodIds, true)) {
        $errors[] = 'Pick a brew method.';
    }

    $grindSize = post('grindSize');
    if (!in_array($grindSize, $grinds, true)) {
        $errors[] = 'Pick a grind size.';
    }

    $brewDate = post('brewDate');
    $d = DateTime::createFromFormat('Y-m-d', $brewDate);
    if (!$d || $d->format('Y-m-d') !== $brewDate) {
        $errors[] = 'Enter a valid date.';
    }

    $totalSeconds = parseBrewTime(post('totalTime'));
    if ($totalSeconds === null) {
        $errors[] = 'Brew time must look like 3:00.';
    }

    return [[
        ':coffeeId'     => $coffeeId,
        ':methodId'     => $methodId,
        ':brewDate'     => $brewDate,
        ':grindSize'    => $grindSize,
        ':coffeeGrams'  => $int('coffeeGrams', 1, 200, true, 'Coffee grams'),
        ':waterGrams'   => $int('waterGrams', 1, 5000, false, 'Water grams'),
        ':waterTemp'    => $int('waterTemp', 100, 220, false, 'Water temperature'),
        ':bloomTime'    => $int('bloomTime', 0, 300, false, 'Bloom time'),
        ':rating'       => $int('rating', 1, 5, true, 'Rating'),
        ':totalSeconds' => $totalSeconds,
        ':brewNotes'    => post('brewNotes'),
    ], $errors];
}

// returns the session's CSRF token, creating it on first use
function csrfToken(): string
{
    if (empty($_SESSION['csrfToken']) || !is_string($_SESSION['csrfToken'])) {
        $_SESSION['csrfToken'] = bin2hex(random_bytes(32));
    }

    return $_SESSION['csrfToken'];
}

// hidden field to place inside every POST form
function csrfField(): string
{
    return '<input type="hidden" name="csrfToken" value="' . e(csrfToken()) . '">';
}

// true only if the submitted token matches the session's
function csrfValid(): bool
{
    $sent = $_POST['csrfToken'] ?? '';

    return is_string($sent) && hash_equals(csrfToken(), $sent);
}

// validates and downscales a coffee bag upload to <= 1000px wide JPEG under 900 KB;
// returns [imageData array or null, error string or null]
function prepareBagImage(array $file): array
{
    if (!is_int($file['error']) || $file['error'] !== UPLOAD_ERR_OK || !is_uploaded_file($file['tmp_name'])) {
        return [null, 'Image upload failed. Please try again.'];
    }
    if ($file['size'] > 15 * 1024 * 1024) {
        return [null, 'Bag image must be under 15 MB.'];
    }

    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $mime = $finfo->file($file['tmp_name']);
    if (!in_array($mime, ['image/jpeg', 'image/png', 'image/webp'], true)) {
        return [null, 'Bag image must be a JPEG, PNG, or WebP file.'];
    }

    $raw = file_get_contents($file['tmp_name']);
    if ($raw === false) {
        return [null, 'Could not read uploaded image.'];
    }

    $src = @imagecreatefromstring($raw);
    if ($src === false) {
        return [null, 'Could not decode uploaded image.'];
    }

    $w = imagesx($src);
    $h = imagesy($src);
    $maxW = 1000;
    if ($w > $maxW) {
        $newW = $maxW;
        $newH = max(1, (int) round($h * ($maxW / $w)));
        $dst = imagecreatetruecolor($newW, $newH);
        imagecopyresampled($dst, $src, 0, 0, 0, 0, $newW, $newH, $w, $h);
        imagedestroy($src);
        $src = $dst;
    }

    ob_start();
    imagejpeg($src, null, 82);
    $jpeg = ob_get_clean();
    imagedestroy($src);

    if ($jpeg === false || strlen($jpeg) > 900000) {
        return [null, 'Compressed bag image is still too large (max 900 KB).'];
    }

    return [[
        'mimeType'  => 'image/jpeg',
        'byteSize'  => strlen($jpeg),
        'imageData' => $jpeg,
    ], null];
}