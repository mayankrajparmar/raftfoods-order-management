import { useState } from "react";
import type { FormEvent } from "react";
import type { DeliveryDetails } from "../types";

interface CheckoutFormProps {
  onSubmit: (details: DeliveryDetails) => void;
  submitting: boolean;
  submitError: string | null;
}

type FieldErrors = Partial<Record<keyof DeliveryDetails, string>>;

function validate(details: DeliveryDetails): FieldErrors {
  const errors: FieldErrors = {};
  if (!details.name.trim()) errors.name = "Name is required.";
  if (details.address.trim().length < 5) {
    errors.address = "Enter a full delivery address.";
  }
  if (!/^[0-9+()\-\s]{7,20}$/.test(details.phone.trim())) {
    errors.phone = "Enter a valid phone number.";
  }
  return errors;
}

export function CheckoutForm({ onSubmit, submitting, submitError }: CheckoutFormProps) {
  const [details, setDetails] = useState<DeliveryDetails>({
    name: "",
    address: "",
    phone: "",
  });
  const [errors, setErrors] = useState<FieldErrors>({});

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const fieldErrors = validate(details);
    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length === 0) {
      onSubmit(details);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className="form-field">
        <label htmlFor="name">Full name</label>
        <input
          id="name"
          value={details.name}
          onChange={(e) => setDetails({ ...details, name: e.target.value })}
          aria-invalid={Boolean(errors.name)}
          aria-describedby={errors.name ? "name-error" : undefined}
        />
        {errors.name && (
          <span className="form-error" id="name-error">
            {errors.name}
          </span>
        )}
      </div>

      <div className="form-field">
        <label htmlFor="address">Delivery address</label>
        <textarea
          id="address"
          rows={3}
          value={details.address}
          onChange={(e) => setDetails({ ...details, address: e.target.value })}
          aria-invalid={Boolean(errors.address)}
          aria-describedby={errors.address ? "address-error" : undefined}
        />
        {errors.address && (
          <span className="form-error" id="address-error">
            {errors.address}
          </span>
        )}
      </div>

      <div className="form-field">
        <label htmlFor="phone">Phone number</label>
        <input
          id="phone"
          type="tel"
          value={details.phone}
          onChange={(e) => setDetails({ ...details, phone: e.target.value })}
          aria-invalid={Boolean(errors.phone)}
          aria-describedby={errors.phone ? "phone-error" : undefined}
        />
        {errors.phone && (
          <span className="form-error" id="phone-error">
            {errors.phone}
          </span>
        )}
      </div>

      {submitError && <p className="form-error" role="alert">{submitError}</p>}

      <button className="primary-button" type="submit" disabled={submitting}>
        {submitting ? "Placing order..." : "Place order"}
      </button>
    </form>
  );
}
