import { expect, test } from "@playwright/test";

test.describe("shell and dashboard", () => {
  test("shows the demo-mode notice and seeded dashboard statistics", async ({ page }) => {
    await page.goto("/");

    await expect(page).toHaveTitle(/Speaker Matching/);
    await expect(page.getByTestId("demo-mode-badge").first()).toBeVisible();
    await expect(page.getByRole("heading", { name: "Audio analysis dashboard" })).toBeVisible();

    await expect(page.getByText("Enrolled speakers")).toBeVisible();
    await expect(page.getByText("Audio analysis dashboard").locator("xpath=..")).toBeVisible();
    await expect(page.getByText("Simulation only. Similarity scores are demonstration values", { exact: false })).toBeVisible();
  });

  test("navigates to every primary route without a client error", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));

    const routes: [string, RegExp][] = [
      ["/comparison", /Speaker verification/],
      ["/identification", /Speaker identification/],
      ["/speakers", /Speaker profiles/],
      ["/recordings", /Recordings/],
      ["/history", /History/],
      ["/reports", /Reports/],
      ["/settings", /Settings/],
    ];

    for (const [route, heading] of routes) {
      await page.goto(route);
      await expect(page.getByRole("heading", { name: heading })).toBeVisible({ timeout: 20_000 });
      await expect(page.getByTestId("demo-mode-badge").first()).toBeVisible();
    }

    expect(errors).toEqual([]);
  });
});
