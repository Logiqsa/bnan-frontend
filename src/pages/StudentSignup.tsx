import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  GraduationCap,
  Home,
  Loader2,
} from "lucide-react";
import { authApi } from "@/api/authApi";
import {
  catalogApi,
  type CurriculumOption,
  type GradeOption,
  type SubjectOption,
  type PackageOption,
} from "@/api/catalogApi";
import { paymentApi, type RegistrationPricePreview } from "@/api/paymentApi";
import type { GulfPaymentProvider } from "@/api/types";
import { ApiError, tokenStore } from "@/api/client";
import { gulfPaymentDraftStore } from "@/lib/tamaraDraft";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { trackEvent } from "@/lib/analytics";
import logo from "@/assets/logo-bnan.png";
import LanguageToggle from "@/components/LanguageToggle";
import { useLanguage } from "@/i18n/LanguageContext";
import { groupGradesByWebsiteStage } from "@/lib/gradeStages";
import AccountVerification from "@/components/AccountVerification";
import {
  COURSE_STUDENT_SIGNUP_DRAFT_KEY,
  STUDENT_SIGNUP_DRAFT_KEY,
  clearStudentSignupDrafts,
} from "@/lib/studentSignupSession";
import { cn } from "@/lib/utils";
import { egyptianGradeLanguage } from "@/lib/egyptianGradeLanguage";
import { courseRegistrationIntentStore } from "@/lib/courseRegistrationIntent";
import { formatArabicMoney } from "@/lib/currencyDisplay";
import {
  REGISTRATION_PHONE_COUNTRIES,
  normalizeRegistrationPhone,
  registrationPhoneCountryOf,
  type RegistrationPhoneCountry,
} from "@/lib/registrationPhone";
import { usePortalAuth } from "@/portal/PortalAuthContext";
import visaImg from "@/assets/payment/visa.webp";
import mastercardImg from "@/assets/payment/mastercard.webp";
import madaImg from "@/assets/payment/mada.webp";
import tamaraImg from "@/assets/payment/tamara.png";

const academicSteps = [
  "بيانات ولي الأمر",
  "بيانات الطالب",
  "المنهج والصف والباقة",
  "الدفع والتأكيد",
];
const courseOnlySteps = ["بيانات الطالب", "البيانات الأكاديمية"];

const ERROR_MESSAGES: Record<string, string> = {
  INCORRECT_LOGIN_DATA: "البريد الإلكتروني أو كلمة المرور غير صحيحة.",
  GULF_PAYMENT_REQUIRED: "هذا المنهج يتطلب الدفع الإلكتروني.",
  PARENT_PAYMENT_PHONE_REQUIRED:
    "يرجى إضافة رقم هاتف موثق لحساب ولي الأمر قبل الدفع.",
  TAMARA_ADDRESS_REQUIRED: "يرجى إدخال عنوان صحيح لإتمام الدفع.",
  TAMARA_NOT_SUPPORTED: "عملة هذه الباقة غير مدعومة في الدفع حاليًا.",
  PAYMENT_PROVIDER_NOT_SUPPORTED: "وسيلة الدفع المختارة غير متاحة.",
  PAYMENT_PROVIDER_CURRENCY_NOT_SUPPORTED:
    "وسيلة الدفع المختارة لا تدعم عملة هذه الباقة.",
  PAYMOB_NOT_CONFIGURED: "الدفع بالبطاقة غير متاح مؤقتًا. يمكنك اختيار Tamara.",
  PAYMOB_CHECKOUT_FAILED: "تعذر فتح صفحة الدفع بالبطاقة. حاول مرة أخرى.",
  INVALID_PAYMENT_PHONE:
    "رقم هاتف ولي الأمر غير صالح للدفع. تأكد من اختيار الدولة الصحيحة ومن صحة الرقم.",
  IDEMPOTENCY_KEY_REQUIRED:
    "تعذر بدء محاولة الدفع. أعد تحميل الصفحة وحاول مجددًا.",
  IDEMPOTENCY_KEY_REUSED:
    "بيانات محاولة الدفع تغيرت. أعد تحميل الصفحة وحاول مجددًا.",
  GULF_PRIVATE_PURCHASE_ITEMS_REQUIRED:
    "تعذر تحديد الباقة الخاصة بكل مادة. راجع المواد والباقة المختارة ثم حاول مجددًا.",
  PAYMENT_ACCESS_DENIED: "لا يمكن إتمام هذه العملية بهذا الحساب.",
  CHILD_CURRICULUM_MISMATCH:
    "يجب أن يلتحق إخوة الطالب بنفس منهج أول طفل مسجّل.",
  WRONG_PARENT_ACCOUNT: "هذه البيانات لا تخص حساب ولي أمر.",
  INVALID_COURSE_ONLY_REGISTRATION_DATA:
    "راجع بيانات الطالب والمنهج والصف ثم حاول مجددًا.",
  PARENT_REQUIRED: "بيانات ولي الأمر مطلوبة.",
  PARENT_CREDENTIALS_REQUIRED: "البريد وكلمة المرور لولي الأمر مطلوبان.",
  STUDENT_REQUIRED: "بيانات الطالب مطلوبة.",
  CURRICULUM_REQUIRED: "اختيار المنهج مطلوب.",
  INVALID_ID: "أحد الاختيارات غير صالح. أعد اختيار المنهج والصف.",
  INVALID_GRADE: "الصف المختار غير صالح لهذا المنهج.",
  INVALID_PARENT_CREDENTIALS: "بيانات دخول ولي الأمر غير صحيحة.",
  PARENT_PROFILE_NOT_FOUND: "لم يتم العثور على ملف ولي الأمر.",
  CURRICULUM_NOT_FOUND: "المنهج المختار غير موجود.",
};

const friendlyError = (error: unknown) => {
  const apiError = error as ApiError;
  return (
    apiError.message || ERROR_MESSAGES[apiError.code] || "حدث خطأ غير متوقع."
  );
};

const GULF_CURRENCIES = new Set(["SAR", "AED", "KWD"]);
const isValidEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());


interface SignupDraft {
  step: number;
  parentFullName: string;
  parentEmail: string;
  parentPhone: string;
  parentPhoneCountry: RegistrationPhoneCountry;
  studentFullName: string;
  studentEmail: string;
  courseStudentType: "course_academic" | "course_general";
  curriculumId: string;
  gradeId: string;
  subjectIds: string[];
  packageId: string;
  discountCode: string;
  paymentProvider: GulfPaymentProvider;
  city: string;
  region: string;
  line1: string;
  verification: { email: string; kind: "parent" | "student" } | null;
  idempotencyKey: string;
}

export const safeSignupDraft = (draft: Partial<SignupDraft>): Partial<SignupDraft> => ({
  step: draft.step,
  parentFullName: draft.parentFullName,
  parentEmail: draft.parentEmail,
  parentPhone: draft.parentPhone,
  parentPhoneCountry: draft.parentPhoneCountry,
  studentFullName: draft.studentFullName,
  studentEmail: draft.studentEmail,
  courseStudentType: draft.courseStudentType,
  curriculumId: draft.curriculumId,
  gradeId: draft.gradeId,
  subjectIds: draft.subjectIds,
  packageId: draft.packageId,
  discountCode: draft.discountCode,
  paymentProvider: draft.paymentProvider,
  city: draft.city,
  region: draft.region,
  line1: draft.line1,
  verification: draft.verification,
  idempotencyKey: draft.idempotencyKey,
});

