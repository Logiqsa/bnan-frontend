import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Check, ChevronDown, GraduationCap, Loader2, Star } from "lucide-react";
import { catalogApi, type PackageOption } from "@/api/catalogApi";
import SEO from "@/components/SEO";
import { useContactSettings, whatsappHref } from "@/contexts/ContactSettingsContext";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { arabicCurrencyName } from "@/lib/currencyDisplay";

const CURRICULUM_ID = "6a98aa9a38c298373b0979c3";
const money = (amount: number, currency?: string) => `${amount} ${arabicCurrencyName(currency)}`;
const registerPath = (packageId?: string) => `/register/student?curriculum=${CURRICULUM_ID}${packageId ? `&package=${packageId}` : ""}`;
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
    <h2 className="font-cairo text-3xl font-bold md:text-4xl">{a} <span className="inline-block border-b-4 border-secondary pb-1 leading-normal">{b}</span></h2>
    <p className="mt-3 text-muted-foreground">{s}</p>
  </div>
);

const SaudiCurriculum = () => {
  const [packages, setPackages] = useState<PackageOption[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const { settings } = useContactSettings();
  const whatsapp = (Array.isArray(settings.phones) ? settings.phones : []).filter((phone) => phone.isWhatsapp).sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary))[0];

  useEffect(() => {
    catalogApi.packages(CURRICULUM_ID)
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
  <div className="min-h-screen bg-background pt-20">
    <SEO title="حصص عن بعد للمنهج السعودي" description="حصص مباشرة عن بعد في مواد المنهج السعودي للابتدائي والمتوسط والثانوي. تعرّف على باقات الساعات وأسعارها، وسجّل الآن." path="/curricula/saudi" />
    <Navbar />
    <section className="bg-primary text-primary-foreground">
      <div className="container mx-auto px-4 py-16 text-center md:py-24">
        <span className="mb-5 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-sm"><GraduationCap className="h-4 w-4 text-secondary" /> من الأول الابتدائي إلى الثالث الثانوي</span>
        <h1 className="font-cairo text-4xl font-bold leading-snug md:text-6xl md:leading-tight">حصص عن بعد <span className="text-secondary">للمنهج السعودي</span></h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg leading-loose opacity-85">حصص مباشرة مع المعلم في مواد المنهج السعودي لجميع المراحل. اختر الصف والباقة، ثم وزّع ساعاتك على المواد التي يحتاجها الطالب.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button asChild size="lg" variant="secondary" className="gap-2 font-cairo"><Link to={registerPath()}>سجّل الآن <ArrowLeft className="h-4 w-4" /></Link></Button>
          <Button asChild size="lg" variant="outline" className="border-white/40 bg-transparent font-cairo text-white hover:bg-white/10 hover:text-white"><a href="#packages">شاهد الباقات</a></Button>
        </div>
      </div>
    </section>
    <section id="packages" className="scroll-mt-20 bg-secondary/10 py-16">
      <div className="container mx-auto px-4">
        <H a="باقات" b="المنهج السعودي" s="ساعات مرنة توزعها على المواد التي تختارها." />
        {notice}
        <div className="mx-auto grid max-w-6xl gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {packages.map((pkg) => (
            <div key={pkg.id} className={`relative flex flex-col rounded-2xl border p-6 ${pkg.isPopular ? "border-primary bg-primary text-primary-foreground" : "border-border/40 bg-card shadow-elegant"}`}>
              {pkg.isPopular && <div className="absolute -top-3 right-4 flex items-center gap-1 rounded-full bg-secondary px-3 py-1 text-xs font-bold text-secondary-foreground"><Star className="h-3 w-3" /> الأكثر طلبًا</div>}
              <h3 className="font-cairo text-xl font-bold">{pkg.name}</h3>
              {!!pkg.oldPrice && pkg.oldPrice > pkg.price && <span className="mt-3 text-sm line-through opacity-60">{money(pkg.oldPrice, pkg.currency)}</span>}
              <span className="font-cairo text-3xl font-bold">{money(pkg.price, pkg.currency)}</span>
              <ul className="mb-6 mt-4 space-y-2 text-sm">{packageFeatures.map((feature) => <li key={feature} className="flex items-center gap-2"><Check className="h-4 w-4 shrink-0 text-secondary" /> {feature}</li>)}</ul>
              <Button asChild variant={pkg.isPopular ? "secondary" : "default"} className="mt-auto w-full font-cairo"><Link to={registerPath(pkg.id)}>اشترك الآن</Link></Button>
            </div>
          ))}
        </div>
      </div>
    </section>
    <section className="container mx-auto px-4 py-16">
      <H a="أسئلة" b="شائعة" s="ما يسأل عنه أولياء الأمور قبل التسجيل." />
      <div className="mx-auto max-w-3xl space-y-3">{faq.map(([q, a], i) => (
        <details key={q} open={i === 0} className="group rounded-xl border border-border/60 bg-card">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-5 py-4 [&::-webkit-details-marker]:hidden"><h3 className="font-cairo font-bold">{q}</h3><ChevronDown className="h-5 w-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" /></summary>
          <div className="px-5 pb-4 leading-loose text-muted-foreground">{a}</div>
        </details>
      ))}</div>
      <div className="mx-auto mt-12 max-w-5xl rounded-3xl bg-primary px-6 py-10 text-center text-primary-foreground"><h2 className="font-cairo text-2xl font-bold md:text-3xl">جاهز للبدء؟</h2><p className="mt-2 opacity-85">سجّل الآن، أو تواصل معنا عبر واتساب لنساعدك في الاختيار.</p><div className="mt-6 flex flex-wrap justify-center gap-3"><Button asChild size="lg" variant="secondary" className="font-cairo"><Link to={registerPath()}>سجّل الآن</Link></Button>{whatsapp && <Button asChild size="lg" variant="outline" className="border-white/40 bg-transparent font-cairo text-white hover:bg-white/10 hover:text-white"><a href={whatsappHref(whatsapp.value, "مرحبًا، أرغب في الاستفسار عن حصص المنهج السعودي.")} target="_blank" rel="noopener noreferrer">تواصل عبر واتساب</a></Button>}</div></div>
    </section>
    <Footer />
  </div>
  );
};

export default SaudiCurriculum;
