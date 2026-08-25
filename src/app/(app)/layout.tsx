import Link from "next/link";
import { getSession } from "@/lib/auth/session";
import { logout } from "@/app/login/actions";

const NAV_LINKS = [
  { href: "/students", label: "Students" },
  { href: "/subjects", label: "Subjects" },
  { href: "/sessions/new", label: "New session" },
  { href: "/attendance", label: "Attendance" },
  { href: "/rankings", label: "Rankings" },
];

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-neutral-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-6">
            <Link href="/students" className="text-base font-semibold text-neutral-900">
              Kaksha
            </Link>
            <nav className="flex gap-4 text-sm text-neutral-600">
              {NAV_LINKS.map((link) => (
                <Link key={link.href} href={link.href} className="hover:text-neutral-900">
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-3 text-sm text-neutral-500">
            {session && <span>{session.username}</span>}
            <form action={logout}>
              <button type="submit" className="hover:text-neutral-900">
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</main>
    </div>
  );
}
