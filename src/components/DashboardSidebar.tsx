import { useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { hasAdminPermission, permissionForAdminLocation } from "@/lib/adminPermissions";
import {
  AlertTriangle,
  Megaphone,
  Award,
  BarChart3,
  Banknote,
  Bell,
  BookOpen,
  BookPlus,
  Calendar,
  ChevronLeft,
  ChevronsUpDown,
  ClipboardList,
  CreditCard,
  FileText,
  GraduationCap,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  MessageSquare,
  Repeat2,
  ContactRound,
  School,
  Settings,
  ShieldCheck,
  Star,
  Trash2,
  Upload,
  UserPlus,
  UserRound,
  Users,
  Video,
  VideoOff,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useIsMobile } from "@/hooks/use-mobile";
import { usePortalAuth } from "@/portal/PortalAuthContext";
import { useNotificationsContext } from "@/contexts/notifications-context";
import { notificationLink } from "@/hooks/useNotifications";
import logo from "@/assets/logo-bnan-no-tagline.webp";
import LanguageToggle from "@/components/LanguageToggle";
import { useLanguage } from "@/i18n/LanguageContext";
import { useTeacherUpcomingSessions } from "@/hooks/useTeacherUpcomingSessions";

interface NavItem {
  label: string;
  labelEn: string;
  icon: LucideIcon;
  path: string;
}

// Exported so role-scoped navigation can be verified without rendering auth state.
// eslint-disable-next-line react-refresh/only-export-components
export const roleNavItems: Record<string, NavItem[]> = {
  admin: [
    {
      label: "الرئيسية",
      labelEn: "Dashboard",
      icon: LayoutDashboard,
      path: "/admin",
    },
    {
      label: "الرسائل",
      labelEn: "Messages",
      icon: MessageSquare,
      path: "/admin/messages",
    },
    {
      label: "مستحقات المعلمين",
      labelEn: "Teacher payroll",
      icon: Banknote,
      path: "/admin/payroll",
    },
    {
      label: "الاشتراكات",
      labelEn: "Subscriptions",
      icon: CreditCard,
      path: "/admin/subscriptions",
    },
    {
      label: "اشتراك يدوي",
      labelEn: "Manual subscription",
      icon: BookPlus,
      path: "/admin/manual-subscriptions",
    },
    {
      label: "طلبات المواد",
      labelEn: "Subject requests",
      icon: ClipboardList,
      path: "/admin/subject-requests",
    },
    {
      label: "الطلاب",
      labelEn: "Students",
      icon: UserRound,
      path: "/admin/students",
    },
    {
      label: "أولياء الأمور",
      labelEn: "Parents",
      icon: Users,
      path: "/admin/parents",
    },
    {
      label: "كل المستخدمين",
      labelEn: "All users",
      icon: Users,
      path: "/admin?tab=all-users",
    },
    {
      label: "المعلمون",
      labelEn: "Teachers",
      icon: GraduationCap,
      path: "/admin/teachers",
    },
    {
      label: "المشرفون",
      labelEn: "Supervisors",
      icon: ShieldCheck,
      path: "/admin?tab=supervisors",
    },
    {
      label: "الأدمن",
      labelEn: "Admins",
      icon: Users,
      path: "/admin?tab=admins",
    },
    {
      label: "طلبات المعلمين",
      labelEn: "Teacher applications",
      icon: GraduationCap,
      path: "/admin?tab=teacher-applications",
    },
    {
      label: "طلبات تغيير المعلم",
      labelEn: "Classroom change requests",
      icon: Repeat2,
      path: "/admin/classroom-change-requests",
    },
    {
      label: "تعيين معلم للفصل",
      labelEn: "Assign teacher to classroom",
      icon: UserPlus,
      path: "/admin/teacher-assignment",
    },
    {
      label: "الفصول",
      labelEn: "Classrooms",
      icon: School,
      path: "/admin/classrooms",
    },
    {
      label: "جدول الحصص",
      labelEn: "Lesson schedule",
      icon: Calendar,
      path: "/admin/schedule",
    },
    {
      label: "الدورات",
      labelEn: "Courses",
      icon: BookOpen,
      path: "/admin/courses",
    },
    {
      label: "إدارة المحتوى الدراسي",
      labelEn: "Catalog",
      icon: BookOpen,
      path: "/admin/catalog/curriculums",
    },
    {
      label: "حسابات زوم",
      labelEn: "Zoom accounts",
      icon: Video,
      path: "/admin?tab=zoom-accounts",
    },
    {
      label: "رفع تسجيل حصة",
      labelEn: "Upload lesson recording",
      icon: Upload,
      path: "/admin/classroom-recordings",
    },
    {
      label: "التسجيلات غير المكتملة",
      labelEn: "Missing recordings",
      icon: VideoOff,
      path: "/admin/missing-recordings",
    },
    {
      label: "إرسال إشعار",
      labelEn: "Send notification",
      icon: Bell,
      path: "/admin/notifications",
    },
    {
      label: "عروض الشريط العلوي",
      labelEn: "Top banner offers",
      icon: Megaphone,
      path: "/admin/announcements",
    },
    {
      label: "سجل الإشعارات",
      labelEn: "Notification history",
      icon: Bell,
      path: "/admin/notifications/history",
    },
    {
      label: "قصص النجاح",
      labelEn: "Success stories",
      icon: Award,
      path: "/admin?tab=success-stories",
    },
    {
      label: "آراء العملاء",
      labelEn: "Customer opinions",
      icon: MessageSquare,
      path: "/admin?tab=testimonial-images",
    },
    {
      label: "التقييمات",
      labelEn: "Ratings",
      icon: Star,
      path: "/admin?tab=testimonial-ratings",
    },
    {
      label: "الصفحات القانونية",
      labelEn: "Legal pages",
      icon: FileText,
      path: "/admin?tab=legal-pages",
    },
    {
      label: "وسائل التواصل",
      labelEn: "Contact settings",
      icon: ContactRound,
      path: "/admin/contact-settings",
    },
    {
      label: "إحصائيات الصفحة الرئيسية",
      labelEn: "Home statistics",
      icon: BarChart3,
      path: "/admin/home-statistics",
    },
    {
      label: "أخطاء التطبيقات",
      labelEn: "Client errors",
      icon: AlertTriangle,
      path: "/admin/client-errors",
    },
    {
      label: "إعدادات الحساب",
      labelEn: "Account settings",
      icon: Settings,
      path: "/admin/settings",
    },
  ],
  teacher: [
    {
      label: "الرئيسية",
      labelEn: "Dashboard",
      icon: LayoutDashboard,
      path: "/portal/teacher",
    },
    {
      label: "بيانات تدريسي",
      labelEn: "Teaching profile",
      icon: BookOpen,
      path: "/portal/teacher/teaching-profile",
    },
    {
      label: "الفصول",
      labelEn: "Classrooms",
      icon: School,
      path: "/portal/teacher/classrooms",
    },
    {
      label: "دوراتي",
      labelEn: "My courses",
      icon: BookOpen,
      path: "/portal/teacher/courses",
    },
    {
      label: "الدورات المسجل بها",
      labelEn: "Enrolled courses",
      icon: BookOpen,
      path: "/portal/teacher/enrolled-courses",
    },
    {
      label: "شهاداتي",
      labelEn: "My certificates",
      icon: Award,
      path: "/portal/teacher/certificates",
    },
    {
      label: "جدول الحصص",
      labelEn: "Lesson schedule",
      icon: Calendar,
      path: "/portal/teacher/schedule",
    },
    {
      label: "طلباتي",
      labelEn: "My requests",
      icon: ClipboardList,
      path: "/portal/teacher/requests",
    },
    {
      label: "الرسائل",
      labelEn: "Messages",
      icon: MessageSquare,
      path: "/portal/teacher/messages",
    },
    {
      label: "الإشعارات",
      labelEn: "Notifications",
      icon: Bell,
      path: "/portal/teacher/notifications",
    },
    {
      label: "المستحقات",
      labelEn: "Earnings",
      icon: Banknote,
      path: "/portal/teacher/payroll",
    },
    {
      label: "إعدادات الحساب",
      labelEn: "Account settings",
      icon: Settings,
      path: "/portal/teacher/settings",
    },
  ],
  student: [
    {
      label: "الرئيسية",
      labelEn: "Dashboard",
      icon: LayoutDashboard,
      path: "/portal/student",
    },
    {
      label: "دوراتي",
      labelEn: "My courses",
      icon: BookOpen,
      path: "/portal/student/courses",
    },
    {
      label: "الفصول",
      labelEn: "Classrooms",
      icon: School,
      path: "/portal/student/classrooms",
    },
    {
      label: "المواد",
      labelEn: "Subjects",
      icon: BookOpen,
      path: "/portal/student/subjects",
    },
    {
      label: "الجدول الدراسي",
      labelEn: "Study schedule",
      icon: Calendar,
      path: "/portal/student/schedule",
    },
    {
      label: "الواجبات",
      labelEn: "Assignments",
      icon: ClipboardList,
      path: "/portal/student/assignments",
    },
    {
      label: "التقييمات",
      labelEn: "Evaluations",
      icon: BarChart3,
      path: "/portal/student/evaluations",
    },
    {
      label: "الاشتراكات",
      labelEn: "Subscriptions",
      icon: CreditCard,
      path: "/portal/student/subscriptions",
    },
    {
      label: "طلبات المواد",
      labelEn: "Subject requests",
      icon: BookPlus,
      path: "/portal/student/subject-requests",
    },
    {
      label: "طلبات تغيير المعلم",
      labelEn: "Teacher change requests",
      icon: Repeat2,
      path: "/portal/student/change-requests",
    },
    {
      label: "الرسائل",
      labelEn: "Messages",
      icon: MessageSquare,
      path: "/portal/student/messages",
    },
    {
      label: "الإشعارات",
      labelEn: "Notifications",
      icon: Bell,
      path: "/portal/student/notifications",
    },
    {
      label: "إعدادات الإشعارات",
      labelEn: "Notification settings",
      icon: Settings,
      path: "/portal/student/settings/notifications",
    },
    {
      label: "إعدادات الحساب",
      labelEn: "Account settings",
      icon: Settings,
      path: "/portal/student/settings",
    },
  ],
  parent: [
    {
      label: "الأبناء والاشتراكات",
      labelEn: "Children & subscriptions",
      icon: Users,
      path: "/portal/parent/children",
    },
    {
      label: "جداول الأبناء",
      labelEn: "Children schedules",
      icon: Calendar,
      path: "/portal/parent/schedule",
    },
    {
      label: "الشهادات",
      labelEn: "Certificates",
      icon: Award,
      path: "/portal/parent/certificates",
    },
  ],
  supervisor: [
    {
      label: "الفصول",
      labelEn: "Classrooms",
      icon: School,
      path: "/portal/supervisor/classrooms",
    },
    {
      label: "الجدول",
      labelEn: "Schedule",
      icon: Calendar,
      path: "/portal/supervisor/schedule",
    },
    {
      label: "التقييمات",
      labelEn: "Evaluations",
      icon: BarChart3,
      path: "/portal/supervisor/evaluations",
    },
    {
      label: "الرسائل",
      labelEn: "Messages",
      icon: MessageSquare,
      path: "/portal/supervisor/messages",
    },
    {
      label: "إعدادات الحساب",
      labelEn: "Account settings",
      icon: Settings,
      path: "/portal/supervisor/settings",
    },
  ],
};

const adminNavOrder = [
  "/admin",
  "/admin/messages",
  "/admin?tab=teacher-applications",
  "/admin/classroom-change-requests",
  "/admin/teacher-assignment",
  "/admin/subject-requests",
  "/admin/students",
  "/admin/parents",
  "/admin?tab=all-users",
  "/admin/teachers",
  "/admin?tab=supervisors",
  "/admin?tab=admins",
  "/admin/classrooms",
  "/admin/schedule",
  "/admin/courses",
  "/admin/catalog/curriculums",
  "/admin/subscriptions",
  "/admin/payroll",
  "/admin?tab=zoom-accounts",
  "/admin/classroom-recordings",
  "/admin/notifications",
  "/admin/announcements",
  "/admin/notifications/history",
  "/admin?tab=success-stories",
  "/admin?tab=testimonial-images",
  "/admin?tab=testimonial-ratings",
  "/admin?tab=legal-pages",
  "/admin/contact-settings",
  "/admin/home-statistics",
  "/admin/client-errors",
  "/admin/settings",
];

roleNavItems.admin = adminNavOrder
  .map((path) => roleNavItems.admin.find((item) => item.path === path))
  .filter((item): item is NavItem => Boolean(item));

const roleLabels: Record<string, string> = {
  admin: "مدير النظام",
  teacher: "معلم",
  student: "طالب",
  parent: "ولي أمر",
  supervisor: "مشرف",
};

const importantNotificationKeys: Record<string, Set<string>> = {
  admin: new Set([
    "STUDENT_SUBSCRIPTION_ENDING",
    "NEW_MESSAGE", "EGYPTIAN_STUDENT_REGISTRATION_REQUEST", "GULF_NEW_CUSTOMER_REGISTERED",
    "TEACHER_REGISTRATION_REQUEST", "CLASSROOM_CHANGE_REQUESTED", "COURSE_REGISTRATION_REQUESTED",
    "STUDENT_SUBJECT_REQUESTED", "EGYPTIAN_PAYMENT_CONFIRMED", "PAYMENT_SUCCESS",
    "TEACHER_ASSIGNMENT", "SUPERVISOR_CLASSROOM_ASSIGNED", "PLATFORM_IMPORTANT_ANNOUNCEMENT",
  ]),
  teacher: new Set([
    "STUDENT_SUBSCRIPTION_ENDING",
    "NEW_MESSAGE", "ASSIGNMENT_SUBMITTED", "WEEKLY_EVALUATION_TEACHER_REMINDER",
    "TEACHER_ASSIGNMENT", "TEACHER_CLASSROOM_CHANGE_REQUESTED", "TEACHER_PAYROLL_READY",
  ]),
  student: new Set([
    "NEW_MESSAGE", "HOMEWORK_CREATED", "HOMEWORK_GRADED", "CLASS_REMINDER", "CLASS_STARTED",
    "CLASS_CANCELLED", "CLASS_RESCHEDULED", "RECORDING_READY", "EVALUATION_CREATED",
    "PAYMENT_SUCCESS", "SUBSCRIPTION_STARTED", "SUBSCRIPTION_EXPIRES_SOON",
    "SUBSCRIPTION_HOURS_LOW", "STUDENT_ABSENT", "STUDENT_LATE", "STUDENT_ATTENDANCE_UPDATED",
    "CLASSROOM_CHANGE_REQUEST_DECIDED", "STUDENT_ACCEPTED_IN_CLASSROOM", "PLATFORM_IMPORTANT_ANNOUNCEMENT",
  ]),
  parent: new Set([]),
  supervisor: new Set([
    "STUDENT_SUBSCRIPTION_ENDING",
    "NEW_MESSAGE", "WEEKLY_EVALUATION_SUPERVISOR_REMINDER", "SUPERVISOR_CLASSROOM_ASSIGNED",
    "SUPERVISOR_CLASSROOM_UNASSIGNED", "CLASSROOM_SCHEDULE_CREATED", "CLASSROOM_SCHEDULE_CHANGED",
    "CLASSROOM_SCHEDULE_CANCELLED", "PLATFORM_IMPORTANT_ANNOUNCEMENT",
  ]),
};

// Exported so nested Admin route highlighting can be verified independently.
// eslint-disable-next-line react-refresh/only-export-components
export const isItemActive = (itemPath: string, pathname: string, search: string) => {
  if (itemPath.includes("?")) return itemPath === `${pathname}${search}`;
  const nestedParentPaths = [
    "/admin/classrooms",
    "/admin/payroll",
    "/admin/subscriptions",
    "/admin/payments",
    "/admin/certificates",
    "/portal/teacher/classrooms",
    "/portal/teacher/courses",
    "/portal/teacher/payroll",
    "/portal/student/courses",
    "/portal/student/subscriptions",
    "/portal/supervisor/classrooms",
  ];
  if (nestedParentPaths.includes(itemPath)) {
    return pathname === itemPath || pathname.startsWith(`${itemPath}/`);
  }
  return itemPath === pathname && (!search || pathname !== "/admin");
};

const adminNavGroup = (path: string) => {
  if (path === "/admin") return { ar: "نظرة عامة", en: "Overview" };
  if (["/admin/messages", "/admin/classroom-change-requests", "/admin/teacher-assignment", "/admin/subject-requests"].includes(path) || path.includes("teacher-applications"))
    return { ar: "الرسائل والطلبات", en: "Messages & requests" };
  if (["all-users", "/admin/teachers", "/admin/students", "/admin/parents", "supervisors", "admins", "teacher-applications"].some((part) => path.includes(part)))
    return { ar: "المستخدمون", en: "Users" };
  if (["/admin/classrooms", "/admin/schedule", "/admin/courses", "/admin/catalog", "/admin/certificates", "/admin/classroom-change-requests", "/admin/teacher-assignment"].some((part) => path.startsWith(part)))
    return { ar: "التعليم", en: "Learning" };
  if (["/admin/subscriptions", "/admin/payments", "/admin/payroll", "/admin/subject-requests", "/admin/gulf-subject-requests"].some((part) => path.startsWith(part)))
    return { ar: "المالية", en: "Finance" };
  if (["zoom", "classroom-sessions", "classroom-recordings", "missing-recordings"].some((part) => path.includes(part)))
    return { ar: "الفصول المباشرة", en: "Live classrooms" };
  if (["notifications", "success-stories", "testimonial-images", "testimonial-ratings"].some((part) => path.includes(part)))
    return { ar: "المحتوى والتواصل", en: "Content & communication" };
  return { ar: "النظام", en: "System" };
};

const roleNavGroup = (role: string, path: string) => {
  if (role === "admin") return adminNavGroup(path);

  if (role === "teacher") {
    if (path === "/portal/teacher") return { ar: "الرئيسية", en: "Overview" };
    if (["/portal/teacher/classrooms", "/portal/teacher/courses", "/portal/teacher/schedule"].includes(path)) {
      return { ar: "التدريس", en: "Teaching" };
    }
    if (path === "/portal/teacher/requests") return { ar: "الطلبات", en: "Requests" };
    if (["/portal/teacher/messages", "/portal/teacher/notifications"].includes(path)) return { ar: "التواصل", en: "Communication" };
    if (path === "/portal/teacher/payroll") return { ar: "المستحقات", en: "Earnings" };
    return { ar: "الحساب", en: "Account" };
  }

  if (role === "student") {
    if (path === "/portal/student") return { ar: "الرئيسية", en: "Overview" };
    if ([
      "/portal/student/courses",
      "/portal/student/classrooms",
      "/portal/student/subjects",
      "/portal/student/schedule",
      "/portal/student/sessions",
      "/portal/student/assignments",
      "/portal/student/certificates",
    ].includes(path)) {
      return { ar: "الدراسة", en: "Learning" };
    }
    if ([
      "/portal/student/subscriptions",
      "/portal/student/subjects/add",
      "/portal/student/subject-requests",
      "/portal/student/change-requests",
    ].includes(path)) {
      return { ar: "الاشتراكات والطلبات", en: "Subscriptions & requests" };
    }
    if ([
      "/portal/student/messages",
      "/portal/student/notifications",
      "/portal/student/settings/notifications",
    ].includes(path)) {
      return { ar: "التواصل", en: "Communication" };
    }
    return { ar: "الحساب", en: "Account" };
  }

  if (role === "supervisor") {
    if (path === "/portal/supervisor/schedule") return { ar: "الجدول", en: "Schedule" };
    if (path === "/portal/supervisor/messages") return { ar: "التواصل", en: "Communication" };
    if (path === "/portal/supervisor/settings") return { ar: "الحساب", en: "Account" };
    return { ar: "التعليم", en: "Learning" };
  }

  if (role === "parent") return { ar: "الأبناء", en: "Children" };

  return { ar: "القائمة", en: "Navigation" };
};

const SidebarContent = ({
  onNavigate,
  collapsed = false,
  onToggle,
}: {
  onNavigate?: () => void;
  collapsed?: boolean;
  onToggle?: () => void;
}) => {
  const {
    user,
    rememberedAccounts,
    switchAccount,
    prepareAddAccount,
    forgetRememberedAccount,
    logout,
  } = usePortalAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const role = user?.role || "student";
  // A general-course student does not have academic subjects/subscriptions,
  // but their active CourseEnrollment has a real weekly schedule. Do not hide
  // the unified schedule entry for course-only accounts.
  const studentAcademicOnlyPaths = new Set(["/portal/student/subjects", "/portal/student/assignments", "/portal/student/evaluations", "/portal/student/subscriptions", "/portal/student/subject-requests", "/portal/student/change-requests"]);
  const baseItems = role === "student" && user?.studentType && user.studentType !== "academy"
    ? (roleNavItems[role] || []).filter((item) => !studentAcademicOnlyPaths.has(item.path))
    : roleNavItems[role] || [];
  const items = role === "admin"
    ? baseItems.filter((item) => {
        const [pathname, query = ""] = item.path.split("?");
        return hasAdminPermission(user, permissionForAdminLocation(pathname, query ? `?${query}` : ""));
      })
    : baseItems;
  const { isArabic, pick } = useLanguage();
  const { items: notifications } = useNotificationsContext();
  const scheduleRoles = role === "teacher" || role === "student" || role === "supervisor";
  const scheduleModes = user?.registrationModes || (
    user?.registrationMode ? [user.registrationMode] : undefined
  );
  const { hasLessonsToday } = useTeacherUpcomingSessions(
    scheduleRoles ? scheduleModes : undefined,
    scheduleRoles,
  );
  const navRef = useRef<HTMLElement>(null);
  const scrollStorageKey = `bnan_sidebar_scroll_${role}`;

  useLayoutEffect(() => {
    const savedScrollTop = Number(sessionStorage.getItem(scrollStorageKey));
    if (Number.isFinite(savedScrollTop) && navRef.current) {
      navRef.current.scrollTop = savedScrollTop;
    }
  }, [scrollStorageKey]);
  const homeFor = (accountRole: string) =>
    accountRole === "admin"
      ? "/admin"
      : accountRole === "teacher"
        ? "/portal/teacher"
      : accountRole === "student"
        ? "/portal/student"
        : accountRole === "parent"
          ? "/portal/parent/schedule"
        : accountRole === "supervisor"
          ? "/portal/supervisor/classrooms"
        : `/portal/${accountRole}/schedule`;
  const switchableAccounts = rememberedAccounts.filter(
    (account) => account.user.id !== user?.id,
  );
  const importantSidebarPaths: Record<string, Set<string>> = {
    admin: new Set([
      "/admin/messages", "/admin/payroll", "/admin/subscriptions", "/admin/notifications",
      "/admin/classroom-change-requests", "/admin/subject-requests", "/admin/teacher-assignment",
    ]),
    teacher: new Set([
      "/portal/teacher/requests", "/portal/teacher/payroll", "/portal/teacher/notifications",
      "/portal/teacher/messages",
    ]),
    student: new Set([
      "/portal/student/assignments", "/portal/student/evaluations",
      "/portal/student/subscriptions", "/portal/student/notifications", "/portal/student/messages",
      "/portal/student/subject-requests", "/portal/student/change-requests",
    ]),
    parent: new Set(["/portal/parent/children", "/portal/parent/schedule", "/portal/parent/certificates"]),
    supervisor: new Set([
      "/portal/supervisor/classrooms", "/portal/supervisor/schedule", "/portal/supervisor/messages",
    ]),
  };
  const hasUnreadForItem = (itemPath: string) => {
    const hasTodayClass = (role === "teacher" || role === "student" || role === "supervisor")
      && itemPath === `/portal/${role}/schedule`
      && hasLessonsToday;
    if (hasTodayClass) return true;
    if (!importantSidebarPaths[role]?.has(itemPath)) return false;
    return notifications.some((notification) => {
      if (notification.isRead) return false;
      const target = notification.navigation?.target || notification.navigation?.screen;
      const isNotificationsPage = itemPath === "/admin/notifications" || itemPath.endsWith("/notifications");
      if (isNotificationsPage) return true;
      const isMessageNotification = notification.key === "NEW_MESSAGE"
        || notification.type === "chat_room"
        || target === "chat_room";
      if (itemPath.endsWith("/messages")) return isMessageNotification;
      if (!importantNotificationKeys[role]?.has(notification.key)) return false;
      if (itemPath === "/portal/student/subscriptions" && notification.key !== "SUBSCRIPTION_EXPIRES_SOON") return false;
      const targetPath = notificationLink(notification, role);
      if (!targetPath) return false;
      if (itemPath.includes("?")) return targetPath === itemPath;
      const targetBasePath = targetPath.split("?")[0];
      return targetBasePath === itemPath || targetBasePath.startsWith(`${itemPath}/`);
    });
  };
  const [switchingName, setSwitchingName] = useState("");
  const chooseAccount = (account: (typeof switchableAccounts)[number]) => {
    setSwitchingName(account.user.fullName);
    window.setTimeout(async () => {
      if (await switchAccount(account.user.id)) {
        navigate(homeFor(account.user.role));
        onNavigate?.();
      }
      setSwitchingName("");
    }, 700);
  };

  return (
    <div
      className="h-full min-h-0 bg-sidebar text-sidebar-foreground flex flex-col"
      dir={isArabic ? "rtl" : "ltr"}
    >
      <div
        className={`border-b border-sidebar-border transition-all duration-300 ${collapsed ? "p-2" : "p-4"}`}
      >
        <div className="flex items-center gap-1">
          <Link
            to="/"
            aria-label="العودة إلى الصفحة الرئيسية"
            className={`flex justify-center overflow-hidden transition-[width] duration-300 ${collapsed ? "min-w-0 flex-1" : "w-4/5"}`}
          >
            <img
              src={logo}
              alt="BNAN"
              className={`max-w-full object-contain brightness-0 invert transition-all duration-300 ${collapsed ? "h-9" : "h-16"}`}
            />
          </Link>
          {onToggle && (
            <button
              type="button"
              onClick={onToggle}
              className={`grid h-10 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/5 text-sidebar-foreground transition-all duration-300 hover:bg-white/10 ${collapsed ? "w-9 min-w-9" : "w-1/5 min-w-0"}`}
              aria-label={
                collapsed
                  ? pick("فتح القائمة الجانبية", "Expand sidebar")
                  : pick("طي القائمة الجانبية", "Collapse sidebar")
              }
              title={
                collapsed
                  ? pick("فتح القائمة", "Expand")
                  : pick("طي القائمة", "Collapse")
              }
            >
              <ChevronLeft
                className={`h-4 w-4 shrink-0 transition-transform duration-300 ${collapsed ? "rotate-180" : ""}`}
              />
            </button>
          )}
        </div>
        {!collapsed && (
          <div className="mt-2 flex items-center justify-between gap-2">
            <p className="text-xs text-sidebar-foreground/60">
              {pick(
                roleLabels[role] || role,
                role === "admin"
                  ? "Administrator"
                  : role === "teacher"
                    ? "Teacher"
                    : role === "supervisor"
                      ? "Supervisor"
                      : "Student",
              )}
            </p>
            <div className="flex items-center gap-1.5">
              <LanguageToggle className="bg-white/10 text-sidebar-foreground hover:bg-white/20" />
            </div>
          </div>
        )}
      </div>

      <div
        className={`border-b border-sidebar-border transition-all duration-300 ${collapsed ? "h-0 overflow-hidden border-b-0 p-0 opacity-0" : "p-4 opacity-100"}`}
      >
        {switchableAccounts.length > 0 ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg p-2 text-start transition-colors hover:bg-sidebar-accent/50"
                aria-label={pick("تبديل الحساب", "Switch account")}
                title={pick("تبديل الحساب", "Switch account")}
              >
                <span className="min-w-0 flex-1 truncate font-cairo text-sm font-semibold">
                  {user?.fullName}
                </span>
                <ChevronsUpDown className="h-4 w-4 shrink-0 text-sidebar-foreground/70" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent side="bottom" align="start" className="w-64">
              <DropdownMenuLabel>
                {pick("الحسابات المحفوظة", "Saved accounts")}
              </DropdownMenuLabel>
              {switchableAccounts.map((account) => (
                <DropdownMenuItem
                  key={account.user.id}
                  className="cursor-pointer gap-3 py-2"
                  onClick={() => chooseAccount(account)}
                >
                  <UserRound className="h-4 w-4 shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">
                      {account.user.fullName}
                    </span>
                    <span
                      className="block truncate text-xs text-muted-foreground"
                      dir="ltr"
                    >
                      {account.user.email}
                    </span>
                  </span>
                  <button
                    type="button"
                    onPointerDown={(event) => event.stopPropagation()}
                    onClick={(event) => {
                      event.stopPropagation();
                      forgetRememberedAccount(account.user.id);
                    }}
                    className="grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-md text-red-700 hover:bg-red-50 hover:text-red-800"
                    aria-label={pick(
                      `حذف حساب ${account.user.fullName}`,
                      `Remove ${account.user.fullName}`,
                    )}
                    title={pick("حذف الحساب المحفوظ", "Remove saved account")}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </DropdownMenuItem>
              ))}
              <DropdownMenuItem
                className="cursor-pointer gap-3 border-t py-2"
                onClick={() => {
                  prepareAddAccount();
                  navigate("/portal/login?addAccount=1");
                  onNavigate?.();
                }}
              >
                <UserPlus className="h-4 w-4" />
                {pick("إضافة حساب", "Add account")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          <button
            type="button"
            className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg p-2 text-start transition-colors hover:bg-sidebar-accent/50"
            onClick={() => {
              prepareAddAccount();
              navigate("/portal/login?addAccount=1");
              onNavigate?.();
            }}
            aria-label={pick("إضافة حساب", "Add account")}
            title={pick("إضافة حساب", "Add account")}
          >
            <span className="min-w-0 flex-1 truncate font-cairo text-sm font-semibold">
              {user?.fullName}
            </span>
            <UserPlus className="h-4 w-4 shrink-0 text-sidebar-foreground/70" />
          </button>
        )}
      </div>

      <nav
        ref={navRef}
        dir="ltr"
        onScroll={(event) => {
          sessionStorage.setItem(scrollStorageKey, String(event.currentTarget.scrollTop));
        }}
        className={`sidebar-scrollbar flex-1 space-y-1 overflow-x-hidden overflow-y-auto transition-all duration-300 ${collapsed ? "p-2" : "p-3"}`}
      >
        {items.map((item, index) => {
          const active = isItemActive(
            item.path,
            location.pathname,
            location.search,
          );
          const group = roleNavGroup(role, item.path);
          const previousGroup = index > 0
            ? roleNavGroup(role, items[index - 1].path)
            : null;
          const startsGroup = group && group.en !== previousGroup?.en;
          return (
            <div key={item.path}>
              {startsGroup && (collapsed
                ? <div className="mx-2 my-2 border-t border-sidebar-border" />
                : <p dir={isArabic ? "rtl" : "ltr"} className="mb-1 mt-4 px-3 text-[11px] font-semibold uppercase tracking-wide text-sidebar-foreground/40 first:mt-1">{pick(group.ar, group.en)}</p>)}
              <button
                onClick={() => {
                  sessionStorage.setItem(scrollStorageKey, String(navRef.current?.scrollTop || 0));
                  navigate(item.path);
                  onNavigate?.();
                }}
                title={collapsed ? pick(item.label, item.labelEn) : undefined}
                aria-label={pick(item.label, item.labelEn)}
                dir={isArabic ? "rtl" : "ltr"}
                className={`relative w-full flex items-center rounded-lg text-sm font-cairo transition-all duration-300 ${collapsed ? "justify-center px-2 py-2.5" : "gap-3 px-3 py-2.5"} ${active ? "bg-sidebar-primary text-sidebar-primary-foreground" : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground"}`}
              >
                <item.icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span className={`flex-1 whitespace-nowrap ${isArabic ? "text-right" : "text-left"}`}>{pick(item.label, item.labelEn)}</span>}
                {hasUnreadForItem(item.path) && <span className={`${collapsed ? "absolute end-1 top-1" : "ms-auto"} h-2.5 w-2.5 shrink-0 rounded-full bg-red-500 ring-2 ring-sidebar`} aria-label={pick("إشعار جديد", "New notification")} />}
              </button>
            </div>
          );
        })}
      </nav>

      <div
        className={`border-t border-sidebar-border transition-all duration-300 ${collapsed ? "p-2" : "p-3"}`}
      >
        <Button
          variant="ghost"
          onClick={logout}
          title={collapsed ? pick("تسجيل الخروج", "Log out") : undefined}
          aria-label={pick("تسجيل الخروج", "Log out")}
          className={`w-full text-sidebar-foreground/70 hover:text-destructive hover:bg-sidebar-accent/50 ${collapsed ? "justify-center px-2" : "justify-start gap-3"}`}
        >
          <LogOut className="w-4 h-4" />
          {!collapsed && pick("تسجيل الخروج", "Log out")}
        </Button>
      </div>
      {switchingName && (
        <div
          className="fixed inset-0 z-[100] grid place-items-center bg-white/95 backdrop-blur-sm"
          role="status"
          aria-live="polite"
        >
          <div className="animate-in fade-in zoom-in-95 rounded-2xl border border-primary/15 bg-white px-10 py-9 text-center shadow-2xl duration-300">
            <span className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-primary/10 ring-1 ring-primary/15">
              <Loader2 className="h-10 w-10 animate-spin text-primary" />
            </span>
            <h2 className="mt-5 text-xl font-bold text-primary">
              {pick("جاري تبديل الحساب", "Switching account")}
            </h2>
            <p className="mt-2 text-sm font-medium text-primary/70">
              {switchingName}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

const DashboardSidebar = () => {
  const isMobile = useIsMobile();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(
    () => localStorage.getItem("bnan_sidebar_collapsed") === "1",
  );
  const { logout } = usePortalAuth();
  const { pick } = useLanguage();

  if (!isMobile) {
    return (
      <aside
        className={`relative flex h-full min-h-0 shrink-0 flex-col overflow-hidden border-l border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-300 ease-in-out ${collapsed ? "w-20" : "w-64"}`}
      >
        <SidebarContent
          collapsed={collapsed}
          onToggle={() =>
            setCollapsed((current) => {
              const next = !current;
              localStorage.setItem("bnan_sidebar_collapsed", next ? "1" : "0");
              return next;
            })
          }
        />
      </aside>
    );
  }

  return (
    <>
      <div className="fixed top-0 right-0 left-0 z-40 h-14 bg-sidebar flex items-center justify-between px-3 border-b border-sidebar-border">
        <button
          onClick={() => setOpen(true)}
          className="grid h-10 w-10 place-items-center rounded-lg text-sidebar-foreground hover:bg-sidebar-accent"
          aria-label={pick("فتح القائمة", "Open menu")}
        >
          <Menu className="w-6 h-6" />
        </button>
        <Link to="/" aria-label="العودة إلى الصفحة الرئيسية">
          <img
            src={logo}
            alt="BNAN"
            className="h-9 w-auto object-contain brightness-0 invert"
          />
        </Link>
        <div className="flex items-center gap-1">
          <LanguageToggle className="h-9 bg-white/10 px-2 text-xs text-sidebar-foreground hover:bg-white/20" />
          <Button
            variant="ghost"
            size="sm"
            onClick={logout}
            className="h-10 gap-1.5 px-2 text-sidebar-foreground hover:bg-sidebar-accent hover:text-destructive"
            aria-label={pick("تسجيل الخروج", "Log out")}
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden min-[390px]:inline text-xs">
              {pick("خروج", "Log out")}
            </span>
          </Button>
        </div>
      </div>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="right"
          className="h-dvh w-72 p-0 bg-sidebar border-sidebar-border"
        >
          <SidebarContent onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>
    </>
  );
};

export default DashboardSidebar;
