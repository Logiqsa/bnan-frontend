import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { coursesApi, type Course, type CourseMode } from "@/api/coursesApi";
import { courseError } from "@/lib/courseUi";
import { gulfPaymentDraftStore } from "@/lib/tamaraDraft";
import {
  courseRegistrationIntentStore,
  type CourseRegistrationIntent,
} from "@/lib/courseRegistrationIntent";
import { usePortalAuth } from "@/portal/PortalAuthContext";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Input } from "@/components/ui/input";
import visaImg from "@/assets/payment/visa.webp";
import mastercardImg from "@/assets/payment/mastercard.webp";
import madaImg from "@/assets/payment/mada.webp";
import tamaraImg from "@/assets/payment/tamara.png";

export default function CourseRegistrationDialog({
  course,
  onClose,
  resumeIntent,
}: {
  course: Course;
  onClose: () => void;
  resumeIntent?: CourseRegistrationIntent | null;
}) {
  const modes = (Object.keys(course.enrollmentModes) as CourseMode[]).filter(
    (m) => course.enrollmentModes[m].enabled,
  );
  const [mode, setMode] = useState<CourseMode>(
    resumeIntent && modes.includes(resumeIntent.mode)
      ? resumeIntent.mode
      : modes[0],
  );
  const [provider, setProvider] = useState<"paymob" | "tamara">(
    resumeIntent?.provider || "paymob",
  );
  const [city, setCity] = useState("");
  const [region, setRegion] = useState("");
  const [line1, setLine1] = useState("");
  const [busy, setBusy] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());
  const freeSubmissionLocked = useRef(false);
  const paidSubmissionLocked = useRef(false);
  const automaticSubmissionStarted = useRef(false);
  const { user } = usePortalAuth();
  const queryClient = useQueryClient();
  const nav = useNavigate();
  const location = useLocation();
  const price = course.enrollmentModes[mode]?.price || 0;
  const startNewPaymentAttempt = () => setIdempotencyKey(crypto.randomUUID());
  const clearCurrentIntent = useCallback(() => {
    const intent = courseRegistrationIntentStore.read();
    if (intent?.courseId === course.id) courseRegistrationIntentStore.clear();
  }, [course.id]);
  const submit = useCallback(async () => {
    if (price === 0 && freeSubmissionLocked.current) return;
    if (price > 0 && paidSubmissionLocked.current) return;
    if (!user) {
      const returnTo = location.pathname.startsWith("/courses/")
        ? `${location.pathname}?continueRegistration=1`
        : `/courses/${course.id}?continueRegistration=1`;
      courseRegistrationIntentStore.save({
        courseId: course.id,
        mode,
        provider,
        returnTo,
      });
      const registrationPath = "/register/course-student";
      nav(`${registrationPath}?returnTo=${encodeURIComponent(returnTo)}`);
      return;
    }
    if (!["student", "teacher", "parent"].includes(user.role)) {
      toast.error("هذا النوع من الحسابات لا يمكنه التسجيل في الدورة.");
      return;
    }
    if (
      price > 0 &&
      provider === "tamara" &&
      (!city.trim() || !region.trim() || !line1.trim())
    ) {
      toast.error("أدخل عنوان الدفع المطلوب لـ Tamara.");
      return;
    }
    if (price === 0) freeSubmissionLocked.current = true;
    if (price > 0) paidSubmissionLocked.current = true;
    setBusy(true);
    try {
      if (price === 0) {
        const existingEnrollment = (await coursesApi.myEnrollments()).find((enrollment) => {
          if (enrollment.status !== "active") return false;
          const enrolledCourse = typeof enrollment.course === "object"
            ? enrollment.course.id || enrollment.course._id
            : enrollment.course;
          return enrolledCourse === course.id;
        });
        if (existingEnrollment) {
          clearCurrentIntent();
          nav(`${user.role === "teacher" ? "/portal/teacher/enrolled-courses" : "/portal/student/courses"}/${existingEnrollment.id}`);
          return;
        }
        await coursesApi.enrollFree(course.id, mode);
        await queryClient.invalidateQueries({ queryKey: ["my-course-enrollments"] });
        clearCurrentIntent();
        toast.success("تم تفعيل تسجيلك في الدورة");
        nav(user.role === "student" ? "/portal/student/courses" : "/courses");
      } else {
        const r = await coursesApi.checkout(
          {
            courseId: course.id,
            mode,
            provider,
            locale: "ar_SA",
            isMobile: false,
            ...(provider === "tamara"
              ? {
                  paymentAddress: {
                    city: city.trim(),
                    region: region.trim(),
                    line1: line1.trim(),
                  },
                }
              : {}),
          },
          idempotencyKey,
        );
        if (!r.data.paymentId?.trim() || !r.data.checkoutUrl?.trim())
          throw new Error("لم يرجع مزود الدفع رابط إتمام العملية.");
        gulfPaymentDraftStore.saveCourseEnrollment({
          paymentId: r.data.paymentId,
          provider,
          checkoutUrl: r.data.checkoutUrl,
          courseId: course.id,
          mode,
          createdAt: Date.now(),
        });
        const intent = courseRegistrationIntentStore.read();
        if (intent?.courseId === course.id) courseRegistrationIntentStore.markPaymentStarted();
        window.location.assign(r.data.checkoutUrl);
      }
    } catch (e) {
      freeSubmissionLocked.current = false;
      paidSubmissionLocked.current = false;
      toast.error(courseError(e));
      setBusy(false);
    }
  }, [city, clearCurrentIntent, course.id, idempotencyKey, line1, location.pathname, mode, nav, price, provider, queryClient, region, user]);

  useEffect(() => {
    if (!resumeIntent || resumeIntent.paymentStarted || automaticSubmissionStarted.current) return;
    if (price > 0 && provider === "tamara" && (!city.trim() || !region.trim() || !line1.trim())) return;
    automaticSubmissionStarted.current = true;
    void submit();
  }, [city, line1, price, provider, region, resumeIntent, submit]);
  return (
    <Dialog open onOpenChange={(x) => !x && onClose()}>
      <DialogContent dir="rtl">
        <DialogHeader>
          <DialogTitle>التسجيل في {course.name}</DialogTitle>
        </DialogHeader>
        {!course.enrollmentOpen ? (
          <p className="text-destructive">التسجيل مغلق حاليًا.</p>
        ) : (
          <div className="space-y-5">
            <RadioGroup
              value={mode}
              onValueChange={(x) => { setMode(x as CourseMode); startNewPaymentAttempt(); }}
              disabled={busy}
              className="grid gap-3"
            >
              {modes.map((m) => (
                <label
                  key={m}
                  className="flex cursor-pointer items-center justify-between rounded-lg border p-4"
                >
                  <span className="flex items-center gap-2">
                    <RadioGroupItem value={m} />
                    {m === "group" ? "جماعي" : "فردي"}
                  </span>
                  <b>
                    {course.enrollmentModes[m].price === 0
                      ? "مجاني"
                      : `${course.enrollmentModes[m].price} ${course.currency}`}
                  </b>
                </label>
              ))}
            </RadioGroup>
            {price > 0 && (
              <div className="space-y-2">
                <span className="text-sm font-medium">وسيلة الدفع</span>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    disabled={busy}
                    aria-pressed={provider === "paymob"}
                    onClick={() => { setProvider("paymob"); startNewPaymentAttempt(); }}
                    className={`flex min-h-28 items-center justify-between gap-3 rounded-xl border p-4 text-right transition-colors ${provider === "paymob" ? "border-secondary bg-secondary/10 ring-1 ring-secondary" : "hover:border-secondary/50"}`}
                  >
                    <span className="font-semibold">بطاقة بنكية</span>
                    <span className="flex items-center gap-1.5" dir="ltr"><img src={visaImg} alt="Visa" className="h-7 w-10 object-contain"/><img src={mastercardImg} alt="Mastercard" className="h-7 w-10 object-contain"/><img src={madaImg} alt="مدى" className="h-7 w-10 object-contain"/></span>
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    aria-pressed={provider === "tamara"}
                    onClick={() => { setProvider("tamara"); startNewPaymentAttempt(); }}
                    className={`flex min-h-28 items-center justify-between gap-3 rounded-xl border p-4 text-right transition-colors ${provider === "tamara" ? "border-secondary bg-secondary/10 ring-1 ring-secondary" : "hover:border-secondary/50"}`}
                  >
                    <span className="font-semibold">قسّط فاتورتك مع تمارا</span>
                    <img src={tamaraImg} alt="تمارا" className="h-10 w-24 rounded-md object-contain"/>
                  </button>
                </div>
              </div>
            )}
            {price > 0 && provider === "tamara" && (
              <div className="grid gap-3">
                {resumeIntent && (
                  <p className="text-sm text-muted-foreground">
                    أكمل عنوان الدفع للمتابعة تلقائيًا إلى بوابة الدفع.
                  </p>
                )}
                <Input
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="المدينة"
                />
                <Input
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  placeholder="المنطقة"
                />
                <Input
                  value={line1}
                  onChange={(e) => setLine1(e.target.value)}
                  placeholder="العنوان"
                />
              </div>
            )}
            <Button className="w-full" disabled={busy} onClick={submit}>
              {busy
                ? resumeIntent
                  ? "جاري تسجيلك في الدورة..."
                  : "جاري المتابعة..."
                : price
                  ? "الانتقال للدفع"
                  : "تفعيل التسجيل"}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
