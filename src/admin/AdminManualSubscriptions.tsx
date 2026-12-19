import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import DashboardLayout from "@/layouts/DashboardLayout";
import { listAdminStudents, type AdminStudent } from "@/api/adminStudentsApi";
import { createAdminParent, listAdminParents } from "@/api/adminParentsApi";
import { adminSubscriptionsApi } from "@/api/adminSubscriptionsApi";
import { adminManualSubscriptionsApi, type ManualPaymentFields } from "@/api/adminManualSubscriptionsApi";
import { catalogApi } from "@/api/catalogApi";
import type { PackageOption } from "@/api/catalogApi";
import { ApiError } from "@/api/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import AdminSearchableSelect from "@/components/admin/AdminSearchableSelect";

const errorText = (error: unknown) => error instanceof ApiError ? error.message : "تعذر تنفيذ العملية.";
const id = (value?: { id?: string } | null) => value?.id || "";

type SelectOption = { value: string; label: string; searchText?: string };

const packageTypeLabel = (item: PackageOption) => item.type === "hours"
  ? `باقة ساعات${item.hours ? ` (${item.hours} ساعة)` : ""}`
  : `باقة شهرية${item.months ? ` (${item.months} شهر)` : ""}`;
const packageScopeLabel = (item: PackageOption) => item.accessScope === "single_subject" ? "مادة واحدة" : item.accessScope === "shared_subjects" ? "مواد مشتركة" : "كل المواد";
const packageLabel = (item: PackageOption) => `${item.name} — ${packageTypeLabel(item)} — ${packageScopeLabel(item)} — ${item.price} ${item.currency}`;

const RequiredLabel = ({ children }: { children: React.ReactNode }) => <Label>{children}<span className="mr-1 text-destructive" aria-hidden="true">*</span></Label>;

const StyledSelect = ({ label, value, onChange, options, disabled = false, required = true }: { label: string; value: string; onChange: (value: string) => void; options: SelectOption[]; disabled?: boolean; required?: boolean }) => (
  <AdminSearchableSelect
    label={label}
    value={value}
    options={options}
    placeholder="اختر..."
    searchPlaceholder={`ابحث في ${label}...`}
    emptyLabel="لا توجد نتائج مطابقة."
    onChange={(next) => next && onChange(next)}
    disabled={disabled}
    required={required}
  />
);

const PaymentFields = ({ value, onChange }: { value: ManualPaymentFields; onChange: (value: ManualPaymentFields) => void }) => (
  <div className="grid gap-4 md:grid-cols-2">
    <StyledSelect label="طريقة الدفع" value={value.method} onChange={(method) => onChange({ ...value, method: method as ManualPaymentFields["method"] })} options={[
      { value: "cash", label: "كاش" }, { value: "bank_transfer", label: "تحويل بنكي" }, { value: "instapay", label: "InstaPay" }, { value: "wallet", label: "محفظة" }, { value: "other", label: "أخرى" },
    ]} />
    <div className="space-y-1.5"><Label>رقم مرجع العملية (اختياري)</Label><Input value={value.referenceNumber || ""} onChange={(event) => onChange({ ...value, referenceNumber: event.target.value })} placeholder="مثال: TRANSFER-123" /></div>
    <div className="space-y-1.5"><Label>صورة الإيصال (اختياري)</Label><Input type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => onChange({ ...value, receiptImage: event.target.files?.[0] })} /></div>
    <div className="space-y-1.5"><Label>ملاحظات</Label><Input value={value.notes || ""} onChange={(event) => onChange({ ...value, notes: event.target.value })} /></div>
  </div>
);

const initialPayment = (): ManualPaymentFields => ({ method: "bank_transfer", referenceNumber: "", notes: "" });

