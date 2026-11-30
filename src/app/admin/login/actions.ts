"use server";

import { redirect } from "next/navigation";
import { clearAdminSession, createAdminSession, verifyAdminCredentials } from "@/lib/admin-auth";

export async function loginAdmin(_previousState: { error: string }, formData: FormData) {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!username || !password) return { error: "Enter your admin username and password." };

  try {
    if (!verifyAdminCredentials(username, password)) {
      return { error: "Those admin details do not match. Please try again." };
    }
    await createAdminSession();
  } catch (error) {
    console.error("Biruk Mart admin login could not create a session.", error);
    return { error: "Admin login is not configured correctly. Check the server environment settings." };
  }

  redirect("/admin");
}

export async function logoutAdmin() {
  await clearAdminSession();
  redirect("/admin/login");
}
