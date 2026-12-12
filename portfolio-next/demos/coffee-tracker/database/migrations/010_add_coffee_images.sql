CREATE TABLE IF NOT EXISTS tblCoffeeImage (
                                              imageId INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
                                              coffeeId INT NOT NULL,
                                              mimeType VARCHAR(50) NOT NULL,
    byteSize INT UNSIGNED NOT NULL,
    imageData MEDIUMBLOB NOT NULL,
    uploadedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_coffee_image (coffeeId),
    CONSTRAINT fk_coffee_image_coffee
    FOREIGN KEY (coffeeId) REFERENCES tblCoffee(coffeeId)
    ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;