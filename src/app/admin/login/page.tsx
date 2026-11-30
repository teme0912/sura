import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ShoppingBasket, ShieldCheck } from "lucide-react";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { AdminLoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Admin sign in | Biruk Mart",
  robots: { index: false, follow: false },
};

export const instant = false;

export default async function AdminLoginPage() {
  await connection();
  if (await isAdminAuthenticated()) redirect("/admin");

  return (
    <main className="admin-login-page">
      <section className="admin-login-card">
        <Link className="admin-brand" href="/">
          <span className="admin-brand-icon"><ShoppingBasket size={26} /></span>
          <span><b>Biruk</b> <strong>Mart</strong><small>Store administration</small></span>
        </Link>
        <div className="admin-login-heading">
          <span className="admin-login-shield"><ShieldCheck size={23} /></span>
          <span className="admin-eyebrow">PRIVATE ADMIN AREA</span>
          <h1>Welcome back</h1>
          <p>Sign in to manage products, orders and payments.</p>
        </div>
        <AdminLoginForm />
        <p className="admin-login-footnote">Authorized store administrators only.</p>
      </section>
    </main>
  );
}
