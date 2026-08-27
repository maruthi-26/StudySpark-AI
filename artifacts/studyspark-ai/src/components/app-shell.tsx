import { BookOpen, ChevronRight, Flame, Home, LogOut, Plus, Sparkles, Target, X } from 'lucide-react';
import { Link, useLocation } from 'wouter';
import type { ReactNode } from 'react';
import { useClerk, useUser } from '@clerk/react';

const navItems = [
  { href: '/', label: 'Overview', icon: Home },
];

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5" data-testid="brand-studyspark">
      <div className="relative grid size-9 place-items-center rounded-xl bg-[hsl(var(--sidebar-primary))] text-[hsl(var(--sidebar)] )] shadow-[0_5px_0_hsl(var(--sidebar-primary)/.35)]">
        <Sparkles size={18} strokeWidth={2.5} />
        <span className="absolute -right-0.5 -top-0.5 size-2 rounded-full bg-[hsl(var(--accent))]" />
      </div>
      {!compact && <span className="display text-lg font-bold tracking-[-.04em]">StudySpark<span className="text-[hsl(var(--accent))]">.</span></span>}
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const { signOut } = useClerk();
  const { user } = useUser();
  return (
    <div className="grain app-shell flex min-h-[100dvh]">
      <aside className="hidden w-[248px] shrink-0 flex-col bg-[hsl(var(--sidebar))] px-5 py-6 text-[hsl(var(--sidebar-foreground))] md:flex">
        <Link href="/" className="focus-ring mb-12 block w-fit" data-testid="link-brand-home"><BrandMark /></Link>
        <div className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[.18em] text-[hsl(var(--sidebar-foreground)/.46)]">Your studio</div>
        <nav className="space-y-1" aria-label="Main navigation">
          {navItems.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className={`focus-ring flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${location === href ? 'bg-[hsl(var(--sidebar-accent))] text-[hsl(var(--sidebar-primary))]' : 'text-[hsl(var(--sidebar-foreground)/.68)] hover:bg-[hsl(var(--sidebar-accent)/.7)] hover:text-[hsl(var(--sidebar-foreground))]'}`} data-testid={`link-nav-${label.toLowerCase()}`}>
              <Icon size={17} strokeWidth={1.9} /><span>{label}</span>
            </Link>
          ))}
        </nav>
        <div className="mt-8 mb-3 px-3 text-[10px] font-bold uppercase tracking-[.18em] text-[hsl(var(--sidebar-foreground)/.46)]">Keep going</div>
        <div className="rounded-2xl border border-[hsl(var(--sidebar-border))] bg-[hsl(var(--sidebar-accent)/.5)] p-4">
          <div className="mb-2 flex items-center gap-2 text-[hsl(var(--sidebar-primary))]"><Flame size={15} fill="currentColor" /><span className="mono text-[11px] font-bold">4 DAY STREAK</span></div>
          <p className="text-xs leading-5 text-[hsl(var(--sidebar-foreground)/.68)]">A small session today keeps your momentum warm.</p>
        </div>
        <div className="mt-auto border-t border-[hsl(var(--sidebar-border))] pt-4">
          {user && <div className="mb-2 truncate px-3 text-xs font-semibold text-[hsl(var(--sidebar-foreground)/.55)]">{user.fullName ?? user.primaryEmailAddress?.emailAddress}</div>}
          <button onClick={() => void signOut()} className="focus-ring flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-[hsl(var(--sidebar-foreground)/.68)] transition-colors hover:bg-[hsl(var(--sidebar-accent))] hover:text-[hsl(var(--sidebar-foreground))]" data-testid="button-signout"><LogOut size={17} /> Sign out</button>
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="flex h-[72px] items-center justify-between border-b border-[hsl(var(--border)/.7)] px-5 md:hidden">
          <Link href="/" className="focus-ring" data-testid="link-mobile-brand"><BrandMark /></Link>
          <button className="focus-ring rounded-lg p-2 text-[hsl(var(--muted-foreground))]" data-testid="button-mobile-menu" aria-label="Open menu"><X className="hidden" size={20} /><span className="block h-0.5 w-5 bg-current shadow-[0_6px_0_currentColor,0_-6px_0_currentColor]" /></button>
        </header>
        <main className="mx-auto max-w-[1320px] px-5 py-7 sm:px-8 lg:px-12 lg:py-10">{children}</main>
      </div>
    </div>
  );
}

