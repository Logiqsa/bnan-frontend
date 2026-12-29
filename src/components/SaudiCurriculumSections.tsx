import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Check, ChevronDown, Loader2, Star } from "lucide-react";
import { catalogApi, type PackageOption } from "@/api/catalogApi";
import SectionTitleAccent from "@/components/SectionTitleAccent";
import { Button } from "@/components/ui/button";
import { arabicCurrencyName } from "@/lib/currencyDisplay";
import { SAUDI_CURRICULUM_ID, saudiRegisterPath } from "@/lib/saudiCurriculum";

const money = (amount: number, currency?: string) => `${amount} ${arabicCurrencyName(currency)}`;
const subjects = [
  ["الابتدائية", "لغتي، والرياضيات، والعلوم، واللغة الإنجليزية، والدراسات الإسلامية، والتربية الفنية، والحساب الذهني، والخط. ومن الصف الرابع: الدراسات الاجتماعية، والقرآن الكريم، والتجويد، والمهارات الرقمية."],
  ["المتوسطة", "لغتي الخالدة، والرياضيات، والعلوم، واللغة الإنجليزية، والدراسات الإسلامية، والدراسات الاجتماعية، والقرآن الكريم، والتجويد، والمهارات الرقمية، واللغة الصينية، والتربية الفنية، والحساب الذهني، والخط."],
  ["الثانوية", "الرياضيات، واللغة الإنجليزية، والدراسات الإسلامية، والكيمياء، والتقنية الرقمية، والحساب الذهني، والخط. وبحسب الصف: الفيزياء، والأحياء، والذكاء الاصطناعي، والأمن السيبراني، ومواد أخرى."],
];
const packageFeatures = ["حصص مباشرة فردية", "يمكن تقسيمها على أكثر من مادة", "مدة الحصة مرنة"];
const faq: [string, ReactNode][] = [
  ["ما المواد المتاحة في المنهج السعودي؟", <>
    <p>نوفّر حصصًا في المواد الأساسية وغيرها لجميع الصفوف، من الأول الابتدائي إلى الثالث الثانوي:</p>
    <ul className="my-2 list-disc space-y-1 pr-5 marker:text-secondary">{subjects.map(([stage, list]) => <li key={stage}><strong className="text-foreground">{stage}:</strong> {list}</li>)}</ul>
    <p>كما نوفّر الاستعداد لاختبارات نافس للصفوف الثالث والسادس الابتدائي والثالث المتوسط. وتظهر لك القائمة الكاملة لمواد الصف أثناء التسجيل.</p>
  </>],
  ["كيف تتم الحصص بعد الاشتراك؟", "تُقدَّم الحصص مباشرة عن بعد مع المعلم، ويجد الطالب جدوله وواجباته في حسابه."],
  ["هل يمكن توزيع ساعات الباقة على أكثر من مادة؟", "نعم، يمكنك تقسيم ساعات الباقة على أكثر من مادة."],
  ["متى أختار المواد؟", "أثناء التسجيل: تختار الصف، ثم الباقة، ثم المواد التي تريدها من مواد الصف."],
  ["ما طرق الدفع المتاحة؟", "البطاقة البنكية، أو التقسيط مع تمارا."],
];
const H = ({ a, b, s }: { a: string; b: string; s: string }) => (
  <div className="mb-10 text-center">
    <h2 className="font-cairo text-3xl font-bold md:text-4xl">{a} <SectionTitleAccent>{b}</SectionTitleAccent></h2>
    <p className="mt-3 text-muted-foreground">{s}</p>
  </div>
);

export const SaudiPackages = () => {
  const [packages, setPackages] = useState<PackageOption[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    catalogApi.packages(SAUDI_CURRICULUM_ID)
      .then((p) => {
        setPackages(p.data.filter((pkg) => pkg.isActive !== false && pkg.price > 0).sort((a, b) => a.price - b.price));
        setStatus("ready");
      })
      .catch(() => setStatus("error"));
  }, []);

  const notice = status === "loading"
    ? <p className="flex justify-center gap-2 py-8 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" /> جاري التحميل...</p>
    : status === "error" ? <p className="py-8 text-center text-destructive">تعذر تحميل البيانات. حدّث الصفحة أو تواصل معنا.</p> : null;

  return (
    <>
      <H a="باقات" b="المنهج السعودي" s="ساعات مرنة توزعها على المواد اللي تختارها." />
      {notice}
      <div className="mx-auto grid max-w-6xl gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {packages.map((pkg) => (
          <div key={pkg.id} className={`relative flex flex-col rounded-2xl border p-6 ${pkg.isPopular ? "border-primary bg-primary text-primary-foreground" : "border-border/40 bg-card shadow-elegant"}`}>
            {pkg.isPopular && <div className="absolute -top-3 right-4 flex items-center gap-1 rounded-full bg-secondary px-3 py-1 text-xs font-bold text-secondary-foreground"><Star className="h-3 w-3" /> الأكثر طلبًا</div>}
            <h3 className="font-cairo text-xl font-bold">{pkg.name}</h3>
            {!!pkg.oldPrice && pkg.oldPrice > pkg.price && <span className="mt-3 text-sm line-through opacity-60">{money(pkg.oldPrice, pkg.currency)}</span>}
            <span className="font-cairo text-3xl font-bold">{money(pkg.price, pkg.currency)}</span>
            <ul className="mb-6 mt-4 space-y-2 text-sm">{packageFeatures.map((feature) => <li key={feature} className="flex items-center gap-2"><Check className="h-4 w-4 shrink-0 text-secondary" /> {feature}</li>)}</ul>
            <Button asChild variant={pkg.isPopular ? "secondary" : "default"} className="mt-auto w-full font-cairo"><Link to={saudiRegisterPath(pkg.id)}>اشترك الآن</Link></Button>
          </div>
        ))}
      </div>
    </>
  );
};

export const SaudiFaq = () => (
  <>
    <H a="أسئلة" b="شائعة" s="ما يسأل عنه أولياء الأمور قبل التسجيل." />
    <div className="mx-auto max-w-3xl space-y-3">{faq.map(([q, a], i) => (
      <details key={q} open={i === 0} className="group rounded-xl border border-border/60 bg-card">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-5 py-4 [&::-webkit-details-marker]:hidden"><h3 className="font-cairo font-bold">{q}</h3><ChevronDown className="h-5 w-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" /></summary>
        <div className="px-5 pb-4 leading-loose text-muted-foreground">{a}</div>
      </details>
    ))}</div>
  </>
);
