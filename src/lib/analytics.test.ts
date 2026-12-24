import { beforeEach, describe, expect, it, vi } from "vitest";

const visit = (path: string, host = "www.bnanacademysa.com") => {
  const url = new URL(`https://${host}${path}`);
  vi.stubGlobal("location", url);
  Object.defineProperty(window, "location", { value: url, configurable: true });
};
const calls = () =>
  ((window as unknown as Record<string, ArrayLike<unknown>[]>).bnanSeoLayer || []).map((c) => Array.from(c));

describe("analytics", () => {
  beforeEach(() => {
    vi.resetModules();
    delete (window as unknown as Record<string, unknown>).bnanSeoLayer;
    document.head.innerHTML = "";
  });

  it("measures public pages only", async () => {
    const { isMeasuredPath } = await import("./analytics");
    expect(["/", "/courses/x", "/register/student", "/portal/teacher/signup"].every(isMeasuredPath)).toBe(true);
    expect(["/admin", "/admin/x", "/portal/login", "/payment/return", "/my-courses/1"].some(isMeasuredPath)).toBe(false);
  });

  it("drops everything but campaign tags from addresses", async () => {
    const { cleanUrl } = await import("./analytics");
    expect(cleanUrl("https://a.com/p?email=x@y.z&utm_source=snap&token=1#h")).toBe("https://a.com/p?utm_source=snap");
  });

  it("starts once, then sends one page view per page", async () => {
    const { trackPageView, trackEvent } = await import("./analytics");
    visit("/?email=x@y.z");
    trackEvent("sign_up");
    expect(calls()).toEqual([]);
    trackPageView();
    visit("/courses");
    trackPageView();
    trackEvent("sign_up", { method: "student" });
    expect(calls().map((c) => (c[0] === "event" ? c[1] : c[0]))).toEqual(["set", "js", "config", "set", "page_view", "sign_up"]);
    expect(JSON.stringify(calls())).not.toContain("x@y.z");
    expect(document.head.querySelectorAll("script")).toHaveLength(1);
  });

  it("stays silent on private pages and off the live domain", async () => {
    const { trackPageView } = await import("./analytics");
    visit("/portal/login");
    trackPageView();
    visit("/", "bnan-frontend.vercel.app");
    trackPageView();
    expect(calls()).toEqual([]);
  });
});
