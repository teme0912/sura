"use client";

import Image from "next/image";
import { useActionState, useEffect, useState } from "react";
import { FileCheck2, Upload } from "lucide-react";
import { submitPaymentReceipt, type ReceiptUploadState } from "./actions";

const initialState: ReceiptUploadState = { success: false, message: "" };

export function ReceiptForm({
  accessToken,
  paymentProvider,
}: {
  accessToken: string;
  paymentProvider: "BANK_TRANSFER" | "TELEBIRR";
}) {
  const [state, formAction, isPending] = useActionState(submitPaymentReceipt, initialState);
  const [previewUrl, setPreviewUrl] = useState("");
  const [fileName, setFileName] = useState("");

  useEffect(() => {
    if (!previewUrl) return;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  return (
    <form className="receipt-form" action={formAction}>
      <input type="hidden" name="accessToken" value={accessToken} />
      <input type="hidden" name="paymentProvider" value={paymentProvider} />
      <label className="receipt-file-input">
        <span><Upload size={18} />Choose a receipt screenshot or PDF</span>
        <input
          name="receipt"
          type="file"
          accept="image/jpeg,image/png,image/webp,application/pdf"
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            setFileName(file?.name ?? "");
            setPreviewUrl(file?.type.startsWith("image/") ? URL.createObjectURL(file) : "");
          }}
          required
        />
        <small>JPG, PNG, WebP or PDF · maximum 3 MB</small>
      </label>
      {previewUrl && (
        <div className="receipt-preview">
          <Image src={previewUrl} alt="Preview of the selected payment receipt" width={240} height={160} unoptimized />
          <span>{fileName}</span>
        </div>
      )}
      {!previewUrl && fileName && <p className="receipt-file-selected">Selected: {fileName}</p>}
      {state.message && <p className={state.success ? "receipt-success" : "receipt-error"} role={state.success ? "status" : "alert"}>{state.message}</p>}
      <button className="admin-primary-button" type="submit" disabled={isPending}>
        {isPending ? <FileCheck2 size={17} /> : <Upload size={17} />}
        {isPending ? "Uploading securely..." : `Send ${paymentProvider === "TELEBIRR" ? "Telebirr" : "bank transfer"} receipt`}
      </button>
    </form>
  );
}
