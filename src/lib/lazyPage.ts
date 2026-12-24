import { lazy, type ComponentType } from "react";

const RELOAD_KEY = "bnan_chunk_reload";

/**
 * React.lazy that survives a new deployment: a tab opened before the deploy asks
 * for files that no longer exist, so it reloads once to pick up the new version.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const lazyPage = <T extends ComponentType<any>>(load: () => Promise<{ default: T }>) =>
  lazy(async () => {
    try {
      const page = await load();
      sessionStorage.removeItem(RELOAD_KEY);
      return page;
    } catch (error) {
      if (!sessionStorage.getItem(RELOAD_KEY)) {
        sessionStorage.setItem(RELOAD_KEY, "1");
        window.location.reload();
        return new Promise<never>(() => undefined);
      }
      throw error;
    }
  });
