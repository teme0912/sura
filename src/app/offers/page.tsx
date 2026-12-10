import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowLeft, ArrowRight, BadgePercent, Check, ShoppingBasket, Tag, Truck } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { ProductArtwork } from "@/components/product-artwork";
import { getStoreSettings } from "@/lib/store-settings";
import { formatMoney } from "@/lib/money";
import { LanguageSwitcher, LocalizedText } from "@/lib/language";

export const metadata = {
  title: "Offers | Biruk Mart",
  description: "Explore the current Biruk Mart delivery offer and everyday products.",
};

export default function OffersPage() {
  return (
    <Suspense fallback={<main className="offers-page"><div className="about-loading"><LocalizedText text="Loading current offers..." /></div></main>}>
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
          <span><b>Biruk</b> <strong>Mart</strong><small><LocalizedText text="Shop Smart. Live Better." /></small></span>
        </Link>
        <nav className="secondary-nav" aria-label="Main navigation">
          <Link href="/"><LocalizedText text="Home" /></Link>
          <Link href="/about"><LocalizedText text="About" /></Link>
          <Link className="active" href="/offers"><LocalizedText text="Offers" /></Link>
        </nav>
        <div className="about-header-actions">
          <LanguageSwitcher />
          <Link className="about-back" href="/"><ArrowLeft size={17} /> <LocalizedText text="Back to home" /></Link>
        </div>
      </header>

      <section className="offers-hero">
        <div className="offers-hero-copy">
          <span className="offers-eyebrow"><Tag size={16} /><LocalizedText text="Biruk Mart offer" /></span>
          <h1><LocalizedText text="More ease." /><br /><LocalizedText text="Less delivery cost." /></h1>
          <p><LocalizedText text="Stock up on the things you need. We’ll take care of delivery when your order reaches {amount}." values={{ amount: formatMoney(settings.deliveryThreshold, settings.currency) }} /></p>
        </div>
        <article className="delivery-offer">
          <span><Truck size={24} /></span>
          <small><LocalizedText text="AVAILABLE NOW" /></small>
          <h2><LocalizedText text="Free delivery" /></h2>
          <p><LocalizedText text="When your cart subtotal is {amount} or more" values={{ amount: formatMoney(settings.deliveryThreshold, settings.currency) }} /></p>
          <div className="offer-steps">
            <span><Check size={15} /> <LocalizedText text="Add products to your cart" /></span>
            <span><Check size={15} /> <LocalizedText text="Reach {amount}" values={{ amount: formatMoney(settings.deliveryThreshold, settings.currency) }} /></span>
            <span><Check size={15} /> <LocalizedText text="Free delivery is applied" /></span>
          </div>
          <Link href="/#products"><LocalizedText text="Start shopping" /> <ArrowRight size={17} /></Link>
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
          <span className="about-eyebrow"><BadgePercent size={15} /> <LocalizedText text="Simple and straightforward" /></span>
          <h2><LocalizedText text="Your everyday basket, delivered." /></h2>
          <p>
            <LocalizedText text="Add the groceries and household products you need. The cart tracks your subtotal and shows how much is left before the free-delivery offer is unlocked. No code needed." />
          </p>
          <Link className="about-primary-button" href="/#products"><LocalizedText text="Browse products" /> <ArrowRight size={17} /></Link>
        </div>
      </section>

      <section className="offers-products">
        <div className="about-section-heading">
          <div>
            <span className="about-eyebrow"><LocalizedText text="From our {count}-product catalog" values={{ count: productCount }} /></span>
            <h2><LocalizedText text="Everyday picks to get you started" /></h2>
          </div>
          <Link href="/#products" className="about-text-link"><LocalizedText text="Shop all products" /> <ArrowRight size={17} /></Link>
        </div>
        {products.length ? (
          <div className="offer-product-grid">
            {products.map((product) => (
              <article className="about-product-card" key={product.id}>
                <div className="about-product-image">
                  <ProductArtwork name={product.name} category={product.category.name} />
                </div>
                <span className="product-check"><Check size={16} /></span>
                <small><LocalizedText text={product.category.name} /></small>
                <h3>{product.name}</h3>
                <p><LocalizedText text={product.description || "A useful everyday pick for your home."} /></p>
                <strong>{formatMoney(Number(product.price), settings.currency)}</strong>
              </article>
            ))}
          </div>
        ) : (
          <p className="about-empty"><LocalizedText text="New products and offers are on the way. Please check back soon." /></p>
        )}
      </section>

      <footer className="about-footer">
        <span>Biruk Mart <b>·</b> <LocalizedText text="Shop Smart. Live Better." /></span>
        <Link href="/about"><LocalizedText text="Get to know Biruk Mart" /> <ArrowRight size={16} /></Link>
      </footer>
    </main>
  );
}
