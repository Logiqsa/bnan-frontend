import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { LogIn, Loader2, Square, Timer, Video } from "lucide-react";
import { toast } from "sonner";
import { ApiError } from "@/api/client";
import {
  endSession,
  getActiveClassroomSession,
  getTeacherSessionEntry,
  joinLesson,
  joinWeeklySlotEntry,
  startClassroomSession,
} from "@/api/scheduleApi";
import { usePortalAuth } from "@/portal/PortalAuthContext";
import { Button } from "@/components/ui/button";
import { closeReservedZoomWindow, navigateReservedZoomWindow, reserveZoomWindow } from "@/lib/zoomWindow";

const formatDuration = (startedAt: string, now: number) => {
  const elapsed = Math.max(0, now - new Date(startedAt).getTime());
  const seconds = Math.floor(elapsed / 1000);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;
  return [hours, minutes, remainingSeconds]
    .map((value) => String(value).padStart(2, "0"))
    .join(":");
};

const sessionActionError = (value: unknown, fallback: string) => {
  const error = value as ApiError;
  const messages: Record<string, string> = {
    TOO_EARLY_TO_START: "لم يحن موعد بدء الحصة بعد. تم تحديث حالة الحصة.",
    START_WINDOW_CLOSED: "انتهت نافذة بدء الحصة. تم تحديث حالة الحصة.",
    SESSION_NOT_ACTIVE: "الحصة لم تعد مباشرة. تم تحديث الحالة.",
    CLASSROOM_ZOOM_NOT_CONFIGURED: "رابط Zoom للفصل غير مضبوط حاليًا.",
    MEETING_LINK_MISSING: "لم ترجع الخدمة رابط دخول صالحًا للحصة.",
  };
  return messages[error?.code] || messages[error?.message] || error?.message || fallback;
};

