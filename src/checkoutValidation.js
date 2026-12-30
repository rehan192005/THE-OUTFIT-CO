// Names and cities may use apostrophes, hyphens and full stops: O'Brien, Anne-Marie, D. Kumar, St. Thomas
const NAME = /^\p{L}[\p{L}\p{M} .'’-]*$/u;

const fieldRules = {
  email: {
    required: "Email is required.",
    invalid: "Enter a valid email, like name@example.com.",
    test: (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
  },
  name: {
    required: "Full name is required.",
    invalid: "Enter your full name (at least 2 letters, no numbers).",
    test: (value) => value.length >= 2 && NAME.test(value),
  },
  phone: {
    required: "Phone number is required.",
    invalid: "Enter a 10-digit phone number starting with 6–9.",
    test: (value) => /^[6-9]\d{9}$/.test(value),
  },
  address: {
    required: "Address is required.",
    invalid: "Enter an address with at least 10 characters.",
    test: (value) => value.length >= 10,
  },
  city: {
    required: "City is required.",
    invalid: "Enter a city name without numbers.",
    test: (value) => NAME.test(value),
  },
  postalCode: {
    required: "Postal code is required.",
    invalid: "Enter a 6-digit postal code that does not start with 0.",
    test: (value) => /^[1-9]\d{5}$/.test(value),
  },
};

export const checkoutFields = Object.keys(fieldRules);

export function validateCheckoutField(field, rawValue) {
  const rule = fieldRules[field];
  if (!rule) return "";
  const value = typeof rawValue === "string" ? rawValue.trim() : "";
  if (!value) return rule.required;
  return rule.test(value) ? "" : rule.invalid;
}

export function validateCheckout(values = {}) {
  const normalized = Object.fromEntries(checkoutFields.map((field) => [
    field,
    typeof values[field] === "string" ? values[field].trim() : "",
  ]));
  const errors = Object.fromEntries(checkoutFields
    .map((field) => [field, validateCheckoutField(field, normalized[field])])
    .filter(([, message]) => message));
  return { values: normalized, errors };
}
