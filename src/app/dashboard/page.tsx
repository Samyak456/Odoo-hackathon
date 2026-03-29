import { AlertTriangle, CheckCircle2, Clock3, IndianRupee, XCircle } from "lucide-react";
import { reviewExpenseAction } from "@/app/actions";
import { ApprovalTimeline } from "@/components/approval-timeline";
import { StatCard } from "@/components/stat-card";
import { StatusPill } from "@/components/status-pill";
import { getCurrentUser } from "@/lib/auth";
import { getApprovalStages, getExpenseFlags } from "@/lib/insights";
import { getDashboardData } from "@/lib/queries";
import { formatCurrency } from "@/lib/utils";
import { getRuleSummary } from "@/lib/workflow";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) {
    return null;
  }

  const data = await getDashboardData(user.companyId, user.id, user.role);

  return (
    <div className="dashboard-grid">
      <section className="stats-grid">
        <StatCard
          label="Total Expenses"
          value={String(data.stats.totalExpenses)}
          hint="Claims visible in your workspace"
          icon={<Clock3 size={20} />}
        />
        <StatCard
          label="Company-Currency Spend"
          value={formatCurrency(data.stats.totalSpend, user.company.defaultCurrency)}
          hint="Normalized into the company default currency"
          icon={<IndianRupee size={20} />}
        />
        <StatCard
          label="Approved"
          value={String(data.stats.approvedCount)}
          hint={`${data.stats.pendingCount} still pending`}
          icon={<CheckCircle2 size={20} />}
        />
        <StatCard
          label="Flagged Claims"
          value={String(data.expenses.filter((expense) => getExpenseFlags(expense, data.expenses).length).length)}
          hint="High-value, duplicate, or receipt-light claims"
          icon={<AlertTriangle size={20} />}
        />
      </section>

      <section className="content-grid">
        <div className="panel">
          <div className="stack-row">
            <div>
              <p className="eyebrow">Expense Feed</p>
              <h2>Latest claims</h2>
            </div>
          </div>
          {data.expenses.length ? (
            <table className="table">
              <thead>
                <tr>
                  <th>Expense</th>
                  <th>Employee</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {data.expenses.slice(0, 8).map((expense) => (
                  <tr key={expense.id}>
                    <td>
                      <strong>{expense.title}</strong>
                      <div className="expense-meta">
                        <span>{expense.category}</span>
                        <span>{expense.spentAt.toLocaleDateString()}</span>
                      </div>
                      {getExpenseFlags(expense, data.expenses).length ? (
                        <div className="flag-list" style={{ marginTop: "0.4rem" }}>
                          {getExpenseFlags(expense, data.expenses).map((flag) => (
                            <span key={flag} className="flag">{flag}</span>
                          ))}
                        </div>
                      ) : null}
                    </td>
                    <td>{expense.submittedBy.name}</td>
                    <td>
                      <strong>{formatCurrency(expense.amount, expense.currency)}</strong>
                      <div className="expense-meta">
                        <span>{formatCurrency(expense.amountInCompanyCurrency, user.company.defaultCurrency)}</span>
                      </div>
                    </td>
                    <td><StatusPill status={expense.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="empty-state">No expenses yet. Create the first claim from Submit Expense.</p>
          )}
        </div>

        <div className="panel-stack">
          <div className="panel">
            <p className="eyebrow">Approval Logic</p>
            <h2>Current rule setup</h2>
            <p>{data.company ? getRuleSummary(data.company, data.vip?.user.name) : "No company settings found."}</p>
          </div>

          <div className="panel">
            <p className="eyebrow">Approval Inbox</p>
            <h2>Waiting for you</h2>
            {data.pendingApprovals.length ? (
              data.pendingApprovals.map((approval) => (
                <div key={approval.id} className="approval-card">
                  <div>
                    <strong>{approval.expense.title}</strong>
                    <div className="expense-meta">
                      <span>{approval.expense.submittedBy.name}</span>
                      <span>{approval.roleLabel}</span>
                      <span>{formatCurrency(approval.expense.amountInCompanyCurrency, approval.expense.company.defaultCurrency)}</span>
                    </div>
                    {getExpenseFlags(approval.expense, data.expenses).length ? (
                      <div className="flag-list" style={{ marginTop: "0.4rem" }}>
                        {getExpenseFlags(approval.expense, data.expenses).map((flag) => (
                          <span key={flag} className="flag">{flag}</span>
                        ))}
                      </div>
                    ) : null}
                  </div>
                  <ApprovalTimeline stages={getApprovalStages(approval.expense.approvals)} />
                  <form action={reviewExpenseAction} className="form-stack">
                    <input type="hidden" name="expenseId" value={approval.expenseId} />
                    <textarea name="comment" rows={3} placeholder="Add an approval or rejection comment" />
                    <div className="stack-row">
                      <button type="submit" name="decision" value="approve" className="primary-button">
                        Approve
                      </button>
                      <button type="submit" name="decision" value="reject" className="secondary-button">
                        <XCircle size={16} />
                        Reject
                      </button>
                    </div>
                  </form>
                </div>
              ))
            ) : (
              <p className="empty-state">Nothing is waiting on you right now.</p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
