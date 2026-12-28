import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const PAGES = ["/", "/search?category=cars", "/search?q=xyzxyz", "/trending", "/login", "/contact", "/privacy", "/terms", "/safety", "/guide", "/guide/check", "/guide/value", "/guide/tax"];

for (const path of PAGES) {
  for (const colorScheme of ["light", "dark"] as const) {
    test(`${path} بالوضع ${colorScheme}: بلا أخطاء وصول ولا تمرير أفقي`, async ({ browser }, info) => {
      const context = await browser.newContext({ ...info.project.use, colorScheme });
      const page = await context.newPage();
      const problems: string[] = [];
      page.on("console", (m) => { if (m.type() === "error") problems.push(m.text()); });
      page.on("pageerror", (e) => problems.push(e.message));
      expect((await page.goto(path))?.status()).toBe(200);
      await page.waitForLoadState("networkidle");
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
      const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(" | ")}`)).toEqual([]);
      expect(problems).toEqual([]);
      await context.close();
    });
  }
}

test("ترويسات الأمان وملفات محركات البحث", async ({ request }) => {
  const home = await request.get("/");
  expect(home.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(home.headers()["x-content-type-options"]).toBe("nosniff");
  expect(await (await request.get("/robots.txt")).text()).toContain("Disallow: /admin");
  const map = await (await request.get("/sitemap.xml")).text();
  expect(map).toContain("category=cars");
  expect(map).not.toMatch(/&(?!amp;)/);
  expect(map).not.toContain("&amp;amp;");
  expect((await request.get("/no-such-page")).status()).toBe(404);
  expect((await request.get("/listing/abc")).status()).toBe(404);
});

test("لا يحوّل الدخول إلى موقع خارجي، ولا تُقبل طلبات من موقع آخر", async ({ page, request }) => {
  await page.goto("/login?next=//evil.example");
  expect(await page.content()).not.toContain('"next":"//evil');
  const res = await request.post("/api/v1/contact", { headers: { origin: "https://evil.example" }, data: { name: "abc", email: "a@b.co", body: "1234567890" } });
  expect(res.status()).toBe(403);
});

test("المرشد: يفحص الأوراق، ويبدأ مما يعرفه الإعلان، ويجيب عن الأسئلة", async ({ page }) => {
  await page.goto("/guide/check?role=buyer&doc=contract&use=home&gov=damascus&extract=fresh");
  const pick = (name: string) => page.getByRole("button", { name, exact: true }).click();
  await expect(page.getByRole("heading", { name: "هل معكم بيان قيد عقاري؟" })).toBeVisible();
  await pick("لا");
  await pick("حجز احتياطي أو تنفيذي");
  await pick("التالي");
  await expect(page.getByRole("heading", { name: "من هو البائع؟" })).toBeFocused();
  for (const answer of ["اشترى العقار ولم يسجله باسمه", "نعم", "العقار كاملًا، ومالكه واحد", "لا أحد", "نعم", "نعم", "نعم"]) await pick(answer);
  await expect(page.getByRole("heading", { name: "لا تدفع ولا توقّع قبل محامٍ" })).toBeFocused();
  for (const title of ["على العقار حجز أو منع تصرف", "البائع غير مسجل مالكًا", "لا يوجد بيان قيد عقاري", "العقد القطعي وحده لا ينقل الملكية"]) await expect(page.getByRole("heading", { name: title })).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);

  await page.goto("/guide");
  await page.getByLabel("اكتب سؤالك").fill("هل تكفي الوكالة لنقل الملكية");
  await expect(page.getByText("ما شروط وكالة البيع السليمة؟")).toBeVisible();
  await page.getByLabel("اكتب سؤالك").fill("أفضل مطعم شاورما");
  await expect(page.getByText("لا أعرف جواب هذا السؤال")).toBeVisible();

  await page.goto("/guide/tax");
  await page.getByLabel("القيمة الرائجة لدى المالية بالليرة").fill("100000000");
  await expect(page.getByText("770,000", { exact: true })).toBeVisible();

  await page.goto("/guide/value?type=land-farm&place=hama");
  await page.getByRole("button", { name: "اعرف السعر" }).click();
  await expect(page.getByRole("heading", { name: "الإعلانات لا تكفي لتقدير السعر" })).toBeVisible();
  await expect(page.getByRole("link", { name: "ابحث في Google" })).toHaveAttribute("href", /google\.com\/search\?q=.*%D8%AD%D9%85%D8%A7%D8%A9/);
});
