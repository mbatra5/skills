import { test } from "@playwright/test";
import {
  initDataLayer,
  expectEvent,
  expectMatchingEvent,
} from "../../../../utils/analytics-helpers"; // ← adjust path
import ButtonAnalytics from "./button-pageobject";
import testData from "./button.json";

const BASE_URL = process.env.BASE_URL || "";

test.describe("Button - DataLayer Analytics", { tag: ["@analytics", "@buttonAnalytics"] }, () => {
  let buttonPage: ButtonAnalytics;

  test.beforeEach(async ({ page }) => {
    initDataLayer(page);
    buttonPage = new ButtonAnalytics(page);
    await page.goto(BASE_URL + testData.primary, {
      waitUntil: "networkidle",
    });
    await page.waitForTimeout(1500);
  });

  // One click pushes both events in the same tick: assert the first without
  // clearing, then the last with clearing.
  test("select_content and cta_click on primary button click", { tag: ["@ctaClick", "@selectContent"] }, async () => {
    await buttonPage.primaryButton.click();
    await buttonPage.page.waitForTimeout(500);

    await expectMatchingEvent(testData, "select_content");
    await expectEvent(testData, "cta_click");
  });
});
