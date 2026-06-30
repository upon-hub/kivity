-- Migration: Consolidate payments to Stripe, remove PayPal legacy columns
-- This migration updates the Payment table to use Stripe fields instead of PayPal.

-- Add new Stripe columns to Payment table
ALTER TABLE "Payment" ADD COLUMN "stripeCheckoutSessionId" TEXT UNIQUE;
ALTER TABLE "Payment" ADD COLUMN "stripeSubscriptionId" TEXT;
ALTER TABLE "Payment" ADD COLUMN "stripeCustomerId" TEXT;
ALTER TABLE "Payment" ADD COLUMN "type" TEXT;
ALTER TABLE "Payment" ADD COLUMN "cancelledAt" TIMESTAMP(3);

-- Migrate existing data: copy paypalOrderId to stripeCheckoutSessionId where available
UPDATE "Payment" SET "stripeCheckoutSessionId" = "paypalOrderId" WHERE "paypalOrderId" IS NOT NULL AND "stripeCheckoutSessionId" IS NULL;

-- Add Stripe columns to User table
ALTER TABLE "User" ADD COLUMN "tier" TEXT DEFAULT 'free';
ALTER TABLE "User" ADD COLUMN "nextBillingDate" TIMESTAMP(3);
ALTER TABLE "User" ADD COLUMN "stripeSubscriptionId" TEXT;
ALTER TABLE "User" ADD COLUMN "stripeCustomerId" TEXT;
ALTER TABLE "User" ADD COLUMN "referralCode" TEXT;
ALTER TABLE "User" ADD COLUMN "referralCredits" INTEGER DEFAULT 0;

-- Create Referral table
CREATE TABLE "Referral" (
    "id" TEXT NOT NULL,
    "referrerId" TEXT NOT NULL,
    "referredUserId" TEXT NOT NULL,
    "referredEmail" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "rewardCode" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Referral_pkey" PRIMARY KEY ("id")
);

-- Add foreign key constraints for Referral
ALTER TABLE "Referral" ADD CONSTRAINT "Referral_referrerId_fkey"
    FOREIGN KEY ("referrerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Referral" ADD CONSTRAINT "Referral_referredUserId_fkey"
    FOREIGN KEY ("referredUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Drop legacy PayPal columns from Payment
ALTER TABLE "Payment" DROP COLUMN "paypalOrderId";
ALTER TABLE "Payment" DROP COLUMN "paypalPaymentId";
