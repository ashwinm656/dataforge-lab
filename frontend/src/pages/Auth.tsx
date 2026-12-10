import { SignIn, SignUp } from "@clerk/react";

function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-svh lg:grid-cols-[1.1fr_1fr]">
      <div className="relative hidden overflow-hidden p-12 text-white lg:flex lg:flex-col lg:justify-between"
        style={{ background: "radial-gradient(700px 400px at 90% 10%, rgba(56,189,248,0.35), transparent 60%), linear-gradient(140deg, #312E81 0%, #4338CA 45%, #4F46E5 70%, #0EA5E9 120%)" }}>
        <div className="pointer-events-none absolute inset-0 opacity-[0.12]" style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.5) 1px, transparent 1px)", backgroundSize: "44px 44px" }} />
        <div className="relative flex items-center gap-3">
          <div className="grid size-10 place-items-center rounded-xl bg-white/15 font-heading font-extrabold ring-1 ring-white/30 backdrop-blur">DF</div>
          <span className="font-heading text-lg font-extrabold tracking-tight">DATAFORGE</span>
        </div>
        <div className="relative max-w-lg">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-indigo-100">Enterprise Data Simulation & Intelligence System</p>
          <h1 className="mt-4 text-[44px] font-extrabold leading-[1.06]">An enterprise that generates, processes and explains its own data.</h1>
          <p className="mt-5 text-[15px] leading-relaxed text-indigo-100/90">Synthetic data factory → event stream → Bronze / Silver / Gold pipelines → digital twin, what-if simulation, explainable AI, knowledge graph, self-evolving ML and approval-gated DataOps agents.</p>
        </div>
        <div className="relative grid grid-cols-3 gap-3 text-xs">
          {["Factory", "Medallion", "Intelligence"].map((t, i) => (
            <div key={t} className="rounded-xl bg-white/10 p-3 ring-1 ring-white/20 backdrop-blur"><span className="font-bold text-sky-200">0{i + 1}</span> <span className="font-medium">{t}</span></div>
          ))}
        </div>
      </div>
      <div className="flex items-center justify-center p-6">{children}</div>
    </div>
  );
}

export function SignInPage() {
  return <AuthLayout><div data-testid="sign-in-page"><SignIn routing="path" path="/sign-in" signUpUrl="/sign-up" withSignUp /></div></AuthLayout>;
}

export function SignUpPage() {
  return <AuthLayout><div data-testid="sign-up-page"><SignUp routing="path" path="/sign-up" signInUrl="/sign-in" /></div></AuthLayout>;
}
