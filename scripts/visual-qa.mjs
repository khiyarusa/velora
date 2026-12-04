import "dotenv/config";
import { chromium } from "playwright";
import fs from "node:fs";

const BASE = process.env.E2E_BASE_URL || "http://127.0.0.1:3000";
const ADMIN_BASE = process.env.ADMIN_ACCESS_PATH;
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "admin@azin.ir";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "Azin@1404";
if (!ADMIN_BASE) throw new Error("ADMIN_ACCESS_PATH is required for the visual QA run.");

const OUT = "screenshots";
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, locale: "fa-IR" });
const page = await context.newPage();
page.setDefaultTimeout(90_000);
page.setDefaultNavigationTimeout(90_000);
const errors = [];
page.on("console", (message) => { if (message.type() === "error") errors.push(`${page.url()} :: ${message.text()}`); });
page.on("pageerror", (error) => errors.push(`${page.url()} :: ${error.message}`));

async function settle(p) {
  await p.waitForTimeout(500);
  await p.evaluate(async () => {
    const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    for (let y = 0; y < document.body.scrollHeight; y += 400) {
      window.scrollTo(0, y);
      await pause(140);
    }
    window.scrollTo(0, document.body.scrollHeight);
    await pause(650);
    window.scrollTo(0, 0);
    await pause(300);
    await Promise.all(
      [...document.images].map((image) => image.complete
        ? Promise.resolve()
        : new Promise((resolve) => {
            image.addEventListener("load", resolve, { once: true });
            image.addEventListener("error", resolve, { once: true });
            setTimeout(resolve, 5000);
          })),
    );
  });
  await p.waitForTimeout(900);
}

async function shot(path, name, { full = false, viewport } = {}) {
  if (viewport) await page.setViewportSize(viewport);
  await page.goto(BASE + path, { waitUntil: "domcontentloaded" });
  await settle(page);
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: full });
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  const broken = await page.evaluate(() => [...document.images].filter((image) => !image.naturalWidth).length);
  console.log("shot", name, "width", width, "brokenImages", broken);
}

// Storefront — desktop.
await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
await settle(page);
await page.screenshot({ path: `${OUT}/home-hero.png` });
await page.screenshot({ path: `${OUT}/home-full.png`, fullPage: true });
console.log("shot home", "width", await page.evaluate(() => document.documentElement.scrollWidth));

await shot("/shop", "shop-desktop", { full: true });
await shot("/category/skincare", "category-desktop", { full: true });
await shot("/product/serum-vitamin-c", "product-desktop", { full: true });
await shot("/collections", "collections-desktop", { full: true });
await shot("/collections/oily-skin", "collection-oily", { full: true });
await shot("/journal", "journal-desktop", { full: true });
await shot("/journal/morning-routine", "journal-article", { full: true });
await shot("/cart", "cart-empty", { full: true });
await shot("/auth/login", "login", { full: true });
await shot("/auth/register", "register", { full: true });
await shot("/about", "about", { full: true });
await shot("/pages/shipping", "shipping", { full: true });

// Storefront — tablet and mobile.
await shot("/", "home-768", { full: true, viewport: { width: 768, height: 1024 } });
await shot("/shop", "shop-768", { full: true, viewport: { width: 768, height: 1024 } });
await shot("/product/serum-vitamin-c", "product-768", { full: true, viewport: { width: 768, height: 1024 } });
await shot("/", "home-mobile", { full: true, viewport: { width: 390, height: 844 } });
await shot("/shop", "shop-mobile", { full: true, viewport: { width: 390, height: 844 } });
await shot("/product/serum-vitamin-c", "product-mobile", { full: true, viewport: { width: 390, height: 844 } });
await shot("/cart", "cart-mobile-empty", { full: true, viewport: { width: 390, height: 844 } });
await shot("/auth/login", "login-mobile", { full: true, viewport: { width: 390, height: 844 } });
await shot("/", "home-360", { full: true, viewport: { width: 360, height: 800 } });
await shot("/shop", "shop-360", { full: true, viewport: { width: 360, height: 800 } });
await shot("/product/serum-vitamin-c", "product-360", { full: true, viewport: { width: 360, height: 800 } });

