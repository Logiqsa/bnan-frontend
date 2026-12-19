import { useQuery } from "@tanstack/react-query";
import { BookPlus, CreditCard, RefreshCw, Users } from "lucide-react";
import { Link } from "react-router-dom";
import DashboardLayout from "@/layouts/DashboardLayout";
import { parentApi, parentChildrenQueryKey, parentChildrenSubscriptionsQueryKey } from "@/api/parentApi";
import type { StudentSubscription } from "@/api/studentSubscriptionApi";
import { useLanguage } from "@/i18n/LanguageContext";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { SubscriptionDetails } from "./StudentSubscriptions";

const endedStatuses = new Set(["expired", "cancelled"]);
const isCurrent = (subscription: StudentSubscription) =>
  !endedStatuses.has(subscription.computedStatus || subscription.status || "");

export default function ParentChildren() {
  const { pick } = useLanguage();
  const subscriptionsQuery = useQuery({
    queryKey: parentChildrenSubscriptionsQueryKey,
    queryFn: parentApi.getChildrenSubscriptions,
    staleTime: 30_000,
    retry: 1,
    refetchOnMount: "always",
  });
  const childrenQuery = useQuery({
    queryKey: parentChildrenQueryKey,
    queryFn: async () => (await parentApi.getChildren()).data,
    staleTime: 60_000,
    retry: 1,
  });
  const childInfo = (id: string) => childrenQuery.data?.find((child) => child.id === id);

  return <DashboardLayout><div className="mx-auto w-full max-w-6xl space-y-6">
    <header className="rounded-2xl border bg-card p-5 shadow-sm sm:p-6"><div className="flex items-center gap-3"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><Users className="h-5 w-5" /></span><div><h1 className="text-2xl font-bold">{pick("الأبناء والاشتراكات", "Children & subscriptions")}</h1><p className="mt-1 text-sm text-muted-foreground">{pick("تابع اشتراكات أبنائك، جدّد الاشتراكات المنتهية، أو أضف مواد جديدة.", "Follow your children's subscriptions, renew ended ones, or add new subjects.")}</p></div></div></header>

    {subscriptionsQuery.isLoading ? <div className="space-y-4" aria-label={pick("جاري التحميل", "Loading")}><Skeleton className="h-64 rounded-2xl" /><Skeleton className="h-64 rounded-2xl" /></div>
      : subscriptionsQuery.isError ? <Card><CardContent className="flex flex-col items-center gap-4 p-10 text-center"><p className="text-destructive">{pick("تعذر تحميل بيانات الأبناء", "Unable to load children data")}</p><Button variant="outline" onClick={() => void subscriptionsQuery.refetch()} disabled={subscriptionsQuery.isFetching}><RefreshCw className={`h-4 w-4 ${subscriptionsQuery.isFetching ? "animate-spin" : ""}`} />{pick("إعادة المحاولة", "Retry")}</Button></CardContent></Card>
      : !subscriptionsQuery.data?.length ? <Card><CardContent className="p-12 text-center text-muted-foreground"><Users className="mx-auto mb-3 h-9 w-9 opacity-50" /><p>{pick("لا يوجد أبناء معتمدون مرتبطون بهذا الحساب.", "No approved children are linked to this account.")}</p></CardContent></Card>
      : subscriptionsQuery.data.map(({ student, subscriptions, subscription, registrationMode }) => {
        const all = subscriptions.length ? subscriptions : subscription ? [subscription] : [];
        const current = all.filter(isCurrent);
        const info = childInfo(student.id);
        return <Card key={student.id} className="shadow-sm"><CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 space-y-0">
          <div className="min-w-0"><CardTitle className="break-words text-xl">{student.fullName || info?.fullName}</CardTitle><div className="mt-2 flex flex-wrap gap-2 text-sm text-muted-foreground">{info?.curriculum?.name && <Badge variant="secondary">{info.curriculum.name}</Badge>}{info?.grade?.name && <Badge variant="outline">{info.grade.name}</Badge>}{registrationMode && <Badge variant="outline">{registrationMode === "gulf" ? pick("خليجي", "Gulf") : pick("مصري", "Egyptian")}</Badge>}</div></div>
          <Button asChild><Link to={`/portal/parent/children/${encodeURIComponent(student.id)}/subjects/add`}><BookPlus className="h-4 w-4" />{pick("إضافة مادة", "Add subject")}</Link></Button>
        </CardHeader><CardContent>
          {current.length === 0 && all.length === 0 ? <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground"><CreditCard className="mx-auto mb-2 h-6 w-6 opacity-50" />{pick("لا يوجد اشتراك لهذا الابن حاليًا.", "This child has no subscription yet.")}</p>
            : <div className="grid items-start gap-4 lg:grid-cols-2">{(current.length ? current : all).map((item, index) => <SubscriptionDetails key={item.id || index} subscription={item} current={isCurrent(item)} renewPath={item.id ? `/portal/parent/children/${encodeURIComponent(student.id)}/subscriptions/${encodeURIComponent(item.id)}/renew` : undefined} />)}</div>}
        </CardContent></Card>;
      })}
  </div></DashboardLayout>;
}
