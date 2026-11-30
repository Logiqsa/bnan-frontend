import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Award, Eye, FileText, Loader2, Search, Send, Trash2 } from "lucide-react";
import { coursesApi, type CourseEnrollment, type CourseGroupCertificate } from "@/api/coursesApi";
import { certificateFilesApi } from "@/api/certificateFilesApi";
import { useProtectedCertificateFile } from "@/hooks/useProtectedCertificateFile";
import { courseError, refName } from "@/lib/courseUi";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const refId = (value: unknown): string => {
  if (!value) return "";
  if (typeof value === "string") return value;
  const ref = value as { id?: string; _id?: string };
  return String(ref.id || ref._id || "");
};


const enrollmentUserId = (enrollment: CourseEnrollment) => {
  const student = enrollment.student;
  if (student && typeof student === "object" && student.user) return refId(student.user);
  return refId(enrollment.user);
};

const certificateId = (certificate: CourseGroupCertificate) => certificate.id || certificate._id || "";
const dateLabel = (value?: string) => (value ? new Date(value).toLocaleDateString("ar-EG", { dateStyle: "medium" }) : "—");

function CertificateStatusBadge({ certificate }: { certificate?: CourseGroupCertificate }) {
  if (!certificate) return <Badge variant="outline" className="text-muted-foreground">بدون شهادة</Badge>;
  if (certificate.status === "issued") return <Badge className="bg-emerald-600 hover:bg-emerald-600">تم الإرسال</Badge>;
  if (certificate.status === "draft") return <Badge variant="secondary">مسودة</Badge>;
  return <Badge variant="destructive">ملغاة</Badge>;
}

