/*
  Warnings:

  - You are about to drop the column `quarter` on the `entries` table. All the data in the column will be lost.
  - You are about to drop the column `quarter` on the `event` table. All the data in the column will be lost.
  - Added the required column `creatorId` to the `decrees` table without a default value. This is not possible if the table is not empty.
  - Added the required column `expiration` to the `decrees` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX "entries_quarter_idx";

-- DropIndex
DROP INDEX "event_quarter_idx";

-- AlterTable
ALTER TABLE "copper_values" ADD COLUMN     "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE "decrees" ADD COLUMN     "creatorId" INTEGER NOT NULL,
ADD COLUMN     "expiration" TIMESTAMP(3) NOT NULL;

-- AlterTable
ALTER TABLE "entries" DROP COLUMN "quarter",
ADD COLUMN     "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE "event" DROP COLUMN "quarter",
ADD COLUMN     "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE "two_factor_auth" ADD COLUMN     "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- CreateTable
CREATE TABLE "messages" (
    "id" SERIAL NOT NULL,
    "senderId" INTEGER NOT NULL,
    "receiverId" INTEGER,
    "content" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "messages_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "messages_senderId_createdAt_idx" ON "messages"("senderId", "createdAt");

-- CreateIndex
CREATE INDEX "messages_receiverId_createdAt_idx" ON "messages"("receiverId", "createdAt");

-- CreateIndex
CREATE INDEX "messages_createdAt_idx" ON "messages"("createdAt");

-- CreateIndex
CREATE INDEX "entries_date_idx" ON "entries"("date");

-- CreateIndex
CREATE INDEX "event_date_idx" ON "event"("date");

-- AddForeignKey
ALTER TABLE "decrees" ADD CONSTRAINT "decrees_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "messages" ADD CONSTRAINT "messages_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "messages" ADD CONSTRAINT "messages_receiverId_fkey" FOREIGN KEY ("receiverId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
