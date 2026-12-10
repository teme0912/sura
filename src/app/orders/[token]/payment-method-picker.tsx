"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, Building2, Check, CreditCard, Smartphone } from "lucide-react";
import { ReceiptForm } from "./receipt-form";
import { useLanguage } from "@/lib/language";

type PaymentProvider = "BANK_TRANSFER" | "TELEBIRR";

type PaymentMethod = {
  provider: PaymentProvider;
  title: string;
  description: string;
  configured: boolean;
  bankName: string | null;
  accountHolder: string | null;
  accountNumber: string | null;
  telebirrNumber: string | null;
  transferInstructions: string | null;
};

export function PaymentMethodPicker({
  accessToken,
  amount,
  methods,
  initialProvider,
  canUploadReceipt,
  receiptRejected,
}: {
  accessToken: string;
  amount: string;
  methods: PaymentMethod[];
  initialProvider: PaymentProvider | null;
  canUploadReceipt: boolean;
  receiptRejected: boolean;
}) {
  const { t } = useLanguage();
  const [selectedProvider, setSelectedProvider] = useState<PaymentProvider | null>(initialProvider);
  const [appliedProvider, setAppliedProvider] = useState<PaymentProvider | null>(initialProvider);
  const isLocked = initialProvider !== null;
  const selectedMethod = methods.find((method) => method.provider === appliedProvider);

  if (!selectedMethod) {
    return (
      <div className="payment-choice">
        <p className="payment-choice-prompt">{t("Select the payment method you want to use:")}</p>
        <fieldset className="payment-choice-grid">
          <legend className="payment-choice-legend">{t("Payment method")}</legend>
          {methods.map((method) => {
            const isSelected = selectedProvider === method.provider;
            return (
              <label className={`payment-choice-card${isSelected ? " is-selected" : ""}`} key={method.provider}>
                <input
                  type="radio"
                  name="paymentMethod"
                  value={method.provider}
                  checked={isSelected}
                  onChange={() => setSelectedProvider(method.provider)}
                />
                <span className="payment-choice-icon">
                  {method.provider === "TELEBIRR" ? <Smartphone size={22} /> : <Building2 size={22} />}
                </span>
                <span className="payment-choice-copy">
                  <strong>{t(method.title)}</strong>
                  <small>{t(method.provider === "TELEBIRR" ? "Pay from your mobile wallet" : "Pay from your bank account")}</small>
                </span>
                <span className="payment-choice-check" aria-hidden="true">
                  {isSelected && <Check size={17} />}
                </span>
              </label>
            );
          })}
        </fieldset>
        <button
          className="payment-primary-button payment-apply-button"
          type="button"
          disabled={!selectedProvider}
          onClick={() => setAppliedProvider(selectedProvider)}
        >
          {t("Apply payment method")} <ArrowRight size={17} />
        </button>
      </div>
    );
  }

  return (
    <div className="payment-selected">
      <div className="payment-selected-title">
        <span className="payment-method-icon">
          {selectedMethod.provider === "TELEBIRR" ? <Smartphone size={21} /> : <CreditCard size={21} />}
        </span>
        <div>
          <span className="payment-method-tag">{t("YOUR SELECTED METHOD")}</span>
          <h3>{t(selectedMethod.title)}</h3>
        </div>
        {!isLocked && (
          <button
            className="payment-change-button"
            type="button"
            onClick={() => {
              setAppliedProvider(null);
              setSelectedProvider(null);
            }}
          >
            <ArrowLeft size={15} /> {t("Change")}
          </button>
        )}
      </div>
      {selectedMethod.configured ? (
        <article className="payment-method-card payment-selected-card">
          <p>{t(selectedMethod.description)}</p>
          <dl className="bank-details">
            {selectedMethod.provider === "BANK_TRANSFER" && selectedMethod.bankName && (
              <div><dt>{t("Bank")}</dt><dd>{selectedMethod.bankName}</dd></div>
            )}
            {selectedMethod.accountHolder && (
              <div><dt>{t("Account holder")}</dt><dd>{selectedMethod.accountHolder}</dd></div>
            )}
            <div>
              <dt>{t(selectedMethod.provider === "TELEBIRR" ? "Telebirr number" : "Account number")}</dt>
              <dd>{selectedMethod.provider === "TELEBIRR" ? selectedMethod.telebirrNumber : selectedMethod.accountNumber}</dd>
            </div>
            <div className="bank-total"><dt>{t("Amount to send")}</dt><dd>{amount}</dd></div>
          </dl>
          {selectedMethod.transferInstructions && <p className="transfer-extra">{t(selectedMethod.transferInstructions)}</p>}
          {receiptRejected && <p className="receipt-error" role="status">{t("The previous receipt could not be verified. Check the amount and upload a new screenshot.")}</p>}
          {canUploadReceipt && <ReceiptForm accessToken={accessToken} paymentProvider={selectedMethod.provider} />}
        </article>
      ) : (
        <p className="payment-setup-note" role="status">
          {t(selectedMethod.provider === "TELEBIRR" ? "Telebirr details are not set up yet. Please contact the store before paying." : "Bank transfer details are not set up yet. Please contact the store before paying.")}
        </p>
      )}
    </div>
  );
}
