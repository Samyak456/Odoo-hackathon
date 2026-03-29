import type { ReactNode } from "react";
import Link from "next/link";

type AuthCardProps = {
  title: string;
  description: string;
  children: ReactNode;
  footer: ReactNode;
};

export function AuthCard({ title, description, children, footer }: AuthCardProps) {
  return (
    <section className="auth-card">
      <div className="auth-card__brand">
        <div className="auth-card__brand-mark">R</div>
        <div>
          <strong>Reimbursely</strong>
          <p>Expense operations platform</p>
        </div>
      </div>
      <h1>{title}</h1>
      <p>{description}</p>
      <div className="auth-card__content">{children}</div>
      <div className="auth-card__footer">{footer}</div>
      <p className="auth-card__demo">
        Sample account: <Link href="/login">admin@northstar.test / demo1234</Link>
      </p>
    </section>
  );
}
