import type { Course } from "@/api/coursesApi";
import { courseImageUrl, refName } from "@/lib/courseUi";
import { DEFAULT_SHARE_IMAGE, SITE_URL, metaDescription } from "@/lib/site";

const EMPTY_NAME = "—";

/** Title, description and structured data for a public course page. */
export const buildCourseSeo = (course: Course, slug: string) => {
  const path = `/courses/${encodeURIComponent(slug)}`;
  const url = `${SITE_URL}${path}`;
  const description = metaDescription(
    course.description,
    `${course.name}: دورة أونلاين من أكاديمية بنان.`,
  );
  const teacher = refName(course.teacher);
  const hours =
    course.durationHours ||
    course.requiredDuration ||
    (course.requiredMinutes ? course.requiredMinutes / 60 : undefined);
  const prices = [course.enrollmentModes.group, course.enrollmentModes.individual]
    .filter((mode) => mode.enabled)
    .map((mode) => Number(mode.price))
    .filter((price) => Number.isFinite(price));

  return {
    title: course.name,
    description,
    path,
    image: courseImageUrl(course.image) || DEFAULT_SHARE_IMAGE,
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "Course",
        name: course.name,
        description,
        url,
        inLanguage: "ar",
        provider: { "@type": "EducationalOrganization", name: "أكاديمية بنان", url: SITE_URL },
        hasCourseInstance: {
          "@type": "CourseInstance",
          courseMode: "Online",
          ...(hours ? { courseWorkload: `PT${Math.round(hours * 60)}M` } : {}),
          ...(teacher && teacher !== EMPTY_NAME
            ? { instructor: { "@type": "Person", name: teacher } }
            : {}),
        },
        ...(prices.length
          ? {
              offers: prices.map((price) => ({
                "@type": "Offer",
                category: price === 0 ? "Free" : "Paid",
                price,
                priceCurrency: course.currency || "SAR",
                url,
              })),
            }
          : {}),
      },
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "الرئيسية", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "الدورات", item: `${SITE_URL}/courses` },
          { "@type": "ListItem", position: 3, name: course.name, item: url },
        ],
      },
    ],
  };
};
