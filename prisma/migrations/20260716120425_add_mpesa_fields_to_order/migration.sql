/*
  Warnings:

  - You are about to drop the column `checkoutRequestId` on the `Payment` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "checkoutRequestId" TEXT,
ADD COLUMN     "mpesaCode" TEXT;

-- AlterTable
ALTER TABLE "Payment" DROP COLUMN "checkoutRequestId";
