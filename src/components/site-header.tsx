import Link from "next/link";
import { getSession } from "@/lib/auth";
import { logoutAction } from "@/app/actions/auth";

export async function SiteHeader() {
  const session = await getSession();
  return (
    <header className="site-header">
      <div className="header-inner">
        <Link className="brand" href="/">
          <span className="brand-mark">N</span>
          <span>NOVORA</span>
        </Link>
        <nav className="main-nav" aria-label="Main navigation">
          <Link href="/">Discover</Link>
          {session?.role === "CUSTOMER" && <Link href="/orders">My orders</Link>}
          {session?.role === "MERCHANT" && <Link href="/merchant">Merchant</Link>}
          {session?.role === "ADMIN" && <Link href="/admin">Admin</Link>}
          {session?.role === "DRIVER" && <Link href="/driver">Delivery</Link>}
        </nav>
        <div className="account-nav">
          {session ? (
            <>
              <span className="account-name">{session.name}</span>
              <form action={logoutAction}>
                <button className="button button-quiet button-small" type="submit">
                  Sign out
                </button>
              </form>
            </>
          ) : (
            <>
              <Link className="button button-quiet button-small" href="/login">Sign in</Link>
              <Link className="button button-dark button-small" href="/register">Create account</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
