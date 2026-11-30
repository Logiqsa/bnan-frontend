import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus, Loader2, X } from "lucide-react";
import { supervisorPrivateClassroomApi } from "@/api/supervisorPrivateClassroomApi";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

const entityId = (value: { id?: string; _id?: string }) => value.id || value._id || "";

export default function SupervisorPrivateClassroomCreate({ onCreated }: { onCreated: () => void }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [curriculumId, setCurriculumId] = useState("");
  const [gradeId, setGradeId] = useState("");
  const [studentId, setStudentId] = useState("");
  const [assignments, setAssignments] = useState<Array<{ subjectId: string; teacherId: string }>>([]);
  const [saving, setSaving] = useState(false);
  const options = useQuery({ queryKey: ["supervisor-private-classroom-options", curriculumId, gradeId], queryFn: () => supervisorPrivateClassroomApi.options(curriculumId, gradeId), enabled: open });
  const data = options.data?.data;
  useEffect(() => { setGradeId(""); setStudentId(""); setAssignments([]); }, [curriculumId]);
  useEffect(() => { setStudentId(""); setAssignments([]); }, [gradeId]);
  const addSubject = () => { const subject = data?.subjects.find((item) => !assignments.some((row) => row.subjectId === item.id)); if (subject) setAssignments((rows) => [...rows, { subjectId: subject.id, teacherId: "" }]); };
  const submit = async () => {
    if (!name.trim() || !curriculumId || !gradeId || !studentId || !assignments.length || assignments.some((item) => !item.teacherId)) { toast.error("أكمل اسم الفصل والطالب والمعلم لكل مادة."); return; }
    setSaving(true);
    try { await supervisorPrivateClassroomApi.create({ name: name.trim(), curriculumId, gradeId, studentId, assignments }); toast.success("تم إنشاء الفصل الخاص وإضافة الطالب والمواد والمعلمين."); setOpen(false); setName(""); setCurriculumId(""); onCreated(); }
    catch (error) { toast.error((error as Error).message || "تعذر إنشاء الفصل الخاص."); }
    finally { setSaving(false); }
  };
  if (!open) return <Button className="gap-2" onClick={() => setOpen(true)}><Plus className="h-4 w-4"/>إنشاء فصل خاص</Button>;
  return <Card className="border-primary/30"><CardHeader className="flex-row items-center justify-between space-y-0"><CardTitle>إنشاء فصل خاص</CardTitle><Button size="icon" variant="ghost" onClick={() => setOpen(false)}><X className="h-4 w-4"/></Button></CardHeader><CardContent className="space-y-4">
    <div className="grid gap-3 md:grid-cols-2"><label className="text-sm font-semibold">اسم الفصل<Input className="mt-2" value={name} onChange={(event) => setName(event.target.value)} placeholder="مثال: فصل سمر الخاص"/></label><label className="text-sm font-semibold">المنهج<select className="mt-2 h-10 w-full rounded-md border bg-background px-3" value={curriculumId} onChange={(event) => setCurriculumId(event.target.value)}><option value="">اختر المنهج</option>{(data?.curricula || []).map((item) => <option key={entityId(item)} value={entityId(item)}>{item.name}</option>)}</select></label><label className="text-sm font-semibold">الصف<select className="mt-2 h-10 w-full rounded-md border bg-background px-3" value={gradeId} disabled={!curriculumId} onChange={(event) => setGradeId(event.target.value)}><option value="">اختر الصف</option>{(data?.grades || []).map((item) => <option key={entityId(item)} value={entityId(item)}>{item.name}</option>)}</select></label><label className="text-sm font-semibold">الطالب<select className="mt-2 h-10 w-full rounded-md border bg-background px-3" value={studentId} disabled={!gradeId} onChange={(event) => setStudentId(event.target.value)}><option value="">اختر الطالب</option>{(data?.students || []).map((item) => <option key={item.id} value={item.id}>{item.fullName}</option>)}</select></label></div>
    <section className="space-y-3"><div className="flex items-center justify-between"><h3 className="font-bold">المواد والمعلمون</h3><Button size="sm" variant="outline" onClick={addSubject} disabled={!gradeId || assignments.length >= (data?.subjects.length || 0)}><Plus className="h-4 w-4"/>إضافة مادة</Button></div>{!assignments.length ? <p className="rounded-lg border border-dashed p-5 text-center text-sm text-muted-foreground">أضف مادة ثم اختر معلمها.</p> : assignments.map((row, index) => <div key={row.subjectId} className="grid gap-3 rounded-lg border p-3 md:grid-cols-[1fr_1fr_auto]"><select aria-label={`المادة ${index + 1}`} className="h-10 rounded-md border bg-background px-3" value={row.subjectId} onChange={(event) => setAssignments((items) => items.map((item, itemIndex) => itemIndex === index ? { subjectId: event.target.value, teacherId: "" } : item))}>{(data?.subjects || []).filter((subject) => subject.id === row.subjectId || !assignments.some((item) => item.subjectId === subject.id)).map((subject) => <option key={subject.id} value={subject.id}>{subject.name}</option>)}</select><select aria-label={`المعلم ${index + 1}`} className="h-10 rounded-md border bg-background px-3" value={row.teacherId} onChange={(event) => setAssignments((items) => items.map((item, itemIndex) => itemIndex === index ? { ...item, teacherId: event.target.value } : item))}><option value="">اختر المعلم</option>{(data?.teachers || []).map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.fullName}</option>)}</select><Button size="icon" variant="ghost" className="text-destructive" onClick={() => setAssignments((items) => items.filter((_, itemIndex) => itemIndex !== index))}><X className="h-4 w-4"/></Button></div>)}</section>
    {options.isFetching && <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin"/>جاري تحميل الاختيارات...</p>}<div className="flex justify-end"><Button onClick={() => void submit()} disabled={saving || options.isFetching}>{saving && <Loader2 className="h-4 w-4 animate-spin"/>}إنشاء الفصل</Button></div>
  </CardContent></Card>;
}
