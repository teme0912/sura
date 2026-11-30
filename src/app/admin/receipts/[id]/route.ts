import { isAdminAuthenticated } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdminAuthenticated())) return new Response("Unauthorized", { status: 401 });
  const { id } = await params;
  const order = await prisma.order.findUnique({
    where: { id },
    select: { receiptData: true, receiptContentType: true, receiptFileName: true },
  });
  if (!order?.receiptData || !order.receiptContentType) return new Response("Receipt not found", { status: 404 });

  const safeName = (order.receiptFileName ?? "payment-receipt").replace(/[^\w.-]+/g, "-");
  return new Response(new Uint8Array(order.receiptData), {
    headers: {
      "Cache-Control": "private, no-store, max-age=0",
      "Content-Disposition": `inline; filename="${safeName}"`,
      "Content-Type": order.receiptContentType,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
