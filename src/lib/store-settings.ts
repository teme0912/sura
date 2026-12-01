import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { parseStoreCurrency, type StoreCurrency } from "@/lib/money";

export type StoreSettingsData = {
  currency: StoreCurrency;
  deliveryThreshold: number;
  bankName: string;
  accountHolder: string;
  accountNumber: string;
  telebirrNumber: string;
  transferInstructions: string;
};

export async function getStoreSettings(): Promise<StoreSettingsData> {
  const settings = await prisma.storeSettings.findUnique({ where: { id: "store" } });
  if (settings) {
    const deliveryThreshold = Number(settings.deliveryThreshold);
    return {
      currency: parseStoreCurrency(settings.currency),
      deliveryThreshold: Number.isFinite(deliveryThreshold) && deliveryThreshold >= 0 ? deliveryThreshold : 50,
      bankName: settings.bankName ?? "",
      accountHolder: settings.accountHolder ?? "",
      accountNumber: settings.accountNumber ?? "",
      telebirrNumber: settings.telebirrNumber ?? "",
      transferInstructions: settings.transferInstructions ?? "",
    };
  }

  const fallbackThreshold = Number(process.env.STORE_DELIVERY_THRESHOLD ?? "50");
  return {
    currency: parseStoreCurrency(process.env.STORE_CURRENCY),
    deliveryThreshold: Number.isFinite(fallbackThreshold) && fallbackThreshold >= 0 ? fallbackThreshold : 50,
    bankName: process.env.STORE_BANK_NAME ?? "",
    accountHolder: process.env.STORE_ACCOUNT_HOLDER ?? "",
    accountNumber: process.env.STORE_ACCOUNT_NUMBER ?? "",
    telebirrNumber: process.env.STORE_TELEBIRR_NUMBER ?? "",
    transferInstructions: process.env.STORE_TRANSFER_INSTRUCTIONS ?? "",
  };
}

export function decimalAmount(amount: number) {
  return new Prisma.Decimal(amount.toFixed(2));
}
