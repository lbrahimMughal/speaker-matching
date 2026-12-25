import { expect, test } from "@playwright/test";

test.describe("enrollment", () => {
  test("creates a speaker with consent and enrolls a reference recording", async ({ page }) => {
    await page.goto("/speakers");
    await page.getByTestId("open-create-speaker").click();

    await page.getByTestId("speaker-name-input").fill("Casey Diaz");
    await page.getByTestId("consent-reference-input").fill("DEMO-CONSENT-0004");
    await page.getByTestId("consent-checkbox").check();
    await page.getByTestId("submit-create-speaker").click();

    await expect(page.getByRole("heading", { name: "Casey Diaz" })).toBeVisible({
      timeout: 20_000,
    });

    await page.getByRole("link", { name: "Open profile" }).last().click();
    await expect(page).toHaveURL(/\/speakers\/spk_/, { timeout: 20_000 });
    await expect(page.getByRole("heading", { name: "Casey Diaz" })).toBeVisible();

    await page.getByTestId("open-add-recording").click();
    await page.getByTestId("recording-filename-input").fill("casey_reference_01.wav");
    await page.getByTestId("submit-add-recording").click();

    await expect(page.getByText("casey_reference_01.wav").first()).toBeVisible({
      timeout: 20_000,
    });

    await page.getByTestId("delete-speaker").click();
    await page.getByTestId("confirm-delete-speaker").click();
    await expect(page).toHaveURL(/\/speakers$/, { timeout: 20_000 });
    await expect(page.getByText("Casey Diaz", { exact: true })).toHaveCount(0);
  });

  test("blocks reference recordings while consent is missing", async ({ page }) => {
    await page.goto("/speakers");
    await page.getByTestId("open-create-speaker").click();
    await page.getByTestId("speaker-name-input").fill("Riley Novak");

    await page.getByTestId("submit-create-speaker").click();
    await expect(
      page.getByText("Consent must be confirmed before a speaker profile can be created."),
    ).toBeVisible();

    await page.getByTestId("consent-reference-input").fill("DEMO-CONSENT-0005");
    await page.getByTestId("consent-checkbox").check();
    await page.getByTestId("submit-create-speaker").click();

    await expect(page.getByRole("heading", { name: "Riley Novak" })).toBeVisible({
      timeout: 20_000,
    });
  });
});

test.describe("settings", () => {
  test("saves threshold changes and keeps them after a reload", async ({ page }) => {
    await page.goto("/settings");

    const slider = page.locator('input[aria-label="Verification match threshold"]');
    await slider.focus();
    for (let step = 0; step < 40; step += 1) {
      if (Number(await slider.inputValue()) >= 0.9) break;
      await page.keyboard.press("ArrowRight");
    }
    await expect(page.getByTestId("verification-threshold-value")).toHaveText("0.90");

    await page.getByTestId("save-settings").click();
    await expect(page.getByText("Settings saved", { exact: false })).toBeVisible({ timeout: 20_000 });

    await page.reload();
    await expect(page.getByTestId("verification-threshold-value")).toHaveText("0.90", {
      timeout: 20_000,
    });

    await page.getByTestId("reset-settings").click();
    await expect(page.getByTestId("verification-threshold-value")).toHaveText("0.75", {
      timeout: 20_000,
    });
  });
});

test.describe("history", () => {
  test("filters seeded entries and opens a stored result", async ({ page }) => {
    await page.goto("/history");

    const rows = page.getByTestId(/^history-row-/);
    await expect(rows).toHaveCount(4, { timeout: 20_000 });

    await page.getByLabel("Filter by type").selectOption("verification");
    await expect(rows).toHaveCount(3);

    await page.getByLabel("Filter by decision").selectOption("inconclusive");
    await expect(rows).toHaveCount(1);

    await page.getByTestId("reset-filters").click();
    await expect(rows).toHaveCount(4);

    await page.getByTestId(/^history-link-/).first().click();
    await expect(page).toHaveURL(/\/(comparison|identification)\//, { timeout: 20_000 });
  });
});

test.describe("reports", () => {
  test("generates a report for a stored result", async ({ page }) => {
    await page.goto("/reports");

    await page.getByTestId("report-kind-select").selectOption("verification");
    const subjects = page.getByTestId("report-subject-select");
    const options = await subjects.locator("option").all();
    expect(options.length).toBeGreaterThan(1);

    await subjects.selectOption({ index: 1 });
    await page.getByTestId("generate-report").click();

    await expect(page.getByTestId(/^report-row-/)).toHaveCount(1, { timeout: 20_000 });
    await expect(page.getByText("Speaker Verification Demonstration Report")).toBeVisible();
  });
});
