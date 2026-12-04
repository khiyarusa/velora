import { describe, expect, it } from "vitest";
import { decodeBase32, generateTotp, verifyTotp } from "@/lib/totp";

const SECRET = "JBSWY3DPEHPK3PXP";

describe("administrator TOTP", () => {
  it("decodes a base32 secret", () => {
    expect([...decodeBase32(SECRET)]).toEqual([72, 101, 108, 108, 111, 33, 0xde, 0xad, 0xbe, 0xef]);
  });

  it("generates a six-digit RFC 6238 code", () => {
    const code = generateTotp(SECRET, 1_700_000_000_000);
    expect(code).toMatch(/^\d{6}$/);
    expect(generateTotp(SECRET, 1_700_000_000_000)).toBe(code);
  });

  it("accepts the current code and the adjacent time window", () => {
    const timestamp = 1_700_000_000_000;
    const code = generateTotp(SECRET, timestamp);
    expect(verifyTotp(SECRET, code, timestamp)).toBe(true);
    expect(verifyTotp(SECRET, generateTotp(SECRET, timestamp - 30_000), timestamp)).toBe(true);
    expect(verifyTotp(SECRET, "000000", timestamp)).toBe(false);
    expect(verifyTotp(SECRET, "not-a-code", timestamp)).toBe(false);
  });
});
