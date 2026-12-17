import { Locator, Page } from "@playwright/test";

/**
 * Utility class for window.dataLayer operations in analytics testing.
 * Provides methods to get, find, match, capture, and clear dataLayer events.
 *
 * Do not modify per component — fix mismatches by updating component JSON only.
 * New methods may be added; existing method behaviour must not change.
 */

export interface DataLayerUtilsOptions {
  /** Dotted path to the component name in an event, e.g. "parameters.content.name". */
  componentKey?: string;
  /** Dotted path to the component variant in an event, e.g. "parameters.content.variant". */
  variantKey?: string;
}

export class DataLayerUtils {
  page: Page;
  private componentKey: string;
  private variantKey: string;
  private capturedEvents: any[] = [];
  private captureBindingInstalled = false;

  constructor(page: Page, options: DataLayerUtilsOptions = {}) {
    this.page = page;
    this.componentKey = options.componentKey ?? "component_name";
    this.variantKey = options.variantKey ?? "component_variant";
  }

  async getDataLayer(): Promise<any[]> {
    return await this.page.evaluate(() => (window as any).dataLayer || []);
  }

  /**
   * Live pages only: waits for GTM's `gtm.load` push so assertions don't read
   * the dataLayer before tags have initialised. On timeout it logs and
   * continues, so the assertion reports the real missing event.
   */
  async waitForGtmReady(timeout = 15000): Promise<void> {
    try {
      await this.page.waitForFunction(
        () => {
          const dl = (window as any).dataLayer;
          return Array.isArray(dl) && dl.some((e: any) => e?.event === "gtm.load");
        },
        undefined,
        { timeout },
      );
      // Tags bind their listeners just after gtm.load.
      await this.page.waitForTimeout(500);
    } catch {
      console.log(`gtm.load not seen within ${timeout}ms — continuing.`);
    }
  }

  async findDataLayerEvent(eventName: string): Promise<any | undefined> {
    const dataLayer = await this.getDataLayer();
    return dataLayer.find((e: any) => e.event === eventName);
  }

  async findAllDataLayerEvents(eventName: string): Promise<any[]> {
    const dataLayer = await this.getDataLayer();
    return dataLayer.filter((e: any) => e.event === eventName);
  }

  /**
   * Deep partial match — finds first event where every key in `partial`
   * exists in the actual event with the same value (recursive).
   * Use when multiple events share the same name but differ by nested props.
   */
  async findDataLayerEventMatching(
    partial: Record<string, any>,
  ): Promise<any | undefined> {
    const dataLayer = await this.getDataLayer();
    return dataLayer.find((e: any) => this.deepMatch(e, partial));
  }

  /**
   * Component-aware match for pages where several components push the same
   * event name. Narrows by event name + component (+ an identifier field),
   * then by variant, then picks the closest deep match.
   *
   * Returns the closest candidate even when the payload differs, so
   * `toMatchObject` shows a field-level diff instead of "not found".
   * Returns undefined only when no event with that name and component exists.
   *
   * @param identifyBy dotted path of an extra field to narrow on first (optional).
   */
  async findMatchingDataLayerEvent(
    expected: Record<string, any>,
    identifyBy?: string,
  ): Promise<any | undefined> {
    const dataLayer = await this.getDataLayer();
    return this.pickBestMatch(dataLayer, expected, identifyBy);
  }

  private pickBestMatch(
    events: any[],
    expected: Record<string, any>,
    identifyBy?: string,
  ): any | undefined {
    const component = getPath(expected, this.componentKey);
    const variant = getPath(expected, this.variantKey);
    const sameComponent = (e: any) =>
      e?.event === expected.event &&
      (component === undefined || getPath(e, this.componentKey) === component);
    const closest = (list: any[]) =>
      list.find((e) => this.deepMatch(e, expected)) ?? list[0];

    // Stage 1: tight — event + component + identifier field.
    if (identifyBy) {
      const idValue = getPath(expected, identifyBy);
      const tight = events.filter(
        (e) => sameComponent(e) && (idValue === undefined || getPath(e, identifyBy) === idValue),
      );
      if (tight.length) return closest(tight);
    }

    // Stage 2: loose — event + component, variant must not contradict.
    const loose = events.filter((e) => {
      if (!sameComponent(e)) return false;
      const actualVariant = getPath(e, this.variantKey);
      return variant === undefined || actualVariant === undefined || actualVariant === variant;
    });
    if (!loose.length) return undefined;

    // Stage 3: closest deep match, else first candidate for diagnostics.
    return closest(loose);
  }

  private deepMatch(actual: any, expected: any): boolean {
    if (expected === null || expected === undefined) return actual === expected;
    if (typeof expected !== "object") return actual === expected;
    if (typeof actual !== "object" || actual === null) return false;
    return Object.keys(expected).every((key) =>
      this.deepMatch(actual[key], expected[key]),
    );
  }

  /**
   * Prevents default navigation on a CTA so the dataLayer event fires but the
   * page stays on the current URL. Call BEFORE clicking the CTA.
   * Accepts a CSS selector or a Locator (use a Locator when the element is
   * scoped to a container or filtered by text).
   */
  async preventCtaNavigation(target: string | Locator): Promise<void> {
    if (typeof target === "string") {
      await this.page.evaluate((sel) => {
        const cta = document.querySelector(sel);
        if (cta) {
          cta.addEventListener("click", (e) => e.preventDefault(), {
            capture: true,
            once: true,
          });
        }
      }, target);
      return;
    }
    await target.evaluate((el) => {
      el.addEventListener("click", (e) => e.preventDefault(), {
        capture: true,
        once: true,
      });
    });
  }

  /**
   * Forwards every dataLayer push to Node as it happens. Call before a click
   * that navigates away: captured events survive the page unload and can be
   * asserted with findCapturedEvent() after the new page loads.
   */
  async startEventCapture(): Promise<void> {
    this.capturedEvents = [];
    if (!this.captureBindingInstalled) {
      await this.page.exposeBinding("__captureDataLayerEvent", (_source, event: any) => {
        this.capturedEvents.push(event);
      });
      this.captureBindingInstalled = true;
    }
    await this.page.evaluate(() => {
      const w = window as any;
      const dl = w.dataLayer || (w.dataLayer = []);
      const originalPush = dl.push.bind(dl);
      dl.push = (...items: any[]) => {
        for (const item of items) {
          try {
            w.__captureDataLayerEvent(JSON.parse(JSON.stringify(item)));
          } catch {
            // Non-serialisable push (e.g. a function) — ignore.
          }
        }
        return originalPush(...items);
      };
    });
  }

  /** Finds an event recorded by startEventCapture(), using the same matching as findMatchingDataLayerEvent. */
  findCapturedEvent(expected: Record<string, any>, identifyBy?: string): any | undefined {
    return this.pickBestMatch(this.capturedEvents, expected, identifyBy);
  }

  /** Removes GTM-injected metadata (gtm.uniqueEventId) before logging or comparing. */
  stripGtmMetadata(event: Record<string, any> | undefined): Record<string, any> | undefined {
    if (!event) return event;
    const { "gtm.uniqueEventId": _omit, ...rest } = event;
    return rest;
  }

  async clearDataLayer(): Promise<void> {
    await this.page.evaluate(() => ((window as any).dataLayer = []));
  }
}

function getPath(obj: any, path: string): any {
  return path.split(".").reduce((acc, key) => (acc == null ? undefined : acc[key]), obj);
}
