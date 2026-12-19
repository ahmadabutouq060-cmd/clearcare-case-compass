import { createFileRoute, Link, useNavigate, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { Brand } from "@/components/brand";
import { LanguageToggle } from "@/components/clinical-shell";
import { useClinicalAuth } from "@/hooks/use-clinical-auth";
import { lovable } from "@/integrations/lovable-client";
import { homeFor, meta } from "@/lib/clinical";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/login")({
  validateSearch: z.object({ error: z.string().optional(), error_description: z.string().optional() }),
  component: Login,
  head: () => meta("Sign in", "Sign in to DENTBRIDGE or create a student account to practise with AI virtual dental patients."),
});

function Login() {
  const { tr, lang } = useI18n();
  const search = Route.useSearch();
  const { user, account, accountError } = useClinicalAuth();
  const nav = useNavigate();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user && account && !account.suspended) void nav({ to: homeFor(account.roles) });
  }, [user, account, nav]);

  // Email, password, Google and "forgot password" all live on the secure sign-in page these buttons open.
  const options = { callbackURL: "/login", errorCallbackURL: "/login", locale: lang };
  const settle = async (pending: Promise<{ error: Error | null }>) => {
    const result = await pending;
    if (result.error) {
      setError(tr("Sign-in did not complete. Please try again.", "لم يكتمل تسجيل الدخول. حاول مرة أخرى."));
      return;
    }
    setError(null);
    await router.invalidate();
  };

  return (
    <div className="auth-layout">
      <div className="auth-card">
        <div className="mb-2 flex justify-end">
          <LanguageToggle />
        </div>
        <Brand />
        <h1>{tr("Welcome to DENTBRIDGE", "أهلًا بك في DENTBRIDGE")}</h1>
        <p>{tr("Sign in with your email and password or with Google. New students create an account with their university email.", "سجّل الدخول ببريدك وكلمة المرور أو عبر Google. الطلاب الجدد ينشئون حسابًا ببريدهم الجامعي.")}</p>
        {search.error && !error && (
          <div role="alert" className="error-message">
            <strong>{tr("Sign-in did not complete.", "لم يكتمل تسجيل الدخول.")}</strong> {search.error_description ?? tr("Please try again.", "يرجى المحاولة مرة أخرى.")}
          </div>
        )}
        {user && accountError && (
          <div role="alert" className="error-message">
            {accountError}
          </div>
        )}
        {user && account?.suspended && (
          <div role="alert" className="error-message">
            {tr("This account has been suspended. Contact your administrator.", "تم تعليق هذا الحساب. تواصل مع المدير.")}
          </div>
        )}
        {error && (
          <div role="alert" className="error-message">
            {error}
          </div>
        )}
        <div className="mt-5 grid gap-3">
          <button
            type="button"
            className="primary-button"
            onClick={() => {
              void settle(lovable.auth.signIn(options));
            }}
          >
            {tr("Sign in", "تسجيل الدخول")}
          </button>
          <button
            type="button"
            className="outlined-button justify-center"
            onClick={() => {
              void settle(lovable.auth.signUp(options));
            }}
          >
            {tr("Create student account", "إنشاء حساب طالب")}
          </button>
        </div>
        <p className="muted mt-5 text-sm">
          {tr(
            "Every new account starts as a student. Doctors are invited by the Super Admin and receive their role after signing in with the invited email address.",
            "كل حساب جديد يبدأ كطالب. الأطباء يدعوهم المدير العام ويحصلون على دورهم بعد تسجيل الدخول بالبريد المدعوّ.",
          )}
        </p>
        <Link to="/" className="auth-back">
          {tr("Back to home", "العودة إلى الرئيسية")}
        </Link>
      </div>
    </div>
  );
}
