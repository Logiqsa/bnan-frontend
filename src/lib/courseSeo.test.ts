import { describe, expect, it } from "vitest";
import type { Course } from "@/api/coursesApi";
import { buildCourseSeo } from "@/lib/courseSeo";
import { isPrivatePath, metaDescription } from "@/lib/site";

const course = {
  id: "abc", name: "الخط العربي", description: "وصف", teacher: { id: "t", name: "منى" },
  eligibleGrades: [], currency: "SAR", enrollmentOpen: true, status: "active", durationHours: 4,
  enrollmentModes: { group: { enabled: true, price: 0 }, individual: { enabled: false, price: 0 } },
} as unknown as Course;

describe("course SEO", () => {
  it("gives every course its own title, URL and structured data", () => {
    const seo = buildCourseSeo(course, "abc");
    expect(seo.title).toBe("الخط العربي");
    expect(seo.path).toBe("/courses/abc");
    expect(seo.jsonLd[0]).toMatchObject({
      "@type": "Course",
      hasCourseInstance: { courseWorkload: "PT240M", instructor: { name: "منى" } },
      offers: [{ price: 0, category: "Free" }],
    });
  });
  it("shortens long descriptions on a word boundary", () => {
    const text = metaDescription("كلمة ".repeat(80), "");
    expect(text.length).toBeLessThanOrEqual(156);
    expect(text.endsWith("كلمة…")).toBe(true);
  });
  it("hides private areas but keeps the teacher application public", () => {
    expect(isPrivatePath("/admin/students")).toBe(true);
    expect(isPrivatePath("/payment/tamara/success")).toBe(true);
    expect(isPrivatePath("/portal/teacher/signup")).toBe(false);
    expect(isPrivatePath("/courses/abc")).toBe(false);
  });
});
