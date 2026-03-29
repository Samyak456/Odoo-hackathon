import Link from "next/link";
import { ArrowRight, BriefcaseBusiness, CheckCheck, ReceiptText, ShieldCheck, TrendingUp } from "lucide-react";
import { getSession } from "@/lib/auth";

export default async function HomePage() {
  const session = await getSession();

  return (
    <main className="landing">
      <section className="landing__hero landing__hero--professional">
        <div className="hero-card hero-card--primary">
          <div className="hero-card__kicker">
            <div className="hero-card__brand-mark">R</div>
            <span>Reimbursely</span>
          </div>
          <h1>Expense approvals, policy controls, and receipt capture in one workspace.</h1>
          <p>
            Manage reimbursements with structured approval flows, receipt-assisted data entry,
            role-based access, and company-currency visibility for every claim.
          </p>
          <div className="hero-actions">
            <Link href={session ? "/dashboard" : "/signup"} className="primary-button">
              {session ? "Open Workspace" : "Create Workspace"}
              <ArrowRight size={16} />
            </Link>
            <Link href="/login" className="secondary-button">
              Sign In
            </Link>
          </div>
          <div className="hero-metrics">
            <div>
              <strong>3-step</strong>
              <span>approval routing</span>
            </div>
            <div>
              <strong>OCR-assisted</strong>
              <span>expense intake</span>
            </div>
            <div>
              <strong>Hybrid</strong>
              <span>rule engine</span>
            </div>
          </div>
        </div>
        <div className="hero-card hero-card--secondary">
          <div className="feature-grid">
            <div className="feature-card">
              <ShieldCheck size={20} />
              <h3>Governance</h3>
              <p>Assign roles, define reporting managers, configure VIP approvers, and adjust policy thresholds.</p>
            </div>
            <div className="feature-card">
              <CheckCheck size={20} />
              <h3>Approval Operations</h3>
              <p>Track every stage clearly with sequential approvals, comments, and conditional routing logic.</p>
            </div>
            <div className="feature-card">
              <ReceiptText size={20} />
              <h3>Receipt Intake</h3>
              <p>Scan receipts to draft merchant, amount, date, category, and description for faster submissions.</p>
            </div>
            <div className="feature-card">
              <TrendingUp size={20} />
              <h3>Visibility</h3>
              <p>Normalize expense values into the company currency and surface risk indicators for reviewers.</p>
            </div>
            <div className="feature-card">
              <BriefcaseBusiness size={20} />
              <h3>Team Structure</h3>
              <p>Support employee, manager, and admin workflows with a shared operational view of claims.</p>
            </div>
            <div className="feature-card">
              <ArrowRight size={20} />
              <h3>Ready to Use</h3>
              <p>Use the sample workspace for review, or create your own company workspace and start operating immediately.</p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
