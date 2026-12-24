import AxeBuilder from "@axe-core/playwright";
import { execFileSync } from "node:child_process";
import { expect, test, type Browser, type Page } from "@playwright/test";
import sharp from "sharp";
import { DATABASE_URL } from "../playwright.config";

const run = Date.now();
const PASSWORD = "secret-pass-1";
const title = `مكيف جنرال طن ونصف ${run}`;
let seller: Page, buyer: Page, admin: Page, url: string;

async function signUp(browser: Browser, name: string, email: string) {
  const page = await (await browser.newContext()).newPage();
  page.on("pageerror", (e) => { throw e; });
  await page.goto("/login?next=/account");
  await page.getByRole("button", { name: "أنشئ حسابًا" }).click();
  await page.getByLabel("الاسم").fill(name);
  await page.getByLabel("البريد الإلكتروني").fill(email);
  await page.getByLabel("كلمة المرور").fill(PASSWORD);
  await page.getByRole("button", { name: "إنشاء الحساب" }).click();
  await expect(page).toHaveURL(/\/account$/);
  return page;
}
const accept = (page: Page) => expect(page.getByRole("status").filter({ hasText: /./ }).first()).toBeVisible();

test.describe.configure({ mode: "serial" });
test.beforeAll(async ({ browser }) => {
  seller = await signUp(browser, "بائع التجربة", `seller-${run}@example.test`);
  buyer = await signUp(browser, "مشتري التجربة", `buyer-${run}@example.test`);
  admin = await signUp(browser, "مدير التجربة", `admin-${run}@example.test`);
  execFileSync("npm", ["run", "-s", "db:admin", "--", `admin-${run}@example.test`], { env: { ...process.env, DATABASE_URL } });
});

test("المشتري يحفظ بحثًا قبل نشر الإعلان", async () => {
  await buyer.goto(`/search?category=ac&q=${encodeURIComponent("مكيّف")}`);
  await buyer.getByRole("button", { name: "نبّهني بالجديد" }).click();
  await expect(buyer.getByRole("button", { name: "سننبّهك بالجديد" })).toBeVisible();
});

test("البائع ينشر إعلانًا بصورة وقسم ومنطقة", async () => {
  await seller.goto("/post");
  await seller.getByRole("button", { name: "انشر الإعلان مجانًا" }).click();
  await expect(seller.getByText("اكتب عنوانًا من 5 أحرف على الأقل")).toBeVisible();

  const photo = await sharp({ create: { width: 2400, height: 1800, channels: 3, background: "#3377aa" } }).jpeg().toBuffer();
  await seller.locator("input[type=file]").setInputFiles([{ name: "a.jpg", mimeType: "image/jpeg", buffer: photo }, { name: "b.jpg", mimeType: "image/jpeg", buffer: photo }]);
  await expect(seller.getByAltText("الصورة 2")).toBeVisible();
  await seller.getByRole("button", { name: "أجهزة كهربائية" }).click();
  await seller.getByRole("button", { name: "مكيفات وتدفئة" }).click();
  await seller.getByLabel(/عنوان الإعلان/).fill(title);
  await seller.getByRole("button", { name: "كالجديد" }).click();
  await seller.getByLabel("الوصف").fill("استعمل صيفًا واحدًا، مع جهاز التحكم والأنابيب.");
  await seller.getByLabel("السعر").fill("٢٥٠٠٠");
  await seller.getByRole("button", { name: "اختر المحافظة ثم المدينة" }).click();
  await seller.getByRole("button", { name: "حمص", exact: true }).click();
  await seller.getByRole("button", { name: "حمص", exact: true }).click();
  await seller.getByRole("button", { name: /دون تحديد منطقة أدق/ }).click();
  await seller.getByLabel(/رقم الجوال/).fill("0944123456");
  await seller.reload(); // المسودة تبقى بعد إعادة التحميل
  await expect(seller.getByLabel(/عنوان الإعلان/)).toHaveValue(title);
  await seller.getByRole("button", { name: "انشر الإعلان مجانًا" }).click();
  await expect(seller).toHaveURL(/\/listing\/\d+$/);
  url = new URL(seller.url()).pathname;
  await expect(seller.getByRole("heading", { level: 1 })).toHaveText(title);
  await expect(seller.getByText("25,000 ل.س").last()).toBeVisible();
});

test("الزائر يرى الإعلان ولا يرى الرقم، ويُطلب منه الدخول", async ({ browser }) => {
  const page = await (await browser.newContext()).newPage();
  await page.goto(url);
  expect(await page.content()).not.toContain("0944123456");
  await page.getByRole("button", { name: "أظهر الرقم" }).first().click();
  await expect(page).toHaveURL(/\/login\?next=/);
});

test("المشتري يصله التنبيه ويضيف للمفضلة ويراسل", async () => {
  await buyer.goto("/account/notifications");
  await expect(buyer.getByText(title)).toBeVisible();
  await buyer.getByText(title).click();
  await buyer.getByRole("button", { name: "أضف للمفضلة" }).click();
  await expect(buyer.getByRole("button", { name: "في المفضلة" })).toBeVisible();
  await buyer.getByRole("button", { name: "أظهر الرقم" }).first().click();
  await expect(buyer.getByRole("link", { name: "0944123456" }).first()).toBeVisible();
  await buyer.getByRole("button", { name: "راسل البائع" }).first().click();
  await buyer.getByRole("button", { name: "إرسال", exact: true }).click();
  await expect(buyer).toHaveURL(/\/messages\/.+/);
  await expect(buyer.getByLabel("أُرسلت")).toBeVisible();
});

