// Runs after `vite build`:
// 1. writes dist/sitemap.xml with every published course
// 2. writes dist/404.html so unknown URLs answer with a real 404 status
import { copyFile, readFile, writeFile } from "node:fs/promises";

const SITE_URL = "https://www.bnanacademysa.com";
const API = (process.env.VITE_API_BASE_URL?.trim() || "https://api.bnanacademysa.com/api/v1").replace(/\/$/, "");
const STATIC_PATHS = ["/", "/curricula", "/curricula/saudi", "/blog", "/courses", "/register", "/contact", "/privacy-policy", "/terms-and-conditions"];

const escapeXml = (value) =>
  value.replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c]);

async function publishedCourses() {
  try {
    const response = await fetch(`${API}/courses`, { signal: AbortSignal.timeout(20000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const { data } = await response.json();
    return (Array.isArray(data) ? data : [])
      .filter((course) => course.isPublished !== false && (course.id || course._id))
      .map((course) => ({ path: `/courses/${course.id || course._id}`, lastmod: course.updatedAt }));
  } catch (error) {
    // Never block a deployment because the API is briefly unreachable.
    console.warn(`[sitemap] courses skipped: ${error.message}`);
    return [];
  }
}

async function blogPosts() {
  const source = await readFile("src/data/blog.ts", "utf8");
  return [...source.matchAll(/^ {4}slug: "([^"]+)"[\s\S]*?^ {4}updated: "([^"]+)"/gm)]
    .map(([, slug, lastmod]) => ({ path: `/blog/${slug}`, lastmod }));
}

const entries = [...STATIC_PATHS.map((path) => ({ path })), ...(await blogPosts()), ...(await publishedCourses())];
const urls = entries.map(({ path, lastmod }) => {
  const date = lastmod && !Number.isNaN(Date.parse(lastmod)) ? new Date(lastmod).toISOString().slice(0, 10) : "";
  return `  <url>\n    <loc>${escapeXml(SITE_URL + path)}</loc>${date ? `\n    <lastmod>${date}</lastmod>` : ""}\n  </url>`;
});
await writeFile(
  "dist/sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`,
);
await copyFile("dist/index.html", "dist/404.html");
console.log(`[sitemap] ${entries.length} URLs written`);
