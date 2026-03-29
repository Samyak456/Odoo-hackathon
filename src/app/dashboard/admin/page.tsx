import { Role, RuleMode } from "@prisma/client";
import { createUserAction, updateApprovalFlowAction, updateSettingsAction } from "@/app/actions";
import { getCurrentUser } from "@/lib/auth";
import { getDashboardData } from "@/lib/queries";

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== Role.ADMIN) {
    return null;
  }

  const data = await getDashboardData(user.companyId, user.id, user.role);

  return (
    <div className="content-grid">
      <section className="panel">
        <p className="eyebrow">Workspace Settings</p>
        <h2>Approval strategy</h2>
        <form action={updateSettingsAction} className="form-grid">
          <label>
            Company Name
            <input name="companyName" defaultValue={user.company.name} required />
          </label>
          <label>
            Country
            <input name="country" defaultValue={user.company.country} required />
          </label>
          <label>
            Minimum Approval Percent
            <input name="minApprovalPercent" type="number" min="1" max="100" defaultValue={user.company.minApprovalPercent} required />
          </label>
          <label>
            Rule Mode
            <select name="ruleMode" defaultValue={user.company.ruleMode}>
              {Object.values(RuleMode).map((mode) => (
                <option key={mode} value={mode}>
                  {mode}
                </option>
              ))}
            </select>
          </label>
          <label>
            VIP Approver
            <select name="vipApproverId" defaultValue={data.vip?.userId ?? ""}>
              <option value="">None</option>
              {data.users.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </select>
          </label>
          <label className="stack-row" style={{ alignItems: "end" }}>
            <input
              name="requireManagerApproval"
              type="checkbox"
              defaultChecked={user.company.requireManagerApproval}
              style={{ width: 18, height: 18 }}
            />
            Require manager approval first
          </label>
          <div className="form-grid__full form-actions">
            <button type="submit" className="primary-button">Save Settings</button>
          </div>
        </form>
      </section>

      <section className="panel-stack">
        <section className="panel">
          <p className="eyebrow">Approval Flow Builder</p>
          <h2>Make the flow obvious</h2>
          <p>Manager approval can still run first if enabled. These are the follow-up approver slots for every new expense.</p>
          <form action={updateApprovalFlowAction} className="form-grid">
            <label>
              Step 1 Label
              <input name="stepOneLabel" defaultValue={data.company?.approverTemplates[0]?.label ?? "Finance Review"} required />
            </label>
            <label>
              Step 1 Approver
              <select name="stepOneApproverId" defaultValue={data.company?.approverTemplates[0]?.approverId ?? ""}>
                <option value="">None</option>
                {data.users.map((member) => (
                  <option key={member.id} value={member.id}>{member.name}</option>
                ))}
              </select>
            </label>
            <label>
              Step 2 Label
              <input name="stepTwoLabel" defaultValue={data.company?.approverTemplates[1]?.label ?? "Director Review"} required />
            </label>
            <label>
              Step 2 Approver
              <select name="stepTwoApproverId" defaultValue={data.company?.approverTemplates[1]?.approverId ?? ""}>
                <option value="">None</option>
                {data.users.map((member) => (
                  <option key={member.id} value={member.id}>{member.name}</option>
                ))}
              </select>
            </label>
            <label>
              Step 3 Label
              <input name="stepThreeLabel" defaultValue={data.company?.approverTemplates[2]?.label ?? "Executive Sign-off"} required />
            </label>
            <label>
              Step 3 Approver
              <select name="stepThreeApproverId" defaultValue={data.company?.approverTemplates[2]?.approverId ?? ""}>
                <option value="">None</option>
                {data.users.map((member) => (
                  <option key={member.id} value={member.id}>{member.name}</option>
                ))}
              </select>
            </label>
            <div className="form-grid__full form-actions">
              <button type="submit" className="primary-button">Save Flow</button>
            </div>
          </form>
        </section>

        <section className="panel">
        <p className="eyebrow">User Management</p>
        <h2>Add team members</h2>
        <form action={createUserAction} className="form-grid">
          <label>
            Name
            <input name="name" required />
          </label>
          <label>
            Email
            <input name="email" type="email" required />
          </label>
          <label>
            Password
            <input name="password" type="password" minLength={6} required />
          </label>
          <label>
            Role
            <select name="role" defaultValue={Role.EMPLOYEE}>
              {Object.values(Role).map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>
          </label>
          <label>
            Title
            <input name="title" />
          </label>
          <label>
            Manager
            <select name="managerId" defaultValue="">
              <option value="">None</option>
              {data.users.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </select>
          </label>
          <label className="stack-row" style={{ alignItems: "end" }}>
            <input name="isFinanceApprover" type="checkbox" style={{ width: 18, height: 18 }} />
            Finance approver
          </label>
          <label className="stack-row" style={{ alignItems: "end" }}>
            <input name="isDirectorApprover" type="checkbox" style={{ width: 18, height: 18 }} />
            Director approver
          </label>
          <label className="stack-row" style={{ alignItems: "end" }}>
            <input name="isSpecialApprover" type="checkbox" style={{ width: 18, height: 18 }} />
            Special approver
          </label>
          <div className="form-grid__full form-actions">
            <button type="submit" className="primary-button">Create User</button>
          </div>
        </form>
        </section>
      </section>
    </div>
  );
}
