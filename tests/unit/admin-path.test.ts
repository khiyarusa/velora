import { describe, expect, it } from "vitest";
import { normalizeAdminPath } from "@/lib/admin-path";

describe("private admin path", () => {
  it("accepts an unpredictable nested path", () => {
    expect(normalizeAdminPath("/studio-7f3c9d2a")).toBe("/studio-7f3c9d2a");
    expect(normalizeAdminPath("ops/azin-91ab")).toBe("/ops/azin-91ab");
    expect(normalizeAdminPath("/studio-7f3c9d2a/")).toBe("/studio-7f3c9d2a");
  });

  it("rejects the old public admin routes and reserved prefixes", () => {
    expect(normalizeAdminPath("/admin")).toBeNull();
    expect(normalizeAdminPath("/admin/login")).toBeNull();
    expect(normalizeAdminPath("/dashboard")).not.toBeNull();
    expect(normalizeAdminPath("/api/private")).toBeNull();
    expect(normalizeAdminPath("/shop")).toBeNull();
    expect(normalizeAdminPath("/account")).toBeNull();
  });

  it("rejects unsafe path shapes", () => {
    expect(normalizeAdminPath("")).toBeNull();
    expect(normalizeAdminPath("//evil.example")).toBeNull();
    expect(normalizeAdminPath("/has space")).toBeNull();
    expect(normalizeAdminPath("/trailing/../admin")).toBeNull();
  });
});
