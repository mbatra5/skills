import { Locator, Page } from "@playwright/test";

class ButtonAnalytics {
  page: Page;
  root: Locator;
  primaryButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.root = page.locator(".button-showcase");
    // Tag-free: the CTA renders as <a> with an href and <button> without one.
    this.primaryButton = this.root.locator(".btn-primary");
  }
}

export default ButtonAnalytics;
