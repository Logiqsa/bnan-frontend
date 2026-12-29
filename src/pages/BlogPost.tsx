import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ChevronDown, Clock } from "lucide-react";
import SEO from "@/components/SEO";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import NotFound from "@/pages/NotFound";
import { blogDate, blogPosts, findBlogPost, type BlogBlock } from "@/data/blog";
import { DEFAULT_SHARE_IMAGE, SITE_URL } from "@/lib/site";

const Block = ({ block }: { block: BlogBlock }) => {
  if ("h" in block) return <h2 className="pt-5 font-cairo text-2xl font-bold leading-relaxed text-foreground">{block.h}</h2>;
  if ("p" in block) return <p>{block.p}</p>;
  if ("ul" in block) return <ul className="list-disc space-y-2 pr-6 marker:text-secondary">{block.ul.map((item) => <li key={item}>{item}</li>)}</ul>;
  if ("ol" in block) return <ol className="list-decimal space-y-3 pr-6 marker:font-bold marker:text-primary">{block.ol.map((item) => <li key={item} className="pr-1">{item}</li>)}</ol>;
  if ("note" in block) return <p className="rounded-xl border-r-4 border-secondary bg-secondary/10 px-5 py-4 font-medium text-foreground">{block.note}</p>;
  return (
    <div className="overflow-x-auto rounded-xl border border-border/60">
      <table className="w-full border-collapse text-right text-base">
        <thead className="bg-primary text-primary-foreground"><tr>{block.table.head.map((cell) => <th key={cell} scope="col" className="px-4 py-3 font-cairo font-bold">{cell}</th>)}</tr></thead>
        <tbody>{block.table.rows.map((row) => <tr key={row.join()} className="border-t border-border/60 even:bg-muted/40">{row.map((cell, i) => <td key={cell} className={`px-4 py-3 leading-relaxed ${i === 0 ? "font-bold text-foreground sm:whitespace-nowrap" : ""}`}>{cell}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
};

const BlogPostPage = () => {
  const post = findBlogPost(useParams().slug);
  if (!post) return <NotFound />;
  const url = `${SITE_URL}/blog/${post.slug}`;
  const organization = { "@type": "EducationalOrganization", name: "أكاديمية بنان", url: SITE_URL };
  const jsonLd = [
    { "@context": "https://schema.org", "@type": "BlogPosting", headline: post.title, description: post.description, datePublished: post.published, dateModified: post.updated, inLanguage: "ar", image: DEFAULT_SHARE_IMAGE, mainEntityOfPage: url, author: organization, publisher: organization },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [["الرئيسية", SITE_URL], ["المدونة", `${SITE_URL}/blog`], [post.title, url]].map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })) },
  ];

  return (
    <div className="min-h-screen bg-background pt-20" dir="rtl">
      <SEO title={post.seoTitle} description={post.description} path={`/blog/${post.slug}`} type="article" jsonLd={jsonLd} />
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-10 md:py-14">
        <nav aria-label="مسار الصفحة" className="flex flex-wrap gap-2 text-sm text-muted-foreground">
          <Link to="/" className="hover:text-primary">الرئيسية</Link><span aria-hidden>/</span><Link to="/blog" className="hover:text-primary">المدونة</Link>
        </nav>
        <article>
          <header className="mt-6 border-b border-border/60 pb-7">
            <span className="rounded-full bg-secondary/15 px-3 py-1 text-xs font-bold text-primary">{post.category}</span>
            <h1 className="mt-4 font-cairo text-3xl font-bold leading-relaxed md:text-4xl md:leading-relaxed">{post.title}</h1>
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground"><span>أكاديمية بنان</span><time dateTime={post.published}>{blogDate(post.published)}</time><span className="flex items-center gap-1.5"><Clock className="h-4 w-4" /> {post.minutes} دقائق قراءة</span></div>
          </header>
          <div className="mt-7 space-y-5 text-lg leading-loose text-muted-foreground">{post.body.map((block, i) => <Block key={i} block={block} />)}</div>
          <section className="mt-12">
            <h2 className="mb-5 font-cairo text-2xl font-bold">أسئلة شائعة</h2>
            <div className="space-y-3">{post.faq.map(([q, a]) => (
              <details key={q} className="group rounded-xl border border-border/60 bg-card">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-5 py-4 [&::-webkit-details-marker]:hidden"><h3 className="font-cairo font-bold">{q}</h3><ChevronDown className="h-5 w-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" /></summary>
                <p className="px-5 pb-4 leading-loose text-muted-foreground">{a}</p>
              </details>
            ))}</div>
          </section>
          <section className="mt-10 rounded-3xl bg-primary px-6 py-9 text-center text-primary-foreground">
            <h2 className="font-cairo text-2xl font-bold">{post.cta.title}</h2>
            <p className="mx-auto mt-2 max-w-xl leading-loose opacity-85">{post.cta.text}</p>
            <Button asChild size="lg" variant="secondary" className="mt-5 gap-2 font-cairo"><Link to={post.cta.to}>{post.cta.label} <ArrowLeft className="h-4 w-4" /></Link></Button>
          </section>
          <section className="mt-8 text-sm leading-loose text-muted-foreground">
            <h2 className="font-cairo font-bold text-foreground">المصادر</h2>
            <ul className="list-disc pr-5">{post.sources.map(([label, href]) => <li key={href}><a href={href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-primary">{label}</a></li>)}</ul>
          </section>
        </article>
        <aside className="mt-12 border-t border-border/60 pt-8">
          <h2 className="mb-4 font-cairo text-xl font-bold">اقرأ أيضًا</h2>
          <ul className="grid gap-4 sm:grid-cols-2">{blogPosts.filter((other) => other.slug !== post.slug).slice(0, 2).map((other) => <li key={other.slug}><Link to={`/blog/${other.slug}`} className="block h-full rounded-xl border border-border/60 bg-card p-5 font-cairo font-bold leading-relaxed hover:border-secondary">{other.title}</Link></li>)}</ul>
        </aside>
      </main>
      <Footer />
    </div>
  );
};

export default BlogPostPage;
