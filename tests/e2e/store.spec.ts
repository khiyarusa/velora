import "dotenv/config";
import { test, expect } from "@playwright/test";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const CHECKOUT_EMAIL = "qa-checkout@example.com";
const RUN = Date.now().toString().slice(-7);
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "admin@azin.ir";
const DEMO_PASSWORD = process.env.ADMIN_PASSWORD || "Azin@1404";
const ADMIN_BASE = process.env.ADMIN_ACCESS_PATH;
if (!ADMIN_BASE) throw new Error("ADMIN_ACCESS_PATH must be set to run the private-admin E2E suite.");

test.describe.configure({ mode: "serial" });

test.afterAll(async () => {
  await prisma.product.deleteMany({ where: { slug: { startsWith: "qa-product-" } } });
  await prisma.coupon.deleteMany({ where: { internalName: { startsWith: "qa-" } } });
  await prisma.$disconnect();
});

test("AZIN storefront, cart, coupon and simulated checkout work end to end", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: /پوستی که نفس می‌کشد/ })).toBeVisible();
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  const viewport = page.viewportSize()!;
  expect(width).toBeLessThanOrEqual(viewport.width + 1);

  await page.goto("/shop");
  await expect(page.getByRole("heading", { level: 1, name: "همهٔ محصولات" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "فیلترها" }).first()).toBeVisible();

  await page.locator('aside form').first().getByRole("checkbox", { name: "AZIN LAB" }).check();
  await page.locator('aside form').first().getByRole("button", { name: "اعمال فیلترها" }).click();
  await page.waitForURL(/brand=azin-lab/);
  await expect(page.locator("article").first()).toBeVisible();

  await page.goto("/product/serum-vitamin-c");
  await expect(page.getByRole("heading", { level: 1, name: /سرم روشن‌کننده/ })).toBeVisible();
  await expect(page.getByText(/کمپین فعال: کمپین نور/)).toBeVisible();
  await page.getByRole("button", { name: "افزودن به سبد" }).click();
  await expect(page.getByRole("link", { name: "دیدن سبد خرید" })).toBeVisible();

  await page.goto("/cart");
  await expect(page.getByRole("heading", { level: 1, name: "سبد خرید" })).toBeVisible();
  await expect(page.getByText("سرم روشن‌کننده ویتامین C").first()).toBeVisible();
  await expect(page.getByText("تخفیف محصولات").first()).toBeVisible();

  await page.getByLabel("کد تخفیف").fill("AZIN10");
  await page.getByRole("button", { name: "اعمال" }).click();
  await expect(page.getByText(/کد AZIN10 اعمال شد/)).toBeVisible();

  await page.getByRole("link", { name: /ادامهٔ فرآیند خرید/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "تسویه حساب" })).toBeVisible();

  await page.getByLabel("ایمیل", { exact: true }).fill(CHECKOUT_EMAIL);
  await page.getByLabel("نام و نام خانوادگی گیرنده").fill("مشتری آزمون");
  await page.getByLabel("شمارهٔ موبایل", { exact: true }).fill("09121234567");
  await page.getByLabel("شهر").fill("تهران");
  await page.getByLabel("کد پستی").fill("1968763411");
  await page.getByLabel("نشانی", { exact: true }).fill("خیابان آزمون، کوچهٔ تست، پلاک ۱");
  await page.locator("form input[type=checkbox]").last().check();
  await page.getByRole("button", { name: "ثبت سفارش و پرداخت" }).click();

  await page.waitForURL(/\/checkout\/pay\//);
  await expect(page.getByRole("heading", { name: "پرداخت آزمایشی سفارش" })).toBeVisible();
  await page.getByRole("button", { name: "تأیید پرداخت آزمایشی" }).click();
  await page.waitForURL(/\/order\//);
  await expect(page.getByRole("heading", { name: "سفارش شما ثبت شد" })).toBeVisible();
  await expect(page.getByText("پرداخت شبیه‌سازی‌شده با موفقیت ثبت شد.").first()).toBeVisible();

  const order = await prisma.order.findFirst({ where: { email: CHECKOUT_EMAIL }, orderBy: { createdAt: "desc" } });
  expect(order?.status).toBe("PAID");
  expect(order?.total).toBeGreaterThan(0);
});

test("customer can register, log out and log back in", async ({ page }) => {
  const email = `qa-${RUN}@example.com`;
  const password = "Azin@1404";

  await page.goto("/auth/register");
  await page.getByLabel("نام و نام خانوادگی").fill("کاربر آزمون");
  await page.getByLabel("ایمیل", { exact: true }).fill(email);
  await page.getByLabel("رمز عبور").fill(password);
  await page.locator("form input[type=checkbox]").check();
  await page.getByRole("button", { name: "ساخت حساب" }).click();
  await page.waitForURL("**/account");
  await expect(page.getByRole("heading", { name: "کاربر آزمون" })).toBeVisible();

  await page.locator('details summary[aria-label="حساب کاربری"]').click();
  await page.getByRole("button", { name: "خروج" }).click();
  await page.waitForURL("**/");

  await page.goto("/auth/login");
  await page.getByLabel("ایمیل", { exact: true }).fill(email);
  await page.getByLabel("رمز عبور").fill(password);
  await page.getByRole("button", { name: "ورود به حساب" }).click();
  await page.waitForURL("**/account");
  await expect(page.getByRole("heading", { name: "کاربر آزمون" })).toBeVisible();

  await prisma.user.deleteMany({ where: { email } });
});

