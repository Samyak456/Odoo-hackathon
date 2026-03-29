import Link from "next/link";
import { AuthCard } from "@/components/auth-card";
import { demoLoginAction, loginAction, resetPasswordAction } from "@/app/actions";

export default function LoginPage() {
  return (
    <main className="auth-layout">
      <AuthCard
        title="Welcome back"
        description="Sign in as admin, manager, or employee and walk through the reimbursement workflow."
        footer={<p>Need a new company workspace? <Link href="/signup">Create it here</Link></p>}
      >
        <form action={loginAction} className="form-grid">
          <label className="form-grid__full">
            Email
            <input name="email" type="email" required />
          </label>
          <label className="form-grid__full">
            Password
            <input name="password" type="password" required />
          </label>
          <div className="form-grid__full form-actions">
            <button type="submit" className="primary-button">Sign In</button>
          </div>
        </form>
        <div className="panel-stack" style={{ marginTop: "1rem" }}>
          <div className="panel">
            <p className="eyebrow">Instant Demo Access</p>
            <div className="stack-row">
              <form action={demoLoginAction}>
                <input type="hidden" name="email" value="admin@northstar.test" />
                <button type="submit" className="secondary-button">Login as Admin</button>
              </form>
              <form action={demoLoginAction}>
                <input type="hidden" name="email" value="manager@northstar.test" />
                <button type="submit" className="secondary-button">Login as Manager</button>
              </form>
              <form action={demoLoginAction}>
                <input type="hidden" name="email" value="employee@northstar.test" />
                <button type="submit" className="secondary-button">Login as Employee</button>
              </form>
            </div>
          </div>
          <div className="panel">
            <p className="eyebrow">Local Password Reset</p>
            <p>If a workspace password gets out of sync during local testing, reset it here and continue.</p>
            <form action={resetPasswordAction} className="form-grid">
              <label>
                Account Email
                <input name="email" type="email" required />
              </label>
              <label>
                New Password
                <input name="password" type="password" minLength={6} required />
              </label>
              <div className="form-grid__full form-actions">
                <button type="submit" className="secondary-button">Reset and Sign In</button>
              </div>
            </form>
          </div>
        </div>
      </AuthCard>
    </main>
  );
}
