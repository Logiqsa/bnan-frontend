import { Link } from "react-router-dom";
import { ArrowLeft, Clock } from "lucide-react";
import SEO from "@/components/SEO";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { blogDate, blogPosts } from "@/data/blog";

const Blog = () => (
  <div className="min-h-screen bg-background pt-20" dir="rtl">
    <SEO title="مدونة أكاديمية بنان" description="مقالات تعليمية لأولياء الأمور والطلاب: اختبارات نافس، وتأسيس القراءة والكتابة، والحساب الذهني، وطرق المذاكرة." path="/blog" />
    <Navbar />
    <section className="bg-primary px-4 py-14 text-center text-primary-foreground md:py-20">
      <h1 className="font-cairo text-4xl font-bold leading-snug md:text-5xl">مدونة <span className="text-secondary">أكاديمية بنان</span></h1>
      <p className="mx-auto mt-4 max-w-2xl text-lg leading-loose opacity-85">مقالات عملية تساعد ولي الأمر على متابعة تعلم أبنائه.</p>
    </section>
    <main className="container mx-auto grid max-w-6xl gap-6 px-4 py-14 md:grid-cols-2 lg:grid-cols-3">
      {blogPosts.map((post) => (
        <article key={post.slug} className="relative flex flex-col rounded-2xl border border-border/50 bg-card p-6 shadow-elegant transition-shadow focus-within:ring-2 focus-within:ring-secondary hover:shadow-lg">
          <span className="self-start rounded-full bg-secondary/15 px-3 py-1 text-xs font-bold text-primary">{post.category}</span>
          <h2 className="mt-4 font-cairo text-xl font-bold leading-relaxed"><Link to={`/blog/${post.slug}`} className="outline-none after:absolute after:inset-0">{post.title}</Link></h2>
          <p className="mt-3 text-sm leading-loose text-muted-foreground">{post.description}</p>
          <div className="mt-auto flex items-center justify-between pt-6 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" /> {post.minutes} دقائق</span>
            <span className="flex items-center gap-1 font-bold text-primary">اقرأ المقال <ArrowLeft className="h-3.5 w-3.5" /></span>
          </div>
          <time dateTime={post.published} className="sr-only">{blogDate(post.published)}</time>
        </article>
      ))}
    </main>
    <Footer />
  </div>
);

export default Blog;
