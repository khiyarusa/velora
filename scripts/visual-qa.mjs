import { chromium } from "playwright";
import fs from "node:fs";

const BASE = "http://127.0.0.1:3000";
const OUT = "screenshots";
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, locale: "fa-IR" });
const page = await context.newPage();
page.setDefaultTimeout(90_000);
page.setDefaultNavigationTimeout(90_000);
const errors = [];
page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
page.on("pageerror", (error) => errors.push(error.message));

async function settle(p) {
  await p.waitForTimeout(600);
  await p.evaluate(async () => {
    await new Promise((resolve) => {
      let y = 0;
      const step = 500;
      const timer = setInterval(() => {
        y += step;
        window.scrollTo(0, y);
        if (y >= document.body.scrollHeight) {
          clearInterval(timer);
          resolve();
        }
      }, 90);
    });
  });
  await p.waitForTimeout(1200);
  await p.evaluate(() => window.scrollTo(0, 0));
  await p.waitForTimeout(500);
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

await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
await settle(page);
await page.screenshot({ path: `${OUT}/home-hero.png` });
await page.screenshot({ path: `${OUT}/home-full.png`, fullPage: true });
console.log("shot home", "width", await page.evaluate(() => document.documentElement.scrollWidth));

await shot("/shop", "shop-desktop", { full: true });
await shot("/product/serum-vitamin-c", "product-desktop", { full: true });
await shot("/collections", "collections-desktop", { full: true });
await shot("/collections/oily-skin", "collection-oily", { full: true });
await shot("/journal", "journal-desktop", { full: true });
await shot("/journal/morning-routine", "journal-article", { full: true });
await shot("/cart", "cart-empty", { full: true });
await shot("/auth/login", "login", { full: true });
await shot("/about", "about", { full: true });

await page.setViewportSize({ width: 390, height: 844 });
await shot("/", "home-mobile", { full: true });
await shot("/shop", "shop-mobile", { full: true });
await shot("/product/serum-vitamin-c", "product-mobile", { full: true });
await shot("/cart", "cart-mobile-empty", { full: true });
await shot("/auth/login", "login-mobile", { full: true });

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
await page.getByLabel("رمز عبور").fill("Velora@1404");
await page.getByRole("button", { name: "ورود به حساب" }).click();
await page.waitForURL("**/account");
await settle(page);
await page.screenshot({ path: `${OUT}/account.png`, fullPage: true });
await shot("/account/orders", "account-orders", { full: true });

// Admin login + protected screens.
await page.setViewportSize({ width: 1440, height: 900 });
await page.goto(BASE + "/admin/login", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(500);
await page.screenshot({ path: `${OUT}/admin-login.png` });
await page.fill("#admin-email", "admin@velora.ir");
await page.fill("#admin-password", "Velora@1404");
await Promise.all([page.waitForURL("**/admin"), page.click('button[type="submit"]')]);
await settle(page);
await page.screenshot({ path: `${OUT}/admin-dashboard.png`, fullPage: true });
await shot("/admin/products", "admin-products", { full: true });
await shot("/admin/orders", "admin-orders", { full: true });
await shot("/admin/products/serum-vitamin-c", "admin-product-edit", { full: true });
await shot("/admin/settings", "admin-settings", { full: true });
await shot("/admin/promotions", "admin-promotions", { full: true });
await shot("/admin/inventory", "admin-inventory", { full: true });
await shot("/admin/labels", "admin-labels", { full: true });
await shot("/admin/products/new", "admin-product-new", { full: true });
await shot("/admin/customers", "admin-customers", { full: true });
await shot("/admin/content", "admin-content", { full: true });
await page.goto(BASE + "/admin/orders", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(400);
const detail = page.getByRole("link", { name: "جزئیات" }).first();
if (await detail.count()) {
  await detail.click();
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${OUT}/admin-order-detail.png`, fullPage: true });
}

await page.setViewportSize({ width: 360, height: 800 });
await shot("/", "home-360", { full: true });
await shot("/shop", "shop-360", { full: true });
await shot("/product/serum-vitamin-c", "product-360", { full: true });
await page.setViewportSize({ width: 390, height: 844 });
await page.goto(BASE + "/admin", { waitUntil: "domcontentloaded" });
await settle(page);
await page.screenshot({ path: `${OUT}/admin-mobile.png`, fullPage: true });
await shot("/admin/promotions", "admin-promotions-mobile", { full: true });

console.log("ERRORS", JSON.stringify(errors, null, 2));
await browser.close();
