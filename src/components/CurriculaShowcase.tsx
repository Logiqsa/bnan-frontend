import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { catalogApi, type CurriculumOption } from "@/api/catalogApi";
import { ApiError } from "@/api/client";
import { SAUDI_CURRICULUM_ID, SAUDI_CURRICULUM_PATH } from "@/lib/saudiCurriculum";
import PackagesSection from "@/components/PackagesSection";
import SectionTitleAccent from "@/components/SectionTitleAccent";

const curriculumPriority = (name: string) => {
  if (name.includes("سعود")) return 0;
  if (name.includes("مصر")) return 1;
  return 2;
};

const CurriculaShowcase = () => {
  const navigate = useNavigate();

  const [curriculums, setCurriculums] = useState<CurriculumOption[]>([]);
  const [curriculumsLoading, setCurriculumsLoading] = useState(true);
  const [curriculumsError, setCurriculumsError] = useState("");

  const [selectedCurriculum, setSelectedCurriculum] = useState<string | null>(null);

  useEffect(() => {
    catalogApi.curriculums()
      .then((result) => setCurriculums(result.data))
      .catch((value) => setCurriculumsError((value as ApiError).message || "تعذر تحميل المناهج."))
      .finally(() => setCurriculumsLoading(false));
  }, []);

  const handleCurriculumSelect = (id: string) => {
    setSelectedCurriculum(id);
  };

  const handleSubscribe = (packageId: string) => {
    navigate(`/register/student?curriculum=${selectedCurriculum}&package=${packageId}`);
  };

  const handleBackToGrid = () => {
    setSelectedCurriculum(null);
  };

  const selectedCurriculumLabel = curriculums.find((c) => c.id === selectedCurriculum)?.name ?? "";
  const featuredCurriculums = curriculums
    .map((curriculum, index) => ({ curriculum, index }))
    .sort((a, b) => curriculumPriority(a.curriculum.name) - curriculumPriority(b.curriculum.name) || a.index - b.index)
    .slice(0, 3)
    .map(({ curriculum }) => curriculum);

  return (
    <section id="curricula" className="py-16 md:py-24 bg-background">
      <div className="container mx-auto px-4">
        {!selectedCurriculum ? (
          <>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-center mb-12"
            >
              <span className="inline-block px-4 py-1.5 rounded-full bg-primary/10 text-primary text-sm font-cairo font-medium mb-4">
                المناهج المتاحة
              </span>
              <h2 className="text-3xl md:text-5xl font-cairo font-bold text-foreground mb-4">
                مناهج دراسية <SectionTitleAccent>متكاملة</SectionTitleAccent>
              </h2>
              <p className="text-muted-foreground font-tajawal max-w-2xl mx-auto">
                في أكاديمية بنان نقدم مناهج دراسية متكاملة تغطي المراحل المختلفة في أكثر من دولة عربية، مع متابعة دقيقة وتفاعل مباشر بين المعلم والطالب.
              </p>
            </motion.div>

            {curriculumsLoading ? (
              <div className="flex items-center justify-center gap-2 text-muted-foreground py-12">
                <Loader2 className="w-5 h-5 animate-spin" />
                جاري تحميل المناهج...
              </div>
            ) : curriculumsError ? (
              <p className="text-center text-destructive py-12">{curriculumsError}</p>
            ) : curriculums.length === 0 ? (
              <p className="text-center text-muted-foreground py-12">لا توجد مناهج متاحة حاليًا</p>
            ) : (
              <div className="mx-auto flex max-w-4xl flex-wrap justify-center gap-6">
                {featuredCurriculums.map((c, index) => (
                  <motion.div
                    key={c.id}
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: index * 0.1 }}
                    className="w-full overflow-hidden rounded-2xl border border-border/40 bg-card shadow-elegant transition-all duration-300 hover:-translate-y-1 hover:border-secondary/40 hover:bg-secondary/[0.03] hover:shadow-xl sm:w-[calc(50%-12px)] lg:w-[calc(33.333%-16px)]"
                  >
                    <div className="flex items-center justify-center py-8 bg-muted/30">
                      {c.icon && (
                        <img
                          src={c.icon}
                          alt={c.name}
                          className="w-24 h-24 object-contain rounded-md"
                          onError={(e) => { e.currentTarget.style.display = "none"; }}
                        />
                      )}
                    </div>
                    <div className="p-5 text-center">
                      <h3 className="text-lg font-cairo font-bold text-foreground mb-2">{c.name}</h3>
                      {c.description && (
                        <p className="text-sm font-tajawal text-muted-foreground leading-relaxed mb-4">
                          {c.description}
                        </p>
                      )}
                      {c.id === SAUDI_CURRICULUM_ID ? (
                        <Button asChild className="font-cairo gap-2">
                          <a href={SAUDI_CURRICULUM_PATH} onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); handleCurriculumSelect(c.id); }}>
                            تصفح القسم
                            <ArrowLeft className="w-4 h-4" />
                          </a>
                        </Button>
                      ) : (
                        <Button onClick={() => handleCurriculumSelect(c.id)} className="font-cairo gap-2">
                          تصفح القسم
                          <ArrowLeft className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </motion.div>
                ))}
              </div>
            )}

            {/* Browse More Button */}
            <div className="text-center mt-10">
              <Button variant="outline" size="lg" onClick={() => navigate("/curricula")} className="font-cairo gap-2">
                تصفح جميع المناهج
                <ArrowLeft className="w-4 h-4" />
              </Button>
            </div>
          </>
        ) : (
          <PackagesSection
            curriculumLabel={selectedCurriculumLabel}
            curriculumId={selectedCurriculum}
            onBack={handleBackToGrid}
            onSubscribe={handleSubscribe}
          />
        )}
      </div>
    </section>
  );
};

export default CurriculaShowcase;
