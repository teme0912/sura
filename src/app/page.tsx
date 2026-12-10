import { Suspense } from "react";
import { connection } from "next/server";
import Storefront from "./storefront";
import { prisma } from "@/lib/prisma";
import { getStoreSettings } from "@/lib/store-settings";
import { LocalizedText } from "@/lib/language";

export default function HomePage() {
  return (
    <Suspense fallback={<main className="home-loading"><LocalizedText text="Loading Biruk Mart..." /></main>}>
      <HomeCatalog />
    </Suspense>
  );
}

async function HomeCatalog() {
  await connection();

  const [categories, products, settings] = await Promise.all([
    prisma.category.findMany({
      select: { id: true, name: true, _count: { select: { products: true } } },
      orderBy: { name: "asc" },
    }),
    prisma.product.findMany({
      where: { isActive: true },
      select: {
        id: true,
        name: true,
        description: true,
        price: true,
        stock: true,
        imageUrl: true,
        category: { select: { name: true } },
      },
      orderBy: { name: "asc" },
    }),
    getStoreSettings(),
  ]);

  return (
    <Storefront
      categories={categories.map(({ id, name, _count }) => ({
        id,
        name,
        productCount: _count.products,
      }))}
      products={products.map((product) => ({
        id: product.id,
        name: product.name,
        description: product.description,
        price: Number(product.price),
        stock: product.stock,
        imageUrl: product.imageUrl,
        category: product.category.name,
      }))}
      currency={settings.currency}
      deliveryThreshold={settings.deliveryThreshold}
    />
  );
}
