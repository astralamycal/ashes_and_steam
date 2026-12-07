-- CreateEnum
CREATE TYPE "LogCategory" AS ENUM ('EVENT', 'MARKET', 'VOTE', 'ALERT', 'SURVIVOR');

-- AlterTable
ALTER TABLE "logs"
ADD COLUMN "category" "LogCategory" NOT NULL DEFAULT 'SURVIVOR';
