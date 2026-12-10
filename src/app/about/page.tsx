import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowLeft, ArrowRight, Baby, Check, Heart, House, PawPrint, ShoppingBasket, Sparkles } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { ProductArtwork } from "@/components/product-artwork";
import { getStoreSettings } from "@/lib/store-settings";
import { formatMoney } from "@/lib/money";
import { LanguageSwitcher, LocalizedText } from "@/lib/language";

export const metadata = {
  title: "About Zaki Mart | Everyday shopping made simple",
  description: "Get to know Zaki Mart and explore the everyday products available in our store.",
};

export default function AboutPage() {
  return (
    <Suspense fallback={<main className="about-page"><div className="about-loading"><LocalizedText text="Loading Zaki Mart..." /></div></main>}>
      <AboutContent />
    </Suspense>
  );
}

async function AboutContent() {
  await connection();

  const [[categories, products, productCount], settings] = await Promise.all([
    prisma.$transaction([
      prisma.category.findMany({
        select: {
          id: true,
          name: true,
          _count: { select: { products: { where: { isActive: true } } } },
        },
        orderBy: { name: "asc" },
      }),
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
        take: 6,
      }),
      prisma.product.count({ where: { isActive: true } }),
    ]),
    getStoreSettings(),
  ]);

  return (
    <main className="about-page">
      <header className="about-header">
        <Link className="about-brand" href="/">
          <ShoppingBasket size={34} strokeWidth={2.5} />
          <span><b>Biruk</b> <strong>Mart</strong><small><LocalizedText text="Shop Smart. Live Better." /></small></span>
        </Link>
        <div className="about-header-actions">
          <LanguageSwitcher />
          <Link className="about-back" href="/"><ArrowLeft size={17} /> <LocalizedText text="Back to home" /></Link>
        </div>
      </header>

      <section className="about-hero">
        <div className="about-hero-copy">
          <span className="about-eyebrow"><Sparkles size={16} /> <LocalizedText text="A little more about us" /></span>
          <h1><LocalizedText text="Everyday shopping," /><br /><em><LocalizedText text="made simpler." /></em></h1>
          <p>
            <LocalizedText text="Biruk Mart brings the things you use every day together in one easy-to-explore store. Find groceries, home essentials, personal care, baby needs, pet supplies and digital top-ups." />
          </p>
          <Link className="about-primary-button" href="/"><LocalizedText text="Explore the store" /> <ArrowRight size={18} /></Link>
        </div>
        <div className="about-hero-art" aria-hidden="true">
          <div className="about-art-orbit orbit-one" />
          <div className="about-art-orbit orbit-two" />
          <div className="about-art-bag"><ShoppingBasket size={104} strokeWidth={1.4} /></div>
          <span className="about-float float-home"><House size={23} /></span>
          <span className="about-float float-baby"><Baby size={23} /></span>
          <span className="about-float float-pet"><PawPrint size={22} /></span>
          <span className="about-float float-heart"><Heart size={22} /></span>
        </div>
      </section>

      <section className="about-intro">
        <div>
          <span className="about-eyebrow"><LocalizedText text="Good things for everyday life" /></span>
          <h2><LocalizedText text="One store. Lots of everyday essentials." /></h2>
        </div>
        <p>
          <LocalizedText text="Whether you are topping up the pantry, picking up cleaning supplies or looking for baby and pet essentials, our clear categories help you find what you need without the guesswork. Browse at your own pace and see what is available in the store." />
        </p>
      </section>

      <section className="about-stats" aria-label="Biruk Mart catalog overview">
        <div><strong>{categories.length}</strong><span><LocalizedText text="easy-to-browse categories" /></span></div>
        <div><strong>{productCount}</strong><span><LocalizedText text="products in our catalog" /></span></div>
        <div><strong>1</strong><span><LocalizedText text="simple place to start" /></span></div>
      </section>

      <section className="about-categories">
        <div className="about-section-heading">
          <div>
            <span className="about-eyebrow"><LocalizedText text="Explore the range" /></span>
            <h2><LocalizedText text="What can you find here?" /></h2>
          </div>
          <span className="about-count"><LocalizedText text="{count} categories" values={{ count: categories.length }} /></span>
        </div>
        {categories.length ? (
          <div className="about-category-grid">
            {categories.map((category, index) => (
              <article className="about-category-card" key={category.id}>
                <span className="category-number">{String(index + 1).padStart(2, "0")}</span>
                <h3><LocalizedText text={category.name} /></h3>
                <p>{category._count.products} <LocalizedText text={category._count.products === 1 ? "item" : "items"} /> <LocalizedText text="to explore" /></p>
              </article>
            ))}
          </div>
        ) : (
          <p className="about-empty"><LocalizedText text="Our categories are being prepared. Please check back soon." /></p>
        )}
      </section>

      <section className="about-products">
        <div className="about-section-heading">
          <div>
            <span className="about-eyebrow"><LocalizedText text="From the live catalog" /></span>
            <h2><LocalizedText text="A few things in our store" /></h2>
          </div>
          <Link href="/" className="about-text-link"><LocalizedText text="Visit Biruk Mart" /> <ArrowRight size={17} /></Link>
        </div>
        {products.length ? (
          <div className="about-product-grid">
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
          <p className="about-empty"><LocalizedText text="There are no products in the catalog yet. Add products to Neon to show them here." /></p>
        )}
      </section>

      <footer className="about-footer">
        <span>Biruk Mart <b>·</b> <LocalizedText text="Shop Smart. Live Better." /></span>
        <Link href="/"><LocalizedText text="Back to the home page" /> <ArrowRight size={16} /></Link>
      </footer>
    </main>
  );
}
