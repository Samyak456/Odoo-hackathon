import { getCurrentUser } from "@/lib/auth";
import { getDashboardData } from "@/lib/queries";

export default async function TeamPage() {
  const user = await getCurrentUser();
  if (!user) {
    return null;
  }

  const data = await getDashboardData(user.companyId, user.id, user.role);

  return (
    <section className="panel">
      <p className="eyebrow">People</p>
      <h2>Company directory</h2>
      <table className="table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Role</th>
            <th>Title</th>
            <th>Manager</th>
            <th>Direct Reports</th>
          </tr>
        </thead>
        <tbody>
          {data.users.map((member) => (
            <tr key={member.id}>
              <td>{member.name}</td>
              <td>{member.role}</td>
              <td>{member.title ?? "Team member"}</td>
              <td>{member.manager?.name ?? "None"}</td>
              <td>{member.directReports.length}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
