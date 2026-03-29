type ApprovalLike = {
  id: string;
  sequence: number;
  roleLabel: string;
  status: string;
  approver: {
    name: string;
  };
  comment?: string | null;
};

type ExpenseLike = {
  id: string;
  submittedById: string;
  amount: number;
  currency: string;
  amountInCompanyCurrency: number;
  merchantName?: string | null;
  receiptText?: string | null;
  spentAt: Date;
  approvals: ApprovalLike[];
};

export function getApprovalStages(approvals: ApprovalLike[]) {
  return approvals
    .slice()
    .sort((first, second) => first.sequence - second.sequence)
    .map((approval) => ({
      id: approval.id,
      label: approval.roleLabel,
      approverName: approval.approver.name,
      status: approval.status,
      comment: approval.comment,
    }));
}

export function getExpenseFlags(expense: ExpenseLike, allExpenses: ExpenseLike[]) {
  const flags: string[] = [];

  if (expense.amountInCompanyCurrency >= 10000) {
    flags.push("High-value claim");
  }

  if (!expense.receiptText?.trim()) {
    flags.push("No OCR / receipt text");
  }

  const duplicate = allExpenses.find(
    (candidate) =>
      candidate.id !== expense.id &&
      candidate.submittedById === expense.submittedById &&
      candidate.currency === expense.currency &&
      Math.abs(candidate.amount - expense.amount) < 0.01 &&
      candidate.merchantName?.trim().toLowerCase() === expense.merchantName?.trim().toLowerCase() &&
      candidate.spentAt.toDateString() === expense.spentAt.toDateString(),
  );

  if (duplicate) {
    flags.push("Potential duplicate");
  }

  const pending = expense.approvals.filter((approval) => approval.status === "PENDING");
  if (pending.length > 1) {
    flags.push("Parallel approval");
  }

  return flags;
}
