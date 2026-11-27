// NEXORA modern checkout payment-slip picker: local browser state only until a backend upload exists.
import { FileCheck2, FileUp, X } from "lucide-react";
import { toast } from "sonner";
import { paymentConfig } from "@/config/paymentConfig";

export default function PaymentSlip({ file, onChange }) {
  const chooseFile = (event) => {
    const next = event.target.files?.[0];
    event.target.value = "";
    if (!next) return;
    const maxBytes = paymentConfig.maxPaymentSlipSizeMb * 1024 * 1024;
    const allowed = ["image/jpeg", "image/png", "application/pdf"];
    if (!allowed.includes(next.type)) {
      toast.error("Please choose a JPG, JPEG, PNG, or PDF file.");
      return;
    }
    if (next.size > maxBytes) {
      toast.error(`Payment slip must be under ${paymentConfig.maxPaymentSlipSizeMb}MB.`);
      return;
    }
    onChange(next);
    toast.success("Payment slip selected locally.");
  };

  return (
    <div className="payment-slip-card">
      <div className="payment-slip-heading"><div><small className="eyebrow">Optional for bank transfer</small><h3>Upload payment slip</h3></div><FileUp size={20} /></div>
      <p>Accepted: {paymentConfig.acceptedPaymentSlipTypes.join(", ")} · max {paymentConfig.maxPaymentSlipSizeMb}MB. The file stays in this browser session until backend upload is connected.</p>
      {file ? <div className="payment-slip-file"><span className="payment-slip-file-icon"><FileCheck2 size={18} /></span><div><strong>{file.name}</strong><small>{(file.size / 1024 / 1024).toFixed(2)}MB selected locally</small></div><button type="button" onClick={() => onChange(null)} aria-label="Remove payment slip"><X size={17} /></button></div> : <label className="upload-slip-button"><FileUp size={17} /> Choose a file<input type="file" accept=".jpg,.jpeg,.png,.pdf" onChange={chooseFile} /></label>}
    </div>
  );
}
