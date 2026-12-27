import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronsUpDown, Upload, Video } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import DashboardLayout from "@/layouts/DashboardLayout";
import { ApiError } from "@/api/client";
import { catalogApi, type CurriculumOption, type GradeOption } from "@/api/catalogApi";
import {
  classroomRecordingsApi,
  type ClassroomOption,
  type ClassroomSubjectOption,
} from "@/api/classroomRecordingsApi";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/i18n/LanguageContext";
import { referenceId, referenceName } from "@/admin/zoom/classroomZoomNormalization";
import GradeStageFilter from "@/admin/GradeStageFilter";

const MAX_FILE_SIZE = 500 * 1024 * 1024;
const ACCEPTED_EXTENSIONS = ["mp4", "webm", "mov", "mkv", "avi"];

const errorMessage = (error: unknown, pick: (arabic: string, english: string) => string) => {
  const apiError = error as ApiError;
  const messages: Record<string, string> = {
    SESSION_RECORDING_FILE_REQUIRED: pick("اختر ملف التسجيل", "Select a recording file"),
    CLASSROOM_SUBJECT_REQUIRED: pick("اختر المادة", "Select a subject"),
    TITLE_REQUIRED: pick("اكتب اسم الحصة", "Enter the lesson name"),
    START_AT_REQUIRED: pick("اختر تاريخ ووقت الحصة", "Select the lesson date and time"),
    RECORDING_DURATION_REQUIRED: pick("أدخل مدة الحصة بالدقائق (من 1 إلى 600)", "Enter the lesson duration in minutes (1 to 600)"),
    RECORDING_DURATION_UNREADABLE: pick("تعذر قراءة مدة الفيديو. اختر \"يدوي\" وأدخل مدة الحصة", "The video length could not be read. Choose \"Manual\" and enter the duration"),
    RECORDING_DURATION_TOO_LONG: pick("مدة الفيديو أطول من 600 دقيقة. أدخل المدة يدويًا", "The video is longer than 600 minutes. Enter the duration manually"),
    INVALID_UPLOAD_FILE_TYPE: pick("نوع الفيديو غير مدعوم", "Unsupported video format"),
    SESSION_NOT_FOUND_IN_CLASSROOM: pick("المادة أو البيانات لا تتبع الفصل المختار", "The subject or data does not belong to the selected class"),
  };
  if (apiError.status === 403) return pick("ليس لديك صلاحية لرفع التسجيل", "You do not have permission to upload recordings");
  if (apiError.status === 413 || /size|large|limit/i.test(apiError.message || "")) return pick("حجم التسجيل أكبر من الحد المسموح", "The recording exceeds the allowed size");
  return messages[apiError.code] || apiError.message || pick("تعذر رفع التسجيل", "Unable to upload the recording");
};

