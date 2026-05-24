-- CreateEnum
CREATE TYPE "ConsoleSystem" AS ENUM ('DS', 'GBA', 'GBC', 'GB', 'N64', 'SNES', 'NES');

-- CreateEnum
CREATE TYPE "SaveKind" AS ENUM ('SRAM', 'STATE');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "passwordHash" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- CreateTable
CREATE TABLE "GameProfile" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "console" "ConsoleSystem" NOT NULL,
    "displayName" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "fileSize" INTEGER NOT NULL,
    "sha256" TEXT NOT NULL,
    "lastPlayedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GameProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SaveFile" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "gameProfileId" INTEGER NOT NULL,
    "slot" INTEGER NOT NULL,
    "kind" "SaveKind" NOT NULL,
    "blob" BYTEA NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "checksum" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SaveFile_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "GameProfile_userId_idx" ON "GameProfile"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "GameProfile_userId_console_sha256_key" ON "GameProfile"("userId", "console", "sha256");

-- CreateIndex
CREATE INDEX "SaveFile_userId_idx" ON "SaveFile"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "SaveFile_gameProfileId_slot_kind_key" ON "SaveFile"("gameProfileId", "slot", "kind");

-- AddForeignKey
ALTER TABLE "GameProfile" ADD CONSTRAINT "GameProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SaveFile" ADD CONSTRAINT "SaveFile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SaveFile" ADD CONSTRAINT "SaveFile_gameProfileId_fkey" FOREIGN KEY ("gameProfileId") REFERENCES "GameProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
