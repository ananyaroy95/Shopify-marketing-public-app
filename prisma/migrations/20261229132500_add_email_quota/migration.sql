-- CreateTable
CREATE TABLE `emailQuota` (
    `shop` VARCHAR(191) NOT NULL,
    `windowStart` DATETIME(3) NOT NULL,
    `sent` INTEGER NOT NULL DEFAULT 0,

    PRIMARY KEY (`shop`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
