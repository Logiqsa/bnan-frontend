type AnalyticsWindow = Window & { gtag?: (...args: unknown[]) => void };

/** Sends a Google Analytics event. Never pass names, emails, phones or other personal data. */
export const trackEvent = (name: string, params: Record<string, string | number> = {}) => {
  try {
    (window as AnalyticsWindow).gtag?.("event", name, params);
  } catch {
    // Analytics must never interrupt a registration.
  }
};
