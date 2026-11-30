import Link from "next/link";
import { redirect } from "next/navigation";
import { registerAction } from "@/app/actions/auth";
import { ErrorBanner } from "@/components/error-banner";
import { getSession } from "@/lib/auth";

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const [session, params] = await Promise.all([getSession(), searchParams]);
  if (session) redirect("/");

  return (
    <div className="auth-page">
      <div className="auth-card">
        <p className="eyebrow">Join your neighborhood</p>
        <h1>Make it yours.</h1>
        <p className="auth-intro">Create your customer account to start ordering.</p>
        <ErrorBanner code={params.error} />
        {params.error === "exists" && (
          <p className="notice notice-error">Try signing in instead.</p>
        )}
        <form action={registerAction} className="form-stack">
          <label>Your name<input name="name" autoComplete="name" minLength={2} maxLength={80} required /></label>
          <label>Email<input type="email" name="email" autoComplete="email" required /></label>
          <label>Password<input type="password" name="password" autoComplete="new-password" minLength={10} required /></label>
          <label>Delivery address<input name="address" autoComplete="street-address" minLength={3} required /></label>
          <label>City<input name="city" autoComplete="address-level2" minLength={2} required /></label>
          <button className="button button-dark button-wide" type="submit">Create account</button>
        </form>
        <p className="auth-switch">Already have an account? <Link href="/login">Sign in</Link></p>
      </div>
      <div className="auth-side"><span className="auth-illustration" aria-hidden="true">✿</span><p>Fresh picks.<br />Familiar places.</p></div>
    </div>
  );
}