export default function ClassroomRecordingsAdmin() {
  const navigate = useNavigate();
  const { isArabic, pick } = useLanguage();
  const [classrooms, setClassrooms] = useState<ClassroomOption[]>([]);
  const [curricula, setCurricula] = useState<CurriculumOption[]>([]);
  const [grades, setGrades] = useState<GradeOption[]>([]);
  const [subjects, setSubjects] = useState<ClassroomSubjectOption[]>([]);
  const [classroomId, setClassroomId] = useState("");
  const [classroomSubjectId, setClassroomSubjectId] = useState("");
  const [classroomOpen, setClassroomOpen] = useState(false);
  const [curriculumId, setCurriculumId] = useState("all");
  const [gradeId, setGradeId] = useState("all");
  const [title, setTitle] = useState("");
  const [startAt, setStartAt] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("60");
  const [durationMode, setDurationMode] = useState<"video" | "manual">("video");
  const [videoDuration, setVideoDuration] = useState<{ status: "idle" | "reading" | "ready" | "failed"; minutes?: number }>({ status: "idle" });
  const [notes, setNotes] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [loadingClassrooms, setLoadingClassrooms] = useState(false);
  const [loadingSubjects, setLoadingSubjects] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const fileInput = useRef<HTMLInputElement>(null);

  const filteredClassrooms = useMemo(() => classrooms.filter((item) =>
    (curriculumId === "all" || referenceId(item.curriculum) === curriculumId)
    && (gradeId === "all" || referenceId(item.grade) === gradeId)
  ), [classrooms, curriculumId, gradeId]);
  const selectedClassroom = classrooms.find((item) => item.id === classroomId);
  const selectedCurriculum = curricula.find((item) => item.id === curriculumId);

  useEffect(() => {
    setLoadingClassrooms(true);
    classroomRecordingsApi.listClassrooms()
      .then((response) => setClassrooms(response.data || []))
      .catch((error) => toast.error((error as Error).message || pick("تعذر تحميل الفصول", "Unable to load classes")))
      .finally(() => setLoadingClassrooms(false));
  }, [pick]);

  useEffect(() => {
    catalogApi.curriculums()
      .then((response) => setCurricula(response.data || []))
      .catch((error) => toast.error((error as Error).message || pick("تعذر تحميل المناهج", "Unable to load curricula")));
  }, [pick]);

  useEffect(() => {
    if (curriculumId === "all") { setGrades([]); return; }
    catalogApi.grades(curriculumId)
      .then((response) => setGrades((response.data || []).filter((item) => item.isActive !== false)))
      .catch((error) => { setGrades([]); toast.error((error as Error).message || pick("تعذر تحميل الصفوف", "Unable to load grades")); });
  }, [curriculumId, pick]);

  useEffect(() => {
    setClassroomSubjectId("");
    setSubjects([]);
    if (!classroomId) return;
    setLoadingSubjects(true);
    classroomRecordingsApi.listSubjects(classroomId)
      .then((response) => setSubjects((response.data.subjects || []).filter((item) => item.isActive !== false)))
      .catch((error) => toast.error((error as Error).message || pick("تعذر تحميل المواد", "Unable to load subjects")))
      .finally(() => setLoadingSubjects(false));
  }, [classroomId, pick]);

  useEffect(() => {
    if (!uploading) return;
    const preventExit = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", preventExit);
    return () => window.removeEventListener("beforeunload", preventExit);
  }, [uploading]);

  useEffect(() => {
    if (!file) {
      setVideoDuration({ status: "idle" });
      return;
    }
    // Read the length from the file's metadata in the browser; formats the
    // browser cannot decode (often MKV/AVI) fall back to manual entry.
    let cancelled = false;
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    const finish = (next: { status: "ready" | "failed"; minutes?: number }) => {
      if (cancelled) return;
      cancelled = true;
      setVideoDuration(next);
      video.removeAttribute("src");
      URL.revokeObjectURL(url);
    };
    setVideoDuration({ status: "reading" });
    video.preload = "metadata";
    video.onloadedmetadata = () => {
      const seconds = video.duration;
      if (Number.isFinite(seconds) && seconds > 0) finish({ status: "ready", minutes: Math.max(1, Math.round(seconds / 60)) });
      else finish({ status: "failed" });
    };
    video.onerror = () => finish({ status: "failed" });
    const timeout = window.setTimeout(() => finish({ status: "failed" }), 15000);
    video.src = url;
    return () => {
      window.clearTimeout(timeout);
      if (!cancelled) {
        cancelled = true;
        video.removeAttribute("src");
        URL.revokeObjectURL(url);
      }
    };
  }, [file]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!file) return toast.error(pick("اختر ملف التسجيل", "Select a recording file"));
    if (!title.trim()) return toast.error(pick("اكتب اسم الحصة", "Enter the lesson name"));
    if (!classroomId) return toast.error(pick("اختر الفصل", "Select a class"));
    if (!classroomSubjectId) return toast.error(pick("اختر المادة", "Select a subject"));
    if (!startAt || Number.isNaN(new Date(startAt).getTime())) return toast.error(pick("اختر تاريخ ووقت الحصة", "Select the lesson date and time"));
    // In "video" mode the server reads the length from the uploaded file; the
    // browser's reading is only sent as a fallback for files it cannot parse.
    const manualDuration = Number(durationMinutes);
    if (durationMode === "manual" && (!Number.isInteger(manualDuration) || manualDuration < 1 || manualDuration > 600)) {
      return toast.error(pick("مدة الحصة يجب أن تكون من 1 إلى 600 دقيقة", "The lesson duration must be 1 to 600 minutes"));
    }
    if (file.size > MAX_FILE_SIZE) return toast.error(pick("حجم التسجيل يجب ألا يتجاوز 500MB", "The recording must not exceed 500MB"));
    const extension = file.name.split(".").pop()?.toLowerCase();
    if (!extension || !ACCEPTED_EXTENSIONS.includes(extension)) return toast.error(pick("نوع الفيديو غير مدعوم", "Unsupported video format"));

    const body = new FormData();
    body.append("recording", file);
    body.append("title", title.trim());
    body.append("classroomSubjectId", classroomSubjectId);
    body.append("startAt", new Date(startAt).toISOString());
    body.append("durationSource", durationMode);
    if (durationMode === "manual") body.append("durationMinutes", String(manualDuration));
    else if (videoDuration.status === "ready" && videoDuration.minutes) body.append("durationMinutes", String(videoDuration.minutes));
    if (notes.trim()) body.append("notes", notes.trim());

    setUploading(true);
    setProgress(0);
    try {
      const response = await classroomRecordingsApi.upload(classroomId, body, setProgress);
      setProgress(100);
      toast.success(pick("تم رفع الحصة بنجاح", "Lesson uploaded successfully"));
      const usage = response.data.lessonUsage;
      if (usage) {
        toast.info(pick(
          `مدة الحصة ${usage.durationMinutes} دقيقة. احتُسبت للمعلم، وخُصمت من ${usage.chargedStudents} طالب.`,
          `Lesson duration ${usage.durationMinutes} minutes. Counted for the teacher and deducted from ${usage.chargedStudents} student(s).`,
        ));
        if (usage.partiallyChargedStudents > 0) {
          toast.warning(pick(
            `${usage.partiallyChargedStudents} طالب رصيدهم كان أقل من مدة الحصة، فخُصم منهم المتبقي وأصبح رصيدهم صفرًا.`,
            `${usage.partiallyChargedStudents} student(s) had less than the lesson duration; their remaining balance was deducted and is now zero.`,
          ));
        }
        if (usage.emptyBalanceStudents > 0) {
          toast.warning(pick(
            `${usage.emptyBalanceStudents} طالب رصيدهم صفر، فلم يُخصم منهم شيء.`,
            `${usage.emptyBalanceStudents} student(s) had no hours left, so nothing was deducted.`,
          ));
        }
      }
      setTitle("");
      setStartAt("");
      setDurationMinutes("60");
      setVideoDuration({ status: "idle" });
      setNotes("");
      setFile(null);
      if (fileInput.current) fileInput.current.value = "";
      const sessionId = response.data.session._id;
      navigate(`/admin/classroom-sessions?classroomId=${encodeURIComponent(classroomId)}&sessionId=${encodeURIComponent(sessionId)}`);
    } catch (error) {
      toast.error(errorMessage(error, pick));
    } finally {
      setUploading(false);
    }
  };

  return <DashboardLayout>
    <div className="mx-auto max-w-3xl" dir={isArabic ? "rtl" : "ltr"}>
      <div className="mb-6">
        <h1 className="text-3xl font-bold">{pick("رفع تسجيل حصة قديمة", "Upload a previous lesson recording")}</h1>
        <p className="mt-1 text-muted-foreground">{pick("أنشئ حصة جديدة من تسجيل موجود.", "Create a new lesson from an existing recording.")}</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Video className="h-5 w-5" />{pick("بيانات الحصة", "Lesson details")}</CardTitle>
          <CardDescription>{pick("الحد الأقصى للفيديو 500MB، والأنواع المدعومة MP4 وWEBM وMOV وMKV وAVI.", "Maximum video size is 500MB. Supported formats: MP4, WEBM, MOV, MKV and AVI.")}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="space-y-5">
            <fieldset disabled={uploading} className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-2">
                  <Label>{pick("المنهج", "Curriculum")}</Label>
                  <Select value={curriculumId} onValueChange={(value) => { setCurriculumId(value); setGradeId("all"); setClassroomId(""); }} disabled={loadingClassrooms}>
                    <SelectTrigger><SelectValue placeholder={pick("كل المناهج", "All curricula")} /></SelectTrigger>
                    <SelectContent><SelectItem value="all">{pick("كل المناهج", "All curricula")}</SelectItem>{curricula.map((item) => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <GradeStageFilter grades={grades} gradeId={gradeId} mode={selectedCurriculum?.registrationMode} allowAll disabled={loadingClassrooms || curriculumId === "all"} onGradeChange={(value) => { setGradeId(value); setClassroomId(""); }} />
              </div>
              <div className="space-y-2">
                <Label>{pick("الفصل", "Class")}</Label>
                <Popover open={classroomOpen} onOpenChange={setClassroomOpen}>
                  <PopoverTrigger asChild>
                    <Button type="button" variant="outline" role="combobox" aria-expanded={classroomOpen} disabled={loadingClassrooms} className="w-full justify-between font-normal">
                      <span className="truncate">{loadingClassrooms ? pick("جاري التحميل...", "Loading...") : selectedClassroom?.name || pick("اختر أو ابحث عن الفصل", "Select or search for a class")}</span>
                      <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
                    <Command dir={isArabic ? "rtl" : "ltr"}>
                      <CommandInput placeholder={pick("ابحث باسم الفصل...", "Search by class name...")} />
                      <CommandList>
                        <CommandEmpty>{pick("لا توجد فصول مطابقة.", "No matching classes.")}</CommandEmpty>
                        <CommandGroup>
                          {filteredClassrooms.map((item) => <CommandItem
                            key={item.id}
                            value={`${item.name} ${referenceName(item.curriculum)} ${referenceName(item.grade)}`}
                            onSelect={() => { setClassroomId(item.id); setClassroomOpen(false); }}
                          >
                            <Check className={cn("ml-2 h-4 w-4", classroomId === item.id ? "opacity-100" : "opacity-0")} />
                            <span className="flex-1"><span className="block">{item.name}</span><span className="text-xs text-muted-foreground">{[referenceName(item.curriculum), referenceName(item.grade)].filter(Boolean).join(" — ")}</span></span>
                          </CommandItem>)}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>
              <div className="space-y-2">
                <Label>{pick("المادة", "Subject")}</Label>
                <Select value={classroomSubjectId} onValueChange={setClassroomSubjectId} disabled={!classroomId || loadingSubjects}>
                  <SelectTrigger><SelectValue placeholder={loadingSubjects ? pick("جاري التحميل...", "Loading...") : pick("اختر المادة", "Select a subject")} /></SelectTrigger>
                  <SelectContent>{subjects.map((item) => <SelectItem key={item.classroomSubjectId} value={item.classroomSubjectId}>{item.name || item.subject?.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2"><Label htmlFor="session-title">{pick("اسم الحصة", "Lesson name")}</Label><Input id="session-title" value={title} onChange={(event) => setTitle(event.target.value)} /></div>
              <div className="space-y-2"><Label htmlFor="start-at">{pick("تاريخ ووقت الحصة", "Lesson date and time")}</Label><Input id="start-at" type="datetime-local" value={startAt} onChange={(event) => setStartAt(event.target.value)} /></div>
              <div className="space-y-2"><Label htmlFor="notes">{pick("ملاحظات (اختياري)", "Notes (optional)")}</Label><Textarea id="notes" value={notes} onChange={(event) => setNotes(event.target.value)} /></div>
              <div className="space-y-2"><Label htmlFor="recording">{pick("ملف الفيديو", "Video file")}</Label><Input ref={fileInput} id="recording" type="file" accept=".mp4,.webm,.mov,.mkv,.avi" onChange={(event) => setFile(event.target.files?.[0] || null)} /></div>
              <div className="space-y-2">
                <Label>{pick("مدة الحصة", "Lesson duration")}</Label>
                <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label={pick("طريقة حساب المدة", "Duration method")}>
                  {(["video", "manual"] as const).map((mode) => <Button key={mode} type="button" role="radio" aria-checked={durationMode === mode} variant={durationMode === mode ? "default" : "outline"} onClick={() => setDurationMode(mode)}>
                    {mode === "video" ? pick("من مدة الفيديو", "From video length") : pick("يدوي", "Manual")}
                  </Button>)}
                </div>
                {durationMode === "video" ? <p className={cn("text-sm", videoDuration.status === "failed" ? "text-destructive" : "text-muted-foreground")} aria-live="polite">
                  {videoDuration.status === "idle" && pick("اختر ملف الفيديو لحساب المدة تلقائيًا.", "Select the video file to calculate the duration automatically.")}
                  {videoDuration.status === "reading" && pick("جاري قراءة مدة الفيديو...", "Reading the video length...")}
                  {videoDuration.status === "ready" && pick(`مدة الفيديو: ${videoDuration.minutes} دقيقة`, `Video length: ${videoDuration.minutes} minutes`)}
                  {videoDuration.status === "failed" && pick("تعذر قراءة المدة في المتصفح، وسيحسبها الخادم من الملف عند الرفع.", "The browser cannot read the length; the server will calculate it from the file when uploading.")}
                </p> : <Input id="duration-minutes" aria-label={pick("مدة الحصة بالدقائق", "Lesson duration in minutes")} type="number" inputMode="numeric" min={1} max={600} step={1} value={durationMinutes} onChange={(event) => setDurationMinutes(event.target.value)} placeholder={pick("بالدقائق", "Minutes")} />}
                <p className="text-xs text-muted-foreground">{pick(
                  "تُضاف الحصة لمعلم المادة: في المنهج المصري تُحسب حصة، وفي الخليجي تُحسب بالمدة. وتُخصم المدة من باقة ساعات الطلاب المشتركين في المادة، ومن رصيده أقل يُخصم منه المتبقي.",
                  "The lesson is added to the subject's teacher: Egyptian curricula count it as one lesson, Gulf curricula count its duration. The duration is deducted from the hours package of the subject's students; a lower balance is charged what is left.",
                )}</p>
              </div>
            </fieldset>
            {uploading && <div className="space-y-2" aria-live="polite"><div className="flex justify-between text-sm"><span>{pick("جاري رفع التسجيل...", "Uploading recording...")}</span><span>{progress}%</span></div><Progress value={progress} /></div>}
            <Button type="submit" disabled={uploading} className="w-full gap-2"><Upload className="h-4 w-4" />{uploading ? pick("جاري الرفع...", "Uploading...") : pick("رفع التسجيل", "Upload recording")}</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  </DashboardLayout>;
}
