-- Документы сделки по заказу: платёжка покупателя, счёт-фактура/акт/накладная продавца.
CREATE TYPE "OrderDocKind" AS ENUM ('PAYMENT_ORDER', 'INVOICE_FACTURA', 'ACT', 'WAYBILL', 'CONTRACT', 'OTHER');

CREATE TABLE "OrderDocument" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "sellerId" TEXT NOT NULL,
    "uploadedById" TEXT NOT NULL,
    "kind" "OrderDocKind" NOT NULL,
    "fileUrl" TEXT NOT NULL,
    "fileName" TEXT,
    "number" TEXT,
    "docDate" TIMESTAMP(3),
    "amount" DECIMAL(12,2),
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OrderDocument_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "OrderDocument_orderId_sellerId_idx" ON "OrderDocument"("orderId", "sellerId");

ALTER TABLE "OrderDocument" ADD CONSTRAINT "OrderDocument_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;
