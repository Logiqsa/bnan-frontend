import { Link } from "react-router-dom";
import { ArrowLeft, GraduationCap } from "lucide-react";
import SEO from "@/components/SEO";
import { useContactSettings, whatsappHref } from "@/contexts/ContactSettingsContext";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { SaudiFaq, SaudiPackages } from "@/components/SaudiCurriculumSections";
import { saudiRegisterPath as registerPath } from "@/lib/saudiCurriculum";
import { Button } from "@/components/ui/button";

const SaudiCurriculum = () => {
  const { settings } = useContactSettings();
  const whatsapp = (Array.isArray(settings.phones) ? settings.phones : []).filter((phone) => phone.isWhatsapp).sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary))[0];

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
        <SaudiPackages />
      </div>
    </section>
    <section className="container mx-auto px-4 py-16">
      <SaudiFaq />
      <div className="mx-auto mt-12 max-w-5xl rounded-3xl bg-primary px-6 py-10 text-center text-primary-foreground"><h2 className="font-cairo text-2xl font-bold md:text-3xl">جاهز للبدء؟</h2><p className="mt-2 opacity-85">سجّل الآن، أو تواصل معنا عبر واتساب لنساعدك في الاختيار.</p><div className="mt-6 flex flex-wrap justify-center gap-3"><Button asChild size="lg" variant="secondary" className="font-cairo"><Link to={registerPath()}>سجّل الآن</Link></Button>{whatsapp && <Button asChild size="lg" variant="outline" className="border-white/40 bg-transparent font-cairo text-white hover:bg-white/10 hover:text-white"><a href={whatsappHref(whatsapp.value, "مرحبًا، أرغب في الاستفسار عن حصص المنهج السعودي.")} target="_blank" rel="noopener noreferrer">تواصل عبر واتساب</a></Button>}</div></div>
    </section>
    <Footer />
  </div>
  );
};

export default SaudiCurriculum;
