import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowLeft, ArrowRight, BadgePercent, Check, ShoppingBasket, Tag, Truck } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { ProductArtwork } from "@/components/product-artwork";
import { getStoreSettings } from "@/lib/store-settings";
import { formatMoney } from "@/lib/money";

export const metadata = {
  title: "Offers | Biruk Mart",
  description: "Explore the current Biruk Mart delivery offer and everyday products.",
};

export default function OffersPage() {
  return (
    <Suspense fallback={<main className="offers-page"><div className="about-loading">Loading current offers...</div></main>}>
      <OffersContent />
    </Suspense>
  );
}

async function OffersContent() {
  await connection();
  const [[products, productCount], settings] = await Promise.all([
    prisma.$transaction([
      prisma.product.findMany({
        where: { isActive: true },
        select: {
          id: true,
          name: true,
          description: true,
          price: true,
          category: { select: { name: true } },
        },
        orderBy: { name: "asc" },
        take: 8,
      }),
      prisma.product.count({ where: { isActive: true } }),
    ]),
    getStoreSettings(),
  ]);

  return (
    <main className="offers-page">
      <header className="about-header">
        <Link className="about-brand" href="/">
          <ShoppingBasket size={34} strokeWidth={2.5} />
          <span><b>Biruk</b> <strong>Mart</strong><small>Shop Smart. Live Better.</small></span>
        </Link>
        <nav className="secondary-nav" aria-label="Main navigation">
          <Link href="/">Home</Link>
          <Link href="/about">About</Link>
          <Link className="active" href="/offers">Offers</Link>
        </nav>
        <Link className="about-back" href="/"><ArrowLeft size={17} /> Back to home</Link>
      </header>

      <section className="offers-hero">
        <div className="offers-hero-copy">
          <span className="offers-eyebrow"><Tag size={16} />Biruk Mart offer</span>
          <h1>More ease.<br />Less delivery cost.</h1>
          <p>Stock up on the things you need. We’ll take care of delivery when your order reaches {formatMoney(settings.deliveryThreshold, settings.currency)}.</p>
        </div>
        <article className="delivery-offer">
          <span><Truck size={24} /></span>
          <small>AVAILABLE NOW</small>
          <h2>Free delivery</h2>
          <p>When your cart subtotal is <strong>{formatMoney(settings.deliveryThreshold, settings.currency)} or more</strong></p>
          <div className="offer-steps">
            <span><Check size={15} /> Add products to your cart</span>
            <span><Check size={15} /> Reach {formatMoney(settings.deliveryThreshold, settings.currency)}</span>
            <span><Check size={15} /> Free delivery is applied</span>
          </div>
          <Link href="/#products">Start shopping <ArrowRight size={17} /></Link>
        </article>
      </section>

      <section className="offer-explainer">
        <div className="offer-explainer-image">
          <Image
            src="/products-showcase.jpg"
            alt="A shopping cart filled with groceries and everyday essentials"
            fill
            sizes="(max-width: 700px) 100vw, 45vw"
          />
        </div>
        <div>
          <span className="about-eyebrow"><BadgePercent size={15} /> Simple and straightforward</span>
          <h2>Your everyday basket, delivered.</h2>
          <p>
            Add the groceries and household products you need. The cart tracks your subtotal and
            shows how much is left before the free-delivery offer is unlocked. No code needed.
          </p>
          <Link className="about-primary-button" href="/#products">Browse products <ArrowRight size={17} /></Link>
        </div>
      </section>

      <section className="offers-products">
        <div className="about-section-heading">
          <div>
            <span className="about-eyebrow">From our {productCount}-product catalog</span>
            <h2>Everyday picks to get you started</h2>
          </div>
          <Link href="/#products" className="about-text-link">Shop all products <ArrowRight size={17} /></Link>
        </div>
        {products.length ? (
          <div className="offer-product-grid">
            {products.map((product) => (
              <article className="about-product-card" key={product.id}>
                <div className="about-product-image">
                  <ProductArtwork name={product.name} category={product.category.name} />
                </div>
                <span className="product-check"><Check size={16} /></span>
                <small>{product.category.name}</small>
                <h3>{product.name}</h3>
                <p>{product.description || "A useful everyday pick for your home."}</p>
                <strong>{formatMoney(Number(product.price), settings.currency)}</strong>
              </article>
            ))}
          </div>
        ) : (
          <p className="about-empty">New products and offers are on the way. Please check back soon.</p>
        )}
      </section>

      <footer className="about-footer">
        <span>Biruk Mart <b>·</b> Shop Smart. Live Better.</span>
        <Link href="/about">Get to know Biruk Mart <ArrowRight size={16} /></Link>
      </footer>
    </main>
  );
}