function CertificateViewerDialog({ certificate, studentName, onClose }: { certificate: CourseGroupCertificate | null; studentName: string; onClose: () => void }) {
  const id = certificate ? certificateId(certificate) : "";
  const preview = useProtectedCertificateFile(id, "preview", Boolean(certificate?.previewImagePath));
  const [pdfLoading, setPdfLoading] = useState(false);

  const openPdf = async () => {
    const popup = window.open("about:blank", "_blank");
    if (!popup) {
      toast.error("تعذر فتح نافذة الشهادة. اسمح بالنوافذ المنبثقة ثم حاول مجددًا.");
      return;
    }
    setPdfLoading(true);
    try {
      const blob = await certificateFilesApi.getCertificateFile(id, "pdf");
      const objectUrl = URL.createObjectURL(blob);
      popup.location.href = objectUrl;
      window.setTimeout(() => URL.revokeObjectURL?.(objectUrl), 60_000);
    } catch {
      if (!popup.closed) popup.close();
      toast.error("تعذر تحميل ملف الشهادة. حاول مرة أخرى.");
    } finally {
      setPdfLoading(false);
    }
  };

  return (
    <Dialog open={!!certificate} onOpenChange={(open) => !open && onClose()}>
      <DialogContent dir="rtl" className="max-w-3xl">
        <DialogHeader><DialogTitle className="flex items-center gap-2"><Award className="h-5 w-5" />شهادة {studentName}</DialogTitle></DialogHeader>
        {certificate && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
              <CertificateStatusBadge certificate={certificate} />
              <span className="text-muted-foreground">رقم الشهادة: <span className="font-mono text-foreground">{certificate.certificateNumber}</span></span>
              {certificate.issuedAt && <span className="text-muted-foreground">تاريخ الإرسال: {dateLabel(certificate.issuedAt)}</span>}
            </div>
            {certificate.previewImagePath ? (
              preview.isLoading ? (
                <div className="flex h-72 items-center justify-center rounded-xl border bg-muted/30"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
              ) : preview.error ? (
                <div className="grid gap-2 rounded-xl border bg-muted/20 p-4 text-sm text-destructive" role="alert">
                  <p>تعذر تحميل المعاينة.</p>
                  <Button type="button" variant="outline" size="sm" className="justify-self-start" onClick={preview.retry}>إعادة المحاولة</Button>
                </div>
              ) : preview.url ? (
                <img src={preview.url} alt={`معاينة شهادة ${studentName}`} className="max-h-[60vh] w-full rounded-xl border bg-muted object-contain" />
              ) : null
            ) : (
              <p className="rounded-xl border bg-muted/20 p-6 text-center text-sm text-muted-foreground">لا توجد معاينة لهذه الشهادة.</p>
            )}
            {certificate.status === "issued" && certificate.pdfPath && (
              <Button type="button" onClick={() => void openPdf()} disabled={pdfLoading}>
                {pdfLoading ? <Loader2 className="me-2 h-4 w-4 animate-spin" /> : <FileText className="me-2 h-4 w-4" />}فتح ملف PDF
              </Button>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export default function CourseGroupCertificatesTab({
  groupId,
  students,
  certificates,
  isLoading,
}: {
  groupId: string;
  students: CourseEnrollment[];
  certificates: CourseGroupCertificate[];
  isLoading: boolean;
}) {
  const client = useQueryClient();
  const [search, setSearch] = useState("");
  const [viewing, setViewing] = useState<{ certificate: CourseGroupCertificate; name: string } | null>(null);
  const queryKey = ["course-group-certificates", groupId];
  const setCertificates = (data: CourseGroupCertificate[]) => client.setQueryData(queryKey, data);

  const byRecipient = useMemo(() => new Map(certificates.map((item) => [refId(item.recipient), item])), [certificates]);
  const rows = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return students
      .map((enrollment) => ({ enrollment, name: refName(enrollment.student || enrollment.user) || "طالب", certificate: byRecipient.get(enrollmentUserId(enrollment)) }))
      .filter((row) => row.name.toLocaleLowerCase().includes(query))
      .sort((a, b) => a.name.localeCompare(b.name, "ar", { sensitivity: "base" }));
  }, [students, byRecipient, search]);

  const draftCount = certificates.filter((item) => item.status === "draft").length;
  const issuedCount = certificates.filter((item) => item.status === "issued").length;
  const missingCount = students.filter((item) => !byRecipient.has(enrollmentUserId(item))).length;

  const createAll = useMutation({ mutationFn: () => coursesApi.createGroupCertificateDrafts(groupId), onSuccess: (data) => { setCertificates(data); toast.success("تم إنشاء الشهادات كمسودات"); }, onError: (error) => toast.error(courseError(error)) });
  const issueAll = useMutation({ mutationFn: () => coursesApi.issueGroupCertificates(groupId), onSuccess: (data) => { setCertificates(data); toast.success("تم إرسال الشهادات للطلاب"); }, onError: (error) => toast.error(courseError(error)) });
  const draftOne = useMutation({ mutationFn: (enrollmentId: string) => coursesApi.createGroupStudentCertificateDraft(groupId, enrollmentId), onSuccess: (data) => { setCertificates(data); toast.success("تم إنشاء مسودة الشهادة"); }, onError: (error) => toast.error(courseError(error)) });
  const issueOne = useMutation({ mutationFn: (enrollmentId: string) => coursesApi.issueGroupStudentCertificate(groupId, enrollmentId), onSuccess: (data) => { setCertificates(data); toast.success("تم إرسال الشهادة للطالب"); }, onError: (error) => toast.error(courseError(error)) });
  const [confirmDelete, setConfirmDelete] = useState<{ certificateId: string; name: string } | "all" | null>(null);
  const deleteOne = useMutation({ mutationFn: (id: string) => coursesApi.deleteGroupDraftCertificate(groupId, id), onSuccess: (data) => { setCertificates(data); setConfirmDelete(null); toast.success("تم حذف الشهادة المسودة"); }, onError: (error) => toast.error(courseError(error)) });
  const deleteAll = useMutation({ mutationFn: () => coursesApi.deleteGroupDraftCertificates(groupId), onSuccess: (data) => { setCertificates(data); setConfirmDelete(null); toast.success("تم حذف كل الشهادات المسودة"); }, onError: (error) => toast.error(courseError(error)) });
  const busy = createAll.isPending || issueAll.isPending || draftOne.isPending || issueOne.isPending || deleteOne.isPending || deleteAll.isPending;

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-lg border bg-emerald-50 p-3 dark:bg-emerald-950/30"><p className="text-xs text-muted-foreground">تم الإرسال</p><p className="text-2xl font-bold text-emerald-700 dark:text-emerald-400">{issuedCount}</p></div>
        <div className="rounded-lg border bg-muted/30 p-3"><p className="text-xs text-muted-foreground">مسودات</p><p className="text-2xl font-bold">{draftCount}</p></div>
        <div className="rounded-lg border bg-muted/30 p-3"><p className="text-xs text-muted-foreground">بدون شهادة</p><p className="text-2xl font-bold">{missingCount}</p></div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative sm:w-72">
          <Search className="pointer-events-none absolute end-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="ابحث باسم الطالب..." className="pe-9" />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" disabled={!missingCount || busy} onClick={() => createAll.mutate()}>
            {createAll.isPending ? <Loader2 className="me-2 h-4 w-4 animate-spin" /> : <Award className="me-2 h-4 w-4" />}إنشاء مسودات للكل
          </Button>
          <Button size="sm" disabled={!draftCount || busy} onClick={() => issueAll.mutate()}>
            {issueAll.isPending ? <Loader2 className="me-2 h-4 w-4 animate-spin" /> : <Send className="me-2 h-4 w-4" />}إرسال كل المسودات ({draftCount})
          </Button>
          <Button size="sm" variant="destructive" disabled={!draftCount || busy} onClick={() => setConfirmDelete("all")}>
            <Trash2 className="me-2 h-4 w-4" />حذف كل المسودات
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      ) : !students.length ? (
        <p className="rounded-lg border py-10 text-center text-sm text-muted-foreground">لا يوجد طلاب في هذه المجموعة.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-start">الطالب</TableHead>
                <TableHead className="text-start">حالة الشهادة</TableHead>
                <TableHead className="text-start">تاريخ الإرسال</TableHead>
                <TableHead className="text-start">الإجراءات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length ? rows.map(({ enrollment, name, certificate }) => {
                const drafting = draftOne.isPending && draftOne.variables === enrollment.id;
                const sending = issueOne.isPending && issueOne.variables === enrollment.id;
                return (
                  <TableRow key={enrollment.id}>
                    <TableCell className="font-medium">{name}</TableCell>
                    <TableCell><CertificateStatusBadge certificate={certificate} /></TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-muted-foreground">{dateLabel(certificate?.issuedAt)}</TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-2">
                        {!certificate && (
                          <Button size="sm" variant="outline" disabled={busy} onClick={() => draftOne.mutate(enrollment.id)}>
                            {drafting ? <Loader2 className="me-2 h-4 w-4 animate-spin" /> : <Award className="me-2 h-4 w-4" />}إنشاء مسودة
                          </Button>
                        )}
                        {certificate?.status === "draft" && (
                          <Button size="sm" disabled={busy} onClick={() => issueOne.mutate(enrollment.id)}>
                            {sending ? <Loader2 className="me-2 h-4 w-4 animate-spin" /> : <Send className="me-2 h-4 w-4" />}إرسال الشهادة
                          </Button>
                        )}
                        {certificate && (
                          <Button size="sm" variant="outline" onClick={() => setViewing({ certificate, name })}>
                            <Eye className="me-2 h-4 w-4" />عرض
                          </Button>
                        )}
                        {certificate?.status === "draft" && (
                          <Button size="sm" variant="ghost" className="text-destructive hover:bg-destructive/10 hover:text-destructive" disabled={busy} aria-label={`حذف مسودة شهادة ${name}`} onClick={() => setConfirmDelete({ certificateId: certificateId(certificate), name })}>
                            <Trash2 className="me-2 h-4 w-4" />حذف
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              }) : (
                <TableRow><TableCell colSpan={4} className="py-8 text-center text-sm text-muted-foreground">لا توجد نتائج مطابقة</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={!!confirmDelete} onOpenChange={(open) => !open && !deleteOne.isPending && !deleteAll.isPending && setConfirmDelete(null)}>
        <DialogContent dir="rtl">
          <DialogHeader><DialogTitle>تأكيد حذف {confirmDelete === "all" ? "كل المسودات" : "الشهادة المسودة"}</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">
            {confirmDelete === "all"
              ? `سيتم حذف ${draftCount} شهادة مسودة في هذه المجموعة. الشهادات الصادرة لن تتأثر.`
              : `سيتم حذف مسودة شهادة ${confirmDelete?.name || "الطالب"}. يمكنك إنشاؤها مرة أخرى لاحقًا.`}
          </p>
          <DialogFooter>
            <Button variant="outline" disabled={deleteOne.isPending || deleteAll.isPending} onClick={() => setConfirmDelete(null)}>إلغاء</Button>
            <Button variant="destructive" disabled={deleteOne.isPending || deleteAll.isPending} onClick={() => { if (confirmDelete === "all") deleteAll.mutate(); else if (confirmDelete) deleteOne.mutate(confirmDelete.certificateId); }}>
              {(deleteOne.isPending || deleteAll.isPending) ? <Loader2 className="me-2 h-4 w-4 animate-spin" /> : <Trash2 className="me-2 h-4 w-4" />}تأكيد الحذف
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <CertificateViewerDialog certificate={viewing?.certificate || null} studentName={viewing?.name || ""} onClose={() => setViewing(null)} />
    </div>
  );
}
