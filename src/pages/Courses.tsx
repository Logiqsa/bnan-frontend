import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Search } from "lucide-react";
import { coursesApi, type Course } from "@/api/coursesApi";
import {
  courseError,
  courseImageUrl,
  isFreeCourse,
  refName,
} from "@/lib/courseUi";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEO from "@/components/SEO";
import CourseRegistrationDialog from "@/components/CourseRegistrationDialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import cover from "@/assets/course-default-cover.jpg";
import { useLanguage } from "@/i18n/LanguageContext";
import { useActiveCourseEnrollments } from "@/hooks/useActiveCourseEnrollments";
import { usePortalAuth } from "@/portal/PortalAuthContext";
export default function Courses() {
  const { isArabic, pick } = useLanguage();
  const [search, setSearch] = useState("");
  const [register, setRegister] = useState<Course | null>(null);
  const { byCourseId } = useActiveCourseEnrollments();
  const { user } = usePortalAuth();
  const enrolledCoursePath = user?.role === "teacher" ? "/portal/teacher/enrolled-courses" : "/portal/student/courses";
  const q = useQuery({
    queryKey: ["public-courses"],
    queryFn: coursesApi.listPublic,
  });
  const rows = useMemo(
    () =>
      q.data?.filter((c) =>
        (c.name + " " + c.description)
          .toLowerCase()
          .includes(search.trim().toLowerCase()),
      ) || [],
    [q.data, search],
  );
  return (
    <div dir={isArabic ? "rtl" : "ltr"} className="min-h-screen bg-background">
      <SEO
        title={pick(
          "الدورات التعليمية | BNAN Academy",
          "Courses | BNAN Academy",
        )}
        description={pick(
          "دورات وبرامج أونلاين من أكاديمية بنان: نافس، تأسيس الرياضيات واللغة العربية، الحساب الذهني، الخط العربي ودورات المعلمين، بتسجيل فردي أو جماعي.",
          "Online courses from BNAN Academy: Nafs test preparation, maths and Arabic foundations, mental arithmetic, calligraphy and teacher training.",
        )}
        path="/courses"
      />
      <Navbar />
      <main className="container mx-auto px-4 pb-16 pt-28">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold">
            {pick("الدورات التعليمية", "Courses")}
          </h1>
          <p className="text-muted-foreground">
            {pick(
              "اختر التسجيل الجماعي أو الفردي المناسب لك",
              "Choose the group or individual experience that suits you",
            )}
          </p>
        </div>
        <div className="relative mx-auto mb-8 max-w-md">
          <Search className="absolute end-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={pick("ابحث عن دورة...", "Search courses...")}
          />
        </div>
        {q.isLoading ? (
          <p className="py-16 text-center">
            {pick("جاري التحميل...", "Loading...")}
          </p>
        ) : q.error ? (
          <p className="py-16 text-center text-destructive">
            {courseError(q.error)}
          </p>
        ) : !rows.length ? (
          <p className="py-16 text-center text-muted-foreground">
            {pick(
              "لا توجد دورات متاحة حاليًا.",
              "No courses are available right now.",
            )}
          </p>
        ) : (
          <div className="grid items-stretch gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {rows.map((c) => {
              const available = c.canEnroll ?? c.enrollmentOpen;
              const free = isFreeCourse(c);
              const activeEnrollment = byCourseId.get(c.id);
              return (
                <Card key={c.id} className="flex h-full flex-col overflow-hidden">
                  <img
                    src={courseImageUrl(c.image) || cover}
                    alt={c.name}
                    className="aspect-[16/7] w-full shrink-0 object-cover"
                  />
                  <CardHeader className="space-y-2 px-5 pb-3 pt-4">
                    <CardTitle className="flex min-h-[3.5rem] items-start justify-between gap-3 text-lg leading-7">
                      <span className="line-clamp-2">{c.name}</span>
                      <span className="flex shrink-0 flex-wrap justify-end gap-1">
                        {free && (
                          <Badge className="bg-emerald-600 hover:bg-emerald-600">
                            {pick("مجانية", "Free")}
                          </Badge>
                        )}
                        <Badge variant="outline">{c.courseType === "general" ? pick("عامة", "General") : pick("أكاديمية", "Academic")}</Badge>
                        {activeEnrollment && <Badge className="bg-secondary text-secondary-foreground hover:bg-secondary/90">{pick("مسجل بالفعل", "Already enrolled")}</Badge>}
                      </span>
                    </CardTitle>
                    <p className="text-sm text-muted-foreground">
                      {pick("المعلم:", "Teacher:")} {refName(c.teacher)}
                    </p>
                    {c.courseType !== "general" && (
                      <p className="text-sm text-muted-foreground">
                        {pick("المادة:", "Subject:")} {refName(c.subject)}
                      </p>
                    )}
                  </CardHeader>
                  <CardContent className="flex flex-1 flex-col gap-4 px-5 pb-5 pt-1">
                    <p className="line-clamp-3 h-[4.5rem] text-sm leading-6 text-muted-foreground">
                      {c.description}
                    </p>
                    <div className="flex min-h-6 flex-wrap gap-1">
                      {(c.durationHours ||
                        c.requiredDuration ||
                        c.requiredMinutes) && (
                        <Badge variant="outline">
                          {c.durationHours ||
                            c.requiredDuration ||
                            Number(c.requiredMinutes) / 60}{" "}
                          {pick("ساعة", "hours")}
                        </Badge>
                      )}
                    </div>
                    {!free && (
                      <div className="min-h-[3.25rem] space-y-1 text-sm">
                        {c.enrollmentModes.group.enabled && (
                          <p>
                            {pick("جماعي", "Group")}:{" "}
                            <b>
                              {c.enrollmentModes.group.price} {c.currency}
                            </b>
                          </p>
                        )}
                        {c.enrollmentModes.individual.enabled && (
                          <p>
                            {pick("فردي", "Individual")}:{" "}
                            <b>
                              {c.enrollmentModes.individual.price} {c.currency}
                            </b>
                          </p>
                        )}
                      </div>
                    )}
                    <div className="mt-auto flex gap-2 pt-1">
                      <Button variant="outline" className="flex-1" asChild>
                        <Link to={`/courses/${c.id}`}>
                          {pick("التفاصيل", "Details")}
                        </Link>
                      </Button>
                      {activeEnrollment ? <Button className="flex-1" asChild><Link to={`${enrolledCoursePath}/${activeEnrollment.id}`}>{pick("عرض دورتي", "View my course")}</Link></Button> : <Button
                          className="flex-1"
                          disabled={!available}
                          onClick={() => setRegister(c)}
                        >
                          {available
                            ? pick("سجّل الآن", "Enroll Now")
                            : pick("غير متاح حاليًا", "Currently unavailable")}
                        </Button>}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </main>
      <Footer />
      {register && (
        <CourseRegistrationDialog
          course={register}
          onClose={() => setRegister(null)}
        />
      )}
    </div>
  );
}