const readSignupDraft = (courseOnly: boolean): Partial<SignupDraft> => {
  const sessionKey = courseOnly
    ? COURSE_STUDENT_SIGNUP_DRAFT_KEY
    : STUDENT_SIGNUP_DRAFT_KEY;
  try {
    const raw = sessionStorage.getItem(sessionKey);
    if (raw) {
      const safe = safeSignupDraft(JSON.parse(raw) as Partial<SignupDraft>);
      if (JSON.stringify(safe) !== raw) sessionStorage.setItem(sessionKey, JSON.stringify(safe));
      return safe;
    }
  } catch {
    // sessionStorage may be unavailable in private browsing.
  }
  return {};
};

export default function StudentSignup({
  courseOnly = false,
}: {
  courseOnly?: boolean;
}) {
  const { isArabic, pick } = useLanguage();
  const navigate = useNavigate();
  const { login: loginToPortal } = usePortalAuth();
  const [searchParams] = useSearchParams();
  const requestedReturnTo = searchParams.get("returnTo") || "";
  const returnTo =
    requestedReturnTo.startsWith("/") && !requestedReturnTo.startsWith("//")
      ? requestedReturnTo
      : "/courses";
  const courseOnlyPath = `/register/course-student${requestedReturnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : ""}`;
  const courseLoginPath = `/portal/login${courseOnly && requestedReturnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : ""}`;
  const steps = courseOnly ? courseOnlySteps : academicSteps;
  const sessionDraftKey = courseOnly
    ? COURSE_STUDENT_SIGNUP_DRAFT_KEY
    : STUDENT_SIGNUP_DRAFT_KEY;
  const [savedDraft] = useState(() => readSignupDraft(courseOnly));
  const [step, setStep] = useState(() => {
    const savedStepsLength =
      courseOnly && savedDraft.courseStudentType === "course_general"
        ? 1
        : steps.length;
    return Math.min(Math.max(savedDraft.step ?? 0, 0), savedStepsLength - 1);
  });
  const [error, setError] = useState("");

  // Step 0: parent
  const [parentFullName, setParentFullName] = useState(
    savedDraft.parentFullName ?? "",
  );
  const [parentEmail, setParentEmail] = useState(savedDraft.parentEmail ?? "");
  const [parentPhone, setParentPhone] = useState(savedDraft.parentPhone ?? "");
  const [parentPhoneCountry, setParentPhoneCountry] = useState<RegistrationPhoneCountry>(
    () => savedDraft.parentPhoneCountry
      || registrationPhoneCountryOf(savedDraft.parentPhone ?? "")
      || "SA",
  );
  const selectedPhoneCountry = REGISTRATION_PHONE_COUNTRIES.find((item) => item.code === parentPhoneCountry);
  const [parentPassword, setParentPassword] = useState("");
  const [parentBusy, setParentBusy] = useState(false);
  const [parentCreds, setParentCreds] = useState<{
    email: string;
    password: string;
  } | null>(null);

  // Step 1: student
  const [studentFullName, setStudentFullName] = useState(
    savedDraft.studentFullName ?? "",
  );
  const [studentEmail, setStudentEmail] = useState(
    savedDraft.studentEmail ?? "",
  );
  const [courseStudentType, setCourseStudentType] = useState<"course_academic" | "course_general">(
    savedDraft.courseStudentType ?? "course_academic",
  );
  const effectiveSteps =
    courseOnly && courseStudentType === "course_general"
      ? [courseOnlySteps[0]]
      : steps;
  const [studentPassword, setStudentPassword] = useState("");

  // Step 2: curriculum / grade / package / subjects
  const [curriculums, setCurriculums] = useState<CurriculumOption[]>([]);
  const [curriculumsLoading, setCurriculumsLoading] = useState(true);
  // A package chosen with "اشترك الآن" arrives in the URL and must win over
  // an older unfinished draft of this form.
  const requestedCurriculumId = searchParams.get("curriculum") || "";
  const requestedPackageId = searchParams.get("package") || "";
  const draftMatchesRequest =
    !requestedCurriculumId || requestedCurriculumId === savedDraft.curriculumId;
  const [curriculumId, setCurriculumId] = useState(
    () => requestedCurriculumId || savedDraft.curriculumId || "",
  );
  const [grades, setGrades] = useState<GradeOption[]>([]);
  const [gradesLoading, setGradesLoading] = useState(false);
  const [gradeId, setGradeId] = useState(
    draftMatchesRequest ? (savedDraft.gradeId ?? "") : "",
  );
  const [openGradeGroups, setOpenGradeGroups] = useState<
    Record<string, boolean>
  >({});
  const [openGradeStages, setOpenGradeStages] = useState<
    Record<string, boolean>
  >({});
  const [subjects, setSubjects] = useState<SubjectOption[]>([]);
  const [subjectsLoading, setSubjectsLoading] = useState(false);
  const [subjectIds, setSubjectIds] = useState<string[]>(
    draftMatchesRequest ? (savedDraft.subjectIds ?? []) : [],
  );
  const [subjectNotes, setSubjectNotes] = useState<Record<string, string>>({});

  // Step 3: payment
  const [packages, setPackages] = useState<PackageOption[]>([]);
  const [packagesLoading, setPackagesLoading] = useState(false);
  const [packageId, setPackageId] = useState(
    () => requestedPackageId || (draftMatchesRequest ? savedDraft.packageId : "") || "",
  );
  const [discountCode, setDiscountCode] = useState(
    savedDraft.discountCode ?? "",
  );
  const [paymentProvider, setPaymentProvider] = useState<GulfPaymentProvider>(
    savedDraft.paymentProvider ?? "paymob",
  );
  const [city, setCity] = useState(savedDraft.city ?? "");
  const [region, setRegion] = useState(savedDraft.region ?? "");
  const [line1, setLine1] = useState(savedDraft.line1 ?? "");
  const [submitting, setSubmitting] = useState(false);
  // Student registrations remain pending until admin approval, so an old student
  // verification draft must not reopen the OTP screen on a later registration.
  const [verification, setVerification] = useState<{
    email: string;
    kind: "parent" | "student";
  } | null>(
    savedDraft.verification?.kind === "parent" ? savedDraft.verification : null,
  );

  const [idempotencyKey] = useState(
    () => savedDraft.idempotencyKey || crypto.randomUUID(),
  );
  const previousCurriculumId = useRef(curriculumId);
  const previousGradeId = useRef(gradeId);

  const selectedCurriculum = curriculums.find((c) => c.id === curriculumId);
  const mode = selectedCurriculum?.registrationMode;
  const detailsStep = courseOnly ? 1 : 2;
  const selectedPackage = packages.find((p) => p.id === packageId);
  // Older packages created before accessScope was introduced do not have the
  // field persisted, and some legacy records contain an obsolete scope value.
  // Egyptian legacy packages historically included every subject in the grade.
  const selectedAccessScope = selectedPackage
    ? (["all_subjects", "shared_subjects", "single_subject"].includes(
        selectedPackage.accessScope || "",
      )
        ? selectedPackage.accessScope
        : "all_subjects")
    : undefined;
  const isSingleSubjectPackage = selectedAccessScope === "single_subject";
  const isSharedSubjectPackage = selectedAccessScope === "shared_subjects";
  const isAllSubjectsPackage = selectedAccessScope === "all_subjects";
  const splitGradesByStage = (groupGrades: GradeOption[]) => {
    return groupGradesByWebsiteStage(groupGrades).map((stage) => ({ ...stage, label: stage.ar, keyword: "" }));
  };
  const splitGradesByTrack = (stageGrades: GradeOption[]) => {
    const languages = stageGrades.filter(
      (grade) => egyptianGradeLanguage(grade.name) === "languages",
    );
    const arabic = stageGrades.filter(
      (grade) => egyptianGradeLanguage(grade.name) === "arabic",
    );
    const groupedIds = new Set(
      [...languages, ...arabic].map((grade) => grade.id),
    );
    const other = stageGrades.filter((grade) => !groupedIds.has(grade.id));
    return [
      { key: "languages", label: "قسم اللغات", grades: languages },
      { key: "arabic", label: "القسم العربي", grades: arabic },
      ...(other.length
        ? [{ key: "other", label: "صفوف أخرى", grades: other }]
        : []),
    ].filter((group) => group.grades.length);
  };

  useEffect(() => {
    catalogApi
      .curriculums()
      .then((result) => setCurriculums(result.data))
      .catch((value) => setError(friendlyError(value)))
      .finally(() => setCurriculumsLoading(false));
  }, []);

  useEffect(() => {
    if (!curriculumId) {
      setGrades([]);
      setGradeId("");
      return;
    }
    const curriculumChanged = previousCurriculumId.current !== curriculumId;
    previousCurriculumId.current = curriculumId;
    setGradesLoading(true);
    if (curriculumChanged) {
      setGradeId("");
      setOpenGradeGroups({});
      setOpenGradeStages({});
      setSubjects([]);
      setSubjectIds([]);
    }
    catalogApi
      .grades(curriculumId)
      .then((result) =>
        setGrades(result.data.filter((g) => g.isActive !== false)),
      )
      .catch((value) => setError(friendlyError(value)))
      .finally(() => setGradesLoading(false));
  }, [curriculumId]);

  useEffect(() => {
    if (!gradeId || courseOnly) {
      setSubjects([]);
      return;
    }
    const gradeChanged = previousGradeId.current !== gradeId;
    previousGradeId.current = gradeId;
    setSubjectsLoading(true);
    if (gradeChanged) setSubjectIds([]);
    catalogApi
      .subjects(gradeId)
      .then((result) => setSubjects(result.data))
      .catch((value) => setError(friendlyError(value)))
      .finally(() => setSubjectsLoading(false));
  }, [gradeId, courseOnly]);

  useEffect(() => {
    const draft: SignupDraft = {
      step,
      parentFullName,
      parentEmail,
      parentPhone,
      parentPhoneCountry,
      studentFullName,
      studentEmail,
      courseStudentType,
      curriculumId,
      gradeId,
      subjectIds,
      packageId,
      discountCode,
      paymentProvider,
      city,
      region,
      line1,
      verification,
      idempotencyKey,
    };
    const safeDraft = safeSignupDraft(draft);
    try {
      sessionStorage.setItem(sessionDraftKey, JSON.stringify(safeDraft));
    } catch {
      // sessionStorage may be discarded or unavailable on mobile browsers.
    }
  }, [
    step,
    parentFullName,
    parentEmail,
    parentPhone,
    parentPhoneCountry,
    studentFullName,
    studentEmail,
    courseStudentType,
    curriculumId,
    gradeId,
    subjectIds,
    packageId,
    discountCode,
    paymentProvider,
    city,
    region,
    line1,
    verification,
    idempotencyKey,
    sessionDraftKey,
  ]);

  useEffect(() => {
    if (!curriculumId || courseOnly) {
      setPackages([]);
      setPackageId("");
      return;
    }
    // The allowed currencies depend on the curriculum's mode. Filtering before
    // the curriculums load would drop (and deselect) a preselected Gulf package.
    if (!mode) return;
    setPackagesLoading(true);
    catalogApi
      .packages(curriculumId)
      .then((result) => {
        const allowedCurrency =
          mode === "gulf" ? GULF_CURRENCIES : new Set(["EGP"]);
        const filtered = result.data.filter(
          (p) => p.isActive !== false && allowedCurrency.has(p.currency),
        );
        setPackages(filtered);
        setPackageId((current) =>
          filtered.some((p) => p.id === current) ? current : "",
        );
      })
      .catch((value) => setError(friendlyError(value)))
      .finally(() => setPackagesLoading(false));
  }, [curriculumId, mode, courseOnly]);

  useEffect(() => {
    if (!selectedPackage || subjectsLoading) return;
    if (mode === "gulf") {
      setSubjectIds((current) =>
        current.filter((id) => subjects.some((subject) => subject.id === id)),
      );
      return;
    }
    if (selectedAccessScope === "all_subjects") {
      setSubjectIds(subjects.map((subject) => subject.id));
      return;
    }
    if (selectedAccessScope === "single_subject") {
      setSubjectIds((current) =>
        current
          .filter((id) => subjects.some((subject) => subject.id === id))
          .slice(0, 1),
      );
    }
  }, [selectedPackage, selectedAccessScope, subjects, subjectsLoading, mode]);

  const selectSubject = (id: string) => setSubjectIds([id]);
  const toggleSubject = (id: string) =>
    setSubjectIds((current) =>
      current.includes(id)
        ? current.filter((subjectId) => subjectId !== id)
        : [...current, id],
    );

  const validStep = useMemo(() => {
    if (step === 0)
      return courseOnly ? (
        studentFullName.trim().length >= 3 && isValidEmail(studentEmail) && !!studentPassword && !!courseStudentType
      ) : (
        parentFullName.trim().length >= 3 &&
        isValidEmail(parentEmail) &&
        !!normalizeRegistrationPhone(parentPhone, parentPhoneCountry) &&
        !!parentPassword
      );
    if (step === 1 && !courseOnly)
      return (
        studentFullName.trim().length >= 3 &&
        isValidEmail(studentEmail) &&
        !!studentPassword
      );
    if (step === detailsStep) {
      if (courseOnly) return courseStudentType === "course_general" || (!!curriculumId && !!gradeId);
      if (!curriculumId || !gradeId || !packageId || subjects.length === 0)
        return false;
      // Gulf packages are bought per subject: one subject is always enough.
      if (mode === "gulf") return isSharedSubjectPackage ? subjectIds.length >= 1 : subjectIds.length === 1;
      if (isSingleSubjectPackage) return subjectIds.length === 1;
      if (isSharedSubjectPackage) return subjectIds.length >= 2;
      if (isAllSubjectsPackage) return subjectIds.length === subjects.length;
      return false;
    }
    if (step === 3 && !courseOnly) {
      if (!packageId) return false;
      if (mode === "gulf" && paymentProvider === "tamara")
        return !!city.trim() && !!region.trim() && !!line1.trim();
      return true;
    }
    return true;
  }, [
    step,
    parentFullName,
    parentEmail,
    parentPhone,
    parentPhoneCountry,
    parentPassword,
    studentFullName,
    studentEmail,
    studentPassword,
    curriculumId,
    gradeId,
    subjectIds,
    subjects.length,
    packageId,
    isSingleSubjectPackage,
    isSharedSubjectPackage,
    isAllSubjectsPackage,
    mode,
    paymentProvider,
    city,
    region,
    line1,
    courseOnly,
    courseStudentType,
    detailsStep,
  ]);

  const submitParentStep = async () => {
    setError("");
    const registrationPhone = normalizeRegistrationPhone(parentPhone, parentPhoneCountry);
    if (!registrationPhone) {
      setError(`أدخل رقم موبايل صحيحًا من ${selectedPhoneCountry?.label || "الدولة المختارة"}، مثل ${selectedPhoneCountry?.example || ""}.`);
      return;
    }
    setParentBusy(true);
    try {
      const credentials = {
        email: parentEmail.trim(),
        password: parentPassword,
      };
      try {
        const login = await authApi.login(
          credentials.email,
          credentials.password,
        );
        if ((login.data as { role?: string }).role !== "parent") {
          throw new ApiError(
            403,
            "WRONG_PARENT_ACCOUNT",
            "هذه البيانات لا تخص حساب ولي أمر.",
          );
        }
        tokenStore.set(login.token, login.refreshToken);
        setParentCreds(credentials);
        setStep(1);
        return;
      } catch (value) {
        const loginError = value as ApiError;
        // فشل بيانات الدخول قد يعني أن ولي الأمر جديد، لذا نحاول إنشاءه.
        // أخطاء الشبكة والخادم ونوع الحساب لا يصح تحويلها إلى محاولة تسجيل.
        if (loginError.code !== "INCORRECT_LOGIN_DATA") throw value;
      }

      const response = await authApi.registerParent({
        fullName: parentFullName.trim(),
        email: credentials.email,
        phone: registrationPhone,
        whatsappNumber: registrationPhone,
        password: credentials.password,
      });
      trackEvent("sign_up", { method: "parent" });
      if (response.token)
        tokenStore.set(response.token, response.refreshToken || "");
      setParentCreds(credentials);
      setVerification({
        email: response.data.email || credentials.email,
        kind: "parent",
      });
    } catch (value) {
      setError(friendlyError(value));
    } finally {
      setParentBusy(false);
    }
  };

  const next = async () => {
    if (!validStep) {
      setError(
          !courseOnly && step === 0 && parentEmail.trim() && !isValidEmail(parentEmail)
          ? "أدخل بريد ولي الأمر بصيغة صحيحة مثل name@example.com."
          : !courseOnly && step === 1 && studentEmail.trim() && !isValidEmail(studentEmail)
            ? "أدخل بريد الطالب بصيغة صحيحة مثل name@example.com."
            : !courseOnly && step === 0 &&
          parentPhone.trim() &&
          !normalizeRegistrationPhone(parentPhone, parentPhoneCountry)
              ? `أدخل رقم موبايل صحيحًا من ${selectedPhoneCountry?.label || "الدولة المختارة"}، مثل ${selectedPhoneCountry?.example || ""}.`
              : "أكمل الحقول المطلوبة قبل المتابعة.",
      );
      return;
    }
    setError("");
    if (step === 0 && !courseOnly) {
      if (parentCreds) setStep(1);
      else await submitParentStep();
      return;
    }
    if (courseOnly && courseStudentType === "course_general") {
      await submit();
      return;
    }
    if (step === steps.length - 1) {
      await submit();
      return;
    }
    setStep((current) => current + 1);
  };

  const buildStudentPayload = () => ({
    fullName: studentFullName.trim(),
    email: studentEmail.trim(),
    password: studentPassword,
    grade: gradeId,
    subjects:
      mode !== "gulf" && isAllSubjectsPackage
        ? subjects.map((subject) => subject.id)
        : subjectIds,
    ...(Object.keys(subjectNotes).length ? { subjectNotes } : {}),
  });
  const gulfPurchaseItems = () =>
    selectedAccessScope === "single_subject"
      ? { items: subjectIds.map((subjectId) => ({ subjectId, packageId })) }
      : {};

  // Amount before the gateway: the server preview is authoritative (it applies
  // the discount code exactly as checkout will); the package price is the
  // fallback while it loads or when it cannot be previewed.
  const [appliedDiscountCode, setAppliedDiscountCode] = useState(
    () => (savedDraft.discountCode ?? "").trim(),
  );
  const [pricePreview, setPricePreview] = useState<{
    status: "idle" | "loading" | "ready" | "error";
    data?: RegistrationPricePreview;
    message?: string;
  }>({ status: "idle" });
  const estimatedAmount = selectedPackage
    ? selectedPackage.price * (mode === "gulf" && selectedAccessScope === "single_subject" ? Math.max(subjectIds.length, 1) : 1)
    : null;
  const pricePreviewKey = JSON.stringify([step, mode, packageId, subjectIds, gradeId, appliedDiscountCode, parentCreds?.email]);
  useEffect(() => {
    if (step !== 3 || courseOnly || mode !== "gulf" || !parentCreds || !packageId) {
      setPricePreview({ status: "idle" });
      return;
    }
    let cancelled = false;
    setPricePreview({ status: "loading" });
    paymentApi
      .previewRegistrationPrice({
        parent: parentCreds,
        student: buildStudentPayload(),
        curriculum: curriculumId,
        packageId,
        ...gulfPurchaseItems(),
        discountCode: appliedDiscountCode || undefined,
      })
      .then((response) => {
        if (!cancelled) setPricePreview({ status: "ready", data: response.data });
      })
      .catch((value) => {
        if (!cancelled) setPricePreview({ status: "error", message: friendlyError(value) });
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed on the purchase inputs
  }, [pricePreviewKey]);

  const submit = async () => {
    if (!courseOnly && (!parentCreds || !mode)) return;
    setSubmitting(true);
    setError("");
    try {
      if (courseOnly) {
        const response = await authApi.registerCourseStudent({
          student: {
            fullName: studentFullName.trim(),
            email: studentEmail.trim(),
            password: studentPassword,
            ...(courseStudentType === "course_academic" ? { grade: gradeId } : { grade: "" }),
          },
          ...(courseStudentType === "course_academic" ? { curriculum: curriculumId } : {}),
          studentType: courseStudentType,
        });
        trackEvent("sign_up", { method: "course_student" });
        courseRegistrationIntentStore.bindStudent(response.data.student.userId);
        setVerification({ email: studentEmail.trim(), kind: "student" });
        return;
      }
      const studentPayload = buildStudentPayload();
      if (mode === "egyptian") {
        await authApi.registerStudent({
          parent: parentCreds,
          student: studentPayload,
          curriculum: curriculumId,
          packageId,
          discountCode: discountCode.trim() || undefined,
        });
        trackEvent("sign_up", { method: "student" });
        const pendingStudentEmail = studentEmail.trim();
        sessionStorage.removeItem(sessionDraftKey);
        clearStudentSignupDrafts();
        window.location.href = `/portal/login?email=${encodeURIComponent(pendingStudentEmail)}&pending=1`;
      } else {
        const { data } = await paymentApi.checkout(
          {
            provider: paymentProvider,
            parent: parentCreds,
            student: studentPayload,
            curriculum: curriculumId,
            packageId,
            ...gulfPurchaseItems(),
            discountCode: discountCode.trim() || undefined,
            ...(paymentProvider === "tamara"
              ? {
                  paymentAddress: {
                    city: city.trim(),
                    region: region.trim(),
                    line1: line1.trim(),
                  },
                }
              : {}),
            locale: "ar_SA",
            isMobile: false,
          },
          idempotencyKey,
        );
        gulfPaymentDraftStore.save({
          paymentId: data.paymentId,
          provider: paymentProvider,
          checkoutUrl: data.checkoutUrl,
          purpose: "registration",
          idempotencyKey,
          studentEmail: studentEmail.trim(),
          createdAt: new Date().toISOString(),
        });
        if (paymentProvider === "tamara")
          localStorage.setItem("tamaraPaymentId", data.paymentId);
        window.location.href = data.checkoutUrl;
      }
    } catch (value) {
      setError(friendlyError(value));
    } finally {
      setSubmitting(false);
    }
  };

  if (verification)
    return (
      <AccountVerification
        email={verification.email}
        onVerified={async () => {
          if (verification.kind === "parent") {
            if (!parentCreds)
              throw new Error("تعذر استعادة بيانات دخول ولي الأمر.");
            const login = await authApi.login(
              parentCreds.email,
              parentCreds.password,
            );
            tokenStore.set(login.token, login.refreshToken);
            setVerification(null);
            setStep(1);
          } else {
            const verifiedStudentEmail =
              verification.email || studentEmail.trim();
            const intent = courseOnly
              ? courseRegistrationIntentStore.read()
              : null;
            if (
              courseOnly
              && intent?.expectedStudentUserId
              && studentPassword
            ) {
              const account = await loginToPortal(
                verifiedStudentEmail,
                studentPassword,
                true,
              );
              if (
                account.role !== "student"
                || account.id !== intent.expectedStudentUserId
              ) {
                courseRegistrationIntentStore.clear();
                throw new Error("تعذر استكمال التسجيل بالحساب الحالي.");
              }
              sessionStorage.removeItem(sessionDraftKey);
              clearStudentSignupDrafts();
              navigate(intent.returnTo, { replace: true });
              return;
            }
            if (!courseOnly && studentPassword) {
              await loginToPortal(verifiedStudentEmail, studentPassword, true);
              sessionStorage.removeItem(sessionDraftKey);
              clearStudentSignupDrafts();
              navigate("/portal/student", { replace: true });
              return;
            }
            sessionStorage.removeItem(sessionDraftKey);
            clearStudentSignupDrafts();
            const loginParams = new URLSearchParams({
              email: verifiedStudentEmail,
              verified: "1",
            });
            if (courseOnly) loginParams.set("returnTo", intent?.returnTo || returnTo);
            window.location.href = `/portal/login?${loginParams.toString()}`;
          }
        }}
      />
    );

  return (
    <main
      className="relative flex min-h-screen items-center justify-center overflow-x-hidden bg-hero-gradient px-3 py-6 sm:px-4 sm:py-16"
      dir={isArabic ? "rtl" : "ltr"}
    >
      <Card className="max-w-3xl w-full mx-auto min-h-[640px] flex flex-col">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Link to="/" aria-label="العودة إلى الصفحة الرئيسية">
              <img src={logo} alt="أكاديمية بنان" className="h-10 w-auto" />
            </Link>
            <div className="flex items-center gap-1 sm:gap-2">
              <LanguageToggle className="h-9 border bg-muted/50 px-2.5 text-foreground hover:bg-muted" />
              <Link
                to="/"
                className="flex items-center gap-1 whitespace-nowrap text-sm text-muted-foreground hover:text-primary"
              >
                <Home className="w-4 h-4" />
                {pick("الرئيسية", "Home")}
              </Link>
            </div>
          </div>
          <CardTitle className="font-cairo mt-4">
            {courseOnly ? "إنشاء حساب طالب للدورات" : "إنشاء حساب طالب"}
          </CardTitle>
          <div
            className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-muted/60 p-1.5"
            aria-label="نوع تسجيل الطالب"
          >
            <Link
              to="/register/student"
              aria-current={!courseOnly ? "page" : undefined}
              className={cn(
                "flex min-h-12 items-center justify-center gap-2 rounded-lg px-3 text-center text-sm font-semibold transition-colors",
                !courseOnly
                  ? "bg-card text-primary shadow-sm ring-1 ring-border"
                  : "text-muted-foreground hover:bg-card/70 hover:text-foreground",
              )}
            >
              <GraduationCap className="h-4 w-4 shrink-0" />
              طالب أكاديمية بنان
            </Link>
            <Link
              to={courseOnlyPath}
              aria-current={courseOnly ? "page" : undefined}
              className={cn(
                "flex min-h-12 items-center justify-center gap-2 rounded-lg px-3 text-center text-sm font-semibold transition-colors",
                courseOnly
                  ? "bg-card text-primary shadow-sm ring-1 ring-border"
                  : "text-muted-foreground hover:bg-card/70 hover:text-foreground",
              )}
            >
              <BookOpen className="h-4 w-4 shrink-0" />
              طالب الدورات المستقلة
            </Link>
          </div>
          <p className="mt-2 text-center text-xs text-muted-foreground">
            {courseOnly
              ? "لن تختار باقة ولن تدفع أثناء إنشاء الحساب."
              : "هذا المسار مخصص للاشتراك في النظام الأكاديمي والباقات."}
          </p>
          {courseOnly && requestedReturnTo && (
            <p className="mt-3 text-center text-sm text-muted-foreground">
              لديك حساب بالفعل؟{" "}
              <Link
                to={courseLoginPath}
                className="font-semibold text-secondary hover:underline"
              >
                سجّل الدخول وأكمل التسجيل
              </Link>
            </p>
          )}
          <div
            className={cn(
              "grid gap-2 pt-4",
              effectiveSteps.length === 1
                ? "grid-cols-1"
                : courseOnly
                  ? "grid-cols-2"
                  : "grid-cols-4",
            )}
          >
            {effectiveSteps.map((title, index) => (
              <div key={title} className="text-center">
                <div
                  className={`h-2 rounded-full ${index <= step ? "bg-secondary" : "bg-muted"}`}
                />
                <span
                  className={`hidden sm:block text-xs mt-2 font-tajawal ${index === step ? "font-bold" : "text-muted-foreground"}`}
                >
                  {title}
                </span>
              </div>
            ))}
          </div>
        </CardHeader>
        <CardContent className="flex-1 flex flex-col">
          <div className="flex-1 flex flex-col justify-center space-y-5">
            {error && (
              <div
                role="alert"
                className="rounded-xl bg-destructive/10 text-destructive p-3 text-sm font-tajawal"
              >
                {error}
              </div>
            )}

            {step === 0 && !courseOnly && (
              <div className="grid sm:grid-cols-2 gap-4">
                <LabeledInput
                  label="اسم ولي الأمر الكامل *"
                  value={parentFullName}
                  onChange={setParentFullName}
                />
                <LabeledInput
                  label="البريد الإلكتروني *"
                  type="email"
                  dir="ltr"
                  value={parentEmail}
                  onChange={(value) => {
                    setParentEmail(value);
                    setParentCreds(null);
                  }}
                />
                <div className="text-sm font-tajawal space-y-1.5">
                  <label htmlFor="parent-phone">رقم الهاتف / واتساب *</label>
                  <div className="flex gap-2" dir="ltr">
                    <select
                      aria-label="دولة رقم الهاتف"
                      className="h-10 shrink-0 rounded-md border border-input bg-background px-2 text-sm"
                      value={parentPhoneCountry}
                      onChange={(event) => setParentPhoneCountry(event.target.value as RegistrationPhoneCountry)}
                    >
                      {REGISTRATION_PHONE_COUNTRIES.map((item) => (
                        <option key={item.code} value={item.code}>
                          {item.label} +{item.dialCode}
                        </option>
                      ))}
                    </select>
                    <Input
                      id="parent-phone"
                      type="tel"
                      inputMode="tel"
                      dir="ltr"
                      placeholder={selectedPhoneCountry?.example}
                      value={parentPhone}
                      onChange={(event) => setParentPhone(event.target.value)}
                    />
                  </div>
                </div>
                <LabeledInput
                  label="كلمة المرور *"
                  type="password"
                  dir="ltr"
                  value={parentPassword}
                  onChange={(value) => {
                    setParentPassword(value);
                    setParentCreds(null);
                  }}
                />
              </div>
            )}

            {step === 0 && courseOnly && (
              <div className="space-y-5">
                <div>
                  <h3 className="mb-3 font-cairo font-bold">نوع طالب الدورات *</h3>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <button type="button" onClick={() => setCourseStudentType("course_academic")} className={cn("rounded-xl border p-4 text-right transition-colors", courseStudentType === "course_academic" ? "border-secondary bg-secondary/10" : "hover:border-secondary/50")}>
                      <span className="block font-cairo font-semibold">طالب دورات (أكاديمي)</span>
                      <span className="mt-1 block text-sm text-muted-foreground">يدخل المنهج والصف للتسجيل في الدورات المناسبة.</span>
                    </button>
                    <button type="button" onClick={() => { setCourseStudentType("course_general"); setCurriculumId(""); setGradeId(""); }} className={cn("rounded-xl border p-4 text-right transition-colors", courseStudentType === "course_general" ? "border-secondary bg-secondary/10" : "hover:border-secondary/50")}>
                      <span className="block font-cairo font-semibold">طالب دورات (عام)</span>
                      <span className="mt-1 block text-sm text-muted-foreground">لا يحتاج إلى إدخال منهج أو صف.</span>
                    </button>
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <LabeledInput label="اسم الطالب الكامل *" value={studentFullName} onChange={setStudentFullName} />
                  <LabeledInput label="البريد الإلكتروني للطالب *" type="email" dir="ltr" value={studentEmail} onChange={setStudentEmail} />
                  <LabeledInput label="كلمة مرور الطالب *" type="password" dir="ltr" value={studentPassword} onChange={setStudentPassword} />
                </div>
              </div>
            )}

            {step === 1 && !courseOnly && (
              <div className="grid sm:grid-cols-2 gap-4">
                <LabeledInput
                  label="اسم الطالب الكامل *"
                  value={studentFullName}
                  onChange={setStudentFullName}
                />
                <LabeledInput
                  label="البريد الإلكتروني للطالب *"
                  type="email"
                  dir="ltr"
                  value={studentEmail}
                  onChange={setStudentEmail}
                />
                <LabeledInput
                  label="كلمة مرور الطالب *"
                  type="password"
                  dir="ltr"
                  value={studentPassword}
                  onChange={setStudentPassword}
                />
              </div>
            )}

            {((step === 2 && !courseOnly) || (step === 1 && courseOnly)) && (
              <div className="space-y-5">
                {courseOnly && courseStudentType === "course_general" ? (
                  <div className="rounded-xl border bg-muted/30 p-5 text-center text-sm text-muted-foreground">هذا النوع لا يحتاج إلى اختيار منهج أو صف. يمكنك إنشاء الحساب مباشرة.</div>
                ) : <>
                <div>
                  <h3 className="font-cairo font-bold mb-3">
                    اختر المنهج الدراسي *
                  </h3>
                  {curriculumsLoading ? (
                    <LoaderRow />
                  ) : (
                    <div className="grid sm:grid-cols-2 gap-3">
                      {curriculums.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setCurriculumId(c.id)}
                          className={`text-right rounded-xl border p-4 transition-colors ${
                            curriculumId === c.id
                              ? "border-secondary bg-secondary/10"
                              : "hover:border-secondary/50"
                          }`}
                        >
                          <span className="font-cairo font-semibold">
                            {c.name}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {curriculumId && (
                  <div>
                    <h3 className="font-cairo font-bold mb-3">اختر الصف *</h3>
                    {gradesLoading ? (
                      <LoaderRow />
                    ) : grades.length === 0 ? (
                      <p className="text-muted-foreground font-tajawal text-sm">
                        لا توجد صفوف نشطة لهذا المنهج.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {splitGradesByStage(grades).map((stage) => {
                          const isStageOpen = Boolean(
                            openGradeStages[stage.key],
                          );
                          const selectedInStage = stage.grades.some(
                            (grade) => grade.id === gradeId,
                          );
                          return (
                            <Collapsible
                              key={stage.key}
                              open={isStageOpen}
                              onOpenChange={(open) =>
                                setOpenGradeStages((current) => ({
                                  ...current,
                                  [stage.key]: open,
                                }))
                              }
                              className="overflow-hidden rounded-xl border bg-card"
                            >
                              <CollapsibleTrigger asChild>
                                <button
                                  type="button"
                                  className="flex w-full items-center justify-between gap-3 px-4 py-3 text-right transition-colors hover:bg-muted/50"
                                >
                                  <span className="flex items-center gap-2">
                                    <span className="font-cairo font-bold">
                                      {stage.label}
                                    </span>
                                    {selectedInStage && (
                                      <span className="rounded-full bg-secondary/15 px-2 py-0.5 text-[10px] text-secondary">
                                        تم الاختيار
                                      </span>
                                    )}
                                  </span>
                                  <ChevronDown
                                    className={cn(
                                      "h-5 w-5 shrink-0 transition-transform",
                                      isStageOpen && "rotate-180",
                                    )}
                                  />
                                </button>
                              </CollapsibleTrigger>
                              <CollapsibleContent>
                                <div className="space-y-3 border-t bg-muted/10 p-3">
                                  {splitGradesByTrack(stage.grades).map(
                                    (group) => {
                                      const groupId = `${stage.key}-${group.key}`;
                                      const isGroupOpen = Boolean(
                                        openGradeGroups[groupId],
                                      );
                                      const selectedInGroup = group.grades.some(
                                        (grade) => grade.id === gradeId,
                                      );
                                      if (group.key === "other") {
                                        return (
                                          <div
                                            key={groupId}
                                            className="grid grid-cols-2 gap-2 rounded-lg border bg-card p-3 sm:grid-cols-3"
                                          >
                                            {group.grades.map((grade) => {
                                              const selected =
                                                grade.id === gradeId;
                                              return (
                                                <button
                                                  key={grade.id}
                                                  type="button"
                                                  aria-pressed={selected}
                                                  onClick={() =>
                                                    setGradeId(grade.id)
                                                  }
                                                  className={cn(
                                                    "relative flex min-h-20 items-center justify-center rounded-xl border-2 px-3 py-3 text-center text-sm font-semibold transition-colors",
                                                    selected
                                                      ? "border-secondary bg-secondary/10 text-secondary-foreground"
                                                      : "border-border bg-card hover:border-secondary/40 hover:bg-muted/40",
                                                  )}
                                                >
                                                  {selected && (
                                                    <span className="absolute left-2 top-2 grid h-5 w-5 place-items-center rounded-full bg-secondary text-secondary-foreground">
                                                      <Check className="h-3.5 w-3.5" />
                                                    </span>
                                                  )}
                                                  {grade.name}
                                                </button>
                                              );
                                            })}
                                          </div>
                                        );
                                      }
                                      return (
                                        <Collapsible
                                          key={groupId}
                                          open={isGroupOpen}
                                          onOpenChange={(open) =>
                                            setOpenGradeGroups((current) => ({
                                              ...current,
                                              [groupId]: open,
                                            }))
                                          }
                                          className="overflow-hidden rounded-lg border bg-card"
                                        >
                                          <CollapsibleTrigger asChild>
                                            <button
                                              type="button"
                                              className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-right transition-colors hover:bg-muted/50"
                                            >
                                              <span className="flex items-center gap-2">
                                                <span className="text-sm font-cairo font-bold">
                                                  {group.label}
                                                </span>
                                                {selectedInGroup && (
                                                  <span className="rounded-full bg-secondary/15 px-2 py-0.5 text-[10px] text-secondary">
                                                    تم الاختيار
                                                  </span>
                                                )}
                                              </span>
                                              <ChevronDown
                                                className={cn(
                                                  "h-4 w-4 shrink-0 transition-transform",
                                                  isGroupOpen && "rotate-180",
                                                )}
                                              />
                                            </button>
                                          </CollapsibleTrigger>
                                          <CollapsibleContent>
                                            <div className="grid grid-cols-2 gap-2 border-t bg-muted/10 p-3 sm:grid-cols-3">
                                              {group.grades.map((grade) => {
                                                const selected =
                                                  grade.id === gradeId;
                                                return (
                                                  <button
                                                    key={grade.id}
                                                    type="button"
                                                    aria-pressed={selected}
                                                    onClick={() =>
                                                      setGradeId(grade.id)
                                                    }
                                                    className={cn(
                                                      "relative flex min-h-20 items-center justify-center rounded-xl border-2 px-3 py-3 text-center text-sm font-semibold transition-colors",
                                                      selected
                                                        ? "border-secondary bg-secondary/10 text-secondary-foreground"
                                                        : "border-border bg-card hover:border-secondary/40 hover:bg-muted/40",
                                                    )}
                                                  >
                                                    {selected && (
                                                      <span className="absolute left-2 top-2 grid h-5 w-5 place-items-center rounded-full bg-secondary text-secondary-foreground">
                                                        <Check className="h-3.5 w-3.5" />
                                                      </span>
                                                    )}
                                                    {grade.name}
                                                  </button>
                                                );
                                              })}
                                            </div>
                                          </CollapsibleContent>
                                        </Collapsible>
                                      );
                                    },
                                  )}
                                </div>
                              </CollapsibleContent>
                            </Collapsible>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {gradeId && !courseOnly && (
                  <div>
                    <h3 className="font-cairo font-bold mb-3">
                      اختر الباقة أولًا *
                    </h3>
                    {packagesLoading ? (
                      <LoaderRow />
                    ) : packages.length === 0 ? (
                      <p className="text-muted-foreground font-tajawal text-sm">
                        لا توجد باقات متاحة لهذا المنهج حاليًا.
                      </p>
                    ) : (
                      <div className="grid sm:grid-cols-2 gap-3">
                        {packages.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => setPackageId(p.id)}
                            className={`text-right rounded-xl border p-4 transition-colors ${packageId === p.id ? "border-secondary bg-secondary/10" : "hover:border-secondary/50"}`}
                          >
                            <span className="font-cairo font-semibold block">
                              {p.name}
                            </span>
                            <span className="block text-xs text-muted-foreground mt-1">
                              {mode === "gulf"
                                ? p.accessScope === "shared_subjects"
                                  ? "اختر مادة واحدة أو أكثر"
                                  : "تشمل مادة واحدة من اختيارك"
                                : p.accessScope === "single_subject"
                                  ? "تشمل مادة واحدة من اختيارك"
                                  : p.accessScope === "shared_subjects"
                                    ? "اختر مادتين أو أكثر من مواد الصف"
                                    : "تشمل جميع مواد الصف"}
                            </span>
                            <span className="flex items-baseline gap-2 mt-2">
                              {typeof p.oldPrice === "number" && p.oldPrice > 0 ? (
                                <span className="text-xs line-through text-muted-foreground">
                                  {formatArabicMoney(p.oldPrice, p.currency)}
                                </span>
                              ) : null}
                              <span className="text-lg font-cairo font-bold">
                                {formatArabicMoney(p.price, p.currency)}
                              </span>
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
                </>}

                {gradeId && packageId && !courseOnly && (
                  <div>
                    <h3 className="font-cairo font-bold mb-1">
                      {mode === "gulf"
                        ? isSharedSubjectPackage
                          ? "اختر موادك *"
                          : "اختر مادة واحدة *"
                        : isSingleSubjectPackage
                          ? "اختر مادة واحدة *"
                          : isSharedSubjectPackage
                            ? "اختر المواد المشمولة *"
                            : "المواد المشمولة في الباقة"}
                    </h3>
                    <p className="text-sm text-muted-foreground font-tajawal mb-3">
                      {mode === "gulf"
                        ? isSharedSubjectPackage
                          ? "اختر مادة واحدة أو أكثر؛ ويمكنك تقسيم الباقة على أكثر من مادة."
                          : "حدد المادة التي يرغب الطالب في دراستها."
                        : isSingleSubjectPackage
                          ? "يمكنك اختيار مادة واحدة فقط ضمن هذه الباقة."
                          : isSharedSubjectPackage
                            ? "اختر مادتين أو أكثر؛ سيتم تسجيل الطالب في المواد التي تحددها فقط."
                          : isAllSubjectsPackage
                            ? "هذه جميع مواد الصف التي سيحصل عليها الطالب."
                            : "تعذر تحديد المواد لأن نوع الباقة غير مدعوم."}
                    </p>
                    {subjectsLoading ? (
                      <LoaderRow />
                    ) : subjects.length === 0 ? (
                      <p className="text-muted-foreground font-tajawal text-sm">
                        لا توجد مواد متاحة لهذا الصف.
                      </p>
                    ) : mode === "gulf" ? (
                      <div className="flex flex-wrap gap-3">
                        {subjects.map((s) => {
                          const checked = subjectIds.includes(s.id);
                          return (
                            <label
                              key={s.id}
                              className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm font-tajawal ${checked ? "border-secondary bg-secondary/10" : "bg-muted"}`}
                            >
                              <input
                                type={isSharedSubjectPackage ? "checkbox" : "radio"}
                                name={isSharedSubjectPackage ? undefined : "registration-subject"}
                                checked={checked}
                                onChange={() => isSharedSubjectPackage ? toggleSubject(s.id) : selectSubject(s.id)}
                              />
                              {s.name}
                            </label>
                          );
                        })}
                      </div>
                    ) : isSingleSubjectPackage || isSharedSubjectPackage ? (
                      <div className="flex flex-wrap gap-3">
                        {subjects.map((s) => {
                          const checked = subjectIds.includes(s.id);
                          return (
                            <label
                              key={s.id}
                              className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm font-tajawal ${checked ? "border-secondary bg-secondary/10" : "bg-muted"}`}
                            >
                              <input
                                type={isSharedSubjectPackage ? "checkbox" : "radio"}
                                name={isSharedSubjectPackage ? undefined : "registration-subject"}
                                checked={checked}
                                onChange={() => isSharedSubjectPackage ? toggleSubject(s.id) : selectSubject(s.id)}
                              />
                              {s.name}
                            </label>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-3">
                        {subjects.map((s) => (
                          <span
                            key={s.id}
                            className="rounded-lg border border-secondary/40 bg-secondary/10 px-3 py-2 text-sm font-tajawal"
                          >
                            {s.name}
                          </span>
                        ))}
                      </div>
                    )}
                    {mode === "gulf" && subjectIds.length > 0 && (
                      <div className="mt-5 space-y-3 border-t pt-4">
                        <p className="font-cairo text-sm font-bold">ملاحظات لكل مادة (اختياري)</p>
                        {subjects.filter((subject) => subjectIds.includes(subject.id)).map((subject) => (
                          <label key={`note-${subject.id}`} className="block text-sm font-tajawal">
                            <span className="mb-1 block">{subject.name}</span>
                            <textarea className="min-h-20 w-full rounded-lg border bg-background p-2" maxLength={2000} value={subjectNotes[subject.id] || ""} onChange={(event) => setSubjectNotes((current) => ({ ...current, [subject.id]: event.target.value }))} placeholder="ملاحظات خاصة بهذه المادة" />
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {step === 3 && !courseOnly && (
              <div className="space-y-5">
                <div className="rounded-xl border bg-muted/40 p-4">
                  <h3 className="font-cairo font-bold">ملخص الاشتراك</h3>
                  <p className="font-tajawal mt-2">
                    الباقة:{" "}
                    <span className="font-semibold">
                      {selectedPackage?.name}
                    </span>
                  </p>
                  <p className="text-sm text-muted-foreground font-tajawal mt-2 mb-2">
                    المواد التي سيحصل عليها الطالب:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {subjects
                      .filter((subject) => subjectIds.includes(subject.id))
                      .map((subject) => (
                        <span
                          key={subject.id}
                          className="rounded-full bg-secondary/15 px-3 py-1 text-sm font-tajawal"
                        >
                          <Check className="inline h-3.5 w-3.5 ml-1" />
                          {subject.name}
                        </span>
                      ))}
                  </div>
                  <div className="mt-4 space-y-1.5 border-t pt-3 font-tajawal text-sm" aria-live="polite">
                    {pricePreview.status === "ready" && pricePreview.data ? (
                      <>
                        <div className="flex justify-between">
                          <span>سعر الباقة</span>
                          <span>{formatArabicMoney(pricePreview.data.originalAmount, pricePreview.data.currency)}</span>
                        </div>
                        {pricePreview.data.discountAmount > 0 && (
                          <div className="flex justify-between text-green-700">
                            <span>الخصم{pricePreview.data.discount ? ` (${pricePreview.data.discount.code} - ${pricePreview.data.discount.percentage}%)` : ""}</span>
                            <span>- {formatArabicMoney(pricePreview.data.discountAmount, pricePreview.data.currency)}</span>
                          </div>
                        )}
                        <div className="flex justify-between font-cairo text-base font-bold">
                          <span>المبلغ النهائي</span>
                          <span>{formatArabicMoney(pricePreview.data.finalAmount, pricePreview.data.currency)}</span>
                        </div>
                      </>
                    ) : estimatedAmount !== null && selectedPackage ? (
                      <div className="flex justify-between font-cairo text-base font-bold">
                        <span>{mode === "gulf" ? "المبلغ النهائي" : "سعر الباقة"}</span>
                        <span className="flex items-center gap-2">
                          {pricePreview.status === "loading" && <Loader2 className="h-4 w-4 animate-spin" aria-label="جاري حساب المبلغ" />}
                          {formatArabicMoney(estimatedAmount, selectedPackage.currency)}
                        </span>
                      </div>
                    ) : null}
                    {pricePreview.status === "error" && (
                      <p className="text-destructive">{pricePreview.message}</p>
                    )}
                    {mode !== "gulf" && discountCode.trim() && (
                      <p className="text-muted-foreground">سيُطبَّق كود الخصم على المبلغ عند مراجعة الطلب.</p>
                    )}
                  </div>
                </div>

                {mode === "gulf" ? (
                  <div className="space-y-5">
                    <div>
                      <h3 className="font-cairo font-bold mb-3">
                        طريقة الدفع *
                      </h3>
                      <div className="grid sm:grid-cols-2 gap-3">
                        <PaymentProviderOption
                          provider="paymob"
                          selected={paymentProvider}
                          onSelect={setPaymentProvider}
                        />
                        <PaymentProviderOption
                          provider="tamara"
                          selected={paymentProvider}
                          onSelect={setPaymentProvider}
                        />
                      </div>
                    </div>
                    <div className="flex items-end gap-2">
                      <div className="flex-1">
                        <LabeledInput
                          label="كود الخصم (اختياري)"
                          dir="ltr"
                          value={discountCode}
                          onChange={setDiscountCode}
                        />
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        disabled={pricePreview.status === "loading" || discountCode.trim() === appliedDiscountCode}
                        onClick={() => setAppliedDiscountCode(discountCode.trim())}
                      >
                        تطبيق
                      </Button>
                    </div>
                    {discountCode.trim() !== appliedDiscountCode && (
                      <p className="-mt-3 text-xs text-muted-foreground font-tajawal">اضغط "تطبيق" لرؤية المبلغ بعد الخصم.</p>
                    )}
                    {paymentProvider === "tamara" && (
                      <div>
                        <h3 className="font-cairo font-bold mb-3">
                          عنوان الدفع لـ Tamara *
                        </h3>
                        <div className="grid sm:grid-cols-2 gap-4">
                          <LabeledInput
                            label="المدينة *"
                            value={city}
                            onChange={setCity}
                          />
                          <LabeledInput
                            label="المنطقة *"
                            value={region}
                            onChange={setRegion}
                          />
                          <div className="sm:col-span-2">
                            <LabeledInput
                              label="العنوان التفصيلي *"
                              value={line1}
                              onChange={setLine1}
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <LabeledInput
                    label="كود الخصم (اختياري)"
                    dir="ltr"
                    value={discountCode}
                    onChange={setDiscountCode}
                  />
                )}
              </div>
            )}
          </div>

          <div className="flex justify-between border-t pt-5 mt-6">
            <div>
              {step > 0 ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setError("");
                    setStep((current) => current - 1);
                  }}
                >
                  <ArrowRight className="h-4 w-4 ml-2" />
                  السابق
                </Button>
              ) : (
                <Button type="button" variant="outline" asChild>
                  <Link to="/register">إلغاء</Link>
                </Button>
              )}
            </div>
            <Button onClick={next} disabled={parentBusy || submitting}>
              {parentBusy || submitting ? (
                <Loader2 className="h-4 w-4 ml-2 animate-spin" />
              ) : step === effectiveSteps.length - 1 ? null : (
                <ArrowLeft className="h-4 w-4 mr-2" />
              )}
              {step === effectiveSteps.length - 1
                ? courseOnly
                  ? "إنشاء الحساب"
                  : mode === "gulf"
                    ? "المتابعة للدفع"
                    : "إرسال الطلب"
                : step === 0
                  ? courseOnly ? "التالي" : "التحقق والمتابعة"
                  : "التالي"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}

function LabeledInput({
  label,
  value,
  onChange,
  type = "text",
  dir,
  error,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  dir?: "ltr" | "rtl";
  error?: string;
}) {
  return (
    <label className="text-sm font-tajawal space-y-1.5 block">
      <span>{label}</span>
      <Input
        type={type}
        dir={dir}
        value={value}
        aria-invalid={Boolean(error)}
        className={error ? "border-destructive focus-visible:ring-destructive" : undefined}
        onChange={(e) => onChange(e.target.value)}
      />
      {error && <span className="text-xs text-destructive">{error}</span>}
    </label>
  );
}

function LoaderRow() {
  return (
    <div className="flex items-center gap-2 text-sm text-muted-foreground font-tajawal">
      <Loader2 className="h-4 w-4 animate-spin" />
      جاري التحميل...
    </div>
  );
}

function PaymentProviderOption({
  provider,
  selected,
  onSelect,
}: {
  provider: GulfPaymentProvider;
  selected: GulfPaymentProvider;
  onSelect: (provider: GulfPaymentProvider) => void;
}) {
  const isTamara = provider === "tamara";
  return (
    <button
      type="button"
      onClick={() => onSelect(provider)}
      aria-pressed={selected === provider}
      className={`flex min-h-28 items-center justify-between gap-4 rounded-xl border p-4 text-right transition-colors ${selected === provider ? "border-secondary bg-secondary/10 ring-1 ring-secondary" : "hover:border-secondary/50"}`}
    >
      <span className="font-cairo font-semibold">
        {isTamara ? "قسّط فاتورتك مع تمارا" : "بطاقة بنكية"}
      </span>
      {isTamara ? (
        <img
          src={tamaraImg}
          alt="تمارا"
          className="h-10 w-24 rounded-md object-contain"
        />
      ) : (
        <span className="flex items-center gap-2" dir="ltr">
          <img src={visaImg} alt="Visa" className="h-8 w-12 object-contain" />
          <img
            src={mastercardImg}
            alt="Mastercard"
            className="h-8 w-12 object-contain"
          />
          <img src={madaImg} alt="مدى" className="h-8 w-12 object-contain" />
        </span>
      )}
    </button>
  );
}
