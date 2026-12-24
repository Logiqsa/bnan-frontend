import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { setMeasuredPath, trackPageView } from "@/lib/analytics";

/** Records one page view per public page, after the page has set its title. */
export default function PageViewTracker() {
  const { pathname } = useLocation();
  useEffect(() => {
    setMeasuredPath(pathname);
    const timer = window.setTimeout(trackPageView, 600);
    return () => window.clearTimeout(timer);
  }, [pathname]);
  return null;
}
