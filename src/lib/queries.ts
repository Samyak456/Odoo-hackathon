import { ApprovalStatus, ExpenseStatus, Role } from "@prisma/client";
import { db } from "@/lib/db";

export async function getDashboardData(companyId: string, userId: string, role: Role) {
  const where =
    role === Role.EMPLOYEE
      ? { companyId, submittedById: userId }
      : role === Role.MANAGER
        ? {
            companyId,
            OR: [
              { submittedById: userId },
              { approvals: { some: { approverId: userId } } },
            ],
          }
        : { companyId };

  const [expenses, pendingApprovals, users, company, vip] = await Promise.all([
    db.expense.findMany({
      where,
      include: {
        submittedBy: true,
        approvals: {
          include: { approver: true },
          orderBy: { sequence: "asc" },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    db.expenseApproval.findMany({
      where: {
        approverId: userId,
        status: ApprovalStatus.PENDING,
        expense: {
          companyId,
        },
      },
      include: {
        expense: {
          include: {
            submittedBy: true,
            company: true,
            approvals: {
              include: {
                approver: true,
              },
              orderBy: { sequence: "asc" },
            },
          },
        },
      },
      orderBy: { createdAt: "asc" },
    }),
    db.user.findMany({
      where: { companyId },
      include: {
        manager: true,
        directReports: true,
      },
      orderBy: { name: "asc" },
    }),
    db.company.findUnique({
      where: { id: companyId },
      include: {
        approverTemplates: {
          include: {
            approver: true,
          },
          orderBy: { sequence: "asc" },
        },
      },
    }),
    db.companyRuleOverride.findFirst({
      where: { companyId, actsAsVip: true },
      include: {
        user: true,
      },
    }),
  ]);

  const stats = {
    totalExpenses: expenses.length,
    totalSpend: expenses.reduce((sum, expense) => sum + expense.amountInCompanyCurrency, 0),
    approvedCount: expenses.filter((expense) => expense.status === ExpenseStatus.APPROVED).length,
    rejectedCount: expenses.filter((expense) => expense.status === ExpenseStatus.REJECTED).length,
    pendingCount: expenses.filter((expense) => expense.status === ExpenseStatus.PENDING).length,
  };

  return {
    expenses,
    pendingApprovals,
    users,
    company,
    vip,
    stats,
  };
}
