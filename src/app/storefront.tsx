"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState, useSyncExternalStore, useTransition, type FormEvent } from "react";
import {
  ArrowRight, Camera, Check, ChevronDown, ChevronRight, CircleUserRound, Grid2X2,
  Globe2, Hand, Headphones, Home, LayoutGrid, Mail,
  Pause, Play, Plus, Search, ShieldCheck, ShoppingBasket, ShoppingCart,
  Send, Tag, Trash2, Truck, UserRound, X, Minus,
} from "lucide-react";
import { createOrder } from "./actions";
import { OrderTracker } from "./order-tracker";
import { ProductArtwork } from "@/components/product-artwork";
import { formatMoney, type StoreCurrency } from "@/lib/money";
import { LanguageSwitcher, useLanguage } from "@/lib/language";

type Category = { id: string; name: string; productCount: number };
type Product = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  stock: number;
  imageUrl: string | null;
  category: string;
};
type CartLine = { productId: string; quantity: number };

function canOptimizeImage(source: string) {
  if (source.startsWith("/") && !source.startsWith("//")) return true;
  try {
    const url = new URL(source);
    return url.protocol === "https:" && url.hostname.endsWith(".public.blob.vercel-storage.com");
  } catch {
    return false;
  }
}

const CART_STORAGE_KEY = "biruk-mart-cart";
const CART_UPDATED_EVENT = "biruk-mart-cart-updated";
const EMPTY_CART_SNAPSHOT = "[]";
const SLIDE_INTERVAL_MS = 6000;
const slides = [
  {
    title: ["Biruk Mart: Global Groceries,", "Local Freshness."],
    description: ["Your World Delivered: From Local Farms to", "Your Table, Experience a Universe of Taste."],
  },
  {
    title: ["Fresh Picks for Every", "Part of Your Day."],
    description: ["Everyday essentials, carefully selected", "and delivered right to your door."],
  },
  {
    title: ["Your Home, Stocked", "With the Good Stuff."],
    description: ["Discover pantry favorites and household", "essentials from trusted partners."],
  },
  {
    title: ["A World of Everyday", "Essentials Awaits."],
    description: ["Shop smarter with a curated selection", "for your home and family."],
  },
];

const categoryImagePaths: Record<string, string> = {
  "Body Care": "/Body%20Care.jpg",
  "Breakfast and Drinks": "/Breakfast%20and%20Drinks.jpg",
  "Canned and Long-life": "/Canned%20and%20Long-life.jpg",
  "Cleaning and Household": "/Cleaning%20and%20Household.jpg",
  "Cooking Basics": "/Cooking%20Basics.jpg",
  "Feminine and Baby Care": "/Feminine%20and%20Baby%20Care.jpg",
  "Hair Care": "/Hair%20Care.jpg",
  "Health and First Aid": "/Health%20and%20First%20Aid.jpg",
};

type StorefrontProps = {
  categories: Category[];
  products: Product[];
  currency: StoreCurrency;
  deliveryThreshold: number;
};

function subscribeToCart(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CART_UPDATED_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CART_UPDATED_EVENT, onChange);
  };
}

function getCartSnapshot() {
  return window.localStorage.getItem(CART_STORAGE_KEY) ?? EMPTY_CART_SNAPSHOT;
}

function getServerCartSnapshot() {
  return EMPTY_CART_SNAPSHOT;
}

function parseCartSnapshot(snapshot: string, products: Product[]): CartLine[] {
  try {
    const parsed: unknown = JSON.parse(snapshot);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((line): line is CartLine =>
      typeof line?.productId === "string" &&
      Number.isInteger(line?.quantity) &&
      line.quantity > 0 &&
      products.some((product) => product.id === line.productId),
    );
  } catch (error) {
    console.error("Could not read the saved Biruk Mart cart.", error);
    return [];
  }
}

