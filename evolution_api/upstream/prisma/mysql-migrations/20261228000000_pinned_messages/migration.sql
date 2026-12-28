CREATE TABLE `PinnedMessage` (
  `instanceId` VARCHAR(191) NOT NULL,
  `identity` VARCHAR(64) NOT NULL,
  `remoteJid` VARCHAR(100) NOT NULL,
  `messageId` VARCHAR(100) NOT NULL,
  `messageKey` JSON NOT NULL,
  `actor` VARCHAR(100) NULL,
  `pinned` BOOLEAN NOT NULL,
  `duration` INTEGER NOT NULL,
  `observedAt` DATETIME(3) NOT NULL,
  `expiresAt` DATETIME(3) NULL,
  `source` VARCHAR(24) NOT NULL,
  PRIMARY KEY (`instanceId`, `identity`),
  INDEX `PinnedMessage_instanceId_remoteJid_idx` (`instanceId`, `remoteJid`),
  CONSTRAINT `PinnedMessage_instanceId_fkey` FOREIGN KEY (`instanceId`) REFERENCES `Instance`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
