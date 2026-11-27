import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { paymentConfig } from "@/config/paymentConfig";

const fields = [
  ["Bank Name", "bankName"],
  ["Account Name", "accountName"],
  ["Account Number", "accountNumber"],
  ["Branch", "branch"],
];

export default function BankDetails({ compact = false }) {
  const [copied, setCopied] = useState("");
  const copy = async (label, value) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(value);
      toast.success(`${label} copied`);
      window.setTimeout(() => setCopied(""), 1800);
    } catch {
      toast.error("Copy failed. Please select the value manually.");
    }
  };

  return (
    <div className={`bank-details-card ${compact ? "bank-details-compact" : ""}`}>
      <div className="bank-details-heading"><div><small className="eyebrow">Transfer securely</small><h3>Bank details</h3></div><span className="bank-badge">NEXORA</span></div>
      <p className="bank-details-note">Transfer the exact order total, then share the payment slip through WhatsApp so we can confirm your order.</p>
      <div className="bank-accounts">
        {paymentConfig.bankDetails.map((account) => (
          <div className="bank-account" key={account.bankName}>
            <div className="bank-account-name">{account.bankName}</div>
            <div className="bank-detail-list">
              {fields.slice(1).map(([label, key]) => {
                const value = account[key];
                const isCopied = copied === value;
                return <div className="bank-detail-row" key={`${account.bankName}-${key}`}><span>{label}</span><strong>{value}</strong>{key === "accountNumber" && <button type="button" onClick={() => copy(label, value)} aria-label={`Copy ${label} for ${account.bankName}`} className="copy-detail">{isCopied ? <Check size={15} /> : <Copy size={15} />}{isCopied ? "Copied" : "Copy account number"}</button>}</div>;
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
