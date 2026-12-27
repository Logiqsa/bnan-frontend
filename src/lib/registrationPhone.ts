export type RegistrationPhoneCountry = "SA" | "AE" | "KW" | "QA" | "BH" | "EG";

interface PhoneCountryRule {
  code: RegistrationPhoneCountry;
  label: string;
  dialCode: string;
  /** Local mobile number without the leading trunk zero. */
  mobile: RegExp;
  example: string;
}

export const REGISTRATION_PHONE_COUNTRIES: readonly PhoneCountryRule[] = [
  { code: "SA", label: "السعودية", dialCode: "966", mobile: /^5\d{8}$/, example: "05xxxxxxxx" },
  { code: "AE", label: "الإمارات", dialCode: "971", mobile: /^5\d{8}$/, example: "05xxxxxxxx" },
  { code: "KW", label: "الكويت", dialCode: "965", mobile: /^[569]\d{7}$/, example: "5xxxxxxx" },
  { code: "QA", label: "قطر", dialCode: "974", mobile: /^[3567]\d{7}$/, example: "3xxxxxxx" },
  { code: "BH", label: "البحرين", dialCode: "973", mobile: /^[36]\d{7}$/, example: "3xxxxxxx" },
  { code: "EG", label: "مصر", dialCode: "20", mobile: /^1[0125]\d{8}$/, example: "01xxxxxxxxx" },
];

const ruleFor = (country: RegistrationPhoneCountry) =>
  REGISTRATION_PHONE_COUNTRIES.find((rule) => rule.code === country);

const toAsciiDigits = (value: string) =>
  value
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0));

/**
 * Returns the number as international digits without "+" (for example
 * 966512345678), the format already stored for parents, or null when invalid.
 * A number typed with "+" or "00" is read by its own country code; otherwise
 * it is read as a local number of the selected country.
 */
export const normalizeRegistrationPhone = (
  value: string,
  country: RegistrationPhoneCountry = "SA",
): string | null => {
  const ascii = toAsciiDigits(value).trim();
  const international = ascii.startsWith("+") || ascii.replace(/[^\d]/g, "").startsWith("00");
  let digits = ascii.replace(/[^\d]/g, "");
  if (!digits) return null;

  if (international) {
    if (digits.startsWith("00")) digits = digits.slice(2);
    for (const rule of REGISTRATION_PHONE_COUNTRIES) {
      if (!digits.startsWith(rule.dialCode)) continue;
      let local = digits.slice(rule.dialCode.length);
      if (local.startsWith("0")) local = local.slice(1);
      if (rule.mobile.test(local)) return `${rule.dialCode}${local}`;
    }
    return null;
  }

  const rule = ruleFor(country);
  if (!rule) return null;
  // A local number pasted with the country code but without "+".
  if (digits.startsWith(rule.dialCode) && rule.mobile.test(digits.slice(rule.dialCode.length))) {
    return digits;
  }
  const local = digits.startsWith("0") ? digits.slice(1) : digits;
  return rule.mobile.test(local) ? `${rule.dialCode}${local}` : null;
};

/** Picks the country of an already stored number, for restoring a draft. */
export const registrationPhoneCountryOf = (value: string): RegistrationPhoneCountry | null => {
  const digits = toAsciiDigits(value).replace(/[^\d]/g, "").replace(/^00/, "");
  const rule = REGISTRATION_PHONE_COUNTRIES.find(
    (item) => digits.startsWith(item.dialCode) && item.mobile.test(digits.slice(item.dialCode.length)),
  );
  return rule?.code ?? null;
};
