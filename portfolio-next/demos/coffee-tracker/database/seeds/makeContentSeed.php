<?php

// file, coffeeName, roaster, roast, process, notes (all brands are made up)
$items = [
    ['coffee1.jpg', 'Ethiopia Yirgacheffe', 'Ridgeline Roasters', 'Light', 'Washed',
        'Bright floral and citrus notes. Suggested recipe: pour over, 15 g of coffee to 225 g of water.'],
    ['coffee2.jpg', 'Colombia Huila', 'Harbor & Bean', 'Medium', 'Washed',
        'Caramel sweetness and a balanced cup. Works well in an automatic drip machine or a French press.'],
    ['coffee3.jpg', 'Sumatra Mandheling', 'Ironwood Coffee Co.', 'Dark', 'Wet-hulled',
        'Earthy cocoa flavors and low acidity, so it suits a French press.'],
    ['coffee4.jpg', 'Guatemala Antigua', 'Juniper Hill', 'Medium', 'Washed',
        'Chocolate and light spice notes from volcanic soil. Best used within about four weeks of the roast date.'],
    ['coffee5.jpg', 'Espresso Blend', 'Copper Kettle', 'Dark', 'Blend',
        'Brazilian and Colombian beans. Pulls a thick crema with notes of dark chocolate and toasted nuts.'],
];

// wraps text in single quotes and doubles any single quote inside it
$sqlString = fn (string $text): string => "'" . str_replace("'", "''", $text) . "'";

$finfo = new finfo(FILEINFO_MIME_TYPE);

// every sample coffee belongs to the first admin account in tblUser
echo "SET @adminId = (SELECT userID FROM tblUser WHERE isAdmin = 1 ORDER BY userID LIMIT 1);\n\n";

foreach ($items as [$fileName, $coffeeName, $roaster, $roast, $process, $notes]) {
    $path = __DIR__ . '/../seed-images/' . $fileName;
    $imageBytes = file_get_contents($path);
    if ($imageBytes === false) {
        fwrite(STDERR, "Cannot read $path\n");
        exit(1);
    }

    printf(
        "INSERT INTO `tblCoffee` (`userID`, `coffeeName`, `roaster`, `roast`, `process`, `notes`, `isFeatured`)\n"
        . "VALUES (@adminId, %s, %s, %s, %s, %s, 1);\n"
        . "INSERT INTO `tblCoffeeImage` (`coffeeId`, `mimeType`, `byteSize`, `imageData`)\n"
        . "VALUES (LAST_INSERT_ID(), %s, %d, UNHEX('%s'));\n\n",
        $sqlString($coffeeName),
        $sqlString($roaster),
        $sqlString($roast),
        $sqlString($process),
        $sqlString($notes),
        $sqlString($finfo->file($path)),
        strlen($imageBytes),
        bin2hex($imageBytes)
    );
}