export default function ClassroomSessionActions({
  classroomId,
  className = "",
}: {
  classroomId: string;
  className?: string;
}) {
  const { user } = usePortalAuth();
  const navigate = useNavigate();
  const cache = useQueryClient();
  const [startingSession, setStartingSession] = useState(false);
  const [joiningSession, setJoiningSession] = useState(false);
  const [openingTeacherEntry, setOpeningTeacherEntry] = useState(false);
  const [endingSession, setEndingSession] = useState(false);
  const [endingRequested, setEndingRequested] = useState(false);
  const [clockNow, setClockNow] = useState(() => Date.now());
  const startRequestRef = useRef(false);
  const joinRequestRef = useRef(false);
  const teacherEntryRequestRef = useRef(false);
  const endRequestRef = useRef(false);
  const canHostSession = user?.role === "teacher" || user?.role === "admin";
  const canJoinAsStaff = user?.role === "supervisor";
  const usesSessionControls = canHostSession || user?.role === "student" || canJoinAsStaff;
  const sessionQueryKey = useMemo(
    () => ["classroom-session-actions", classroomId, user?.role] as const,
    [classroomId, user?.role],
  );
  const classroomSession = useQuery({
    queryKey: sessionQueryKey,
    queryFn: () => getActiveClassroomSession(classroomId),
    enabled: Boolean(classroomId) && usesSessionControls,
    staleTime: 10_000,
    retry: 1,
    refetchInterval: usesSessionControls ? 20_000 : false,
  });
  const activeSession = classroomSession.data;
  const liveStartedAt = activeSession?.status === "live"
    ? activeSession.actualStartedAt || activeSession.startAt || null
    : null;

  useEffect(() => {
    if (!liveStartedAt) return;
    setClockNow(Date.now());
    const timer = window.setInterval(() => setClockNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [liveStartedAt]);

  useEffect(() => {
    if (!activeSession?.sessionId || ["ended", "completed", "cancelled"].includes(activeSession.status)) {
      setEndingRequested(false);
    }
  }, [activeSession?.sessionId, activeSession?.status]);

  const refreshClassroomSession = async () => {
    await cache.invalidateQueries({ queryKey: sessionQueryKey });
    await classroomSession.refetch();
  };

  const startClassroomLesson = async () => {
    if (!canHostSession || !activeSession?.canStart || startingSession || startRequestRef.current) return;
    const zoomWindow = reserveZoomWindow();
    startRequestRef.current = true;
    setStartingSession(true);
    try {
      const result = await startClassroomSession(classroomId, activeSession);
      const meetingUrl = result.data.teacherStartUrl || result.data.meetingLink;
      if (meetingUrl) navigateReservedZoomWindow(zoomWindow, meetingUrl);
      else closeReservedZoomWindow(zoomWindow);
      const sessionId = result.data.session?.id || result.data.session?._id || activeSession.sessionId;
      if (sessionId) navigate(`/portal/teacher/classrooms/${encodeURIComponent(classroomId)}/sessions/${encodeURIComponent(sessionId)}`);
      await refreshClassroomSession();
    } catch (error) {
      closeReservedZoomWindow(zoomWindow);
      const apiError = error as ApiError;
      if (["TOO_EARLY_TO_START", "START_WINDOW_CLOSED"].includes(apiError?.code)) {
        await refreshClassroomSession();
      }
      toast.error(sessionActionError(error, "تعذر بدء الحصة."));
    } finally {
      startRequestRef.current = false;
      setStartingSession(false);
    }
  };

  const joinClassroomLesson = async () => {
    const joinable = user?.role === "student"
      ? activeSession?.status === "live" && activeSession.canJoin === true
      : canJoinAsStaff && ["starting", "live"].includes(activeSession?.status || "");
    if (!joinable || joiningSession || joinRequestRef.current) return;
    joinRequestRef.current = true;
    setJoiningSession(true);
    try {
      const result = activeSession.weeklySlotKey
        ? await joinWeeklySlotEntry(classroomId, activeSession.weeklySlotKey)
        : await joinLesson(classroomId);
      const meetingUrl = result.data?.teacherStartUrl || result.data?.meetingLink;
      if (!meetingUrl) throw new Error("MEETING_LINK_MISSING");
      window.open(meetingUrl, "_blank", "noopener,noreferrer");
    } catch (error) {
      const apiError = error as ApiError;
      if (apiError?.code === "SESSION_NOT_ACTIVE") await refreshClassroomSession();
      toast.error(sessionActionError(error, "تعذر دخول الحصة."));
    } finally {
      joinRequestRef.current = false;
      setJoiningSession(false);
    }
  };

  const openTeacherSession = async () => {
    if (
      !canHostSession ||
      !activeSession?.sessionId ||
      !["starting", "live"].includes(activeSession.status) ||
      openingTeacherEntry ||
      teacherEntryRequestRef.current
    ) return;
    const zoomWindow = reserveZoomWindow();
    teacherEntryRequestRef.current = true;
    setOpeningTeacherEntry(true);
    try {
      const result = await getTeacherSessionEntry(classroomId, activeSession.sessionId);
      if (!navigateReservedZoomWindow(zoomWindow, result.data.teacherStartUrl)) {
        throw new Error("MEETING_LINK_MISSING");
      }
    } catch (error) {
      closeReservedZoomWindow(zoomWindow);
      const apiError = error as ApiError;
      if (apiError?.code === "SESSION_NOT_ACTIVE") await refreshClassroomSession();
      toast.error(sessionActionError(error, "تعذر فتح الحصة على Zoom."));
    } finally {
      teacherEntryRequestRef.current = false;
      setOpeningTeacherEntry(false);
    }
  };

  const endClassroomLesson = async () => {
    if (!canHostSession || !["live", "awaiting_zoom_end"].includes(activeSession?.status || "") || !activeSession.sessionId || endingSession || endRequestRef.current) return;
    endRequestRef.current = true;
    setEndingSession(true);
    try {
      const result = await endSession(activeSession.sessionId);
      if (result.status === "awaiting_zoom_end") setEndingRequested(true);
      await refreshClassroomSession();
    } catch (error) {
      setEndingRequested(false);
      toast.error(sessionActionError(error, "تعذر إرسال طلب إنهاء الحصة."));
      await refreshClassroomSession();
    } finally {
      endRequestRef.current = false;
      setEndingSession(false);
    }
  };

  if (!usesSessionControls || !classroomId) return null;

  return (
    <div className={`flex min-w-0 flex-wrap items-center gap-2 ${className}`}>
      {canHostSession && classroomSession.isPending && (
        <Button size="sm" disabled aria-live="polite">
          <Loader2 className="me-1 h-4 w-4 animate-spin" />
          جاري التحقق من موعد الحصة...
        </Button>
      )}
      {canHostSession && activeSession?.status === "scheduled" && activeSession.canStart === true && (
        <Button size="sm" disabled={startingSession} onClick={() => void startClassroomLesson()}>
          {startingSession ? <Loader2 className="me-1 h-4 w-4 animate-spin" /> : <Video className="me-1 h-4 w-4" />}
          {startingSession ? "جاري البدء..." : "ابدأ الحصة"}
        </Button>
      )}
      {canHostSession && activeSession?.status === "scheduled" && activeSession.startStatus === "NOT_OPEN" && (
        <span className="text-xs text-muted-foreground">لم يحن موعد بدء الحصة بعد</span>
      )}
      {canHostSession && activeSession?.status === "starting" && (
        <>
          <span className="text-xs text-muted-foreground">تم تجهيز الحصة</span>
          <Button size="sm" disabled={openingTeacherEntry} onClick={() => void openTeacherSession()}>
            {openingTeacherEntry ? <Loader2 className="me-1 h-4 w-4 animate-spin" /> : <LogIn className="me-1 h-4 w-4" />}
            {openingTeacherEntry ? "جاري فتح Zoom..." : "دخول الحصة"}
          </Button>
        </>
      )}
      {canHostSession && activeSession?.status === "live" && <>
        {liveStartedAt && <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-1 text-xs font-semibold text-emerald-800"><Timer className="h-3.5 w-3.5" />مدة الحصة <span dir="ltr">{formatDuration(liveStartedAt, clockNow)}</span></span>}
        <Button size="sm" disabled={openingTeacherEntry} onClick={() => void openTeacherSession()}>
          {openingTeacherEntry ? <Loader2 className="me-1 h-4 w-4 animate-spin" /> : <LogIn className="me-1 h-4 w-4" />}
          {openingTeacherEntry ? "جاري فتح Zoom..." : "دخول الحصة"}
        </Button>
        {!endingRequested && <Button size="sm" variant="outline" disabled={endingSession} onClick={() => void endClassroomLesson()}>
          {endingSession ? <Loader2 className="me-1 h-4 w-4 animate-spin" /> : <Square className="me-1 h-4 w-4" />}
          {endingSession ? "جاري الإنهاء..." : "إنهاء الحصة"}
        </Button>}
      </>}
      {canHostSession && activeSession?.sessionId && (activeSession.status === "awaiting_zoom_end" || endingRequested) && (
        <>
          <span className="text-xs text-muted-foreground">الحصة في انتظار الإغلاق</span>
          <Button size="sm" variant="outline" disabled={endingSession} onClick={() => void endClassroomLesson()}>
            {endingSession ? <Loader2 className="me-1 h-4 w-4 animate-spin" /> : <Square className="me-1 h-4 w-4" />}
            {endingSession ? "جاري الإغلاق..." : "إغلاق الحصة الآن"}
          </Button>
        </>
      )}
      {canHostSession && ["ended", "completed"].includes(activeSession?.status || "") && (
        <span className="text-xs text-muted-foreground">انتهت الحصة</span>
      )}
      {user?.role === "student" && activeSession?.status === "live" && activeSession.canJoin === true && (
        <Button size="sm" disabled={joiningSession} onClick={() => void joinClassroomLesson()}>
          {joiningSession ? <Loader2 className="me-1 h-4 w-4 animate-spin" /> : <LogIn className="me-1 h-4 w-4" />}
          {joiningSession ? "جاري الدخول..." : "دخول الحصة"}
        </Button>
      )}
      {canJoinAsStaff && ["starting", "live"].includes(activeSession?.status || "") && (
        <Button size="sm" disabled={joiningSession} onClick={() => void joinClassroomLesson()}>
          {joiningSession ? <Loader2 className="me-1 h-4 w-4 animate-spin" /> : <LogIn className="me-1 h-4 w-4" />}
          {joiningSession ? "جاري الدخول..." : "دخول الحصة"}
        </Button>
      )}
    </div>
  );
}