// A filled cart and checkout (guest).
await page.setViewportSize({ width: 1440, height: 900 });
await page.goto(BASE + "/product/serum-vitamin-c", { waitUntil: "domcontentloaded" });
await settle(page);
await page.getByRole("button", { name: "افزودن به سبد" }).click();
await page.getByRole("link", { name: "دیدن سبد خرید" }).waitFor();
await shot("/cart", "cart-filled", { full: true });
await shot("/checkout", "checkout", { full: true });
await shot("/collections/brightening", "collection-brightening", { full: true });

// Customer account.
await page.goto(BASE + "/auth/login", { waitUntil: "domcontentloaded" });
await page.getByLabel("ایمیل", { exact: true }).fill("sara@example.com");
await page.getByLabel("رمز عبور").fill(ADMIN_PASSWORD);
await page.getByRole("button", { name: "ورود به حساب" }).click();
await page.waitForURL("**/account");
await settle(page);
await page.screenshot({ path: `${OUT}/account.png`, fullPage: true });
await shot("/account/orders", "account-orders", { full: true });

// Admin login + protected screens.
await page.setViewportSize({ width: 1440, height: 900 });
await page.goto(BASE + ADMIN_BASE + "/login", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(500);
await page.screenshot({ path: `${OUT}/admin-login.png` });
await page.fill("#admin-email", ADMIN_EMAIL);
await page.fill("#admin-password", ADMIN_PASSWORD);
await Promise.all([
  page.waitForURL((url) => url.pathname === ADMIN_BASE),
  page.click('button[type="submit"]'),
]);
await settle(page);
await page.screenshot({ path: `${OUT}/admin-dashboard.png`, fullPage: true });
await shot(`${ADMIN_BASE}/products`, "admin-products", { full: true });
await shot(`${ADMIN_BASE}/orders`, "admin-orders", { full: true });
await shot(`${ADMIN_BASE}/products/serum-vitamin-c`, "admin-product-edit", { full: true });
await shot(`${ADMIN_BASE}/settings`, "admin-settings", { full: true });
await shot(`${ADMIN_BASE}/promotions`, "admin-promotions", { full: true });
await shot(`${ADMIN_BASE}/inventory`, "admin-inventory", { full: true });
await shot(`${ADMIN_BASE}/labels`, "admin-labels", { full: true });
await shot(`${ADMIN_BASE}/products/new`, "admin-product-new", { full: true });
await shot(`${ADMIN_BASE}/customers`, "admin-customers", { full: true });
await shot(`${ADMIN_BASE}/content`, "admin-content", { full: true });
await shot(`${ADMIN_BASE}/reviews`, "admin-reviews", { full: true });
await shot(`${ADMIN_BASE}/audit`, "admin-audit", { full: true });

await page.setViewportSize({ width: 1280, height: 800 });
await shot(`${ADMIN_BASE}`, "admin-dashboard-1280", { full: true });
await page.setViewportSize({ width: 768, height: 1024 });
await shot(`${ADMIN_BASE}`, "admin-dashboard-768", { full: true });

await page.setViewportSize({ width: 1440, height: 900 });
await page.goto(BASE + `${ADMIN_BASE}/orders`, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(400);
const detail = page.getByRole("link", { name: "جزئیات" }).first();
if (await detail.count()) {
  await detail.click();
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${OUT}/admin-order-detail.png`, fullPage: true });
}

await page.setViewportSize({ width: 390, height: 844 });
await page.goto(BASE + ADMIN_BASE, { waitUntil: "domcontentloaded" });
await settle(page);
await page.screenshot({ path: `${OUT}/admin-mobile.png`, fullPage: true });
await shot(`${ADMIN_BASE}/promotions`, "admin-promotions-mobile", { full: true, viewport: { width: 390, height: 844 } });

// Large desktop.
await shot("/", "home-1920", { full: true, viewport: { width: 1920, height: 1080 } });
await shot("/shop", "shop-1920", { full: true, viewport: { width: 1920, height: 1080 } });

console.log("ERRORS", JSON.stringify(errors, null, 2));
await browser.close();
