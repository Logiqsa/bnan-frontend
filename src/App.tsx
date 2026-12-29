import { Suspense } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { CurrencyProvider } from "@/hooks/useCurrency";
import { TimeZoneProvider } from "@/contexts/TimeZoneContext";
import FloatingWhatsApp from "@/components/FloatingWhatsApp";
import ScrollToTopButton from "@/components/ScrollToTopButton";
import Index from "@/pages/Index";
import { PortalAuthProvider } from "@/portal/PortalAuthContext";
import PortalGuard from "@/portal/PortalGuard";
import AdminGuard from "@/admin/AdminGuard";
import { LanguageProvider } from "@/i18n/LanguageContext";
import PageViewTracker from "@/components/PageViewTracker";
import PrivateRouteRobots from "@/components/PrivateRouteRobots";
import SEO from "@/components/SEO";
import ScrollToHash from "@/components/ScrollToHash";
import ManualZoomGuard from "@/admin/zoom/ManualZoomGuard";
import { ContactSettingsProvider } from "@/contexts/ContactSettingsContext";
import { GlobalRuntimeErrorBoundary } from "@/components/GlobalRuntimeErrorBoundary";
import { lazyPage } from "@/lib/lazyPage";

// Everything except the home page loads on demand, so visitors do not download the dashboards.
const AllCurricula = lazyPage(() => import("@/pages/AllCurricula"));
const SaudiCurriculum = lazyPage(() => import("@/pages/SaudiCurriculum"));
const Blog = lazyPage(() => import("@/pages/Blog"));
const BlogPostPage = lazyPage(() => import("@/pages/BlogPost"));
const AccountTypeSelect = lazyPage(() => import("@/pages/AccountTypeSelect"));
const StudentSignup = lazyPage(() => import("@/pages/StudentSignup"));
const PaymentReturnDispatcher = lazyPage(() => import("@/pages/PaymentReturnDispatcher"));
const StudentSubjectRequestReturn = lazyPage(() => import("@/pages/StudentSubjectRequestReturn"));
const StudentSubscriptionRenewalReturn = lazyPage(() => import("@/pages/StudentSubscriptionRenewalReturn"));
const StudentCourseEnrollmentReturn = lazyPage(() => import("@/pages/StudentCourseEnrollmentReturn"));
const ContactPage = lazyPage(() => import("@/pages/ContactPage"));
const Courses = lazyPage(() => import("@/pages/Courses"));
const CourseDetails = lazyPage(() => import("@/pages/CourseDetails"));
const NotFound = lazyPage(() => import("@/pages/NotFound"));
const PortalLogin = lazyPage(() => import("@/portal/PortalLogin"));
const ForgotPassword = lazyPage(() => import("@/portal/ForgotPassword"));
const ParentSchedule = lazyPage(() => import("@/portal/ParentSchedule"));
const ParentChildren = lazyPage(() => import("@/portal/ParentChildren"));
const TeacherSignup = lazyPage(() => import("@/portal/TeacherSignup"));
const TeacherDashboard = lazyPage(() => import("@/portal/TeacherDashboard"));
const TeacherRequests = lazyPage(() => import("@/portal/TeacherRequests"));
const TeacherTeachingProfile = lazyPage(() => import("@/portal/TeacherTeachingProfile"));
const TeacherMessages = lazyPage(() => import("@/portal/TeacherMessages"));
const TeacherPayroll = lazyPage(() => import("@/portal/TeacherPayroll"));
const TeacherPayrollStatementDetail = lazyPage(() => import("@/portal/TeacherPayrollStatementDetail"));
const PortalSchedule = lazyPage(() => import("@/portal/PortalSchedule"));
const StudentClassrooms = lazyPage(() => import("@/portal/StudentClassrooms"));
const StudentClassroomDetails = lazyPage(() => import("@/portal/StudentClassroomDetails"));
const StudentAssignments = lazyPage(() => import("@/portal/StudentAssignments"));
const StudentEvaluationHistory = lazyPage(() => import("@/portal/StudentEvaluationHistory"));
const StudentCertificates = lazyPage(() => import("@/portal/StudentCertificates"));
const StudentDashboard = lazyPage(() => import("@/portal/StudentDashboard"));
const StudentNotifications = lazyPage(() => import("@/portal/StudentNotifications"));
const TeacherNotifications = lazyPage(() => import("@/portal/TeacherNotifications"));
const GlobalNotificationDetails = lazyPage(() => import("@/portal/GlobalNotificationDetails"));
const StudentNotificationPreferences = lazyPage(() => import("@/portal/StudentNotificationPreferences"));
const StudentMessages = lazyPage(() => import("@/portal/StudentMessages"));
const StudentSubscriptions = lazyPage(() => import("@/portal/StudentSubscriptions"));
const StudentSubscriptionRenewal = lazyPage(() => import("@/portal/StudentSubscriptionRenewal"));
const StudentSubjects = lazyPage(() => import("@/portal/StudentSubjects"));
const StudentAddSubject = lazyPage(() => import("@/portal/StudentAddSubject"));
const StudentSubjectRequestHistory = lazyPage(() => import("@/portal/StudentSubjectRequestHistory"));
const StudentClassroomChangeRequests = lazyPage(() => import("@/portal/StudentClassroomChangeRequests"));
const AdminDashboard = lazyPage(() => import("@/admin/AdminDashboard"));
const ClassroomRecordingsAdmin = lazyPage(() => import("@/admin/ClassroomRecordingsAdmin"));
const ClassroomSessionsAdmin = lazyPage(() => import("@/admin/ClassroomSessionsAdmin"));
const LegalPage = lazyPage(() => import("@/pages/LegalPage"));
const ClassroomZoomManagement = lazyPage(() => import("@/admin/zoom/ClassroomZoomManagement"));
const ZoomAccountUsageAdmin = lazyPage(() => import("@/admin/zoom/ZoomAccountUsageAdmin"));
const WeeklyZoomAvailabilityAdmin = lazyPage(() => import("@/admin/zoom/WeeklyZoomAvailabilityAdmin"));
const ClassroomManagement = lazyPage(() => import("@/admin/zoom/ClassroomManagement"));
const ClassroomKindManagement = lazyPage(() => import("@/admin/ClassroomKindManagement"));
const AdminClassroomHub = lazyPage(() => import("@/admin/AdminClassroomHub"));
const AdminTeacherAssignment = lazyPage(() => import("@/admin/AdminTeacherAssignment"));
const AccountSettings = lazyPage(() => import("@/portal/AccountSettings"));
const SupervisorSchedule = lazyPage(() => import("@/portal/SupervisorSchedule"));
const SupervisorClassroomDetails = lazyPage(() => import("@/portal/SupervisorClassroomDetails"));
const GlobalNotificationAdmin = lazyPage(() => import("@/admin/GlobalNotificationAdmin"));
const AdminNotificationHistory = lazyPage(() => import("@/admin/AdminNotificationHistory"));
const ClassroomScheduleManagement = lazyPage(() => import("@/admin/zoom/ClassroomScheduleManagement"));
const CoursesAdmin = lazyPage(() => import("@/admin/CoursesAdmin"));
const CourseEditorAdmin = lazyPage(() => import("@/admin/CourseEditorAdmin"));
const CourseDetailAdmin = lazyPage(() => import("@/admin/CourseDetailAdmin"));
const MyCourses = lazyPage(() => import("@/portal/MyCourses"));
const CourseEnrollmentDetail = lazyPage(() => import("@/portal/CourseEnrollmentDetail"));
const CourseGroupsAdmin = lazyPage(() => import("@/admin/CourseGroupsAdmin"));
const TeachersAdmin = lazyPage(() => import("@/admin/TeachersAdmin"));
const CourseClassroomScheduleAdmin = lazyPage(() => import("@/admin/CourseClassroomScheduleAdmin"));
const TeacherCourses = lazyPage(() => import("@/portal/TeacherCourses"));
const TeacherClassrooms = lazyPage(() => import("@/portal/TeacherClassrooms"));
const TeacherClassroomSessions = lazyPage(() => import("@/portal/TeacherClassroomSessions"));
const TeacherAssignmentDetails = lazyPage(() => import("@/portal/TeacherAssignmentDetails"));
const TeacherSessionDetails = lazyPage(() => import("@/portal/TeacherSessionDetails"));
const ClassroomEvaluations = lazyPage(() => import("@/portal/ClassroomEvaluations"));
const TeacherCourseDetail = lazyPage(() => import("@/portal/TeacherCourseDetail"));
const TeacherCourseRecordings = lazyPage(() => import("@/portal/TeacherCourseRecordings"));
const CourseClassroomSchedule = lazyPage(() => import("@/portal/CourseClassroomSchedule"));
const TeacherCourseGroupDetail = lazyPage(() => import("@/portal/TeacherCourseGroupDetail"));
const ClientErrorsAdmin = lazyPage(() => import("@/admin/ClientErrorsAdmin"));
const ContactSettingsAdmin = lazyPage(() => import("@/admin/ContactSettingsAdmin"));
const HomeStatisticsAdmin = lazyPage(() => import("@/admin/HomeStatisticsAdmin"));
const ClassroomChangeRequestsAdmin = lazyPage(() => import("@/admin/ClassroomChangeRequestsAdmin"));
const AdminMessages = lazyPage(() => import("@/admin/AdminMessages"));
const AdminPayroll = lazyPage(() => import("@/admin/AdminPayroll"));
const AdminTeacherPayrollStatementPage = lazyPage(() => import("@/admin/AdminPayroll").then((m) => ({ default: m.AdminTeacherPayrollStatementPage })));
const AdminPayrollStatementDetailPage = lazyPage(() => import("@/admin/AdminPayrollStatementDetailPage"));
const AdminTeacherAttendance = lazyPage(() => import("@/admin/AdminTeacherAttendance"));
const AdminSubscriptions = lazyPage(() => import("@/admin/AdminSubscriptions"));
const AdminSubscriptionDetail = lazyPage(() => import("@/admin/AdminSubscriptions").then((m) => ({ default: m.AdminSubscriptionDetail })));
const AdminManualSubscriptions = lazyPage(() => import("@/admin/AdminManualSubscriptions"));
const AdminCertificates = lazyPage(() => import("@/admin/AdminCertificates"));
const AdminCertificateDetail = lazyPage(() => import("@/admin/AdminCertificates").then((m) => ({ default: m.AdminCertificateDetail })));
const AdminPayments = lazyPage(() => import("@/admin/AdminPayments"));
const AdminPaymentDetail = lazyPage(() => import("@/admin/AdminPayments").then((m) => ({ default: m.AdminPaymentDetail })));
const AdminGulfSubjectRequestDetail = lazyPage(() => import("@/admin/AdminGulfSubjectRequests").then((m) => ({ default: m.AdminGulfSubjectRequestDetail })));
const AdminSubjectRequestsHub = lazyPage(() => import("@/admin/AdminSubjectRequestsHub"));
const AdminStudents = lazyPage(() => import("@/admin/AdminStudents"));
const AdminStudentDetails = lazyPage(() => import("@/admin/AdminStudentDetails"));
const AdminParents = lazyPage(() => import("@/admin/AdminParents"));
const AdminParentDetails = lazyPage(() => import("@/admin/AdminParentDetails"));
const AdminCatalog = lazyPage(() => import("@/admin/AdminCatalog"));
const AdminGradeEdit = lazyPage(() => import("@/admin/AdminGradeEdit"));
const AdminAssignments = lazyPage(() => import("@/admin/AdminAssignments"));
const AdminAssignmentDetails = lazyPage(() => import("@/admin/AdminAssignments").then((m) => ({ default: m.AdminAssignmentDetails })));
const AdminAssignmentSubmissionDetails = lazyPage(() => import("@/admin/AdminAssignments").then((m) => ({ default: m.AdminAssignmentSubmissionDetails })));
const AdminAnnouncements = lazyPage(() => import("@/admin/AdminAnnouncements"));
const AdminMissingRecordings = lazyPage(() => import("@/admin/AdminMissingRecordings"));
const SupervisorEvaluations = lazyPage(() => import("@/portal/SupervisorEvaluations"));

