import { SignIn, SignUp } from "@clerk/react";

function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-svh bg-[#0B0E14] lg:grid-cols-[1.1fr_1fr]">
      <div className="relative hidden overflow-hidden border-r border-[#1E293B] p-12 lg:flex lg:flex-col lg:justify-between" style={{ background: "linear-gradient(180deg, rgba(11,14,20,0.92) 0%, rgba(18,24,36,0.98) 100%)" }}>
        <div className="flex items-center gap-3">
          <div className="grid size-9 place-items-center rounded-md bg-sky-600 font-heading font-bold text-white">DF</div>
          <span className="font-heading text-lg font-semibold tracking-wide text-slate-50">DATAFORGE</span>
        </div>
        <div className="max-w-lg">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-sky-400">Enterprise Data Simulation & Intelligence System</p>
          <h1 className="mt-4 text-[44px] font-semibold leading-[1.05] tracking-[-0.03em] text-slate-50">An enterprise that generates, processes and explains its own data.</h1>
          <p className="mt-5 text-sm leading-relaxed text-slate-400">Synthetic data factory → event stream → Bronze / Silver / Gold pipelines → digital twin, what-if simulation, explainable AI, knowledge graph, self-evolving ML and approval-gated DataOps agents.</p>
        </div>
        <div className="grid grid-cols-3 gap-4 font-mono text-[11px] text-slate-500">
          {["Factory", "Medallion", "Intelligence"].map((t, i) => (
            <div key={t} className="border-t border-[#1E293B] pt-3"><span className="text-sky-400">0{i + 1}</span> {t}</div>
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
