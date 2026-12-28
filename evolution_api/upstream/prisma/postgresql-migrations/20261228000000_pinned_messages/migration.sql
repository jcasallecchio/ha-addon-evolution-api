CREATE TABLE "PinnedMessage" (
  "instanceId" TEXT NOT NULL,
  "identity" VARCHAR(64) NOT NULL,
  "remoteJid" VARCHAR(100) NOT NULL,
  "messageId" VARCHAR(100) NOT NULL,
  "messageKey" JSONB NOT NULL,
  "actor" VARCHAR(100),
  "pinned" BOOLEAN NOT NULL,
  "duration" INTEGER NOT NULL,
  "observedAt" TIMESTAMP(3) NOT NULL,
  "expiresAt" TIMESTAMP(3),
  "source" VARCHAR(24) NOT NULL,
  CONSTRAINT "PinnedMessage_pkey" PRIMARY KEY ("instanceId", "identity"),
  CONSTRAINT "PinnedMessage_instanceId_fkey" FOREIGN KEY ("instanceId") REFERENCES "Instance"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "PinnedMessage_instanceId_remoteJid_idx" ON "PinnedMessage"("instanceId", "remoteJid");
