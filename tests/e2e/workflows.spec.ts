import { expect, test } from "@playwright/test";

test.describe("verification workflow", () => {
  test("SC-01 produces a deterministic match above the default threshold", async ({ page }) => {
    await page.goto("/comparison");
    await page.getByTestId("scenario-SC-01").click();
    await page.getByTestId("compare-button").click();

    const close = page.getByTestId("close-job");
    await close.waitFor({ state: "visible", timeout: 60_000 });
    await expect(close).toHaveText("View results");
    await close.click();

    await expect(page).toHaveURL(/\/comparison\/cmp_/, { timeout: 20_000 });
    await expect(page.getByRole("heading", { name: "Verification result" })).toBeVisible();
    await expect(page.getByText("0.912", { exact: true })).toBeVisible();
    await expect(page.getByText("SC-01").first()).toBeVisible();
    await expect(page.getByText("not a probability", { exact: false }).first()).toBeVisible();
  });

  test("SC-04 fails the quality gate even though the score clears the threshold", async ({ page }) => {
    await page.goto("/comparison");
    await page.getByTestId("scenario-SC-04").click();
    await page.getByTestId("compare-button").click();

    const close = page.getByTestId("close-job");
    await close.waitFor({ state: "visible", timeout: 60_000 });
    await close.click();

    await expect(page).toHaveURL(/\/comparison\/cmp_/, { timeout: 20_000 });
    await expect(page.getByText("inconclusive", { exact: false }).first()).toBeVisible();
    await expect(page.getByText("inconclusive regardless of the score")).toBeVisible();
    await expect(page.getByText("0.804", { exact: true })).toBeVisible();
  });

  test("SC-06 rejects an unsupported container as a controlled failure", async ({ page }) => {
    await page.goto("/comparison");
    await page.getByTestId("scenario-SC-06").click();
    await page.getByTestId("compare-button").click();

    const panel = page.getByTestId("processing-panel");
    await expect(panel).toContainText("UNSUPPORTED_FORMAT", { timeout: 60_000 });

    await page.getByTestId("close-job").click();
    await expect(page).toHaveURL(/\/comparison\/cmp_/, { timeout: 20_000 });
    await expect(page.getByText("unsupported container format")).toBeVisible();
    await expect(page.getByText("Controlled failure")).toBeVisible();
  });

  test("a cancelled job never persists a result", async ({ page }) => {
    await page.goto("/comparison");
    await page.getByTestId("scenario-SC-01").click();
    await page.getByTestId("compare-button").click();

    await page.getByTestId("cancel-job").click();
    const panel = page.getByTestId("processing-panel");
    await expect(panel).toContainText("Job cancelled", { timeout: 30_000 });
    await page.getByTestId("close-job").click();

    await page.goto("/history");
    await expect(page.getByTestId(/^history-row-/)).toHaveCount(4, { timeout: 20_000 });
  });
});

test.describe("identification workflow", () => {
  test("SC-03 rejects every enrolled candidate", async ({ page }) => {
    await page.goto("/identification");
    await page.getByTestId("scenario-SC-03").click();
    await page.getByTestId("run-identification").click();

    await expect(page.getByTestId("identification-result")).toBeVisible({ timeout: 60_000 });
    await expect(page.getByRole("heading", { name: "No Acceptable Match" })).toBeVisible();
    await expect(page.getByText("0.720").first()).toBeVisible();

    const top = page.getByTestId("candidate-1");
    await expect(top).toContainText("Alex Morgan");
    await expect(top).toContainText("0.481");
    await expect(top).toContainText("below acceptance threshold");
  });

  test("identifies an enrolled speaker when the score clears the threshold", async ({ page }) => {
    await page.goto("/identification");
    await page.getByTestId("scenario-identified").click();
    await page.getByTestId("run-identification").click();

    await expect(page.getByTestId("identification-result")).toBeVisible({ timeout: 60_000 });
    await expect(page.getByText("Simulated identification accepted")).toBeVisible();

    const top = page.getByTestId("candidate-1");
    await expect(top).toContainText("Alex Morgan");
    await expect(top).toContainText("0.912");
    await expect(top).toContainText("at or above acceptance threshold");
  });
});
