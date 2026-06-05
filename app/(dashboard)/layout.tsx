"use client";
import { useSession, signOut } from "next-auth/react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { useEffect } from "react";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const path = usePathname();

  useEffect(() => {
    if (status === "unauthenticated") router.push("/login");
  }, [status, router]);

  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-green-50 to-teal-50">
        <div className="text-green-600 text-lg font-semibold animate-pulse">Loading…</div>
      </div>
    );
  }

  if (!session) return null;

  const navLinks = [
    { href: "/", label: "🧪 Recipe Builder" },
    { href: "/recipes", label: "📁 My Recipes" },
    { href: "/admin", label: "⚙️ Unit Config" },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-teal-50">
      <nav className="bg-white border-b border-gray-100 shadow-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 flex items-center justify-between h-14">
          <div className="flex items-center gap-6">
            <span className="text-lg font-bold text-green-700 flex items-center gap-2">
              🥤 <span className="hidden sm:inline">Smoothie Lab</span>
            </span>
            <div className="flex gap-1">
              {navLinks.map(l => (
                <Link key={l.href} href={l.href}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                    path === l.href
                      ? "bg-green-100 text-green-700"
                      : "text-gray-500 hover:text-gray-800 hover:bg-gray-100"
                  }`}>
                  {l.label}
                </Link>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-500 hidden sm:inline">Hi, {session.user?.name}</span>
            <button onClick={() => signOut({ callbackUrl: "/login" })}
              className="text-sm text-gray-500 hover:text-red-500 transition-colors">
              Sign out
            </button>
          </div>
        </div>
      </nav>
      <main className="max-w-7xl mx-auto px-4 py-6">{children}</main>
    </div>
  );
}
