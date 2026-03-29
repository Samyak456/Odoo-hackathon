import Link from "next/link";
import { AuthCard } from "@/components/auth-card";
import { signupAction } from "@/app/actions";

export default function SignupPage() {
  return (
    <main className="auth-layout">
      <AuthCard
        title="Create your company workspace"
        description="Create a company workspace, assign the local currency, and start with an admin account."
        footer={<p>Already have access? <Link href="/login">Sign in</Link></p>}
      >
        <form action={signupAction} className="form-grid">
          <label>
            Your Name
            <input name="name" required />
          </label>
          <label>
            Company Name
            <input name="companyName" required />
          </label>
          <label>
            Country
            <input name="country" placeholder="India" required />
          </label>
          <label>
            Work Email
            <input name="email" type="email" required />
          </label>
          <label className="form-grid__full">
            Password
            <input name="password" type="password" minLength={6} required />
          </label>
          <div className="form-grid__full form-actions">
            <button type="submit" className="primary-button">Create Workspace</button>
          </div>
        </form>
      </AuthCard>
    </main>
  );
}