test("admin access is private and admin can create and archive a product", async ({ page }) => {
  await page.goto(ADMIN_BASE);
  await page.waitForURL((url) => url.pathname === `${ADMIN_BASE}/login`);
  await expect(page.getByRole("heading", { name: "ورود به پنل" })).toBeVisible();

  await page.fill("#admin-email", ADMIN_EMAIL);
  await page.fill("#admin-password", DEMO_PASSWORD);
  await page.getByRole("button", { name: "ورود به پنل مدیریت" }).click();
  await page.waitForURL((url) => url.pathname === ADMIN_BASE);
  await expect(page.getByRole("heading", { name: /سلام/ })).toBeVisible();

  await page.goto(`${ADMIN_BASE}/products/new`);
  const name = `محصول آزمون ${RUN}`;
  await page.getByLabel("نام محصول").fill(name);
  await page.getByLabel("نامک URL (لاتین)").fill(`qa-product-${RUN}`);
  await page.getByLabel("زیرعنوان").fill("محصول ساخته‌شده در آزمون خودکار");
  await page.getByLabel("توضیح محصول").fill("این محصول فقط برای آزمون خودکار ساخته شده و سپس آرشیو می‌شود.");
  await page.getByLabel("نام تنوع").fill("۵۰ میلی‌لیتر");
  await page.getByLabel("قیمت تنوع").fill("100000");
  await page.getByLabel("موجودی تنوع").fill("5");
  await page.getByRole("button", { name: "ساخت محصول" }).first().click();

  await page.waitForURL((url) => url.pathname === `${ADMIN_BASE}/products` && url.searchParams.get("save") === "created");
  await expect(page.getByText("محصول ساخته شد.")).toBeVisible();
  await expect(page.getByRole("link", { name })).toBeVisible();

  const created = await prisma.product.findFirst({ where: { slug: `qa-product-${RUN}` } });
  expect(created?.isActive).toBe(true);

  await page.goto(`${ADMIN_BASE}/products?q=` + encodeURIComponent(name));
  await page.getByRole("checkbox", { name: `انتخاب ${name}` }).check();
  await page.getByLabel("عملیات گروهی").selectOption("archive");
  await page.getByRole("button", { name: "آرشیو" }).last().click();
  await expect(page.getByRole("heading", { name: "تأیید آرشیو" })).toBeVisible();
  await page.getByRole("button", { name: "تأیید و اجرا" }).click();
  await expect.poll(async () => (await prisma.product.findFirst({ where: { slug: `qa-product-${RUN}` } }))?.isActive).toBe(false);

  // Move the order created in the first test into processing.
  const order = await prisma.order.findFirst({ where: { email: CHECKOUT_EMAIL }, orderBy: { createdAt: "desc" } });
  expect(order).not.toBeNull();
  await page.goto(`${ADMIN_BASE}/orders/${order!.id}`);
  await expect(page.getByRole("heading", { name: order!.number })).toBeVisible();
  await page.locator("#next-status").selectOption("PROCESSING");
  await page.getByRole("button", { name: "ثبت وضعیت" }).click();
  await expect(page.getByText("وضعیت سفارش به‌روزرسانی شد.")).toBeVisible();
  await expect.poll(async () => (await prisma.order.findUnique({ where: { id: order!.id } }))?.status).toBe("PROCESSING");

  // Create a promotion from the new campaign studio.
  const promoName = `qa-campaign-${RUN}`;
  await page.goto(`${ADMIN_BASE}/promotions`);
  await page.getByLabel("نام داخلی (برای مدیر)").fill(promoName);
  await page.getByLabel("عنوان مشتری‌پسند").fill("کمپین آزمون خودکار");
  await page.locator("#scope").selectOption("ORDER");
  await page.locator("#value").fill("5");
  await page.getByLabel(/کمپین خودکار/).check();
  await page.getByRole("button", { name: "ایجاد کمپین" }).click();
  await page.waitForURL((url) => url.pathname === `${ADMIN_BASE}/promotions` && url.searchParams.get("saved") === "1");
  await expect(page.getByText("کمپین ذخیره شد.")).toBeVisible();
  const promotion = await prisma.coupon.findFirst({ where: { internalName: promoName } });
  expect(promotion?.automatic).toBe(true);
  expect(promotion?.scope).toBe("ORDER");
});

test("a signed-in customer cannot enter the admin panel", async ({ page }) => {
  await page.goto("/auth/login");
  await page.getByLabel("ایمیل", { exact: true }).fill("sara@example.com");
  await page.getByLabel("رمز عبور").fill(DEMO_PASSWORD);
  await page.getByRole("button", { name: "ورود به حساب" }).click();
  await page.waitForURL("**/account");
  await page.goto(ADMIN_BASE);
  await page.waitForURL((url) => url.pathname === "/");
  await expect(page.getByRole("heading", { level: 1, name: /پوستی که نفس می‌کشد/ })).toBeVisible();
});

test("the admin surface is not exposed publicly", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: /پنل مدیریت/ })).toHaveCount(0);
  const oldAdmin = await page.goto("/admin");
  expect(oldAdmin?.status()).toBe(404);
  const oldLogin = await page.goto("/admin/login");
  expect(oldLogin?.status()).toBe(404);
  const secretLogin = await page.goto(`${ADMIN_BASE}/login`);
  expect(secretLogin?.status()).toBe(200);
  await expect(page.getByRole("heading", { name: "ورود به پنل" })).toBeVisible();
});
