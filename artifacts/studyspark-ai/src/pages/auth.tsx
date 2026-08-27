import { SignIn, SignUp } from '@clerk/react';
import { Check, Sparkles } from 'lucide-react';
import { BrandMark } from '@/components/app-shell';

function AuthLayout({ mode }: { mode: 'login' | 'signup' }) {
  const isLogin = mode === 'login';
  return (
    <div className="grain min-h-[100dvh] bg-[hsl(var(--background))]">
      <div className="mx-auto flex min-h-[100dvh] max-w-[1440px] flex-col lg:flex-row">
        <section className="relative hidden overflow-hidden bg-[hsl(var(--sidebar))] p-12 text-[hsl(var(--sidebar-foreground))] lg:flex lg:w-[45%] lg:flex-col lg:justify-between">
          <div className="absolute -right-28 top-20 size-80 rounded-full border-[34px] border-[hsl(var(--accent)/.2)]" />
          <div className="absolute bottom-24 left-10 size-44 rounded-full bg-[hsl(var(--sidebar-primary)/.1)]" />
          <BrandMark />
          <div className="relative max-w-md pb-10">
            <div className="mb-7 flex size-12 items-center justify-center rounded-2xl bg-[hsl(var(--sidebar-primary))] text-[hsl(var(--sidebar))]"><Sparkles size={23} /></div>
            <h1 className="display text-5xl font-bold leading-[1.04] tracking-[-.06em]">Make the next<br /><span className="text-[hsl(var(--sidebar-primary))]">idea click.</span></h1>
            <p className="mt-6 text-base leading-7 text-[hsl(var(--sidebar-foreground)/.67)]">StudySpark turns the topics you care about into a clear, gentle path forward — one focused session at a time.</p>
            <div className="mt-9 space-y-3">
              {['A learning path that adapts to your pace', 'Practice that remembers what needs work', 'A tutor that asks better questions'].map((item) => (
                <div key={item} className="flex items-center gap-3 text-sm text-[hsl(var(--sidebar-foreground)/.82)]">
                  <span className="grid size-5 place-items-center rounded-full bg-[hsl(var(--sidebar-primary)/.18)] text-[hsl(var(--sidebar-primary))]"><Check size={12} /></span>
                  {item}
                </div>
              ))}
            </div>
          </div>
          <div className="mono text-[10px] tracking-[.15em] text-[hsl(var(--sidebar-foreground)/.42)]">YOUR CURIOSITY HAS A HOME</div>
        </section>
        <section className="flex flex-1 items-center justify-center px-5 py-8 sm:px-10">
          <div className="w-full max-w-[460px] animate-rise">
            <div className="mb-10 lg:hidden"><BrandMark /></div>
            <div className="mb-6 px-1">
              <div className="mono mb-3 text-[10px] font-bold uppercase tracking-[.18em] text-[hsl(var(--primary))]">{isLogin ? 'Welcome back' : 'Start your practice'}</div>
              <h2 className="display text-3xl font-bold tracking-[-.05em]">{isLogin ? 'Pick up where you left off.' : 'Give your curiosity a direction.'}</h2>
            </div>
            {isLogin ? (
              <SignIn routing="hash" signUpUrl="/signup" forceRedirectUrl="/" />
            ) : (
              <SignUp routing="hash" signInUrl="/login" forceRedirectUrl="/" />
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

export function LoginPage() { return <AuthLayout mode="login" />; }
export function SignupPage() { return <AuthLayout mode="signup" />; }