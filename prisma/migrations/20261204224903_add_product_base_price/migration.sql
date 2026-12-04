ALTER TABLE "products" ADD COLUMN "base_price" DECIMAL(10,2);
UPDATE "products" SET "base_price" = "unit_price";
ALTER TABLE "products" ALTER COLUMN "base_price" SET NOT NULL;