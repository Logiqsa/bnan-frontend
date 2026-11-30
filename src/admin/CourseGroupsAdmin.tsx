import { FormEvent, useEffect, useMemo, useState } from "react";
import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { toast } from "sonner";
import { coursesApi, type CourseEnrollment, type CourseGroup, type CourseGroupStatus } from "@/api/coursesApi";
import { courseError, refName } from "@/lib/courseUi";
import DashboardLayout from "@/layouts/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { classroomZoomApi } from "@/api/classroomZoomApi";
import { normalizeZoomState } from "@/admin/zoom/classroomZoomNormalization";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import CourseClassroomChat from "@/components/CourseClassroomChat";
import CourseGroupCertificatesTab from "@/admin/courseGroups/CourseGroupCertificatesTab";
import { Award, CalendarDays, Info, MessageCircle, Search, Users } from "lucide-react";

const statuses: CourseGroupStatus[] = ["draft", "open", "full", "in_progress", "completed", "closed", "cancelled"];
const idOf = (value: unknown) => typeof value === "object" && value ? String((value as { id?: string; _id?: string }).id || (value as { _id?: string })._id || "") : typeof value === "string" ? value : "";
const activeStatuses = new Set(["pending", "active", "completed"]);

export default function CourseGroupsAdmin() {
  const { courseId = "" } = useParams();
  const client = useQueryClient();
  const [name, setName] = useState(""); const [capacity, setCapacity] = useState("");
  const [editGroup, setEditGroup] = useState<CourseGroup | null>(null); const [editCapacity, setEditCapacity] = useState(""); const [moveOnIncrease, setMoveOnIncrease] = useState(false); const [moveSource, setMoveSource] = useState("");
  const [moveStudent, setMoveStudent] = useState<{ enrollment: CourseEnrollment; target: CourseGroup } | null>(null); const [moveTargetId, setMoveTargetId] = useState(""); const [deleteGroup, setDeleteGroup] = useState<CourseGroup | null>(null); const [deleteConfirmed, setDeleteConfirmed] = useState(false);
  const [studentSearch, setStudentSearch] = useState<Record<string, string>>({});
  const courseQuery = useQuery({ queryKey: ["admin-course", courseId], queryFn: () => coursesApi.getAdmin(courseId) });
  const groupsQuery = useQuery({ queryKey: ["admin-course-groups", courseId], queryFn: () => coursesApi.listGroups(courseId) });
  useEffect(() => {
    if (!groupsQuery.data?.length || !window.location.hash) return;
    requestAnimationFrame(() => document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ block: "center" }));
  }, [groupsQuery.data]);
  const enrollmentsQuery = useQuery({ queryKey: ["admin-course-enrollments", courseId], queryFn: () => coursesApi.listEnrollments(courseId) });
  const refresh = () => { void client.invalidateQueries({ queryKey: ["admin-course-groups", courseId] }); void client.invalidateQueries({ queryKey: ["admin-course-enrollments", courseId] }); };
  const create = useMutation({ mutationFn: () => coursesApi.createGroup(courseId, { name: name.trim(), capacity: Number(capacity) }), onSuccess: () => { setName(""); setCapacity(""); refresh(); toast.success("تم إنشاء المجموعة"); }, onError: (error) => toast.error(courseError(error)) });
  const updateStatus = useMutation({ mutationFn: ({ id, status }: { id: string; status: CourseGroupStatus }) => coursesApi.updateGroupStatus(id, status), onSuccess: () => refresh(), onError: (error) => toast.error(courseError(error)) });
  const updateGroup = useMutation({ mutationFn: ({ id, body }: { id: string; body: { capacity: number; moveFromGroupId?: string } }) => coursesApi.updateGroup(id, body), onSuccess: () => { setEditGroup(null); refresh(); toast.success("تم تحديث سعة المجموعة"); }, onError: (error) => toast.error(courseError(error)) });
  const move = useMutation({ mutationFn: ({ targetId, enrollmentId }: { targetId: string; enrollmentId: string }) => coursesApi.moveEnrollment(targetId, enrollmentId), onSuccess: () => { setMoveStudent(null); refresh(); toast.success("تم نقل الطالب"); }, onError: (error) => toast.error(courseError(error)) });
  const remove = useMutation({ mutationFn: ({ id, force }: { id: string; force: boolean }) => coursesApi.deleteGroup(id, force), onSuccess: () => { setDeleteGroup(null); setDeleteConfirmed(false); refresh(); toast.success("تم حذف المجموعة"); }, onError: (error) => toast.error(courseError(error)) });
  const submit = (event: FormEvent) => { event.preventDefault(); if (name.trim() && Number(capacity) >= 1) create.mutate(); };
  const groups = groupsQuery.data || []; const enrollments = enrollmentsQuery.data?.enrollments || [];
  const classroomIds = groups.map((group) => idOf(group.classroom)).filter(Boolean);
  const classroomQueries = useQueries({ queries: classroomIds.map((classroomId) => ({ queryKey: ["course-group-classroom", classroomId], queryFn: () => classroomZoomApi.getClassroom(classroomId), staleTime: 30_000 })) });
  const certificateQueries = useQueries({ queries: groups.map((group) => ({ queryKey: ["course-group-certificates", group.id], queryFn: () => coursesApi.listGroupCertificates(group.id) })) });
  const classroomDetails = new Map(classroomIds.map((id, index) => [id, classroomQueries[index]?.data?.data]));
  const certificatesByGroup = new Map(groups.map((group, index) => [group.id, certificateQueries[index]?.data || []]));
  const certificatesLoading = new Map(groups.map((group, index) => [group.id, Boolean(certificateQueries[index]?.isLoading)]));
  const studentsInGroup = (groupId: string) => enrollments.filter((item) => idOf(item.group) === groupId && activeStatuses.has(item.status));
  const sourceGroups = useMemo(() => groups.filter((group) => group.id !== editGroup?.id && studentsInGroup(group.id).length > 0), [groups, enrollments, editGroup]);

  return <DashboardLayout><div dir="rtl" className="mx-auto w-full max-w-6xl space-y-5 text-start">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><h1 className="text-2xl font-bold">مجموعات {courseQuery.data?.name || "الدورة"}</h1><p className="text-sm text-muted-foreground">غيّر السعة، انقل الطلاب، أو احذف المجموعة من هنا.</p></div><Button className="self-start sm:self-auto" variant="outline" asChild><Link to={`/admin/courses/${courseId}`}>تفاصيل الدورة</Link></Button></div>
    {courseQuery.data?.groupManagementMode === "manual" && <Card><CardHeader><CardTitle>إنشاء مجموعة يدوية</CardTitle></CardHeader><CardContent><form onSubmit={submit} className="grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_10rem_auto]"><Input value={name} onChange={(event) => setName(event.target.value)} placeholder="اسم المجموعة" required/><Input type="number" min="1" value={capacity} onChange={(event) => setCapacity(event.target.value)} placeholder="السعة" required/><Button disabled={create.isPending}>إنشاء</Button></form></CardContent></Card>}
    {groupsQuery.isLoading ? <p>جاري تحميل المجموعات...</p> : groupsQuery.error ? <p className="text-destructive">{courseError(groupsQuery.error)}</p> : !groups.length ? <Card><CardContent className="p-10 text-center text-muted-foreground">لا توجد مجموعات بعد.</CardContent></Card> : <div className="space-y-5">{groups.map((group) => {
      const classroomId = idOf(group.classroom); const classroom = typeof group.classroom === "object" ? group.classroom : null; const zoom = normalizeZoomState(classroomDetails.get(classroomId)); const groupStudents = studentsInGroup(group.id); const certificates = certificatesByGroup.get(group.id) || []; const issuedCount = certificates.filter((item) => item.status === "issued").length;
      const query = (studentSearch[group.id] || "").trim().toLocaleLowerCase(); const orderedStudents = [...groupStudents].sort((a, b) => refName(a.student || a.user).localeCompare(refName(b.student || b.user), "ar", { sensitivity: "base" })); const visibleStudents = orderedStudents.filter((item) => refName(item.student || item.user).toLocaleLowerCase().includes(query));
      return <Card id={group.id} key={group.id} className="scroll-mt-24 overflow-hidden">
        <CardHeader className="border-b bg-muted/20 pb-4"><div className="flex flex-wrap items-center justify-between gap-3"><div className="min-w-0"><CardTitle className="truncate">{group.name}</CardTitle><p className="mt-1 text-sm text-muted-foreground">{enrollmentsQuery.isLoading ? "..." : groupStudents.length} / {group.capacity} طالب · {issuedCount} شهادة صادرة</p></div><Badge>{group.status}</Badge></div></CardHeader>
        <CardContent className="pt-4"><Tabs dir="rtl" defaultValue="details" className="w-full">
          <TabsList className="mb-4 grid h-auto w-full grid-cols-2 gap-1 sm:grid-cols-4">
            <TabsTrigger value="details" className="gap-2"><Info className="h-4 w-4"/>التفاصيل</TabsTrigger>
            <TabsTrigger value="students" className="gap-2"><Users className="h-4 w-4"/>طلاب المجموعة <span className="text-xs text-muted-foreground">({groupStudents.length})</span></TabsTrigger>
            <TabsTrigger value="chat" className="gap-2"><MessageCircle className="h-4 w-4"/>محادثة المجموعة</TabsTrigger>
            <TabsTrigger value="certificates" className="gap-2"><Award className="h-4 w-4"/>الشهادات</TabsTrigger>
          </TabsList>

          <TabsContent value="details" className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">الطلاب</p><p className="mt-1 text-lg font-semibold">{enrollmentsQuery.isLoading ? "..." : groupStudents.length} / {group.capacity}</p></div>
              <div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">الحالة</p><p className="mt-1 text-lg font-semibold">{group.status}</p></div>
              <div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">حساب Zoom</p><p className="mt-1 truncate text-lg font-semibold">{zoom.accountName || "—"}</p></div>
            </div>
            {group.progress && <div className="rounded-lg border p-3"><div className="mb-2 flex justify-between text-sm"><span>{group.progress.completedHours} / {group.progress.totalHours} ساعة</span><span>{group.progress.percentage}%</span></div><Progress value={group.progress.percentage}/></div>}
            {courseQuery.data?.groupManagementMode === "manual" && <div className="space-y-1"><p className="text-sm font-medium">تغيير حالة المجموعة</p><Select value={group.status} onValueChange={(status) => updateStatus.mutate({ id: group.id, status: status as CourseGroupStatus })} disabled={updateStatus.isPending}><SelectTrigger className="sm:w-64"><SelectValue/></SelectTrigger><SelectContent>{statuses.map((status) => <SelectItem key={status} value={status}>{status}</SelectItem>)}</SelectContent></Select></div>}
            <div className="flex flex-wrap gap-2 border-t pt-4">
              {classroom && <Button variant="outline" asChild><Link to={`/admin/course-classrooms/${classroomId}/schedule?courseId=${encodeURIComponent(courseId)}&groupId=${encodeURIComponent(group.id)}`}><CalendarDays className="me-2 h-4 w-4"/>جدول الفصل: {classroom.name}</Link></Button>}
              <Button variant="outline" onClick={() => { setEditGroup(group); setEditCapacity(String(group.capacity || "")); setMoveOnIncrease(false); setMoveSource(""); }}>تعديل السعة</Button>
              <Button variant="destructive" onClick={() => { setDeleteGroup(group); setDeleteConfirmed(false); }}>حذف المجموعة</Button>
            </div>
          </TabsContent>

          <TabsContent value="students" className="space-y-3">
            {!groupStudents.length ? <p className="rounded-lg border py-10 text-center text-sm text-muted-foreground">لا يوجد طلاب في هذه المجموعة.</p> : <>
              <div className="flex items-center justify-between gap-3"><div className="relative w-full sm:w-72"><Search className="pointer-events-none absolute end-3 top-2.5 h-4 w-4 text-muted-foreground"/><Input value={studentSearch[group.id] || ""} onChange={(event) => setStudentSearch((current) => ({ ...current, [group.id]: event.target.value }))} placeholder="ابحث باسم الطالب..." className="pe-9" /></div><span className="shrink-0 text-xs text-muted-foreground">{visibleStudents.length} من {groupStudents.length}</span></div>
              <div className="max-h-96 divide-y overflow-y-auto rounded-lg border">{visibleStudents.length ? visibleStudents.map((item) => <div key={item.id} className="flex items-center justify-between gap-2 px-3 py-2 text-sm hover:bg-muted/50"><span className="min-w-0 truncate">{refName(item.student || item.user) || "طالب"}</span><Button size="sm" variant="outline" onClick={() => { setMoveStudent({ enrollment: item, target: group }); setMoveTargetId(""); }}>نقل</Button></div>) : <p className="py-6 text-center text-xs text-muted-foreground">لا توجد نتائج مطابقة</p>}</div>
            </>}
          </TabsContent>

          <TabsContent value="chat">
            {classroomId ? <CourseClassroomChat classroomId={classroomId}/> : <p className="rounded-lg border py-10 text-center text-sm text-muted-foreground">لا يوجد فصل مرتبط بهذه المجموعة بعد.</p>}
          </TabsContent>

          <TabsContent value="certificates">
            <CourseGroupCertificatesTab groupId={group.id} students={groupStudents} certificates={certificates} isLoading={Boolean(certificatesLoading.get(group.id)) || enrollmentsQuery.isLoading}/>
          </TabsContent>
        </Tabs></CardContent>
      </Card>; })}</div>}
    <Dialog open={!!editGroup} onOpenChange={(open) => !open && setEditGroup(null)}><DialogContent><DialogHeader><DialogTitle>تعديل سعة {editGroup?.name}</DialogTitle></DialogHeader><div className="space-y-4"><Input type="number" min="1" value={editCapacity} onChange={(event) => setEditCapacity(event.target.value)} /><label className="flex items-center gap-2 text-sm"><Checkbox checked={moveOnIncrease} onCheckedChange={(checked) => setMoveOnIncrease(checked === true)} /> عند زيادة السعة، انقل طلابًا من مجموعة أخرى تلقائيًا</label>{moveOnIncrease && <Select value={moveSource} onValueChange={setMoveSource}><SelectTrigger><SelectValue placeholder="اختر المجموعة المصدر" /></SelectTrigger><SelectContent>{sourceGroups.map((group) => <SelectItem key={group.id} value={group.id}>{group.name} ({studentsInGroup(group.id).length} طالب)</SelectItem>)}</SelectContent></Select>}<p className="text-xs text-muted-foreground">سيتم النقل بقدر الأماكن المتاحة فقط.</p></div><DialogFooter><Button variant="outline" onClick={() => setEditGroup(null)}>إلغاء</Button><Button disabled={updateGroup.isPending || (moveOnIncrease && !moveSource)} onClick={() => editGroup && updateGroup.mutate({ id: editGroup.id, body: { capacity: Number(editCapacity), ...(moveOnIncrease && moveSource ? { moveFromGroupId: moveSource } : {}) } })}>حفظ</Button></DialogFooter></DialogContent></Dialog>
    <Dialog open={!!moveStudent} onOpenChange={(open) => { if (!open) { setMoveStudent(null); setMoveTargetId(""); } }}><DialogContent><DialogHeader><DialogTitle>نقل الطالب إلى مجموعة أخرى</DialogTitle></DialogHeader><p className="text-sm text-muted-foreground">اختر المجموعة الجديدة، ثم اضغط «نقل الطالب» لتأكيد العملية.</p><Select value={moveTargetId} onValueChange={setMoveTargetId}><SelectTrigger><SelectValue placeholder="اختر المجموعة" /></SelectTrigger><SelectContent>{groups.filter((group) => group.id !== moveStudent?.target.id && studentsInGroup(group.id).length < (group.capacity || 0)).map((group) => <SelectItem key={group.id} value={group.id}>{group.name}</SelectItem>)}</SelectContent></Select><DialogFooter><Button variant="outline" onClick={() => { setMoveStudent(null); setMoveTargetId(""); }}>إلغاء</Button><Button disabled={!moveTargetId || move.isPending} onClick={() => moveStudent && move.mutate({ targetId: moveTargetId, enrollmentId: moveStudent.enrollment.id })}>نقل الطالب</Button></DialogFooter></DialogContent></Dialog>
    <Dialog open={!!deleteGroup} onOpenChange={(open) => !open && setDeleteGroup(null)}><DialogContent><DialogHeader><DialogTitle>تأكيد حذف المجموعة</DialogTitle></DialogHeader><p className="text-sm">{deleteGroup && studentsInGroup(deleteGroup.id).length > 0 ? `يوجد ${studentsInGroup(deleteGroup.id).length} طالب مسجل في هذه المجموعة. حذفها سيوقف وصولهم لفصلها.` : "سيتم حذف المجموعة وفصلها المرتبط نهائيًا."}</p>{deleteGroup && studentsInGroup(deleteGroup.id).length > 0 && <label className="flex items-center gap-2 text-sm"><Checkbox checked={deleteConfirmed} onCheckedChange={(checked) => setDeleteConfirmed(checked === true)} /> أفهم وأوافق على حذف المجموعة رغم وجود طلاب</label>}<DialogFooter><Button variant="outline" onClick={() => setDeleteGroup(null)}>إلغاء</Button><Button variant="destructive" disabled={!deleteGroup || (studentsInGroup(deleteGroup.id).length > 0 && !deleteConfirmed) || remove.isPending} onClick={() => deleteGroup && remove.mutate({ id: deleteGroup.id, force: studentsInGroup(deleteGroup.id).length > 0 })}>تأكيد الحذف</Button></DialogFooter></DialogContent></Dialog>
  </div></DashboardLayout>;
}
