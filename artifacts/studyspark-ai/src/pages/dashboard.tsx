import { ArrowUpRight, BookOpen, Clock3, Flame, Plus, Target, Trophy } from 'lucide-react';
import { Link } from 'wouter';
import { useGetDashboard } from '@workspace/api-client-react';
import { AppShell, EmptyState, ErrorBlock, LoadingBlock, PageIntro, PrimaryButton, ProgressBar } from '@/components/app-shell';

function Stat({ icon: Icon, label, value, suffix, color }: { icon: typeof Flame; label: string; value: string | number; suffix?: string; color: string }) {
  return <div className="soft-card rounded-2xl p-5" data-testid={`stat-${label.toLowerCase().replaceAll(' ', '-')}`}><div className={`mb-4 grid size-9 place-items-center rounded-xl ${color}`}><Icon size={17} /></div><div className="display text-2xl font-bold tracking-[-.04em]">{value}<span className="ml-1 text-sm font-semibold text-[hsl(var(--muted-foreground))]">{suffix}</span></div><div className="mt-1 text-xs font-semibold text-[hsl(var(--muted-foreground))]">{label}</div></div>;
}
export function DashboardPage() {
  const dashboard = useGetDashboard();
  if (dashboard.isLoading) return <AppShell><LoadingBlock lines={6} /></AppShell>;
  if (dashboard.isError || !dashboard.data) return <AppShell><ErrorBlock onRetry={() => dashboard.refetch()} /></AppShell>;
  const data = dashboard.data;
  return <AppShell><div className="animate-rise">
    <PageIntro eyebrow="Monday, June 17" title={`Good morning, ${data.user.name.split(' ')[0]}.`} detail="Keep the thread going — you’re closer than you think." action={<PrimaryButton href="/pathway/new" testId="button-create-pathway"><Plus size={17} /> New pathway</PrimaryButton>} />
    <div className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
      <Stat icon={BookOpen} label="Active pathways" value={data.stats.activePathways} color="bg-[hsl(var(--secondary))] text-[hsl(var(--primary))]" />
      <Stat icon={Clock3} label="Hours learned" value={data.stats.hoursLearned} suffix="hrs" color="bg-[hsl(var(--accent)/.18)] text-[hsl(var(--accent-foreground))]" />
      <Stat icon={Flame} label="Current streak" value={data.stats.currentStreak} suffix="days" color="bg-[hsl(var(--secondary))] text-[hsl(var(--primary))]" />
      <Stat icon={Trophy} label="Average mastery" value={`${Math.round(data.stats.averageMastery)}%`} color="bg-[hsl(var(--accent)/.18)] text-[hsl(var(--accent-foreground))]" />
    </div>
    <div className="grid gap-6 xl:grid-cols-[1fr_330px]">
      <section>
        <div className="mb-4 flex items-center justify-between"><h2 className="display text-xl font-bold tracking-[-.03em]">Your pathways</h2><span className="mono text-[10px] font-bold uppercase tracking-[.14em] text-[hsl(var(--muted-foreground))]">{data.pathways.length} in progress</span></div>
        {data.pathways.length === 0 ? <EmptyState title="Your first chapter starts here" detail="Choose a topic you’ve been meaning to understand. We’ll shape it into a path you can actually follow." /> : <div className="space-y-3">{data.pathways.map((pathway, index) => <Link href={`/pathway/${pathway.id}`} key={pathway.id} className="soft-card group block rounded-2xl p-5 transition-all hover:-translate-y-0.5 hover:border-[hsl(var(--primary)/.35)]" data-testid={`card-pathway-${pathway.id}`}><div className="flex items-start justify-between gap-4"><div className="flex min-w-0 gap-4"><div className={`mt-0.5 grid size-11 shrink-0 place-items-center rounded-2xl text-sm font-bold ${index % 2 ? 'bg-[hsl(var(--accent)/.17)] text-[hsl(var(--accent-foreground))]' : 'bg-[hsl(var(--secondary))] text-[hsl(var(--primary))]'}`}>0{index + 1}</div><div className="min-w-0"><div className="mb-1 flex flex-wrap items-center gap-2"><span className="mono text-[9px] font-bold uppercase tracking-[.14em] text-[hsl(var(--primary))]">{pathway.domain}</span><span className="text-[10px] text-[hsl(var(--muted-foreground))]">·</span><span className="text-[10px] font-semibold text-[hsl(var(--muted-foreground))]">{pathway.difficultyLevel}</span></div><h3 className="display truncate text-base font-bold">{pathway.title}</h3><p className="mt-1 line-clamp-1 text-xs text-[hsl(var(--muted-foreground))]">{pathway.learningGoal}</p></div></div><ArrowUpRight size={18} className="shrink-0 text-[hsl(var(--muted-foreground)/.55)] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[hsl(var(--primary))]" /></div><div className="mt-5 flex items-center gap-4"><ProgressBar value={pathway.overallProgress} label /><span className="shrink-0 text-[11px] text-[hsl(var(--muted-foreground))]">{pathway.moduleCount} modules · {pathway.estimatedHoursTotal}h</span></div></Link>)}</div>}
      </section>
      <aside className="space-y-6">
        <div className="rounded-2xl bg-[hsl(var(--sidebar))] p-5 text-[hsl(var(--sidebar-foreground))]"><div className="mb-5 flex items-center justify-between"><div className="flex items-center gap-2 text-[hsl(var(--sidebar-primary))]"><Flame size={18} fill="currentColor" /><span className="mono text-[10px] font-bold uppercase tracking-[.15em]">Your rhythm</span></div><span className="mono text-xs font-bold">4 days</span></div><div className="mb-4 flex items-end gap-1.5">{['M','T','W','T','F','S','S'].map((day, i) => <div key={`${day}-${i}`} className="flex flex-1 flex-col items-center gap-2"><div className={`h-10 w-full rounded-lg ${i < 4 ? 'bg-[hsl(var(--sidebar-primary))]' : 'bg-[hsl(var(--sidebar-accent))]'}`} /><span className="text-[9px] text-[hsl(var(--sidebar-foreground)/.55)]">{day}</span></div>)}</div><p className="text-xs leading-5 text-[hsl(var(--sidebar-foreground)/.63)]">Four focused days in a row. One more today makes it a habit.</p></div>
        <div><div className="mb-4 flex items-center justify-between"><h2 className="display text-lg font-bold">Recent activity</h2><Target size={17} className="text-[hsl(var(--muted-foreground))]" /></div><div className="space-y-1">{data.recentActivity.slice(0, 4).map((activity) => <div key={activity.id} className="flex gap-3 border-b border-[hsl(var(--border)/.7)] py-3" data-testid={`activity-${activity.id}`}><div className="mt-1 size-2 shrink-0 rounded-full bg-[hsl(var(--accent))]" /><div><p className="text-xs font-bold">{activity.title}</p><p className="mt-0.5 text-[11px] leading-5 text-[hsl(var(--muted-foreground))]">{activity.detail}</p></div></div>)}</div></div>
      </aside>
    </div>
  </div></AppShell>;
}
