-- Add the public order token used by the guest confirmation link.
ALTER TABLE "Order" ADD COLUMN "publicToken" TEXT;
UPDATE "Order" SET "publicToken" = md5(random()::text || clock_timestamp()::text) WHERE "publicToken" IS NULL;
ALTER TABLE "Order" ALTER COLUMN "publicToken" SET NOT NULL;
CREATE UNIQUE INDEX "Order_publicToken_key" ON "Order"("publicToken");

-- Record the selected shipping method on the order snapshot.
ALTER TABLE "Order" ADD COLUMN "shippingMethod" TEXT NOT NULL DEFAULT 'standard';
