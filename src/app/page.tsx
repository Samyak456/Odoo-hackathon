import Link from "next/link";
import { ArrowRight, BrainCircuit, CheckCheck, ScanText, ShieldCheck } from "lucide-react";
import { getSession } from "@/lib/auth";

export default async function HomePage() {
  const session = await getSession();

  return (
    <main className="landing">
      <section className="landing__hero">
        <div className="hero-card">
          <span className="eyebrow">Winning hackathon angle</span>
          <h1>Reimbursements that move as fast as the teams spending the money.</h1>
          <p>
            Reimbursely combines OCR receipt intake, multi-level approval routing, hybrid approval rules,
            and company-currency normalization in one sharp demo-ready workflow.
          </p>
          <div className="hero-actions">
            <Link href={session ? "/dashboard" : "/signup"} className="primary-button">
              {session ? "Open Dashboard" : "Launch Workspace"}
              <ArrowRight size={16} />
            </Link>
            <Link href="/login" className="secondary-button">
              Use Demo Login
            </Link>
          </div>
          <div className="hero-grid">
            <div className="feature-card">
              <ShieldCheck size={20} />
              <h3>Control</h3>
              <p>Company bootstrap, role management, manager relationships, and admin override.</p>
            </div>
            <div className="feature-card">
              <CheckCheck size={20} />
              <h3>Workflow</h3>
              <p>Manager-first approval, sequenced approvers, and hybrid percentage or VIP rules.</p>
            </div>
            <div className="feature-card">
              <ScanText size={20} />
              <h3>OCR</h3>
              <p>Scan receipts and prefill amount, date, merchant, description, and category.</p>
            </div>
          </div>
        </div>
        <div className="hero-card">
          <span className="eyebrow">Pitch narrative</span>
          <div className="panel-stack">
            <div className="panel">
              <strong>Pain is obvious.</strong>
              <p>Manual reimbursement flows are slow, opaque, and messy across currencies and approval chains.</p>
            </div>
            <div className="panel">
              <strong>Demo is complete.</strong>
              <p>Signup, role setup, employee submission, approver inboxes, and OCR are all live in one app.</p>
            </div>
            <div className="panel">
              <strong>AI is practical.</strong>
              <p><BrainCircuit size={16} style={{ verticalAlign: "middle", marginRight: 6 }} />OCR removes tedious manual entry instead of being decorative.</p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
