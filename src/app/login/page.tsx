import Link from "next/link";
import { loginAction } from "@/app/actions/auth";
import { ErrorBanner } from "@/components/error-banner";
import { getSession, homeForRole } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const [session, params] = await Promise.all([getSession(), searchParams]);
  if (session) redirect(homeForRole(session.role));

  return (
    <div className="auth-page">
      <div className="auth-card">
        <p className="eyebrow">Welcome back</p>
        <h1>Good to see you.</h1>
        <p className="auth-intro">Sign in to pick up where you left off.</p>
        <ErrorBanner code={params.error} />
        <form action={loginAction} className="form-stack">
          <label>Email<input type="email" name="email" autoComplete="email" required /></label>
          <label>Password<input type="password" name="password" autoComplete="current-password" required /></label>
          <button className="button button-dark button-wide" type="submit">Sign in</button>
        </form>
        <p className="auth-switch">New to NOVORA? <Link href="/register">Create an account</Link></p>
        <div className="demo-box">
          <strong>Demo accounts</strong>
          <p>Use password <code>novora-demo-2026</code> with:</p>
          <span>customer@novora.local · merchant@novora.local</span>
          <span>admin@novora.local · driver@novora.local · grocer@novora.local</span>
        </div>
      </div>
      <div className="auth-side"><span className="auth-illustration" aria-hidden="true">✳</span><p>Local favorites.<br />A little closer.</p></div>
    </div>
  );
}
