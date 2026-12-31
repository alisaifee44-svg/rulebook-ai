import { test, expect } from "@playwright/test";
test("Upload, scope, retrieve, cite and remove a new file", async ({
  page,
}) => {
  await page.goto("/");
  const button = (name) => page.getByRole("button", { name, exact: true });
  await button("Library").click();
  await page
    .locator("input[type=file]")
    .setInputFiles({
      name: "Studio.txt",
      mimeType: "text/plain",
      buffer: Buffer.from(
        "The ceramics studio opens at 09:45 on Mondays. All visitors must sign in.",
      ),
    });
  await button("Ask this document").click();
  await page
    .getByLabel("Search the library")
    .fill("When does the ceramics studio open?");
  await button("Submit question").click();
  await expect(page.locator("article")).toContainText("09:45");
  await button("Read full section").first().click();
  await expect(page.locator("dialog")).toContainText("ceramics");
  page.once("dialog", (d) => d.accept());
  await button("Remove selected").click();
  await expect(page.locator("dialog")).toContainText("Document removed.");
});
test("Narrow screen, appearance persistence and conflicting sources", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByLabel("Choose theme").click();
  await page.getByRole("button", { name: "Night" }).click();
  await page.reload();
  await expect(page.locator("body")).toHaveAttribute("data-theme", "Night");
  await page.getByLabel("Search the library").fill("How much is the supplementary exam fee?");
  await page.getByRole("button", {name:"Submit question"}).click();
  await expect(page.locator(".compare").first()).toContainText("₹750");
  await expect(page.locator(".compare").first()).toContainText("₹500");
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
});