export function PageIntro({ eyebrow, title, detail, action }: { eyebrow?: string; title: string; detail?: string; action?: ReactNode }) {
  return <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
    <div>
      {eyebrow && <div className="mono mb-2 text-[10px] font-bold uppercase tracking-[.19em] text-[hsl(var(--primary))]">{eyebrow}</div>}
      <h1 className="display text-3xl font-bold tracking-[-.05em] text-[hsl(var(--foreground))] sm:text-[2.65rem]">{title}</h1>
      {detail && <p className="mt-2 max-w-2xl text-sm leading-6 text-[hsl(var(--muted-foreground))]">{detail}</p>}
    </div>
    {action}
  </div>;
}

export function ProgressBar({ value, color = 'primary', label }: { value: number; color?: 'primary' | 'accent'; label?: boolean }) {
  return <div className="flex items-center gap-3">
    <div className="h-2 flex-1 overflow-hidden rounded-full bg-[hsl(var(--muted))]"><div className={`h-full rounded-full transition-all duration-700 ${color === 'accent' ? 'bg-[hsl(var(--accent))]' : 'bg-[hsl(var(--primary))]'}`} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} /></div>
    {label && <span className="mono w-9 text-right text-[11px] font-bold text-[hsl(var(--foreground))]">{Math.round(value)}%</span>}
  </div>;
}

export function PrimaryButton({ children, href, onClick, type = 'button', disabled = false, testId = 'button-primary', className = '' }: { children: ReactNode; href?: string; onClick?: () => void; type?: 'button' | 'submit'; disabled?: boolean; testId?: string; className?: string }) {
  const classes = `focus-ring inline-flex items-center justify-center gap-2 rounded-xl bg-[hsl(var(--primary))] px-4 py-2.5 text-sm font-bold text-[hsl(var(--primary-foreground))] shadow-[0_4px_0_hsl(var(--primary)/.25)] transition-all hover:-translate-y-0.5 hover:shadow-[0_6px_0_hsl(var(--primary)/.22)] active:translate-y-0 disabled:pointer-events-none disabled:opacity-55 ${className}`;
  if (href) return <Link href={href} className={classes} data-testid={testId}>{children}</Link>;
  return <button type={type} onClick={onClick} disabled={disabled} className={classes} data-testid={testId}>{children}</button>;
}

export function SecondaryButton({ children, href, onClick, testId = 'button-secondary', className = '' }: { children: ReactNode; href?: string; onClick?: () => void; testId?: string; className?: string }) {
  const classes = `focus-ring inline-flex items-center justify-center gap-2 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] px-4 py-2.5 text-sm font-bold text-[hsl(var(--foreground))] transition-all hover:border-[hsl(var(--primary)/.45)] hover:bg-[hsl(var(--secondary)/.45)] ${className}`;
  if (href) return <Link href={href} className={classes} data-testid={testId}>{children}</Link>;
  return <button onClick={onClick} className={classes} data-testid={testId}>{children}</button>;
}

export function LoadingBlock({ lines = 4 }: { lines?: number }) {
  return <div className="space-y-4" data-testid="status-loading">{Array.from({ length: lines }).map((_, i) => <div key={i} className="skeleton h-12 rounded-xl" />)}</div>;
}

export function ErrorBlock({ onRetry }: { onRetry?: () => void }) {
  return <div className="soft-card rounded-2xl p-8 text-center" data-testid="status-error"><div className="mx-auto mb-3 grid size-11 place-items-center rounded-full bg-[hsl(var(--accent)/.2)] text-[hsl(var(--accent-foreground))]"><Target size={20} /></div><h2 className="display text-lg font-bold">That page took a wrong turn</h2><p className="mt-1 text-sm text-[hsl(var(--muted-foreground))]">We couldn't bring in your study material. Try again in a moment.</p>{onRetry && <SecondaryButton onClick={onRetry} testId="button-retry">Try again</SecondaryButton>}</div>;
}

export function EmptyState({ title, detail, href = '/pathway/new' }: { title: string; detail: string; href?: string }) {
  return <div className="soft-card rounded-2xl border-dashed p-10 text-center" data-testid="status-empty"><div className="mx-auto mb-4 grid size-12 place-items-center rounded-2xl bg-[hsl(var(--secondary))] text-[hsl(var(--primary))]"><BookOpen size={22} /></div><h2 className="display text-lg font-bold">{title}</h2><p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[hsl(var(--muted-foreground))]">{detail}</p><PrimaryButton href={href} className="mt-5" testId="button-empty-create"><Plus size={16} /> Start a pathway</PrimaryButton></div>;
}

export function BackLink({ href = '/', children = 'Back to overview' }: { href?: string; children?: ReactNode }) {
  return <Link href={href} className="focus-ring mb-6 inline-flex items-center gap-2 text-sm font-semibold text-[hsl(var(--muted-foreground))] transition-colors hover:text-[hsl(var(--primary))]" data-testid="link-back"><ChevronRight className="rotate-180" size={16} />{children}</Link>;
}
