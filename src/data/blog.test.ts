import { describe, expect, it } from "vitest";
import { blogPosts, findBlogPost } from "./blog";

describe("blog posts", () => {
  it("have unique URL-safe slugs and complete search data", () => {
    expect(new Set(blogPosts.map((post) => post.slug)).size).toBe(blogPosts.length);
    for (const post of blogPosts) {
      expect(post.slug).toMatch(/^[a-z0-9-]+$/);
      expect(post.description.length).toBeLessThanOrEqual(160);
      expect(post.updated >= post.published).toBe(true);
      expect(post.sources.length).toBeGreaterThan(0);
    }
  });

  it("returns nothing for an unknown slug", () => {
    expect(findBlogPost("nope")).toBeUndefined();
  });
});