export default function AdminManualSubscriptions() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get("tab");
  const [tab, setTab] = useState(initialTab === "new" || initialTab === "add-subject" ? initialTab : "renew");
  const [busy, setBusy] = useState(false);
  const [payment, setPayment] = useState(initialPayment);
  const studentsQuery = useQuery({ queryKey: ["manual-students"], queryFn: () => listAdminStudents({ limit: 100, registrationStatus: "approved" }) });
  const parentsQuery = useQuery({ queryKey: ["manual-parents"], queryFn: () => listAdminParents({ limit: 100 }) });
  const curriculaQuery = useQuery({ queryKey: ["manual-curricula"], queryFn: () => catalogApi.curriculums() });

  const [studentId, setStudentId] = useState(searchParams.get("studentId") || "");
  const selectedStudent = studentsQuery.data?.data.find((student) => student.id === studentId);
  const renewalCurriculumId = id(selectedStudent?.curriculum);
  const renewalPackagesQuery = useQuery({ queryKey: ["manual-renewal-packages", renewalCurriculumId], queryFn: () => catalogApi.packages(renewalCurriculumId, { isActive: true }), enabled: Boolean(renewalCurriculumId) });
  const subscriptionsQuery = useQuery({ queryKey: ["manual-renewal-subscriptions", studentId], queryFn: () => adminSubscriptionsApi.list({ student: studentId, limit: 100 }), enabled: Boolean(studentId) });
  const [renewPackageId, setRenewPackageId] = useState("");
  const [sourceSubscriptionId, setSourceSubscriptionId] = useState("");
  const selectedRenewPackage = renewalPackagesQuery.data?.data.find((item) => item.id === renewPackageId);

  const [parentId, setParentId] = useState("");
  const [parentMode, setParentMode] = useState<"existing" | "new">("existing");
  const [newParent, setNewParent] = useState({ fullName: "", email: "", phone: "", whatsappNumber: "", password: "12345678" });
  const [curriculumId, setCurriculumId] = useState("");
  const [gradeId, setGradeId] = useState("");
  const [packageId, setPackageId] = useState("");
  const [subjectIds, setSubjectIds] = useState<string[]>([]);
  const [subjectPackageIds, setSubjectPackageIds] = useState<Record<string, string>>({});
  const [student, setStudent] = useState({ fullName: "", email: "", password: "12345678" });
  const gradesQuery = useQuery({ queryKey: ["manual-grades", curriculumId], queryFn: () => catalogApi.grades(curriculumId), enabled: Boolean(curriculumId) });
  const subjectsQuery = useQuery({ queryKey: ["manual-subjects", gradeId], queryFn: () => catalogApi.subjects(gradeId), enabled: Boolean(gradeId) });
  const packagesQuery = useQuery({ queryKey: ["manual-packages", curriculumId], queryFn: () => catalogApi.packages(curriculumId, { isActive: true }), enabled: Boolean(curriculumId) });
  const selectedCurriculum = curriculaQuery.data?.data.find((item) => item.id === curriculumId);
  const selectedPackage = packagesQuery.data?.data.find((item) => item.id === packageId);
  const requiresSubjectPackages = selectedCurriculum?.registrationMode === "gulf" && selectedPackage?.accessScope === "single_subject";
  const privatePackageOptions = (packagesQuery.data?.data || []).filter((item) => item.type === "hours" && item.accessScope === "single_subject" && (!selectedPackage?.currency || item.currency === selectedPackage.currency));
  const allSubjectPackagesSelected = !requiresSubjectPackages || subjectIds.every((subjectId) => Boolean(subjectPackageIds[subjectId]));
  const newParentComplete = Object.values(newParent).every((value) => value.trim().length > 0) && newParent.password.length >= 8;

  useEffect(() => { setRenewPackageId(""); setSourceSubscriptionId(""); }, [studentId]);
  useEffect(() => { setGradeId(""); setPackageId(""); setSubjectIds([]); setSubjectPackageIds({}); }, [curriculumId]);
  useEffect(() => { setSubjectIds([]); setSubjectPackageIds({}); }, [gradeId]);
  useEffect(() => {
    if (!requiresSubjectPackages || !packageId) return;
    setSubjectPackageIds((current) => Object.fromEntries(subjectIds.map((subjectId) => [subjectId, current[subjectId] || packageId])));
  }, [packageId, requiresSubjectPackages, subjectIds]);
  const eligibleSubscriptions = useMemo(() => subscriptionsQuery.data?.data.filter((item) => selectedRenewPackage?.accessScope !== "single_subject" || (item.accessScope === "single_subject" && Number(item.remainingHours || 0) <= 0 && item.status !== "cancelled")) || [], [subscriptionsQuery.data, selectedRenewPackage]);

  const studentCurriculum = curriculaQuery.data?.data.find((item) => item.id === renewalCurriculumId);
  const studentGradeId = id(selectedStudent?.grade);
  const studentSubjectsQuery = useQuery({ queryKey: ["manual-subjects", studentGradeId], queryFn: () => catalogApi.subjects(studentGradeId), enabled: Boolean(studentGradeId) });
  const enrolledSubjectIds = useMemo(() => new Set((selectedStudent?.subjects || []).map((item) => id(item))), [selectedStudent]);
  const hasActiveSharedSubscription = Boolean(subscriptionsQuery.data?.data.some((item) => item.accessScope === "shared_subjects" && item.status === "active"));
  const [addSubjectIds, setAddSubjectIds] = useState<string[]>([]);
  const [addPackageId, setAddPackageId] = useState("");
  const [addToShared, setAddToShared] = useState(false);
  const [requestNotes, setRequestNotes] = useState("");
  const addPackageOptions = (renewalPackagesQuery.data?.data || []).filter((item) => item.type === "hours" && item.accessScope === "single_subject");
  const addPackage = addPackageOptions.find((item) => item.id === addPackageId);
  const isEgyptianStudent = studentCurriculum?.registrationMode === "egyptian";
  useEffect(() => { setAddSubjectIds([]); setAddPackageId(""); setAddToShared(false); setRequestNotes(""); }, [studentId]);

  const resetPayment = () => setPayment(initialPayment());
  const submitRenewal = async (event: React.FormEvent) => {
    event.preventDefault(); setBusy(true);
    try {
      await adminManualSubscriptionsApi.renew({ studentId, packageId: renewPackageId, ...(sourceSubscriptionId ? { subscriptionId: sourceSubscriptionId } : {}) }, payment);
      toast.success("تم تجديد الاشتراك وتسجيل الدفع اليدوي بنجاح.");
      resetPayment(); await Promise.all([subscriptionsQuery.refetch(), studentsQuery.refetch()]);
      navigate(`/admin/students/${encodeURIComponent(studentId)}`, { state: { returnTo: "/admin/manual-subscriptions" } });
    } catch (error) { toast.error(errorText(error)); } finally { setBusy(false); }
  };
  const submitAddSubjects = async (event: React.FormEvent) => {
    event.preventDefault(); setBusy(true);
    try {
      await adminManualSubscriptionsApi.addSubjects({
        studentId,
        subjectIds: addSubjectIds,
        ...(addToShared ? { addToSharedSubscription: true } : { packageId: addPackageId }),
        requestNotes: requestNotes.trim() || undefined,
      }, payment);
      toast.success(addToShared ? "تمت إضافة المواد على الاشتراك المشترك وإرسالها لإسناد المدرس." : "تم تسجيل الدفع وإضافة المواد للطالب، وأُرسلت لإسناد المدرس.");
      resetPayment(); setAddSubjectIds([]); setRequestNotes("");
      await Promise.all([subscriptionsQuery.refetch(), studentsQuery.refetch()]);
      navigate(`/admin/students/${encodeURIComponent(studentId)}`, { state: { returnTo: "/admin/manual-subscriptions?tab=add-subject" } });
    } catch (error) { toast.error(errorText(error)); } finally { setBusy(false); }
  };
  const submitRegistration = async (event: React.FormEvent) => {
    event.preventDefault(); setBusy(true);
    try {
      let resolvedParentId = parentId;
      if (parentMode === "new") {
        const createdParent = await createAdminParent(newParent);
        if (!createdParent.id) throw new Error("PARENT_PROFILE_NOT_FOUND");
        resolvedParentId = createdParent.id;
        setParentId(createdParent.id);
        setParentMode("existing");
        await parentsQuery.refetch();
        toast.success("تم إنشاء ولي الأمر وتفعيله.");
      }
      const packageSelection = requiresSubjectPackages
        ? { items: subjectIds.map((subjectId) => ({ subjectId, packageId: subjectPackageIds[subjectId] })) }
        : { packageId };
      const result = await adminManualSubscriptionsApi.register({ parentId: resolvedParentId, curriculum: curriculumId, ...packageSelection, student: { ...student, grade: gradeId, subjects: subjectIds } }, payment);
      toast.success("تم إنشاء الطالب وتفعيل اشتراكه بنجاح.");
      setStudent({ fullName: "", email: "", password: "12345678" }); resetPayment(); await studentsQuery.refetch();
      const response = result.data as { studentId?: string; student?: string | { id?: string; _id?: string } };
      const createdStudentId = response.studentId || (typeof response.student === "string" ? response.student : response.student?.id || response.student?._id);
      navigate(createdStudentId ? `/admin/students/${encodeURIComponent(createdStudentId)}` : "/admin/students", { state: { returnTo: "/admin/manual-subscriptions" } });
    } catch (error) { toast.error(errorText(error)); } finally { setBusy(false); }
  };

  return <DashboardLayout><div className="mx-auto max-w-5xl space-y-5" dir="rtl">
    <div><h1 className="text-3xl font-bold">الاشتراكات اليدوية</h1><p className="mt-1 text-muted-foreground">إنشاء طالب، تجديد اشتراك، أو إضافة مادة لطالب موجود بعد تحصيل الدفع خارج المنصة.</p><p className="mt-1 text-xs text-muted-foreground"><span className="text-destructive">*</span> حقل مطلوب</p></div>
    <Tabs value={tab} onValueChange={(value) => { setTab(value); resetPayment(); }}><TabsList className="grid w-full grid-cols-3"><TabsTrigger value="renew">تجديد طالب موجود</TabsTrigger><TabsTrigger value="add-subject">إضافة مادة لطالب</TabsTrigger><TabsTrigger value="new">إنشاء طالب جديد</TabsTrigger></TabsList>
      <TabsContent value="renew"><Card><CardHeader><CardTitle>تجديد اشتراك</CardTitle></CardHeader><CardContent><form className="space-y-5" onSubmit={submitRenewal}>
        <div className="grid gap-4 md:grid-cols-2"><StyledSelect label="الطالب" value={studentId} onChange={setStudentId} disabled={studentsQuery.isLoading} options={(studentsQuery.data?.data || []).map((item) => ({ value: item.id, label: `${item.user?.fullName} — ${item.user?.email}` }))} />
        <StyledSelect label="الباقة الجديدة" value={renewPackageId} onChange={setRenewPackageId} disabled={!studentId || renewalPackagesQuery.isLoading} options={(renewalPackagesQuery.data?.data || []).map((item) => ({ value: item.id, label: packageLabel(item) }))} /></div>
        {selectedRenewPackage?.accessScope === "single_subject" && <StyledSelect label="اشتراك الساعات المنتهي" value={sourceSubscriptionId} onChange={setSourceSubscriptionId} disabled={subscriptionsQuery.isLoading} options={eligibleSubscriptions.map((item) => ({ value: item.id, label: `${item.subject?.name || "مادة"} — المتبقي ${item.remainingHours ?? 0} ساعة` }))} />}
        <PaymentFields value={payment} onChange={setPayment}/><Button disabled={busy || !studentId || !renewPackageId || (selectedRenewPackage?.accessScope === "single_subject" && !sourceSubscriptionId)} type="submit">{busy ? "جارٍ التنفيذ..." : "تأكيد الدفع وتجديد الاشتراك"}</Button>
      </form></CardContent></Card></TabsContent>
      <TabsContent value="add-subject"><Card><CardHeader><CardTitle>إضافة مادة لطالب موجود</CardTitle></CardHeader><CardContent><form className="space-y-5" onSubmit={submitAddSubjects}>
        <StyledSelect label="الطالب" value={studentId} onChange={setStudentId} disabled={studentsQuery.isLoading} options={(studentsQuery.data?.data || []).map((item) => ({ value: item.id || "", label: `${item.user?.fullName} — ${item.user?.email}` }))} />
        {selectedStudent && <p className="text-sm text-muted-foreground">المنهج: {selectedStudent.curriculum?.name || "—"} — الصف: {selectedStudent.grade?.name || "—"}</p>}
        {studentId && <div className="space-y-2"><RequiredLabel>المواد المراد إضافتها</RequiredLabel><div className="grid gap-2 rounded-md border p-3 sm:grid-cols-2">{studentSubjectsQuery.isLoading ? <span className="text-sm text-muted-foreground">جارٍ التحميل...</span> : (studentSubjectsQuery.data?.data || []).map((subject) => {
          const enrolled = enrolledSubjectIds.has(subject.id);
          return <label key={subject.id} className={`flex items-center gap-2 ${enrolled ? "opacity-50" : ""}`}><input type="checkbox" disabled={enrolled} checked={addSubjectIds.includes(subject.id)} onChange={(event) => setAddSubjectIds((current) => event.target.checked ? [...current, subject.id] : current.filter((value) => value !== subject.id))}/><span>{subject.name}{enrolled ? " (مسجّلة)" : ""}</span></label>;
        })}</div></div>}
        {studentId && hasActiveSharedSubscription && <label className="flex items-center gap-2 rounded-md border bg-muted/20 p-3"><input type="checkbox" checked={addToShared} onChange={(event) => setAddToShared(event.target.checked)} /><span>إضافتها على اشتراك المواد المشتركة الفعّال للطالب (بدون دفع جديد)</span></label>}
        {studentId && !addToShared && <StyledSelect label="باقة الساعات لكل مادة" value={addPackageId} onChange={setAddPackageId} disabled={renewalPackagesQuery.isLoading} options={addPackageOptions.map((item) => ({ value: item.id, label: packageLabel(item) }))} />}
        {addPackage && addSubjectIds.length > 1 && <p className="text-sm text-muted-foreground">الإجمالي: {addPackage.price * addSubjectIds.length} {addPackage.currency} ({addSubjectIds.length} مواد)</p>}
        <div className="space-y-1.5"><Label>ملاحظات طلب المادة (اختياري)</Label><Input value={requestNotes} onChange={(event) => setRequestNotes(event.target.value)} placeholder="مثال: يفضّل مواعيد مسائية" /></div>
        {!addToShared && <>{isEgyptianStudent && <p className="text-sm text-amber-700">صورة الإيصال مطلوبة لطلاب المنهج المصري.</p>}<PaymentFields value={payment} onChange={setPayment}/></>}
        <Button disabled={busy || !studentId || addSubjectIds.length === 0 || (!addToShared && (!addPackageId || (isEgyptianStudent && !payment.receiptImage)))} type="submit">{busy ? "جارٍ التنفيذ..." : addToShared ? "إضافة المواد" : "تأكيد الدفع وإضافة المواد"}</Button>
      </form></CardContent></Card></TabsContent>
      <TabsContent value="new"><Card><CardHeader><CardTitle>إنشاء طالب واشتراك</CardTitle></CardHeader><CardContent><form className="space-y-5" onSubmit={submitRegistration}>
        <div className="space-y-3 md:col-span-2"><RequiredLabel>ولي الأمر</RequiredLabel><div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1"><Button type="button" variant={parentMode === "existing" ? "secondary" : "ghost"} onClick={() => setParentMode("existing")}>اختيار ولي أمر موجود</Button><Button type="button" variant={parentMode === "new" ? "secondary" : "ghost"} onClick={() => setParentMode("new")}>إضافة ولي أمر جديد</Button></div>{parentMode === "existing" ? <StyledSelect label="ولي الأمر الموجود" value={parentId} onChange={setParentId} disabled={parentsQuery.isLoading} options={(parentsQuery.data?.data || []).map((item) => ({ value: item.id, label: `${item.user?.fullName} — ${item.user?.email}`, searchText: `${item.user?.fullName || ""} ${item.user?.email || ""}` }))} /> : <div className="grid gap-4 rounded-md border bg-muted/20 p-4 md:grid-cols-2"><div className="space-y-1.5"><RequiredLabel>اسم ولي الأمر</RequiredLabel><Input required value={newParent.fullName} onChange={(event) => setNewParent({ ...newParent, fullName: event.target.value })} /></div><div className="space-y-1.5"><RequiredLabel>بريد ولي الأمر</RequiredLabel><Input required type="email" value={newParent.email} onChange={(event) => setNewParent({ ...newParent, email: event.target.value })} /></div><div className="space-y-1.5"><RequiredLabel>رقم الهاتف</RequiredLabel><Input required value={newParent.phone} onChange={(event) => setNewParent({ ...newParent, phone: event.target.value })} /></div><div className="space-y-1.5"><RequiredLabel>رقم واتساب</RequiredLabel><Input required value={newParent.whatsappNumber} onChange={(event) => setNewParent({ ...newParent, whatsappNumber: event.target.value })} /></div><div className="space-y-1.5"><RequiredLabel>كلمة مرور ولي الأمر</RequiredLabel><Input required minLength={8} value={newParent.password} onChange={(event) => setNewParent({ ...newParent, password: event.target.value })} /></div></div>}</div>
        <div className="grid gap-4 md:grid-cols-2"><StyledSelect label="المنهج" value={curriculumId} onChange={setCurriculumId} disabled={curriculaQuery.isLoading} options={(curriculaQuery.data?.data || []).map((item) => ({ value: item.id, label: item.name }))} />
        <StyledSelect label="الصف" value={gradeId} onChange={setGradeId} disabled={!curriculumId || gradesQuery.isLoading} options={(gradesQuery.data?.data || []).map((item) => ({ value: item.id, label: item.name }))} /><StyledSelect label="الباقة" value={packageId} onChange={setPackageId} disabled={!curriculumId || packagesQuery.isLoading} options={(packagesQuery.data?.data || []).map((item) => ({ value: item.id, label: packageLabel(item) }))} />
        <div className="space-y-1.5"><RequiredLabel>اسم الطالب</RequiredLabel><Input required value={student.fullName} onChange={(event) => setStudent({ ...student, fullName: event.target.value })}/></div><div className="space-y-1.5"><RequiredLabel>بريد الطالب</RequiredLabel><Input required type="email" value={student.email} onChange={(event) => setStudent({ ...student, email: event.target.value })}/></div><div className="space-y-1.5"><RequiredLabel>كلمة مرور الطالب</RequiredLabel><Input required minLength={8} value={student.password} onChange={(event) => setStudent({ ...student, password: event.target.value })}/></div></div>
        <div className="space-y-2"><RequiredLabel>المواد</RequiredLabel><div className="grid gap-2 rounded-md border p-3 sm:grid-cols-2">{subjectsQuery.data?.data.map((subject) => <label key={subject.id} className="flex items-center gap-2"><input type="checkbox" checked={subjectIds.includes(subject.id)} onChange={(event) => {
          setSubjectIds((current) => event.target.checked ? [...current, subject.id] : current.filter((value) => value !== subject.id));
          setSubjectPackageIds((current) => { const next = { ...current }; if (event.target.checked && packageId) next[subject.id] = packageId; else delete next[subject.id]; return next; });
        }}/><span>{subject.name}</span></label>)}</div></div>
        {requiresSubjectPackages && subjectIds.length > 0 && <div className="space-y-3 rounded-md border bg-muted/20 p-4"><div><Label className="text-base">باقة كل مادة</Label><p className="mt-1 text-sm text-muted-foreground">يمكنك اختيار باقة ساعات مختلفة لكل مادة، بشرط أن تكون كل الباقات بنفس العملة.</p></div><div className="grid gap-4 md:grid-cols-2">{subjectIds.map((subjectId) => {
          const subject = subjectsQuery.data?.data.find((item) => item.id === subjectId);
          return <StyledSelect key={subjectId} label={subject?.name || "المادة"} value={subjectPackageIds[subjectId] || ""} onChange={(value) => setSubjectPackageIds((current) => ({ ...current, [subjectId]: value }))} options={privatePackageOptions.map((item) => ({ value: item.id, label: packageLabel(item) }))} />;
        })}</div></div>}
        <PaymentFields value={payment} onChange={setPayment}/><Button disabled={busy || (parentMode === "existing" ? !parentId : !newParentComplete) || !curriculumId || !gradeId || !packageId || subjectIds.length === 0 || !allSubjectPackagesSelected} type="submit">{busy ? "جارٍ التنفيذ..." : "إنشاء الطالب وتفعيل الاشتراك"}</Button>
      </form></CardContent></Card></TabsContent>
    </Tabs>
  </div></DashboardLayout>;
}
