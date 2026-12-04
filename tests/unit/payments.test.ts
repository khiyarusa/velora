import { describe, expect, it } from "vitest";
import { SimulatedPaymentProvider, getPaymentProvider } from "@/lib/payments";

describe("payment provider abstraction", () => {
  it("creates a pending simulated intent", async () => {
    const provider = getPaymentProvider();
    const intent = await provider.createIntent({ orderNumber: "VL-1405-9999", amount: 1_000_000 });
    expect(intent).toMatchObject({ provider: "simulated", status: "PENDING", simulated: true });
    expect(intent.reference).toContain("VL-1405-9999");
  });

  it("confirms a positive amount", async () => {
    const provider = new SimulatedPaymentProvider();
    const intent = await provider.confirm({ reference: "SIM-1", amount: 250_000 });
    expect(intent.status).toBe("PAID");
  });

  it("fails a zero amount", async () => {
    const provider = new SimulatedPaymentProvider();
    const intent = await provider.confirm({ reference: "SIM-2", amount: 0 });
    expect(intent.status).toBe("FAILED");
  });
});