export default function Storefront({ categories, products, currency, deliveryThreshold }: StorefrontProps) {
  const { t } = useLanguage();
  const [activePanel, setActivePanel] = useState<string | null>(null);
  const [activeSlide, setActiveSlide] = useState(0);
  const [isCarouselPaused, setIsCarouselPaused] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const savedCart = useSyncExternalStore(subscribeToCart, getCartSnapshot, getServerCartSnapshot);
  const cartItems = useMemo(() => parseCartSnapshot(savedCart, products), [savedCart, products]);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");
  const [orderConfirmation, setOrderConfirmation] = useState<{ orderId: string; accessToken: string } | null>(null);
  const [notice, setNotice] = useState("");
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (isCarouselPaused) return;
    const timer = window.setInterval(() => {
      setActiveSlide((current) => (current + 1) % slides.length);
    }, SLIDE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [isCarouselPaused]);

  function persistCart(nextCart: CartLine[]) {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(nextCart));
      window.dispatchEvent(new Event(CART_UPDATED_EVENT));
    } catch (error) {
      console.error("Could not save the Biruk Mart cart in this browser.", error);
      setNotice(t("Your cart could not be saved in this browser. Check your browser storage settings."));
    }
  }

  const productMatches = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return products.slice(0, 6);
    return products.filter((product) =>
      `${product.name} ${product.category}`.toLowerCase().includes(query),
    ).slice(0, 6);
  }, [products, search]);

  const visibleProducts = useMemo(() => {
    const filtered = selectedCategory
      ? products.filter((product) => product.category === selectedCategory)
      : products;
    return filtered.slice(0, 8);
  }, [products, selectedCategory]);

  const cartLines = cartItems.flatMap((line) => {
    const product = products.find((candidate) => candidate.id === line.productId);
    return product ? [{ ...line, product }] : [];
  });
  const cartCount = cartItems.reduce((total, item) => total + item.quantity, 0);
  const subtotal = cartLines.reduce((total, line) => total + line.product.price * line.quantity, 0);
  const remainingForFreeDelivery = Math.max(0, deliveryThreshold - subtotal);
  const freeDeliveryUnlocked = subtotal >= deliveryThreshold;
  const categoryMatches = categories.filter((category) =>
    category.name.toLowerCase().includes(search.trim().toLowerCase()),
  ).slice(0, 6);

  function chooseCategory(category: string) {
    setSelectedCategory(category);
    setSearch("");
    setActivePanel(null);
    window.setTimeout(() => {
      document.getElementById("products")?.scrollIntoView({ behavior: "smooth" });
    }, 0);
  }

  function togglePanel(panel: string) {
    setActivePanel((current) => current === panel ? null : panel);
    setCheckoutError("");
    setOrderConfirmation(null);
  }

  function addToCart(product: Product) {
    if (product.stock < 1) {
      setNotice(t("{name} is currently out of stock.", { name: product.name }));
      return;
    }
    const existing = cartItems.find((line) => line.productId === product.id);
    if (existing && existing.quantity >= product.stock) {
      setNotice(t("Only {count} {name} available.", { count: product.stock, name: product.name }));
      window.setTimeout(() => setNotice(""), 2600);
      return;
    }
    persistCart(existing
      ? cartItems.map((line) => line.productId === product.id ? { ...line, quantity: line.quantity + 1 } : line)
      : [...cartItems, { productId: product.id, quantity: 1 }]);
    setNotice(t("Added to your cart."));
    window.setTimeout(() => setNotice(""), 2600);
  }

  function changeQuantity(productId: string, delta: number) {
    const product = products.find((item) => item.id === productId);
    const existing = cartItems.find((line) => line.productId === productId);
    if (!existing) return;
    const quantity = existing.quantity + delta;
    if (product && quantity > product.stock) {
      setNotice(t("Only {count} {name} available.", { count: product.stock, name: product.name }));
      window.setTimeout(() => setNotice(""), 2600);
      return;
    }
    persistCart(cartItems.flatMap((line) => {
      if (line.productId !== productId) return [line];
      return quantity < 1 ? [] : [{ ...line, quantity }];
    }));
    window.setTimeout(() => setNotice(""), 2600);
  }

  function submitOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCheckoutError("");
    const form = new FormData(event.currentTarget);
    const orderInput = {
      customer: String(form.get("customer") ?? ""),
      phone: String(form.get("phone") ?? ""),
      address: String(form.get("address") ?? ""),
      items: cartItems,
    };

    startTransition(async () => {
      try {
        const result = await createOrder(orderInput);
        if (!result.success) {
          setCheckoutError(t(result.error));
          return;
        }
        persistCart([]);
        setCheckoutOpen(false);
        setOrderConfirmation({ orderId: result.orderId, accessToken: result.accessToken });
      } catch (error) {
        console.error("Could not submit Biruk Mart order.", error);
        setCheckoutError(t("We could not submit your order right now. Your cart is saved; please try again."));
      }
    });
  }

  return (
    <main className="storefront">
      <div className="utility-bar">
        <div className="utility-inner">
          <div className="utility-left">
            <span><Truck size={20} />{t("Free Delivery on Orders Over {amount}", { amount: formatMoney(deliveryThreshold, currency) })}</span><i />
            <span><ShieldCheck size={18} />{t("Secure Payment")}</span><i />
            <span><Headphones size={20} />{t("24/7 Customer Support")}</span>
          </div>
          <div className="socials">
            <LanguageSwitcher />
            <a className="facebook" href="https://www.facebook.com/" target="_blank" rel="noreferrer" aria-label={t("Facebook")}>f</a>
            <a className="youtube" href="https://www.youtube.com/" target="_blank" rel="noreferrer" aria-label={t("YouTube")}>▶</a>
            <a className="telegram" href="https://t.me/wedaj_agegnew" target="_blank" rel="noreferrer" aria-label={t("Contact us on Telegram")}>➤</a>
          </div>
        </div>
      </div>

      <section className="hero-shell">
        <header className="navbar">
          <Link className="brand" href="/" aria-label={t("Biruk Mart home")}>
            <ShoppingCart className="brand-cart" size={50} strokeWidth={2.7} />
            <span>
              <span className="brand-name"><b>Biruk</b> <strong>Mart</strong></span>
              <span className="tagline">{t("Shop Smart. Live Better.")}</span>
            </span>
          </Link>

          <nav className="nav-pills" aria-label={t("Main navigation")}>
            <Link className="nav-pill active" href="/"><Home size={20} fill="currentColor" />{t("Home")}</Link>
            <Link className="nav-pill" href="/about"><CircleUserRound size={19} />{t("About")}</Link>
            <button className={`nav-pill ${activePanel === "categories" ? "active" : ""}`} onClick={() => togglePanel("categories")}><Grid2X2 size={19} />{t("Products")} <ChevronDown size={16} /></button>
            <Link className="nav-pill" href="/offers"><Tag size={19} />{t("Offers")}</Link>
            <button className={`nav-pill ${activePanel === "Contact" ? "active" : ""}`} onClick={() => togglePanel("Contact")}><Mail size={19} />{t("Contact")}</button>
          </nav>

          <button className="mobile-menu-button" onClick={() => togglePanel("mobile-nav")} aria-label={t("Open navigation menu")} aria-expanded={activePanel === "mobile-nav"}>
            <Grid2X2 size={18} />{t("Menu")}
          </button>

          <div className="nav-actions">
            <div className="search-wrap">
              <label className="search">
                <Search size={20} />
                <input
                  placeholder={t("Search products...")}
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setSelectedCategory("");
                    setActivePanel("search");
                  }}
                  onFocus={() => setActivePanel("search")}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && productMatches[0]) {
                      chooseCategory(productMatches[0].category);
                    }
                    if (event.key === "Escape") setActivePanel(null);
                  }}
                  aria-label={t("Search products...")}
                />
              </label>
              {activePanel === "search" && (
                <div className="search-popover">
                  <strong>{search ? t("Matching products") : t("Popular picks")}</strong>
                  {productMatches.map((product) => (
                    <button key={product.id} onClick={() => chooseCategory(product.category)}>
                      {product.name}<small>{t(product.category)}</small>
                    </button>
                  ))}
                  {categoryMatches.map((category) => (
                    <button key={category.id} onClick={() => chooseCategory(category.name)}>
                      {t(category.name)}<small>{category.productCount} {t("products")}</small>
                    </button>
                  ))}
                  {productMatches.length === 0 && categoryMatches.length === 0 && <p>{t("No matching products.")}</p>}
                </div>
              )}
            </div>
            <button className="cart-button" aria-label={`${t("Shopping cart")} (${cartCount})`} onClick={() => togglePanel("cart")}>
              <ShoppingCart size={27} /><span>{cartCount}</span>
            </button>
            <button className="profile" aria-label={t("User profile")} onClick={() => togglePanel("profile")}><CircleUserRound size={27} fill="white" /></button>
          </div>
        </header>

        <button className="category-button" onClick={() => togglePanel("categories")} aria-expanded={activePanel === "categories"}>
          <LayoutGrid size={23} fill="white" />{t("All Categories")} <ChevronDown size={20} />
        </button>

        <div className="hero">
          <Image
            className="hero-background"
            src="/grocery-hero.jpg"
            alt=""
            fill
            sizes="100vw"
            priority
          />
          <div className="hero-overlay" />
          <div className="hero-copy hero-copy-animate" key={activeSlide}>
            <h1>{t(slides[activeSlide].title[0])}<br />{t(slides[activeSlide].title[1])}</h1>
            <h2>{t(slides[activeSlide].description[0])}<br />{t(slides[activeSlide].description[1])}</h2>
            <div className="trust-row">
              <span><Globe2 size={27} />{t("CURATED GLOBAL")}<br />{t("SELECTION")}</span>
              <span><Truck size={27} />{t("TEMPERATURE CONTROLLED")}<br />{t("DELIVERY")}</span>
              <span><Hand size={27} />{t("TRUSTED")}<br />{t("PARTNERSHIPS")}</span>
            </div>
            <div className="globe">
              <Globe2 size={96} strokeWidth={1} />
            </div>
          </div>
          <div className="hero-pagination" role="group" aria-label={t("Hero slides")}>
            {slides.map((slide, index) => (
              <button
                key={index}
                className={index === activeSlide ? "active-dot" : ""}
                onClick={() => setActiveSlide(index)}
                aria-label={t("Show slide {count}", { count: index + 1 })}
                aria-pressed={index === activeSlide}
              />
            ))}
            <button
              className="hero-autoplay-toggle"
              onClick={() => setIsCarouselPaused((paused) => !paused)}
              aria-label={t(isCarouselPaused ? "Resume automatic slides" : "Pause automatic slides")}
              aria-pressed={isCarouselPaused}
            >
              {isCarouselPaused ? <Play size={13} fill="currentColor" /> : <Pause size={13} fill="currentColor" />}
            </button>
          </div>
          {selectedCategory && (
            <div className="selection-note" role="status">
              {t("Browsing")}: <strong>{t(selectedCategory)}</strong>
              <button onClick={() => setSelectedCategory("")} aria-label={t("Clear selected category")}><X size={15} /></button>
            </div>
          )}
        </div>

        {activePanel && activePanel !== "cart" && activePanel !== "search" && (
          <div className={`popover ${activePanel === "categories" ? "category-popover" : ""} ${activePanel === "profile" ? "profile-popover" : ""} ${activePanel === "Contact" ? "contact-popover" : ""}`}>
            <button className="popover-close" onClick={() => setActivePanel(null)} aria-label={t("Close menu")}><X size={18} /></button>
            {activePanel === "mobile-nav" ? (
              <div className="mobile-nav-list">
                <h3>{t("Navigation")}</h3>
                <Link href="/"><Home size={17} />{t("Home")}</Link>
                <Link href="/about"><CircleUserRound size={17} />{t("About")}</Link>
                <button onClick={() => setActivePanel("categories")}><Grid2X2 size={17} />{t("Products and categories")}</button>
                <Link href="/offers"><Tag size={17} />{t("Offers")}</Link>
                <button onClick={() => setActivePanel("Contact")}><Mail size={17} />{t("Contact")}</button>
                <Link href="/admin/login"><UserRound size={17} />{t("Admin sign in")}</Link>
              </div>
            ) : activePanel === "categories" ? (
              <>
                <h3>{t("Shop by category")}</h3>
                <div className="category-grid">
                  {categories.map((category) => (
                    <button key={category.id} onClick={() => chooseCategory(category.name)}>
                      {t(category.name)}<small>{category.productCount}</small>
                    </button>
                  ))}
                </div>
              </>
            ) : activePanel === "profile" ? (
              <div className="popover-message">
                <UserRound size={27} /><h3>{t("Store administration")}</h3>
                <p>{t("Sign in to manage products, orders and store settings.")}</p>
                <Link className="panel-action" href="/admin/login">{t("Admin sign in")} <ArrowRight size={15} /></Link>
              </div>
            ) : (
              <div className="popover-message contact-message">
                <Headphones size={27} /><h3>{t("Choose how to contact us")}</h3>
                <p>{t("Pick the channel that works best for you.")}</p>
                <div className="contact-options">
                  <a className="contact-option" href="mailto:temesgengodebo19@gmail.com" aria-label={t("Contact Biruk Mart")}>
                    <span className="contact-option-icon"><Mail size={18} /></span>
                    <span className="contact-option-copy"><strong>{t("Email")}</strong><small>temesgengodebo19@gmail.com</small></span>
                  </a>
                  <a className="contact-option" href="https://www.instagram.com/babila34633/" target="_blank" rel="noreferrer" aria-label={t("Contact Biruk Mart on Instagram")}>
                    <span className="contact-option-icon"><Camera size={18} /></span>
                    <span className="contact-option-copy"><strong>{t("Instagram")}</strong><small>@babila34633</small></span>
                  </a>
                  <a className="contact-option" href="https://www.facebook.com/" target="_blank" rel="noreferrer" aria-label={t("Open Facebook")}>
                    <span className="contact-option-icon"><span className="contact-facebook-mark">f</span></span>
                    <span className="contact-option-copy"><strong>{t("Facebook")}</strong><small>{t("Open Facebook")}</small></span>
                  </a>
                  <a className="contact-option" href="https://t.me/wedaj_agegnew" target="_blank" rel="noreferrer" aria-label={t("Contact the owner on Telegram")}>
                    <span className="contact-option-icon"><Send size={18} /></span>
                    <span className="contact-option-copy"><strong>{t("Telegram")}</strong><small>@wedaj_agegnew</small></span>
                  </a>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {notice && <div className="store-notice" role="status"><Check size={17} />{notice}</div>}

      <section className="home-catalog">
        <OrderTracker />
        <div className="showcase-banner">
          <div className="showcase-copy">
            <span className="home-eyebrow">{t("One easy place to shop")}</span>
            <h2>{t("Everyday essentials for your whole home.")}</h2>
            <p>{t("From pantry staples and fresh favorites to personal care, baby needs and pet supplies, find the things your household reaches for—all together at Biruk Mart.")}</p>
            <div className="showcase-trust">
              <span><Check size={16} /> {t("23 easy-to-browse categories")}</span>
              <span><Check size={16} /> {t("Useful picks for everyday life")}</span>
            </div>
            <button onClick={() => document.getElementById("categories")?.scrollIntoView({ behavior: "smooth" })}>
              {t("Explore our categories")} <ArrowRight size={17} />
            </button>
          </div>
          <div className="showcase-photo">
            <Image src="/products-showcase.jpg" alt="A shopping cart filled with fresh groceries and everyday essentials" fill sizes="(max-width: 700px) 100vw, 50vw" priority={false} />
            <div className="showcase-image-caption"><ShoppingBasket size={19} /> {t("Groceries, home care & more")}</div>
          </div>
        </div>

        <div className="home-section-heading" id="categories">
          <div>
            <span className="home-eyebrow">{t("Find what you need")}</span>
            <h2>{t("Shop by category")}</h2>
            <p>{t("Clear categories make it easy to find the right everyday products.")}</p>
          </div>
          <button className="home-browse-button" onClick={() => { document.getElementById("categories")?.scrollIntoView({ behavior: "smooth" }); setActivePanel("categories"); }}>
            {t("View all {count} categories", { count: categories.length })} <ChevronDown size={17} />
          </button>
        </div>
        <div className="home-category-grid">
          {categories.slice(0, 8).map((category, index) => {
            const image = categoryImagePaths[category.name];
            return (
              <button className="home-category-card" key={category.id} onClick={() => chooseCategory(category.name)}>
                {image && (
                  <span className="home-category-image" aria-hidden="true">
                    <Image
                      src={image}
                      alt=""
                      fill
                      sizes="(max-width: 600px) 50vw, (max-width: 900px) 33vw, 25vw"
                    />
                  </span>
                )}
                <span className="home-category-card-top">
                  <span>{String(index + 1).padStart(2, "0")}</span>
                </span>
                <strong>{t(category.name)}</strong>
                <span className="home-category-card-bottom">
                  <small>{category.productCount} {t("products")}</small>
                  <ChevronRight size={17} />
                </span>
              </button>
            );
          })}
        </div>

        <div className="home-featured-heading" id="products">
          <div>
            <span className="home-eyebrow">{t(selectedCategory ? "Selected category" : "From our catalog")}</span>
            <h2>{selectedCategory ? t(selectedCategory) : t("Popular everyday picks")}</h2>
          </div>
          {selectedCategory ? (
            <button className="home-text-button" onClick={() => setSelectedCategory("")}>{t("Show all products")} <ArrowRight size={17} /></button>
          ) : (
            <Link href="/offers">{t("See our current offer")} <Tag size={17} /></Link>
          )}
        </div>
        {visibleProducts.length ? (
          <div className="home-product-grid">
            {visibleProducts.map((product) => (
              <article className="home-product-card" key={product.id}>
                <div className="home-product-image">
                  {product.imageUrl ? (
                    <Image
                      src={product.imageUrl}
                      alt={product.name}
                      fill
                      sizes="(max-width: 600px) 45vw, 250px"
                      unoptimized={!canOptimizeImage(product.imageUrl)}
                    />
                  ) : (
                    <ProductArtwork name={product.name} category={product.category} />
                  )}
                  {product.stock === 0 && <span className="stock-tag">{t("Out of stock")}</span>}
                </div>
                <div className="home-product-info">
                  <span>{t(product.category)}</span>
                  <h3>{product.name}</h3>
                  <p>{t(product.description || "A handy pick for everyday life.")}</p>
                  <div className="home-product-buy">
                    <strong>{formatMoney(product.price, currency)}</strong>
                    <button onClick={() => addToCart(product)} disabled={product.stock < 1} aria-label={t("Add {name} to cart", { name: product.name })}>
                      <Plus size={16} /> {t("Add")}
                    </button>
                  </div>
                  <small className={`stock-copy ${product.stock > 0 ? "in-stock" : "out-of-stock"}`}>
                    {product.stock > 0 ? t("{count} available", { count: product.stock }) : t("Currently unavailable")}
                  </small>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="home-empty">{t("There are no products in this category yet.")}</p>
        )}
      </section>

      <footer className="home-footer">
        <span>Biruk Mart <b>·</b> {t("Shop Smart. Live Better.")}</span>
        <div><Link href="/about">{t("About")}</Link><Link href="/offers">{t("Offers")}</Link><a href="#categories">{t("Shop categories")}</a></div>
      </footer>

      {activePanel === "cart" && (
        <div className="cart-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setActivePanel(null);
        }}>
          <aside className="cart-drawer" role="dialog" aria-modal="true" aria-labelledby="cart-title">
            <header className="cart-drawer-header">
              <div><span className="home-eyebrow">{t("Your basket")}</span><h2 id="cart-title">{t("Shopping cart")} <small>({cartCount})</small></h2></div>
              <button className="cart-close" onClick={() => setActivePanel(null)} aria-label={t("Close cart")}><X size={21} /></button>
            </header>

            {orderConfirmation ? (
              <div className="order-success">
                <span><Check size={28} /></span>
                <h3>{t("Thank you for your order!")}</h3>
                <p>{t("Order #{number} is ready for payment. Save this 8-character number and enter it in Track your order on the home page to see approval and delivery updates. Use your private order page below for payment and receipt actions.", { number: orderConfirmation.orderId.slice(-8).toUpperCase() })}</p>
                <Link className="checkout-button" href={`/orders/${orderConfirmation.accessToken}`} onClick={() => { setOrderConfirmation(null); setActivePanel(null); }}>
                  {t("View order and payment steps")} <ArrowRight size={17} />
                </Link>
              </div>
            ) : (
              <>
                <div className="delivery-progress">
                  {freeDeliveryUnlocked ? (
                    <p><Check size={17} /> {t("You unlocked free delivery!")}</p>
                  ) : (
                    <p>{t("Add {amount} more to get free delivery.", { amount: formatMoney(remainingForFreeDelivery, currency) })}</p>
                  )}
                  <div><span style={{ width: `${Math.min(100, subtotal / Math.max(1, deliveryThreshold) * 100)}%` }} /></div>
                  <small>{t("Free delivery on orders of {amount} or more", { amount: formatMoney(deliveryThreshold, currency) })}</small>
                </div>

                <div className="cart-items">
                  {cartLines.length ? cartLines.map(({ product, quantity }) => (
                    <article className="cart-line" key={product.id}>
                      <div className="cart-line-art"><ProductArtwork name={product.name} category={product.category} /></div>
                      <div className="cart-line-copy">
                        <small>{product.category}</small>
                        <h3>{product.name}</h3>
                        <strong>{formatMoney(product.price * quantity, currency)}</strong>
                        <div className="quantity-control">
                          <button onClick={() => changeQuantity(product.id, -1)} aria-label={t("Decrease {name} quantity", { name: product.name })}><Minus size={14} /></button>
                          <span>{quantity}</span>
                          <button onClick={() => changeQuantity(product.id, 1)} aria-label={t("Increase {name} quantity", { name: product.name })}><Plus size={14} /></button>
                          <button className="remove-line" onClick={() => persistCart(cartItems.filter((line) => line.productId !== product.id))} aria-label={`${t("Remove")} ${product.name}`}><Trash2 size={15} />{t("Remove")}</button>
                        </div>
                      </div>
                    </article>
                  )) : (
                    <div className="cart-empty">
                      <ShoppingCart size={38} />
                      <h3>{t("Your cart is waiting")}</h3>
                      <p>{t("Add a few everyday essentials and they’ll show up here.")}</p>
                      <button onClick={() => { setActivePanel(null); document.getElementById("products")?.scrollIntoView({ behavior: "smooth" }); }}>{t("Browse products")}</button>
                    </div>
                  )}
                </div>

                {cartLines.length > 0 && (
                  <div className="cart-bottom">
                    <div className="cart-subtotal"><span>{t("Subtotal")}</span><strong>{formatMoney(subtotal, currency)}</strong></div>
                    <small>{t("Delivery offer is applied when your subtotal reaches {amount}.", { amount: formatMoney(deliveryThreshold, currency) })}</small>
                    {!checkoutOpen ? (
                      <button className="checkout-button" onClick={() => { setCheckoutOpen(true); setCheckoutError(""); }}>{t("Continue to checkout")} <ArrowRight size={18} /></button>
                    ) : (
                      <form className="checkout-form" onSubmit={submitOrder}>
                        <h3>{t("Delivery details")}</h3>
                        <label>{t("Full name")}<input name="customer" required maxLength={100} autoComplete="name" /></label>
                        <label>{t("Phone number")} <small>{t("Optional")}</small><input name="phone" type="tel" maxLength={30} autoComplete="tel" /></label>
                        <label>{t("Delivery address")}<textarea name="address" required maxLength={500} autoComplete="street-address" rows={2} /></label>
                        {checkoutError && <p className="checkout-error" role="alert">{checkoutError}</p>}
                        <button className="checkout-button" type="submit" disabled={isPending}>
                          {isPending ? t("Submitting order...") : t("Place order")}
                        </button>
                        <p className="payment-note">{t("After placing your order, choose bank transfer or Telebirr on your private order page and upload your receipt screenshot. The store approves orders after verifying payment.")}</p>
                      </form>
                    )}
                  </div>
                )}
              </>
            )}
          </aside>
        </div>
      )}
    </main>
  );
}

