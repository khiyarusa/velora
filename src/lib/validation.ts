import { z } from "zod";
import { toLatinDigits } from "@/lib/text";
import { PROVINCES } from "@/lib/constants";

const email = z.string().trim().toLowerCase().email("ایمیل معتبر نیست.").max(160);

const phone = z
  .string()
  .trim()
  .transform((value) => toLatinDigits(value).replace(/[\s-]/g, ""))
  .refine((value) => /^(\+98|0098|98|0)?9\d{9}$/.test(value), "شمارهٔ موبایل معتبر نیست.")
  .transform((value) => {
    const digits = value.replace(/^(\+98|0098|98)/, "0");
    return digits.startsWith("09") ? digits : `0${digits}`;
  });

export const passwordSchema = z
  .string()
  .min(8, "رمز عبور باید حداقل ۸ کاراکتر باشد.")
  .max(72, "رمز عبور بیش از حد طولانی است.")
  .regex(/[A-Za-z]/, "رمز عبور باید حداقل یک حرف داشته باشد.")
  .regex(/\d/, "رمز عبور باید حداقل یک عدد داشته باشد.");

export const registerSchema = z.object({
  name: z.string().trim().min(2, "نام را کامل وارد کنید.").max(80),
  email,
  password: passwordSchema,
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "رمز عبور را وارد کنید.").max(100),
});

export const profileSchema = z.object({
  name: z.string().trim().min(2, "نام را کامل وارد کنید.").max(80),
  phone: z.union([phone, z.literal("")]).optional(),
});

export const passwordChangeSchema = z
  .object({
    currentPassword: z.string().min(1, "رمز فعلی را وارد کنید."),
    newPassword: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "تکرار رمز عبور یکسان نیست.",
  });

export const addressSchema = z.object({
  fullName: z.string().trim().min(2, "نام گیرنده را وارد کنید.").max(80),
  phone,
  province: z.enum(PROVINCES),
  city: z.string().trim().min(2, "شهر را وارد کنید.").max(80),
  postalCode: z
    .string()
    .trim()
    .transform((value) => toLatinDigits(value).replace(/\s|-/g, ""))
    .refine((value) => /^\d{10}$/.test(value), "کد پستی باید ۱۰ رقم باشد."),
  line1: z.string().trim().min(10, "نشانی را کامل وارد کنید.").max(300),
  line2: z.string().trim().max(300).optional().or(z.literal("")),
});

export const checkoutSchema = addressSchema
  .extend({
    email,
    note: z.string().trim().max(500).optional().or(z.literal("")),
    shippingMethod: z.enum(["standard", "express"]),
  })
  .strict();

export const reviewSchema = z.object({
  productId: z.string().min(1),
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().trim().max(120).optional().or(z.literal("")),
  body: z.string().trim().min(10, "متن نظر باید حداقل ۱۰ کاراکتر باشد.").max(1200),
});

export const newsletterSchema = z.object({
  email,
});

export const couponCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .min(3, "کد تخفیف را وارد کنید.")
  .max(40)
  .regex(/^[A-Z0-9_-]+$/, "کد تخفیف معتبر نیست.");

export function firstError(error: z.ZodError): string {
  return error.issues[0]?.message ?? "اطلاعات واردشده معتبر نیست.";
}

export function formObject(formData: FormData): Record<string, string> {
  const entries: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === "string") entries[key] = value;
  }
  return entries;
}
