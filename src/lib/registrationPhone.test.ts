import { describe, expect, it } from "vitest";
import { normalizeRegistrationPhone, registrationPhoneCountryOf } from "./registrationPhone";

describe("normalizeRegistrationPhone", () => {
  it("keeps Saudi and Egyptian numbers working", () => {
    expect(normalizeRegistrationPhone("0512345678", "SA")).toBe("966512345678");
    expect(normalizeRegistrationPhone("512345678", "SA")).toBe("966512345678");
    expect(normalizeRegistrationPhone("01012345678", "EG")).toBe("201012345678");
  });

  it("registers a UAE local number as UAE, not Saudi", () => {
    expect(normalizeRegistrationPhone("0501234567", "AE")).toBe("971501234567");
    expect(normalizeRegistrationPhone("050 123 4567", "AE")).toBe("971501234567");
  });

  it("accepts Kuwaiti 8-digit mobiles", () => {
    expect(normalizeRegistrationPhone("51234567", "KW")).toBe("96551234567");
    expect(normalizeRegistrationPhone("96551234567", "KW")).toBe("96551234567");
    expect(normalizeRegistrationPhone("5123456", "KW")).toBeNull();
  });

  it("reads international numbers by their own code", () => {
    expect(normalizeRegistrationPhone("+971 50 123 4567", "SA")).toBe("971501234567");
    expect(normalizeRegistrationPhone("0096551234567", "SA")).toBe("96551234567");
    expect(normalizeRegistrationPhone("+966512345678", "KW")).toBe("966512345678");
    expect(normalizeRegistrationPhone("+44 7700 900123", "SA")).toBeNull();
  });

  it("accepts Arabic-Indic digits", () => {
    expect(normalizeRegistrationPhone("٠٥٠١٢٣٤٥٦٧", "AE")).toBe("971501234567");
  });

  it("rejects numbers that do not fit the selected country", () => {
    expect(normalizeRegistrationPhone("0512345678", "KW")).toBeNull();
    expect(normalizeRegistrationPhone("", "SA")).toBeNull();
  });

  it("recovers the country of a stored number", () => {
    expect(registrationPhoneCountryOf("96551234567")).toBe("KW");
    expect(registrationPhoneCountryOf("971501234567")).toBe("AE");
  });
});
