import { ExpenseForm } from "@/components/expense-form";
import { getCurrentUser } from "@/lib/auth";

export default async function NewExpensePage() {
  const user = await getCurrentUser();
  if (!user) {
    return null;
  }

  return (
    <section className="panel-stack">
      <div className="panel">
        <p className="eyebrow">Expense Submission</p>
        <h2>Submit a new claim</h2>
        <p>OCR can draft the form from a receipt image, but you can also enter everything manually.</p>
      </div>
      <ExpenseForm defaultCurrency={user.company.defaultCurrency} />
    </section>
  );
}
