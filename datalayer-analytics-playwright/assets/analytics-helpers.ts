import { expect, Locator, Page } from "@playwright/test";
import { DataLayerUtils, DataLayerUtilsOptions } from "./datalayer-util"; // ← adjust path
import { AnalyticsLogger } from "./analytics-logger"; // ← adjust path

/**
 * Helper functions for standard Playwright tests (non-BDD).
 * Wraps DataLayerUtils + AnalyticsLogger into simple assertion calls.
 *
 * Do not modify per component — fix mismatches by updating component JSON only.
 */

let dlUtils: DataLayerUtils;

export function initDataLayer(page: Page, options?: DataLayerUtilsOptions) {
  dlUtils = new DataLayerUtils(page, options);
}

/**
 * Assert first-match event and clear dataLayer.
 * Use for isolated component pages (one event per name).
 */
export async function expectEvent(
  testData: Record<string, any>,
  eventKey: string,
) {
  const expected = testData[eventKey];
  const actual = await dlUtils.findDataLayerEvent(expected.event);

  await AnalyticsLogger.logDataLayerEvent(eventKey, actual, expected);

  expect(actual, `Event "${expected.event}" not found in dataLayer`).toBeDefined();
  expect(actual).toMatchObject(expected);

  await dlUtils.clearDataLayer();
}

/**
 * Assert component-aware match without clearing.
 * Use when the same event name fires several times (multiple components on a
 * live page, or one component pushing the same event with different props).
 */
export async function expectMatchingEvent(
  testData: Record<string, any>,
  eventKey: string,
) {
  const expected = testData[eventKey];
  const actual = await dlUtils.findMatchingDataLayerEvent(expected);

  await AnalyticsLogger.logDataLayerEvent(eventKey, actual, expected);

  expect(
    actual,
    `No "${expected.event}" event for this component found in dataLayer`,
  ).toBeDefined();
  expect(actual).toMatchObject(expected);
}

/**
 * Assert component-aware match AND clear dataLayer.
 * Use for interaction events on live pages with multiple components.
 */
export async function expectMatchingEventAndClear(
  testData: Record<string, any>,
  eventKey: string,
) {
  await expectMatchingEvent(testData, eventKey);
  await dlUtils.clearDataLayer();
}

/**
 * Assert an event recorded by startEventCapture(). Works after navigation.
 */
export async function expectCapturedEvent(
  testData: Record<string, any>,
  eventKey: string,
) {
  const expected = testData[eventKey];
  const actual = dlUtils.findCapturedEvent(expected);

  await AnalyticsLogger.logDataLayerEvent(eventKey, actual, expected);

  expect(actual, `No captured "${expected.event}" event for this component`).toBeDefined();
  expect(actual).toMatchObject(expected);
}

export async function startEventCapture() {
  await dlUtils.startEventCapture();
}

export async function waitForGtmReady(timeout?: number) {
  await dlUtils.waitForGtmReady(timeout);
}

export async function preventCtaNavigation(target: string | Locator) {
  await dlUtils.preventCtaNavigation(target);
}

export async function clearDataLayer() {
  await dlUtils.clearDataLayer();
}
