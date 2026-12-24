/** Canonical public origin. The live site redirects visitors to the www host. */
export const SITE_URL = "https://www.bnanacademysa.com";
export const DEFAULT_SHARE_IMAGE = `${SITE_URL}/og-image-4.jpg`;

/** Private or transactional areas that must stay out of search results. */
const PRIVATE_PREFIXES = ["/admin", "/portal", "/payment", "/my-courses"];
const PUBLIC_EXCEPTIONS = ["/portal/teacher/signup"];

export const isPrivatePath = (pathname: string) => {
  const path = pathname.replace(/\/+$/, "") || "/";
  if (PUBLIC_EXCEPTIONS.includes(path)) return false;
  return PRIVATE_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
};

/** Collapses whitespace and cuts on a word boundary for meta descriptions. */
export const metaDescription = (text: string | undefined, fallback: string, max = 155) => {
  const clean = (text ?? "").replace(/\s+/g, " ").trim();
  if (!clean) return fallback;
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  return `${cut.slice(0, cut.lastIndexOf(" ") > 0 ? cut.lastIndexOf(" ") : max)}…`;
};
