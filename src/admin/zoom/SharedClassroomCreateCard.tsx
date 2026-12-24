import { useEffect, useMemo, useState } from "react";
import { BookOpen, Check, Loader2, Plus, UsersRound, X } from "lucide-react";
import { classroomRecordingsApi } from "@/api/classroomRecordingsApi";
import { adminTeacherAssignmentApi } from "@/api/adminTeacherAssignmentApi";
import type { AdminUser } from "@/api/adminUsersApi";
import { ApiError } from "@/api/client";
import { catalogApi, type CurriculumOption, type GradeOption } from "@/api/catalogApi";
import { courseStaffApi, type CourseStaffOption } from "@/api/courseStaffApi";
import { Badge } from "@/components/ui/badge";
import AdminSearchableSelect from "@/components/admin/AdminSearchableSelect";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { websiteStageForGrade } from "@/lib/gradeStages";

export type SharedTarget = { curriculum: string; curriculumName: string; grade: string; gradeName: string };
export type SchoolStage = "kindergarten" | "primary" | "preparatory" | "secondary" | "other";

const stageOptions: Array<{ id: SchoolStage; name: string }> = [
  { id: "kindergarten", name: "رياض الأطفال" },
  { id: "primary", name: "المرحلة الابتدائية" },
  { id: "preparatory", name: "المرحلة الإعدادية" },
  { id: "secondary", name: "المرحلة الثانوية" },
  { id: "other", name: "أخرى" },
];
const gradeOrdinalWords = ["اولى", "اول", "ثانية", "ثاني", "ثالثة", "ثالث", "رابعة", "رابع", "خامسة", "خامس", "سادسة", "سادس"];
const normalizeArabic = (value: string) => value.normalize("NFKD").replace(/[\u064B-\u065F\u0670]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").toLocaleLowerCase("ar");
export const schoolStageForGrade = (value: string): SchoolStage | null => {
  return websiteStageForGrade(value);
};
export const schoolGradeOrder = (value: string) => {
  const normalized = normalizeArabic(value);
  const index = gradeOrdinalWords.findIndex((word) => normalized.includes(word));
  return index < 0 ? 99 : Math.floor(index / 2) + 1;
};

const streamWords = /(?:عرب[يى]|لغات|languages|language|arabic)/giu;
export const sharedGradeBaseName = (value: string) => value.replace(streamWords, "").replace(/[\s\-_–—]+/g, " ").trim();
const normalizedWords = (value: string) => new Set(sharedGradeBaseName(value).toLocaleLowerCase("ar").split(" ").filter(Boolean));
export const sharedTargetScore = (first: SharedTarget, candidate: SharedTarget) => {
  const firstBase = sharedGradeBaseName(first.gradeName).toLocaleLowerCase("ar");
  const candidateBase = sharedGradeBaseName(candidate.gradeName).toLocaleLowerCase("ar");
  if (firstBase && firstBase === candidateBase) return 100;
  const firstWords = normalizedWords(first.gradeName);
  const overlap = [...normalizedWords(candidate.gradeName)].filter((word) => firstWords.has(word)).length;
  return overlap * 10 + (first.curriculum === candidate.curriculum ? 1 : 0);
};

const sharedClassroomErrorMessage = (error: unknown) => {
  if (!(error instanceof ApiError)) return "تعذر إنشاء الفصل المشترك. حاول مرة أخرى.";
  const messages: Record<string, string> = {
    GRADE_ZOOM_ACCOUNT_NOT_CONFIGURED: "لا يوجد حساب Zoom مربوط بأيٍ من الصفين. اربط حساب Zoom بأحدهما أولًا.",
    ZOOM_ACCOUNT_INACTIVE: "حساب Zoom المرتبط بالصفين غير مفعّل.",
    ZOOM_MEETING_CREATION_FAILED: "تعذر إنشاء اجتماع Zoom حاليًا. راجع بيانات حساب Zoom وحاول مجددًا.",
    ZOOM_MEETING_SETTINGS_REJECTED: "رفض Zoom إعدادات الاجتماع. راجع إعدادات الحساب وحاول مجددًا.",
    GRADE_ALREADY_IN_SHARED_CLASSROOM: "أحد الصفين مرتبط بالفعل بفصل مشترك.",
    SUPERVISOR_NOT_FOUND: "المشرف المختار غير متاح.",
    SUPERVISOR_NOT_IN_CURRICULUM: "المشرف المختار غير مرتبط بهذا المنهج.",
  };
  return messages[error.code] || error.message || "تعذر إنشاء الفصل المشترك.";
};

export default function SharedClassroomCreateCard({ onCreated }: { onCreated: () => void }) {
  const [open, setOpen] = useState(false);
  const [classroomKind, setClassroomKind] = useState<"general" | "private" | "shared">("general");
  const [name, setName] = useState("");
  const [curricula, setCurricula] = useState<CurriculumOption[]>([]);
  const [grades, setGrades] = useState<Record<string, GradeOption[]>>({});
  const [supervisors, setSupervisors] = useState<CourseStaffOption[]>([]);
  const [teachers, setTeachers] = useState<AdminUser[]>([]);
  const [usedGradeIds, setUsedGradeIds] = useState<Set<string>>(new Set());
  const [supervisorId, setSupervisorId] = useState("");
  const [curriculumId, setCurriculumId] = useState("");
  const [gradeId, setGradeId] = useState("");
  const [firstId, setFirstId] = useState("");
  const [secondId, setSecondId] = useState("");
  const [stage, setStage] = useState<SchoolStage | "">("");
  const [subjectOptions, setSubjectOptions] = useState<Array<{ id: string; name: string }>>([]);
  const [selectedSubjectIds, setSelectedSubjectIds] = useState<string[]>([]);
  const [subjectTeachers, setSubjectTeachers] = useState<Record<string, string>>({});
  const [subjectsLoading, setSubjectsLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open || curricula.length) return;
    setLoading(true);
    Promise.all([catalogApi.curriculums(), courseStaffApi.supervisors(), classroomRecordingsApi.listAllClassrooms(), adminTeacherAssignmentApi.listTeachers().catch(() => [])])
      .then(async ([curriculumResponse, supervisorRows, classroomResponse, teacherRows]) => {
        const curriculumRows = curriculumResponse.data;
        setCurricula(curriculumRows);
        setSupervisors(supervisorRows);
        setTeachers(teacherRows);
        setUsedGradeIds(new Set(classroomResponse.data
          .filter((item) => item.classroomKind === "shared" && item.isActive !== false)
          .flatMap((item) => item.sharedAcademicTargets || [])
          .map((target) => typeof target.grade === "string" ? target.grade : target.grade.id || target.grade._id || "")
          .filter(Boolean)));
        const gradeRows = await Promise.all(curriculumRows.map(async (item) => [item.id, (await catalogApi.grades(item.id)).data] as const));
        setGrades(Object.fromEntries(gradeRows));
      })
      .catch(() => setError("تعذر تحميل المناهج والصفوف."))
      .finally(() => setLoading(false));
  }, [open, curricula.length]);

  const targets = useMemo(() => curricula.filter((curriculum) => curriculum.registrationMode === "egyptian").flatMap((curriculum) => (grades[curriculum.id] || [])
    .filter((grade) => !usedGradeIds.has(grade.id))
    .map((grade) => ({ curriculum: curriculum.id, curriculumName: curriculum.name, grade: grade.id, gradeName: grade.name }))), [curricula, grades, usedGradeIds]);
  const visibleTargets = useMemo(() => targets
    .filter((target) => !stage || schoolStageForGrade(target.gradeName) === stage)
    .sort((left, right) => schoolGradeOrder(left.gradeName) - schoolGradeOrder(right.gradeName) || left.gradeName.localeCompare(right.gradeName, "ar")), [targets, stage]);
  const first = targets.find((item) => item.grade === firstId);
  const second = targets.find((item) => item.grade === secondId);
  const availableSupervisors = useMemo(() => first ? supervisors.filter((item) => !item.curriculumIds?.length || item.curriculumIds.includes(first.curriculum)) : supervisors, [first, supervisors]);
  const simpleSupervisors = useMemo(() => curriculumId ? supervisors.filter((item) => !item.curriculumIds?.length || item.curriculumIds.includes(curriculumId)) : supervisors, [curriculumId, supervisors]);
  const simpleGrades = useMemo(() => (grades[curriculumId] || [])
    .filter((grade) => stage && schoolStageForGrade(grade.name) === stage), [curriculumId, grades, stage]);
  const subjectsReady = classroomKind === "shared" ? Boolean(first && second) : Boolean(gradeId);
  const teacherCurriculumId = classroomKind === "shared" ? first?.curriculum || "" : curriculumId;
  const eligibleTeachers = teachers.filter((teacher) => teacher.teacherStatus === "approved" && teacher.teacherId && teacher.curriculums?.some((curriculum) => (curriculum.id || curriculum._id) === teacherCurriculumId));

  useEffect(() => {
    if (!first || !second || first.grade === second.grade) {
      setSubjectOptions([]); setSelectedSubjectIds([]); setSubjectTeachers({});
      return;
    }
    let active = true;
    setName((current) => current || `${sharedGradeBaseName(first.gradeName)} - مشترك`);
    setSelectedSubjectIds([]); setSubjectTeachers({}); setSubjectOptions([]); setSubjectsLoading(true);
    Promise.all([catalogApi.subjects(first.grade), catalogApi.subjects(second.grade)]).then((responses) => {
      const byName = new Map<string, { id: string; name: string }>();
      responses.flatMap((response) => response.data).forEach((subject) => {
        const key = subject.name.trim().toLocaleLowerCase("ar");
        if (!byName.has(key)) byName.set(key, { id: subject.id, name: subject.name });
      });
      if (active) setSubjectOptions([...byName.values()].sort((left, right) => left.name.localeCompare(right.name, "ar")));
    }).catch(() => { if (active) setError("تعذر تحميل مواد الصفين."); })
      .finally(() => { if (active) setSubjectsLoading(false); });
    return () => { active = false; };
  }, [firstId, secondId]);
  useEffect(() => {
    if (classroomKind === "shared") return;
    if (!gradeId) {
      setSubjectOptions([]); setSelectedSubjectIds([]); setSubjectTeachers({});
      return;
    }
    let active = true;
    setSelectedSubjectIds([]); setSubjectTeachers({}); setSubjectOptions([]); setSubjectsLoading(true);
    catalogApi.subjects(gradeId)
      .then((response) => {
        if (active) setSubjectOptions(response.data
          .map((subject) => ({ id: subject.id, name: subject.name }))
          .sort((left, right) => left.name.localeCompare(right.name, "ar")));
      })
      .catch(() => { if (active) setError("تعذر تحميل مواد الصف."); })
      .finally(() => { if (active) setSubjectsLoading(false); });
    return () => { active = false; };
  }, [classroomKind, gradeId]);
  const reset = () => { setOpen(false); setClassroomKind("general"); setName(""); setCurriculumId(""); setGradeId(""); setFirstId(""); setSecondId(""); setStage(""); setSupervisorId(""); setSelectedSubjectIds([]); setSubjectTeachers({}); setSubjectOptions([]); setError(""); };
  const createdClassroomIdFrom = (classroom: { id?: string; _id?: string }) => {
    const id = classroom.id || classroom._id;
    if (!id) throw new Error("CLASSROOM_ID_MISSING");
    return id;
  };
  const submit = async () => {
    if (!name.trim() || !supervisorId) return setError("اكتب اسم الفصل وحدد المشرف.");
    if (classroomKind === "shared" && (!first || !second)) return setError("اختر الصفين المطلوب دمجهما.");
    if (classroomKind !== "shared" && (!curriculumId || !gradeId)) return setError("اختر المنهج والصف.");
    setSaving(true); setError("");
    try {
      let createdClassroomId = "";
      if (classroomKind === "shared" && first && second) {
        const response = await classroomRecordingsApi.createSharedClassroom({ name: name.trim(), curriculum: first.curriculum, grade: first.grade, supervisorId, classroomKind: "shared", sharedAcademicTargets: [first, second].map(({ curriculum, grade }) => ({ curriculum, grade })), subjects: selectedSubjectIds });
        createdClassroomId = createdClassroomIdFrom(response.data.classroom);
      } else if (classroomKind !== "shared") {
        const response = await classroomRecordingsApi.createClassroom({ name: name.trim(), curriculum: curriculumId, grade: gradeId, supervisorId, classroomKind, subjects: selectedSubjectIds });
        createdClassroomId = createdClassroomIdFrom(response.data.classroom);
      }
      await Promise.all(selectedSubjectIds.filter((subjectId) => subjectTeachers[subjectId]).map((subjectId) => adminTeacherAssignmentApi.assign(createdClassroomId, subjectId, subjectTeachers[subjectId])));
      reset(); onCreated();
    } catch (requestError) { setError(sharedClassroomErrorMessage(requestError)); }
    finally { setSaving(false); }
  };

  if (!open) return <Button onClick={() => setOpen(true)}><Plus className="ml-2 h-4 w-4"/>إنشاء فصل</Button>;
  return <Card className="overflow-hidden border-primary/20 shadow-sm">
    <CardHeader className="border-b bg-gradient-to-l from-primary/10 via-primary/[0.04] to-transparent"><div className="flex items-start justify-between gap-3"><div><CardTitle className="flex items-center gap-2"><span className="grid h-10 w-10 place-items-center rounded-xl bg-primary text-primary-foreground"><UsersRound className="h-5 w-5"/></span>إنشاء فصل</CardTitle><p className="mt-2 text-sm text-muted-foreground">أنشئ فصلًا عامًا أو خاصًا أو مشتركًا من مكان واحد.</p></div><Button size="icon" variant="ghost" onClick={reset} aria-label="إغلاق"><X className="h-4 w-4"/></Button></div></CardHeader>
    <CardContent className="space-y-6 p-5 sm:p-6">
      {loading ? <div className="grid min-h-40 place-items-center"><Loader2 className="h-7 w-7 animate-spin text-primary"/></div> : <>
        <div><p className="mb-2 text-sm font-semibold">نوع الفصل</p><div className="grid grid-cols-3 gap-2 rounded-xl bg-muted p-1">{([{"id":"general","name":"عام"},{"id":"private","name":"خاص"},{"id":"shared","name":"مشترك"}] as const).map((item) => <button key={item.id} type="button" onClick={() => { setClassroomKind(item.id); setCurriculumId(""); setGradeId(""); setFirstId(""); setSecondId(""); setStage(""); setSupervisorId(""); setName(""); setSelectedSubjectIds([]); setSubjectOptions([]); setError(""); }} className={`h-10 rounded-lg text-sm font-semibold transition ${classroomKind === item.id ? "bg-background text-primary shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>{item.name}</button>)}</div></div>
        {classroomKind !== "shared" && <div className="grid gap-4 rounded-xl border bg-muted/20 p-4 sm:grid-cols-3 sm:p-5"><label className="text-sm font-semibold">المنهج<select key={`curriculum-${classroomKind}`} autoComplete="off" className="mt-2 h-11 w-full rounded-lg border bg-background px-3 font-normal" value={curriculumId || ""} onChange={(event) => { setCurriculumId(event.target.value); setStage(""); setGradeId(""); setSupervisorId(""); setSelectedSubjectIds([]); setSubjectOptions([]); }}><option value="">اختر المنهج</option>{curricula.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><label className="text-sm font-semibold">المرحلة<select key={`stage-${classroomKind}-${curriculumId || "empty"}`} autoComplete="off" className="mt-2 h-11 w-full rounded-lg border bg-background px-3 font-normal" value={stage || ""} onChange={(event) => { setStage(event.target.value as SchoolStage); setGradeId(""); setSelectedSubjectIds([]); setSubjectOptions([]); }} disabled={!curriculumId}><option value="">اختر المرحلة</option>{stageOptions.filter((item) => (grades[curriculumId] || []).some((grade) => schoolStageForGrade(grade.name) === item.id)).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><label className="text-sm font-semibold">الصف<select key={`grade-${classroomKind}-${curriculumId || "empty"}-${stage || "empty"}`} autoComplete="off" className="mt-2 h-11 w-full rounded-lg border bg-background px-3 font-normal" value={gradeId || ""} onChange={(event) => { setGradeId(event.target.value); setSelectedSubjectIds([]); }} disabled={!stage}><option value="">اختر الصف</option>{simpleGrades.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label></div>}
        {classroomKind === "shared" && <><div className="space-y-4 rounded-xl border bg-muted/20 p-4 sm:p-5"><label className="block text-sm font-semibold">المرحلة<select className="mt-2 h-11 w-full rounded-lg border bg-background px-3 font-normal" value={stage} onChange={(event) => { setStage(event.target.value as SchoolStage); setFirstId(""); setSecondId(""); setSupervisorId(""); }}><option value="">كل المراحل</option>{stageOptions.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><div className="grid gap-4 sm:grid-cols-2"><label className="text-sm font-semibold">الفصل الأول<select className="mt-2 h-11 w-full rounded-lg border bg-background px-3 font-normal" value={firstId} onChange={(event) => { setFirstId(event.target.value); if (event.target.value === secondId) setSecondId(""); setSupervisorId(""); setError(""); }}><option value="">اختر الفصل الأول</option>{visibleTargets.filter((target) => target.grade !== secondId).map((target) => <option key={`${target.curriculum}:${target.grade}`} value={target.grade}>{target.gradeName} · {target.curriculumName}</option>)}</select></label><label className="text-sm font-semibold">الفصل الثاني<select className="mt-2 h-11 w-full rounded-lg border bg-background px-3 font-normal" value={secondId} onChange={(event) => { setSecondId(event.target.value); setError(""); }} disabled={!firstId}><option value="">اختر الفصل الثاني</option>{visibleTargets.filter((target) => target.grade !== firstId).map((target) => <option key={`${target.curriculum}:${target.grade}`} value={target.grade}>{target.gradeName} · {target.curriculumName}</option>)}</select></label></div><p className="text-xs text-muted-foreground">اختر فصلين مختلفين، وسيتم جمع موادهما ومزامنة طلابهما تلقائيًا.</p></div>{first && second && <div className="grid gap-3 sm:grid-cols-2">{[first, second].map((target, index) => <div key={target.grade} className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4"><Badge variant="outline">الفصل {index + 1}</Badge><p className="mt-3 font-bold">{target.gradeName}</p><p className="mt-1 text-xs">{target.curriculumName}</p></div>)}</div>}</>}
        <div className="grid gap-4 lg:grid-cols-2"><label className="text-sm font-semibold">اسم الفصل<Input className="mt-2 h-11" value={name} onChange={(event) => setName(event.target.value)} placeholder={classroomKind === "shared" ? "أولى ابتدائي - مشترك" : "اسم الفصل"}/></label><label className="text-sm font-semibold">المشرف<select className="mt-2 h-11 w-full rounded-lg border bg-background px-3 font-normal" value={supervisorId} onChange={(event) => setSupervisorId(event.target.value)} disabled={classroomKind === "shared" ? !first : !curriculumId}><option value="">اختر المشرف</option>{(classroomKind === "shared" ? availableSupervisors : simpleSupervisors).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label></div>
        <div className="rounded-xl border p-4"><div className="mb-3 flex flex-wrap items-start justify-between gap-3"><div><p className="flex items-center gap-2 font-semibold"><BookOpen className="h-4 w-4 text-primary"/>مواد الفصل والمعلمون</p><p className="mt-1 text-xs text-muted-foreground">{subjectsReady ? "اختر المواد، ثم اختر معلم كل مادة بالبحث بالاسم أو البريد." : classroomKind === "shared" ? "اختر الفصلين أولًا لعرض المواد والمعلمين." : "اختر المنهج والمرحلة والصف أولًا لعرض المواد والمعلمين."}</p></div>{subjectsReady && subjectOptions.length > 0 && <Button type="button" size="sm" variant="outline" onClick={() => { const clear = selectedSubjectIds.length === subjectOptions.length; setSelectedSubjectIds(clear ? [] : subjectOptions.map((subject) => subject.id)); if (clear) setSubjectTeachers({}); }}>{selectedSubjectIds.length === subjectOptions.length ? "إلغاء تحديد الكل" : "تحديد الكل"}</Button>}</div>{subjectsLoading ? <div className="flex items-center gap-2 rounded-lg border border-dashed p-4 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin"/>جاري تحميل المواد</div> : !subjectsReady ? <div className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">لا توجد بيانات بعد</div> : !subjectOptions.length ? <div className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">لا توجد مواد مرتبطة بهذا الصف</div> : <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{subjectOptions.map((subject) => { const checked = selectedSubjectIds.includes(subject.id); return <div key={subject.id} className={cn("space-y-3 rounded-lg border p-3 transition", checked ? "border-primary bg-primary/5" : "bg-background")}><button type="button" aria-pressed={checked} onClick={() => { setSelectedSubjectIds((current) => checked ? current.filter((id) => id !== subject.id) : [...current, subject.id]); if (checked) setSubjectTeachers((current) => ({ ...current, [subject.id]: "" })); }} className="flex w-full items-center gap-2 text-start text-sm"><span className={cn("grid h-5 w-5 shrink-0 place-items-center rounded border", checked ? "border-primary bg-primary text-primary-foreground" : "border-input")}><Check className={cn("h-3.5 w-3.5", checked ? "opacity-100" : "opacity-0")}/></span><span className="font-medium">{subject.name}</span></button>{checked && <AdminSearchableSelect label="المعلم" value={subjectTeachers[subject.id] || ""} placeholder="اختر المعلم" options={eligibleTeachers.map((teacher) => ({ value: teacher.teacherId!, label: teacher.fullName || teacher.email || teacher.teacherId!, searchText: teacher.email }))} onChange={(value) => setSubjectTeachers((current) => ({ ...current, [subject.id]: value || "" }))} noOptionsLabel="لا يوجد معلمون مؤهلون لهذا المنهج." searchPlaceholder="ابحث باسم المعلم أو البريد" />}</div>})}</div>}</div>
      </>}
      {error && <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
      <div className="flex flex-wrap gap-2 border-t pt-5"><Button onClick={submit} disabled={loading || saving}>{saving ? <Loader2 className="ml-2 h-4 w-4 animate-spin"/> : <UsersRound className="ml-2 h-4 w-4"/>}{classroomKind === "shared" ? "إنشاء ومزامنة الطلاب" : "إنشاء الفصل"}</Button><Button variant="outline" onClick={reset} disabled={saving}>إلغاء</Button></div>
    </CardContent>
  </Card>;
}
