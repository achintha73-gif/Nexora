// NEXORA modern checkout payment selector: compact cards with clear states and mobile-friendly tap targets.
import { Building2, Check, CreditCard, Truck } from "lucide-react";
import { paymentMethods } from "@/config/paymentConfig";

const icons = { truck: Truck, bank: Building2, card: CreditCard };

export default function PaymentMethods({ value, onChange }) {
  return (
    <div className="payment-method-grid" role="radiogroup" aria-label="Payment method">
      {paymentMethods.map((method) => {
        const Icon = icons[method.icon];
        const selected = value === method.id;
        return (
          <button
            className={`payment-method-card ${selected ? "selected" : ""}`}
            key={method.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(method.id)}
          >
            <span className="payment-method-icon"><Icon size={20} /></span>
            <span className="payment-method-copy">
              <strong>{method.label}</strong>
              <small>{method.description}</small>
            </span>
            <span className={`payment-method-check ${selected ? "visible" : ""}`}><Check size={15} /></span>
          </button>
        );
      })}
    </div>
  );
}
