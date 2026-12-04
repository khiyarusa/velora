import crypto from "node:crypto";

export type PaymentIntent = {
  provider: string;
  reference: string;
  status: "PENDING" | "PAID" | "FAILED";
  simulated: boolean;
};

/**
 * Payment gateways implement this interface. The store talks only to the
 * interface, so replacing the simulator with a real PSP does not touch the
 * order or checkout domain code.
 */
export interface PaymentProvider {
  readonly id: string;
  createIntent(input: { orderNumber: string; amount: number }): Promise<PaymentIntent>;
  confirm(input: { reference: string; amount: number }): Promise<PaymentIntent>;
  refund(input: { reference: string; amount: number }): Promise<PaymentIntent>;
}

export class SimulatedPaymentProvider implements PaymentProvider {
  readonly id = "simulated";

  async createIntent({ orderNumber }: { orderNumber: string; amount: number }): Promise<PaymentIntent> {
    return {
      provider: this.id,
      reference: `SIM-${orderNumber}-${crypto.randomBytes(3).toString("hex")}`,
      status: "PENDING",
      simulated: true,
    };
  }

  async confirm({ reference, amount }: { reference: string; amount: number }): Promise<PaymentIntent> {
    if (amount <= 0) return { provider: this.id, reference, status: "FAILED", simulated: true };
    return { provider: this.id, reference, status: "PAID", simulated: true };
  }

  async refund({ reference }: { reference: string; amount: number }): Promise<PaymentIntent> {
    return { provider: this.id, reference, status: "PAID", simulated: true };
  }
}

export function getPaymentProvider(): PaymentProvider {
  // A real provider is selected here once credentials are configured.
  return new SimulatedPaymentProvider();
}
