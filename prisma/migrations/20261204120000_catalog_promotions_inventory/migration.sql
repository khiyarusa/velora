-- CreateEnum
CREATE TYPE "PromotionScope" AS ENUM ('ORDER', 'PRODUCTS', 'CATEGORIES', 'SHIPPING');

-- CreateEnum
CREATE TYPE "ProductStatus" AS ENUM ('DRAFT', 'ACTIVE', 'ARCHIVED');

-- AlterEnum
ALTER TYPE "OrderStatus" ADD VALUE 'CONFIRMED';

-- AlterTable
ALTER TABLE "Category" ADD COLUMN     "parentId" TEXT;

-- AlterTable
ALTER TABLE "Coupon" ADD COLUMN     "automatic" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "bannerImage" TEXT,
ADD COLUMN     "internalName" TEXT,
ADD COLUMN     "maxDiscount" INTEGER,
ADD COLUMN     "message" TEXT,
ADD COLUMN     "priority" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "scope" "PromotionScope" NOT NULL DEFAULT 'ORDER',
ADD COLUMN     "stackable" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "title" TEXT,
ALTER COLUMN "code" DROP NOT NULL;

-- AlterTable
ALTER TABLE "InventoryMovement" ADD COLUMN     "note" TEXT,
ADD COLUMN     "stockAfter" INTEGER;

-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "productDiscount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "promotionSnapshot" JSONB;

-- AlterTable
ALTER TABLE "OrderItem" ADD COLUMN     "originalUnitPrice" INTEGER,
ADD COLUMN     "productDiscount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "promotionName" TEXT;

-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "barcode" TEXT,
ADD COLUMN     "lowStockThreshold" INTEGER NOT NULL DEFAULT 5,
ADD COLUMN     "status" "ProductStatus" NOT NULL DEFAULT 'ACTIVE',
ADD COLUMN     "tags" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "ProductVariant" ADD COLUMN     "imageUrl" TEXT;

-- CreateTable
CREATE TABLE "ProductLabel" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "color" TEXT NOT NULL DEFAULT '#80664F',
    "textColor" TEXT NOT NULL DEFAULT '#F4EDE3',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProductLabel_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProductLabelAssignment" (
    "productId" TEXT NOT NULL,
    "labelId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProductLabelAssignment_pkey" PRIMARY KEY ("productId","labelId")
);

-- CreateTable
CREATE TABLE "PromotionTargetProduct" (
    "promotionId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,

    CONSTRAINT "PromotionTargetProduct_pkey" PRIMARY KEY ("promotionId","productId")
);

-- CreateTable
CREATE TABLE "PromotionTargetCategory" (
    "promotionId" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,

    CONSTRAINT "PromotionTargetCategory_pkey" PRIMARY KEY ("promotionId","categoryId")
);

-- CreateTable
CREATE TABLE "PromotionExcludedProduct" (
    "promotionId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,

    CONSTRAINT "PromotionExcludedProduct_pkey" PRIMARY KEY ("promotionId","productId")
);

-- CreateTable
CREATE TABLE "PromotionExcludedCategory" (
    "promotionId" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,

    CONSTRAINT "PromotionExcludedCategory_pkey" PRIMARY KEY ("promotionId","categoryId")
);

-- CreateIndex
CREATE UNIQUE INDEX "ProductLabel_slug_key" ON "ProductLabel"("slug");

-- CreateIndex
CREATE INDEX "ProductLabel_isActive_sortOrder_idx" ON "ProductLabel"("isActive", "sortOrder");

-- CreateIndex
CREATE INDEX "ProductLabelAssignment_labelId_idx" ON "ProductLabelAssignment"("labelId");

-- CreateIndex
CREATE INDEX "PromotionTargetProduct_productId_idx" ON "PromotionTargetProduct"("productId");

-- CreateIndex
CREATE INDEX "PromotionTargetCategory_categoryId_idx" ON "PromotionTargetCategory"("categoryId");

-- CreateIndex
CREATE INDEX "PromotionExcludedProduct_productId_idx" ON "PromotionExcludedProduct"("productId");

-- CreateIndex
CREATE INDEX "PromotionExcludedCategory_categoryId_idx" ON "PromotionExcludedCategory"("categoryId");

-- CreateIndex
CREATE INDEX "Category_parentId_idx" ON "Category"("parentId");

-- CreateIndex
CREATE INDEX "Coupon_automatic_isActive_priority_idx" ON "Coupon"("automatic", "isActive", "priority");

-- CreateIndex
CREATE INDEX "Product_status_idx" ON "Product"("status");

-- AddForeignKey
ALTER TABLE "Category" ADD CONSTRAINT "Category_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "Category"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductLabelAssignment" ADD CONSTRAINT "ProductLabelAssignment_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductLabelAssignment" ADD CONSTRAINT "ProductLabelAssignment_labelId_fkey" FOREIGN KEY ("labelId") REFERENCES "ProductLabel"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PromotionTargetProduct" ADD CONSTRAINT "PromotionTargetProduct_promotionId_fkey" FOREIGN KEY ("promotionId") REFERENCES "Coupon"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PromotionTargetProduct" ADD CONSTRAINT "PromotionTargetProduct_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PromotionTargetCategory" ADD CONSTRAINT "PromotionTargetCategory_promotionId_fkey" FOREIGN KEY ("promotionId") REFERENCES "Coupon"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PromotionTargetCategory" ADD CONSTRAINT "PromotionTargetCategory_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PromotionExcludedProduct" ADD CONSTRAINT "PromotionExcludedProduct_promotionId_fkey" FOREIGN KEY ("promotionId") REFERENCES "Coupon"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PromotionExcludedProduct" ADD CONSTRAINT "PromotionExcludedProduct_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PromotionExcludedCategory" ADD CONSTRAINT "PromotionExcludedCategory_promotionId_fkey" FOREIGN KEY ("promotionId") REFERENCES "Coupon"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PromotionExcludedCategory" ADD CONSTRAINT "PromotionExcludedCategory_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Data backfill for existing catalog and promotion records.
UPDATE "Product"
SET "status" = CASE WHEN "isActive" THEN 'ACTIVE'::"ProductStatus" ELSE 'ARCHIVED'::"ProductStatus" END;

UPDATE "Coupon"
SET "title" = COALESCE("title", "description", "code"),
    "internalName" = COALESCE("internalName", "code", 'campaign')
WHERE "title" IS NULL OR "internalName" IS NULL;

UPDATE "OrderItem"
SET "originalUnitPrice" = "unitPrice"
WHERE "originalUnitPrice" IS NULL;
