ALTER TABLE tblMethod
    ADD COLUMN defaultCoffeeGrams INT NOT NULL DEFAULT 15,
    ADD COLUMN defaultWaterGrams INT NOT NULL DEFAULT 225,
    ADD COLUMN defaultWaterTemp INT NOT NULL DEFAULT 202,
    ADD COLUMN defaultGrindSize VARCHAR(50) NOT NULL DEFAULT 'Medium-fine',
    ADD COLUMN defaultBloomTime INT NOT NULL DEFAULT 45,
    ADD COLUMN defaultTotalSeconds INT NOT NULL DEFAULT 180;

UPDATE tblMethod SET defaultCoffeeGrams = 15, defaultWaterGrams = 225, defaultWaterTemp = 202, defaultGrindSize = 'Medium-fine',   defaultBloomTime = 45, defaultTotalSeconds = 180 WHERE methodName = 'Pour over';
UPDATE tblMethod SET defaultCoffeeGrams = 30, defaultWaterGrams = 450, defaultWaterTemp = 200, defaultGrindSize = 'Coarse',        defaultBloomTime = 30, defaultTotalSeconds = 240 WHERE methodName = 'French press';
UPDATE tblMethod SET defaultCoffeeGrams = 15, defaultWaterGrams = 200, defaultWaterTemp = 195, defaultGrindSize = 'Medium-fine',   defaultBloomTime = 0,  defaultTotalSeconds = 120 WHERE methodName = 'AeroPress';
UPDATE tblMethod SET defaultCoffeeGrams = 18, defaultWaterGrams = 36,  defaultWaterTemp = 200, defaultGrindSize = 'Fine',          defaultBloomTime = 0,  defaultTotalSeconds = 30  WHERE methodName = 'Espresso';
UPDATE tblMethod SET defaultCoffeeGrams = 20, defaultWaterGrams = 200, defaultWaterTemp = 205, defaultGrindSize = 'Fine',          defaultBloomTime = 0,  defaultTotalSeconds = 240 WHERE methodName = 'Moka pot';
UPDATE tblMethod SET defaultCoffeeGrams = 60, defaultWaterGrams = 600, defaultWaterTemp = 100, defaultGrindSize = 'Coarse',        defaultBloomTime = 0,  defaultTotalSeconds = 720 WHERE methodName = 'Cold brew';
UPDATE tblMethod SET defaultCoffeeGrams = 30, defaultWaterGrams = 500, defaultWaterTemp = 200, defaultGrindSize = 'Medium',        defaultBloomTime = 0,  defaultTotalSeconds = 300 WHERE methodName = 'Automatic drip';