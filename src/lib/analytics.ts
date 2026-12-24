/**
 * Visitor measurement for the public pages. It runs next to the site's own Google tag, on a
 * separate queue, and never on the portal, admin or payment pages.
 */
const MEASUREMENT_ID = "G-DWSW5SNWVG";
const LAYER = "bnanSeoLayer";

const PRIVATE_PREFIXES = ["/admin", "/portal", "/payment", "/my-courses"];
const PUBLIC_EXCEPTIONS = ["/portal/teacher/signup"];
const CAMPAIGN_PARAMS = /^(utm_[a-z_]+|gclid|gbraid|wbraid)$/;

type AnalyticsWindow = Window & { [LAYER]?: unknown[] } & Record<`ga-disable-${string}`, boolean>;

let started = false;

export const isMeasuredPath = (pathname: string) => {
  const path = pathname.replace(/\/+$/, "") || "/";
  if (PUBLIC_EXCEPTIONS.includes(path)) return true;
  return !PRIVATE_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
};

/** Keeps campaign tags only, so nothing personal in a query string leaves the browser. */
export const cleanUrl = (href: string) => {
  const url = new URL(href);
  const kept = new URLSearchParams();
  url.searchParams.forEach((value, key) => {
    if (CAMPAIGN_PARAMS.test(key)) kept.append(key, value);
  });
  const query = kept.toString();
  return `${url.origin}${url.pathname}${query ? `?${query}` : ""}`;
};

const isLiveSite = () => /(^|\.)bnanacademysa\.com$/.test(window.location.hostname);

// gtag.js only understands the `arguments` object, not a plain array.
function send(..._args: unknown[]) {
  const target = window as unknown as AnalyticsWindow;
  // eslint-disable-next-line prefer-rest-params
  (target[LAYER] = target[LAYER] || []).push(arguments);
}

const start = () => {
  started = true;
  send("js", new Date());
  // The first page view is sent by "config" itself.
  send("config", MEASUREMENT_ID, {
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${MEASUREMENT_ID}&l=${LAYER}`;
  document.head.appendChild(script);
};

/** Switches measurement off on private pages. Call it as soon as the route changes. */
export const setMeasuredPath = (pathname: string) => {
  (window as unknown as AnalyticsWindow)[`ga-disable-${MEASUREMENT_ID}`] = !isMeasuredPath(pathname);
};

export const trackPageView = () => {
  try {
    if (!isLiveSite() || !isMeasuredPath(window.location.pathname)) return;
    const page = { page_location: cleanUrl(window.location.href), page_title: document.title };
    const referrer = document.referrer ? cleanUrl(document.referrer) : "";
    send("set", { ...page, page_referrer: referrer });
    if (started) send("event", "page_view", page);
    else start();
  } catch {
    // Measurement must never break the page.
  }
};

/** Sends an event. Never pass names, emails, phones or other personal data. */
export const trackEvent = (name: string, params: Record<string, string | number> = {}) => {
  try {
    if (started) send("event", name, params);
  } catch {
    // Measurement must never interrupt a registration.
  }
};
