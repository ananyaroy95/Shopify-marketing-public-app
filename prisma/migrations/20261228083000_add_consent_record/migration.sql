-- AlterTable
ALTER TABLE `permission`
    ADD COLUMN `consentedAt` DATETIME(3) NULL,
    ADD COLUMN `termsVersion` VARCHAR(191) NULL;