test("البائع يرد، والرد يصل دون تحديث الصفحة، ثم يقيّمه المشتري", async () => {
  await seller.goto("/messages");
  await seller.getByRole("link", { name: /مشتري التجربة/ }).click();
  await seller.getByPlaceholder("اكتب رسالتك").fill("نعم متاح، أهلًا بك");
  await seller.getByPlaceholder("اكتب رسالتك").press("Enter");
  await expect(buyer.getByText("نعم متاح، أهلًا بك").last()).toBeVisible({ timeout: 10_000 });
  await buyer.getByRole("button", { name: "قيّم البائع" }).click();
  await buyer.getByRole("radio", { name: "5 من 5" }).click();
  await buyer.getByRole("button", { name: "نشر التقييم" }).click();
  await accept(buyer);
  await buyer.getByRole("region", { name: "محادثة مع بائع التجربة" }).getByRole("link", { name: "بائع التجربة" }).click();
  await expect(buyer.getByText("من 1 تقييم")).toBeVisible();
});

test("خفض السعر ينبّه من أضافه إلى مفضلته", async () => {
  await seller.goto(url);
  await seller.getByRole("link", { name: "تعديل" }).click();
  await expect(seller.getByLabel(/رقم الجوال/)).toHaveValue("0944123456");
  await seller.getByLabel("السعر").fill("21000");
  await seller.getByRole("button", { name: "حفظ التعديلات" }).click();
  await expect(seller).toHaveURL(url);
  await buyer.goto("/account/notifications");
  await expect(buyer.getByText("انخفض سعر إعلان في مفضلتك")).toBeVisible();
});

test("صفحات الحساب والإدارة سليمة الوصول على الجوال وبالوضعين", async () => {
  test.setTimeout(120_000);
  await buyer.goto("/messages");
  const chat = await buyer.getByRole("link", { name: /بائع التجربة/ }).getAttribute("href");
  const visit = async (page: Page, paths: string[]) => {
    for (const [i, path] of paths.entries()) {
      await page.setViewportSize(i % 2 ? { width: 1280, height: 900 } : { width: 360, height: 740 });
      await page.emulateMedia({ colorScheme: i % 3 ? "light" : "dark" });
      await page.goto(path);
      expect.soft(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `تمرير أفقي في ${path}`).toBeLessThanOrEqual(0);
      await page.setViewportSize({ width: 360, height: 740 });
      expect.soft(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `تمرير أفقي في ${path} على الجوال`).toBeLessThanOrEqual(0);
      const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
      expect.soft(violations.map((v) => `${path} ${v.id}: ${v.nodes[0].target.join(" ")}`)).toEqual([]);
    }
  };
  await Promise.all([
    visit(buyer, [url, "/", "/search", "/account/favorites", "/account/searches", "/account/notifications", chat!, "/messages"]),
    visit(seller, ["/account", url, "/post", `/post?edit=${url.split("/").pop()}`, "/account/settings", "/account/blocked"]),
    visit(admin, ["/admin", "/admin/listings", "/admin/reports", "/admin/users", "/admin/categories", "/admin/contact", "/admin/broadcast", "/admin/log"]),
  ]);
  for (const page of [buyer, seller, admin]) await page.setViewportSize({ width: 1280, height: 900 });
});

test("بلاغ المشتري يصل إلى المدير فيرفض الإعلان ويختفي", async ({ browser }) => {
  await buyer.goto(url);
  await buyer.getByRole("button", { name: "إبلاغ" }).click();
  await buyer.getByLabel("احتيال أو نصب").check();
  await buyer.getByRole("button", { name: "إرسال البلاغ" }).click();
  await accept(buyer);
  await admin.goto("/admin/reports");
  const report = admin.getByRole("listitem").filter({ hasText: title });
  await report.getByRole("button", { name: "رفض الإعلان" }).click();
  await admin.getByRole("dialog").getByRole("textbox").fill("سلعة غير مطابقة");
  await admin.getByRole("dialog").getByRole("button", { name: "رفض الإعلان" }).click();
  await expect(report).toHaveCount(0);
  await seller.goto("/account");
  await expect(seller.getByText("ملاحظة الإدارة: سلعة غير مطابقة")).toBeVisible();
  const guest = await (await browser.newContext()).newPage();
  expect((await guest.goto(url))?.status()).toBe(404);
});

test("لوحة الإدارة مغلقة أمام غير المدير", async () => {
  expect((await buyer.goto("/admin"))?.status()).toBe(404);
  expect((await buyer.request.post("/api/v1/admin/broadcast", { data: { title: "اختراق", body: "اختراق" } })).status()).toBe(403);
});

test("حذف الحساب يزيل كل شيء", async () => {
  await seller.goto("/account/settings");
  await seller.getByRole("button", { name: "حذف الحساب نهائيًا" }).click();
  await seller.getByRole("button", { name: "نعم، احذف حسابي" }).click();
  await expect(seller).toHaveURL("/");
  await expect(seller.getByRole("link", { name: "دخول" })).toBeVisible();
  await buyer.goto("/messages");
  await expect(buyer.getByText("لا رسائل بعد")).toBeVisible();
});
