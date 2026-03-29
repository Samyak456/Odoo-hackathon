import Link from "next/link";
import { Home, LogOut, PlusCircle, Settings2, Users } from "lucide-react";
import { logoutAction } from "@/app/actions";
import type { CurrentUser } from "@/lib/auth";
import { getInitials } from "@/lib/utils";

export function TopNav({ user }: { user: CurrentUser }) {
  return (
    <header className="top-nav panel">
      <div>
        <p className="eyebrow">Reimbursely</p>
        <h1>{user.company.name}</h1>
        <p>
          {user.role} · {user.company.defaultCurrency} · {user.company.country}
        </p>
      </div>
      <nav className="top-nav__links">
        <Link href="/dashboard" className="top-nav__link">
          <Home size={16} />
          Overview
        </Link>
        <Link href="/dashboard/expenses/new" className="top-nav__link">
          <PlusCircle size={16} />
          Submit Expense
        </Link>
        {user.role !== "EMPLOYEE" ? (
          <Link href="/dashboard/team" className="top-nav__link">
            <Users size={16} />
            Team
          </Link>
        ) : null}
        {user.role === "ADMIN" ? (
          <Link href="/dashboard/admin" className="top-nav__link">
            <Settings2 size={16} />
            Admin
          </Link>
        ) : null}
      </nav>
      <div className="top-nav__meta">
        <div className="avatar">{getInitials(user.name)}</div>
        <div>
          <strong>{user.name}</strong>
          <p>{user.title ?? "Team member"}</p>
        </div>
        <form action={logoutAction}>
          <button type="submit" className="ghost-button">
            <LogOut size={16} />
            Logout
          </button>
        </form>
      </div>
    </header>
  );
}