const queryClient = new QueryClient();

const PageLoader = () => (
  <div className="grid min-h-screen place-items-center" role="status" aria-label="جاري التحميل">
    <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary/20 border-t-primary" />
  </div>
);

function HomeOrTamaraReturn() {
  const params = new URLSearchParams(window.location.search);
  return params.has("paymentStatus") && params.has("orderId") ? (
    <PaymentReturnDispatcher kind="success" />
  ) : (
    <Index />
  );
}

export default function App() {
  return (
    <GlobalRuntimeErrorBoundary>
    <HelmetProvider>
      <QueryClientProvider client={queryClient}>
        <LanguageProvider>
          <TimeZoneProvider>
            <CurrencyProvider>
              <TooltipProvider>
              <Sonner />
              <BrowserRouter>
                <ContactSettingsProvider><PortalAuthProvider>
                  <PageViewTracker />
                  <PrivateRouteRobots />
                  <ScrollToHash />
                  <FloatingWhatsApp />
                  <ScrollToTopButton />
                  <Suspense fallback={<PageLoader />}>
                  <Routes>
                    <Route path="/" element={<HomeOrTamaraReturn />} />
                    <Route path="/curricula/saudi" element={<SaudiCurriculum />} />
                    <Route path="/curricula" element={<AllCurricula />} />
                    <Route path="/blog" element={<Blog />} />
                    <Route path="/blog/:slug" element={<BlogPostPage />} />
                    <Route
                      path="/all-curricula"
                      element={<Navigate to="/curricula" replace />}
                    />
                    <Route path="/register" element={<AccountTypeSelect />} />
                    <Route
                      path="/register/student"
                      element={<><SEO title="تسجيل طالب جديد" description="سجّل في أكاديمية بنان واختر المنهج والصف والباقة المناسبة لبدء الدراسة أونلاين." path="/register/student" /><StudentSignup /></>}
                    />
                    <Route
                      path="/register/course-student"
                      element={<><SEO title="تسجيل طالب الدورات" description="أنشئ حسابًا للالتحاق بدورات أكاديمية بنان أونلاين من دون اختيار باقة أكاديمية." path="/register/course-student" /><StudentSignup courseOnly /></>}
                    />
                    <Route
                      path="/payment/tamara/success"
                      element={<PaymentReturnDispatcher kind="success" />}
                    />
                    <Route
                      path="/payment/tamara/failure"
                      element={<PaymentReturnDispatcher kind="failure" />}
                    />
                    <Route
                      path="/payment/tamara/cancel"
                      element={<PaymentReturnDispatcher kind="cancel" />}
                    />
                    <Route
                      path="/payment/paymob/success"
                      element={<PaymentReturnDispatcher kind="success" />}
                    />
                    <Route
                      path="/payment/paymob/failure"
                      element={<PaymentReturnDispatcher kind="failure" />}
                    />
                    <Route
                      path="/payment/paymob/cancel"
                      element={<PaymentReturnDispatcher kind="cancel" />}
                    />
                    <Route path="/payment/student-subject-request" element={<StudentSubjectRequestReturn />} />
                    <Route path="/portal/student/subscription-renewal-return" element={<StudentSubscriptionRenewalReturn />} />
                    <Route
                      path="/portal/student/course-enrollment-return"
                      element={
                        <PortalGuard role="student">
                          <StudentCourseEnrollmentReturn />
                        </PortalGuard>
                      }
                    />
                    <Route path="/contact" element={<ContactPage />} />
                    <Route path="/courses" element={<Courses />} />
                    <Route path="/courses/:slug" element={<CourseDetails />} />
                    <Route
                      path="/privacy-policy"
                      element={<LegalPage slug="privacy-policy" />}
                    />
                    <Route
                      path="/terms-and-conditions"
                      element={<LegalPage slug="terms-and-conditions" />}
                    />
                    <Route path="/portal/login" element={<PortalLogin />} />
                    <Route path="/portal/forgot-password" element={<ForgotPassword />} />
                    <Route path="/portal/parent-app" element={<Navigate to="/portal/parent/schedule" replace />} />
                    <Route path="/portal/parent/schedule" element={<PortalGuard role="parent"><ParentSchedule /></PortalGuard>} />
                    <Route path="/portal/parent/certificates" element={<PortalGuard role="parent"><StudentCertificates /></PortalGuard>} />
                    <Route path="/portal/parent/children" element={<PortalGuard role="parent"><ParentChildren /></PortalGuard>} />
                    <Route path="/portal/parent/children/:studentId/subjects/add" element={<PortalGuard role="parent"><StudentAddSubject /></PortalGuard>} />
                    <Route path="/portal/parent/children/:studentId/subscriptions/:subscriptionId/renew" element={<PortalGuard role="parent"><StudentSubscriptionRenewal /></PortalGuard>} />
                    <Route
                      path="/portal/teacher/signup"
                      element={<><SEO title="انضم كمعلم" description="قدّم طلبك للتدريس أونلاين مع أكاديمية بنان: مواعيد مرنة وطلاب من مختلف الدول العربية." path="/portal/teacher/signup" /><TeacherSignup /></>}
                    />
                    <Route
                      path="/portal/teacher"
                      element={
                        <PortalGuard role="teacher">
                          <TeacherDashboard />
                        </PortalGuard>
                      }
                    />
                    <Route
                      path="/portal/teacher/schedule"
                      element={
                        <PortalGuard role="teacher">
                          <PortalSchedule role="teacher" />
                        </PortalGuard>
                      }
                    />
                    <Route
                      path="/portal/teacher/teaching-profile"
                      element={<PortalGuard role="teacher"><TeacherTeachingProfile /></PortalGuard>}
                    />
                    <Route
                      path="/portal/teacher/requests"
                      element={
                        <PortalGuard role="teacher">
                          <TeacherRequests />
                        </PortalGuard>
                      }
                    />
                    <Route
                      path="/portal/teacher/messages"
                      element={
                        <PortalGuard role="teacher">
                          <TeacherMessages />
                        </PortalGuard>
                      }
                    />
                    <Route
                      path="/portal/teacher/notifications"
                      element={<PortalGuard role="teacher"><TeacherNotifications /></PortalGuard>}
                    />
                    <Route path="/portal/teacher/notifications/:broadcastId" element={<PortalGuard role="teacher"><GlobalNotificationDetails role="teacher" /></PortalGuard>} />
                    <Route
                      path="/portal/teacher/payroll"
                      element={<PortalGuard role="teacher"><TeacherPayroll /></PortalGuard>}
                    />
                    <Route
                      path="/portal/teacher/payroll/:payrollId"
                      element={<PortalGuard role="teacher"><TeacherPayroll /></PortalGuard>}
                    />
                    <Route
                      path="/portal/teacher/payroll-statements/:statementId"
                      element={<PortalGuard role="teacher"><TeacherPayrollStatementDetail /></PortalGuard>}
                    />
                    <Route
                      path="/portal/teacher/classrooms"
                      element={<PortalGuard role="teacher"><TeacherClassrooms /></PortalGuard>}
                    />
                    <Route
                      path="/portal/teacher/classrooms/:classroomId"
                      element={<PortalGuard role="teacher"><TeacherClassroomSessions /></PortalGuard>}
                    />
                    <Route
                      path="/portal/teacher/assignments/:assignmentId"
                      element={<PortalGuard role="teacher"><TeacherAssignmentDetails /></PortalGuard>}
                    />
                    <Route
                      path="/portal/teacher/classrooms/:classroomId/sessions/:sessionId"
                      element={<PortalGuard role="teacher"><TeacherSessionDetails /></PortalGuard>}
                    />
                    <Route
                      path="/portal/teacher/classrooms/:classroomId/schedule"
                      element={<PortalGuard role="teacher"><ClassroomScheduleManagement /></PortalGuard>}
                    />
                    <Route
                      path="/portal/teacher/courses"
                      element={<PortalGuard role="teacher"><TeacherCourses /></PortalGuard>}
                    />
                    <Route path="/portal/teacher/enrolled-courses" element={<PortalGuard role="teacher"><MyCourses /></PortalGuard>} />
                    <Route path="/portal/teacher/certificates" element={<PortalGuard role="teacher"><StudentCertificates /></PortalGuard>} />
                    <Route path="/portal/teacher/enrolled-courses/:enrollmentId" element={<PortalGuard role="teacher"><CourseEnrollmentDetail /></PortalGuard>} />
                    <Route
                      path="/portal/teacher/courses/:courseId"
                      element={<PortalGuard role="teacher"><TeacherCourseDetail /></PortalGuard>}
                    />
                    <Route
                      path="/portal/teacher/courses/:courseId/groups/:groupId"
                      element={<PortalGuard role="teacher"><TeacherCourseGroupDetail /></PortalGuard>}
                    />
                    <Route
                      path="/portal/teacher/course-recordings/:classroomId"
                      element={<PortalGuard role="teacher"><TeacherCourseRecordings /></PortalGuard>}
                    />
                    <Route
                      path="/portal/teacher/course-classrooms/:classroomId/schedule"
                      element={<PortalGuard role="teacher"><CourseClassroomSchedule /></PortalGuard>}
                    />
                    <Route
                      path="/portal/student"
                      element={<PortalGuard role="student"><StudentDashboard /></PortalGuard>}
                    />
                    <Route
                      path="/portal/student/notifications"
                      element={<PortalGuard role="student"><StudentNotifications /></PortalGuard>}
                    />
                    <Route path="/portal/student/notifications/:broadcastId" element={<PortalGuard role="student"><GlobalNotificationDetails role="student" /></PortalGuard>} />
                    <Route
                      path="/portal/student/settings/notifications"
                      element={
                        <PortalGuard role="student">
                          <StudentNotificationPreferences />
                        </PortalGuard>
                      }
                    />
                    <Route
                      path="/portal/student/settings"
                      element={
                        <PortalGuard role="student">
                          <AccountSettings />
                        </PortalGuard>
                      }
                    />
                    <Route
                      path="/portal/student/messages"
                      element={<PortalGuard role="student"><StudentMessages /></PortalGuard>}
                    />
                    <Route
                      path="/portal/student/subscriptions"
                      element={<PortalGuard role="student"><StudentSubscriptions /></PortalGuard>}
                    />
                    <Route
                      path="/portal/student/subscriptions/:subscriptionId/renew"
                      element={<PortalGuard role="student"><StudentSubscriptionRenewal /></PortalGuard>}
                    />
                    <Route
                      path="/portal/student/subjects"
                      element={<PortalGuard role="student"><StudentSubjects /></PortalGuard>}
                    />
                    <Route
                      path="/portal/student/subjects/add"
                      element={<PortalGuard role="student"><StudentAddSubject /></PortalGuard>}
                    />
                    <Route
                      path="/portal/student/subject-requests"
                      element={<PortalGuard role="student"><StudentSubjectRequestHistory /></PortalGuard>}
                    />
                    <Route
                      path="/portal/student/change-requests"
                      element={<PortalGuard role="student"><StudentClassroomChangeRequests /></PortalGuard>}
                    />
                    <Route
                      path="/portal/student/schedule"
                      element={
                        <PortalGuard role="student">
                          <PortalSchedule role="student" />
                        </PortalGuard>
                      }
                    />
                    <Route
                      path="/portal/student/classrooms"
                      element={
                        <PortalGuard role="student">
                          <StudentClassrooms />
                        </PortalGuard>
                      }
                    />
                    <Route
                      path="/portal/student/classrooms/:classroomId"
                      element={<PortalGuard role="student"><StudentClassroomDetails /></PortalGuard>}
                    />
                    <Route
                      path="/portal/student/assignments"
                      element={<PortalGuard role="student"><StudentAssignments /></PortalGuard>}
                    />
                    <Route
                      path="/portal/student/evaluations"
                      element={<PortalGuard role="student"><StudentEvaluationHistory /></PortalGuard>}
                    />
                    <Route
                      path="/portal/student/certificates"
                      element={<PortalGuard role="student"><StudentCertificates /></PortalGuard>}
                    />
                    <Route
                      path="/admin"
                      element={
                        <AdminGuard>
                          <AdminDashboard />
                        </AdminGuard>
                      }
                    />
                    <Route
                      path="/admin/messages"
                      element={<AdminGuard><AdminMessages /></AdminGuard>}
                    />
                    <Route
                      path="/admin/payroll"
                      element={<AdminGuard><AdminPayroll /></AdminGuard>}
                    />
                    <Route
                      path="/admin/payroll/statement"
                      element={<AdminGuard><AdminTeacherPayrollStatementPage /></AdminGuard>}
                    />
                    <Route
                      path="/admin/payroll/statements/:statementId"
                      element={<AdminGuard><AdminPayrollStatementDetailPage /></AdminGuard>}
                    />
                    <Route
                      path="/admin/payroll/:payrollId"
                      element={<AdminGuard><AdminPayroll /></AdminGuard>}
                    />
                    <Route path="/admin/teacher-attendance" element={<AdminGuard><AdminTeacherAttendance /></AdminGuard>} />
                    <Route path="/admin/teacher-attendance/:incidentId" element={<AdminGuard><AdminTeacherAttendance /></AdminGuard>} />
                    <Route path="/admin/subscriptions" element={<AdminGuard><AdminSubscriptions /></AdminGuard>} />
                    <Route path="/admin/manual-subscriptions" element={<AdminGuard><AdminManualSubscriptions /></AdminGuard>} />
                    <Route path="/admin/subscriptions/:id" element={<AdminGuard><AdminSubscriptionDetail /></AdminGuard>} />
                    <Route path="/admin/certificates" element={<AdminGuard><AdminCertificates /></AdminGuard>} />
                    <Route path="/admin/certificates/:certificateId" element={<AdminGuard><AdminCertificateDetail /></AdminGuard>} />
                    <Route path="/admin/payments" element={<AdminGuard><AdminPayments /></AdminGuard>} />
                    <Route path="/admin/payments/:id" element={<AdminGuard><AdminPaymentDetail /></AdminGuard>} />
                    <Route path="/admin/assignments" element={<AdminGuard><AdminAssignments /></AdminGuard>} />
                    <Route path="/admin/assignments/:id" element={<AdminGuard><AdminAssignmentDetails /></AdminGuard>} />
                    <Route path="/admin/assignments/:id/submissions/:submissionId" element={<AdminGuard><AdminAssignmentSubmissionDetails /></AdminGuard>} />
                    <Route path="/admin/gulf-subject-requests" element={<AdminGuard><AdminSubjectRequestsHub defaultTab="gulf" /></AdminGuard>} />
                    <Route path="/admin/gulf-subject-requests/:id" element={<AdminGuard><AdminGulfSubjectRequestDetail /></AdminGuard>} />
                    <Route path="/admin/subject-requests" element={<AdminGuard><AdminSubjectRequestsHub /></AdminGuard>} />
                    <Route path="/admin/students" element={<AdminGuard><AdminStudents /></AdminGuard>} />
                    <Route path="/admin/students/:id" element={<AdminGuard><AdminStudentDetails /></AdminGuard>} />
                    <Route path="/admin/parents" element={<AdminGuard><AdminParents /></AdminGuard>} />
                    <Route path="/admin/parents/:id" element={<AdminGuard><AdminParentDetails /></AdminGuard>} />
                    <Route
                      path="/admin/client-errors"
                      element={<AdminGuard><ClientErrorsAdmin /></AdminGuard>}
                    />
                    <Route
                      path="/admin/contact-settings"
                      element={<AdminGuard><ContactSettingsAdmin /></AdminGuard>}
                    />
                    <Route
                      path="/admin/classroom-change-requests"
                      element={<AdminGuard><ClassroomChangeRequestsAdmin /></AdminGuard>}
                    />
                    <Route
                      path="/admin/teacher-assignment"
                      element={<AdminGuard><AdminTeacherAssignment /></AdminGuard>}
                    />
                    <Route
                      path="/admin/classroom-recordings"
                      element={
                        <AdminGuard>
                          <ClassroomRecordingsAdmin />
                        </AdminGuard>
                      }
                    />
                    <Route path="/admin/missing-recordings" element={<AdminGuard><AdminMissingRecordings /></AdminGuard>} />
                    <Route
                      path="/admin/classroom-sessions"
                      element={
                        <AdminGuard>
                          <ClassroomSessionsAdmin />
                        </AdminGuard>
                      }
                    />
                    <Route
                      path="/admin/schedule"
                      element={<AdminGuard><PortalSchedule role="admin" /></AdminGuard>}
                    />
                    <Route
                      path="/admin/classroom-zoom"
                      element={
                        <ManualZoomGuard role="admin">
                          <ClassroomZoomManagement />
                        </ManualZoomGuard>
                      }
                    />
                    <Route
                      path="/admin/settings"
                      element={
                        <AdminGuard>
                          <AccountSettings />
                        </AdminGuard>
                      }
                    />
                    <Route path="/admin/home-statistics" element={<AdminGuard><HomeStatisticsAdmin /></AdminGuard>} />
                    <Route
                      path="/admin/notifications"
                      element={
                        <AdminGuard>
                          <GlobalNotificationAdmin />
                        </AdminGuard>
                      }
                    />
                    <Route path="/admin/notifications/:broadcastId" element={<AdminGuard><GlobalNotificationDetails role="admin" /></AdminGuard>} />
                    <Route path="/admin/announcements" element={<AdminGuard><AdminAnnouncements /></AdminGuard>} />
                    <Route
                      path="/admin/notifications/history"
                      element={<AdminGuard><AdminNotificationHistory /></AdminGuard>}
                    />
                    <Route
                      path="/admin/classrooms"
                      element={
                        <AdminGuard>
                          <ClassroomManagement />
                        </AdminGuard>
                      }
                    />
                    <Route path="/admin/classroom-management" element={<AdminGuard><ClassroomKindManagement /></AdminGuard>} />
                    <Route
                      path="/admin/classrooms/:classroomId"
                      element={
                        <AdminGuard>
                          <AdminClassroomHub />
                        </AdminGuard>
                      }
                    />
                    <Route path="/admin/classrooms/:classroomId/sessions/:sessionId" element={<AdminGuard><TeacherSessionDetails /></AdminGuard>} />
                    <Route
                      path="/admin/classrooms/:classroomId/schedule"
                      element={
                        <AdminGuard>
                          <ClassroomScheduleManagement />
                        </AdminGuard>
                      }
                    />
                    <Route
                      path="/admin/courses"
                      element={
                        <AdminGuard>
                          <CoursesAdmin />
                        </AdminGuard>
                      }
                    />
                    <Route path="/admin/catalog/curriculums" element={<AdminGuard><AdminCatalog /></AdminGuard>} />
                    <Route path="/admin/catalog/grades" element={<AdminGuard><AdminCatalog /></AdminGuard>} />
                    <Route path="/admin/catalog/grades/:gradeId/edit" element={<AdminGuard><AdminGradeEdit /></AdminGuard>} />
                    <Route path="/admin/catalog/subjects" element={<AdminGuard><AdminCatalog /></AdminGuard>} />
                    <Route path="/admin/catalog/packages" element={<AdminGuard><AdminCatalog /></AdminGuard>} />
                    <Route
                      path="/admin/teachers"
                      element={
                        <AdminGuard>
                          <TeachersAdmin />
                        </AdminGuard>
                      }
                    />
                    <Route
                      path="/admin/courses/new"
                      element={
                        <AdminGuard>
                          <CourseEditorAdmin />
                        </AdminGuard>
                      }
                    />
                    <Route
                      path="/admin/courses/:courseId"
                      element={
                        <AdminGuard>
                          <CourseDetailAdmin />
                        </AdminGuard>
                      }
                    />
                    <Route
                      path="/admin/courses/:courseId/edit"
                      element={
                        <AdminGuard>
                          <CourseEditorAdmin />
                        </AdminGuard>
                      }
                    />
                    <Route
                      path="/admin/courses/:courseId/groups"
                      element={
                        <AdminGuard>
                          <CourseGroupsAdmin />
                        </AdminGuard>
                      }
                    />
                    <Route
                      path="/admin/course-classrooms/:classroomId/schedule"
                      element={
                        <AdminGuard>
                          <CourseClassroomScheduleAdmin />
                        </AdminGuard>
                      }
                    />
                    <Route
                      path="/admin/zoom-accounts/:id/classrooms"
                      element={
                        <AdminGuard>
                          <ZoomAccountUsageAdmin />
                        </AdminGuard>
                      }
                    />
                    <Route path="/admin/zoom-availability" element={<AdminGuard><WeeklyZoomAvailabilityAdmin /></AdminGuard>} />
                    <Route
                      path="/portal/supervisor/classrooms"
                      element={
                        <ManualZoomGuard role="supervisor">
                          <ClassroomManagement />
                        </ManualZoomGuard>
                      }
                    />
                    <Route path="/portal/supervisor/notifications/:broadcastId" element={<PortalGuard role="supervisor"><GlobalNotificationDetails role="supervisor" /></PortalGuard>} />
                    <Route path="/portal/supervisor/teacher-attendance" element={<PortalGuard role="supervisor"><AdminTeacherAttendance /></PortalGuard>} />
                    <Route path="/portal/supervisor/teacher-attendance/:incidentId" element={<PortalGuard role="supervisor"><AdminTeacherAttendance /></PortalGuard>} />
                    <Route
                      path="/portal/supervisor/classrooms/:classroomId/schedule"
                      element={
                        <ManualZoomGuard role="supervisor">
                          <ClassroomScheduleManagement />
                        </ManualZoomGuard>
                      }
                    />
                    <Route
                      path="/portal/supervisor/classrooms/:classroomId"
                      element={<PortalGuard role="supervisor"><SupervisorClassroomDetails /></PortalGuard>}
                    />
                    <Route
                      path="/portal/supervisor/course-classrooms/:classroomId/schedule"
                      element={
                        <PortalGuard role="supervisor">
                          <CourseClassroomScheduleAdmin />
                        </PortalGuard>
                      }
                    />
                    <Route
                      path="/portal/supervisor/schedule"
                      element={
                        <ManualZoomGuard role="supervisor">
                          <SupervisorSchedule />
                        </ManualZoomGuard>
                      }
                    />
                    <Route
                      path="/portal/supervisor/evaluations"
                      element={<PortalGuard role="supervisor"><SupervisorEvaluations /></PortalGuard>}
                    />
                    <Route
                      path="/portal/supervisor/messages"
                      element={<PortalGuard role="supervisor"><TeacherMessages mode="supervisor" /></PortalGuard>}
                    />
                    <Route
                      path="/portal/supervisor/settings"
                      element={
                        <ManualZoomGuard role="supervisor">
                          <AccountSettings />
                        </ManualZoomGuard>
                      }
                    />
                    <Route
                      path="/portal/supervisor/classrooms/zoom"
                      element={
                        <Navigate to="/portal/supervisor/classrooms" replace />
                      }
                    />
                    <Route
                      path="/portal/teacher/settings"
                      element={
                        <PortalGuard role="teacher">
                          <AccountSettings />
                        </PortalGuard>
                      }
                    />
                    <Route
                      path="/portal/student/courses"
                      element={
                        <PortalGuard role="student">
                          <MyCourses />
                        </PortalGuard>
                      }
                    />
                    <Route
                      path="/portal/student/courses/:enrollmentId"
                      element={
                        <PortalGuard role="student">
                          <CourseEnrollmentDetail />
                        </PortalGuard>
                      }
                    />
                    <Route
                      path="/my-courses"
                      element={
                        <PortalGuard role="student">
                          <MyCourses />
                        </PortalGuard>
                      }
                    />
                    <Route
                      path="/my-courses/:enrollmentId"
                      element={
                        <PortalGuard role="student">
                          <CourseEnrollmentDetail />
                        </PortalGuard>
                      }
                    />
                    <Route path="*" element={<NotFound />} />
                  </Routes>
                  </Suspense>
                </PortalAuthProvider></ContactSettingsProvider>
              </BrowserRouter>
              </TooltipProvider>
            </CurrencyProvider>
          </TimeZoneProvider>
        </LanguageProvider>
      </QueryClientProvider>
    </HelmetProvider>
    </GlobalRuntimeErrorBoundary>
  );
}
