import { ArrowUpRight, Building2, Check, Copy, Facebook, Instagram, MessageCircle } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import BankDetails from "@/components/checkout/BankDetails";
import { paymentConfig, socialLinks } from "@/config/paymentConfig";

const icons = { facebook: Facebook, instagram: Instagram, whatsapp: MessageCircle };

export function SocialLinks({ compact = false }) {
  return <div className={`social-links ${compact ? "social-links-compact" : ""}`} aria-label="NEXORA social media links">
    {socialLinks.map((social) => { const Icon = icons[social.id] || MessageCircle; return <a key={social.id} className="social-link" href={social.href} target="_blank" rel="noreferrer" aria-label={`Open NEXORA on ${social.label}`}><Icon size={compact ? 16 : 18} /><span>{compact ? "" : social.label}</span></a>; })}
  </div>;
}

export function PaymentInformation({ compact = false }) {
  const [copied, setCopied] = useState("");
  const copy = async (value) => { try { await navigator.clipboard.writeText(value); setCopied(value); toast.success("Account number copied"); window.setTimeout(() => setCopied(""), 1800); } catch { toast.error("Copy failed. Please select the number manually."); } };
  return <section className={`payment-information ${compact ? "payment-information-compact" : ""}`}>
    <div className="container">
      <div className="payment-information-heading">
        <div><small className="eyebrow">NEXORA / payment information</small><h2>Pay by bank transfer.</h2></div>
        <p>Choose either account, then send your payment slip through WhatsApp.</p>
      </div>
      <div className="payment-info-grid">
        {paymentConfig.bankDetails.map((account) => (
          <article className="payment-info-card" key={account.bankName}>
            <div className="payment-info-card-head">
              <span className="payment-info-icon"><Building2 size={19}/></span>
              <span className="payment-bank-label">{account.bankName}</span>
            </div>
            <strong className="payment-info-account-name">{account.accountName}</strong>
            <div className="payment-info-details">
              <span className="payment-info-branch">{account.branch}</span>
              <button
                type="button"
                className="copy-account-button"
                aria-label={`Copy ${account.bankName} account number ${account.accountNumber}`}
                onClick={() => copy(account.accountNumber)}
              >
                {copied === account.accountNumber ? <Check size={15}/> : <Copy size={15}/>}
                {copied === account.accountNumber ? "Copied" : account.accountNumber}
              </button>
            </div>
          </article>
        ))}
      </div>
      <a className="payment-whatsapp-link" href={`https://wa.me/${paymentConfig.whatsappNumber}`} target="_blank" rel="noreferrer">
        <MessageCircle size={18}/>
        <span>Send payment slip on WhatsApp</span>
        <ArrowUpRight size={16}/>
      </a>
    </div>
  </section>;
}
