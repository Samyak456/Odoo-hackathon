import { ApprovalStatus, ExpenseStatus, Role, RuleMode, type Company, type User } from "@prisma/client";
import { db } from "@/lib/db";
import { convertCurrency } from "@/lib/currency";

type SubmitExpenseInput = {
  companyId: string;
  submittedById: string;
  title: string;
  amount: number;
  currency: string;
  category: string;
  description: string;
  spentAt: Date;
  merchantName?: string;
  receiptText?: string;
};

type CompanyWithTemplates = Company & {
  approverTemplates: Array<{
    approverId: string;
    sequence: number;
    label: string;
  }>;
};

function getFirstApprovalStatus(index: number) {
  return index === 0 ? ApprovalStatus.PENDING : ApprovalStatus.SKIPPED;
}

export async function buildApprovalChain(companyId: string, submittedById: string) {
  const company = await db.company.findUnique({
    where: { id: companyId },
    include: {
      approverTemplates: {
        orderBy: { sequence: "asc" },
      },
    },
  });

  const submitter = await db.user.findUnique({
    where: { id: submittedById },
    include: {
      manager: true,
    },
  });

  if (!company || !submitter) {
    throw new Error("Unable to build the approval chain.");
  }

  const chain: Array<{ approverId: string; sequence: number; roleLabel: string }> = [];

  if (company.requireManagerApproval && submitter.managerId) {
    chain.push({
      approverId: submitter.managerId,
      sequence: 1,
      roleLabel: "Reporting Manager",
    });
  }

  for (const template of company.approverTemplates) {
    if (template.approverId === submitter.id) {
      continue;
    }

    if (chain.some((item) => item.approverId === template.approverId)) {
      continue;
    }

    chain.push({
      approverId: template.approverId,
      sequence: chain.length + 1,
      roleLabel: template.label,
    });
  }

  return {
    company,
    submitter,
    chain,
  };
}

export async function createExpenseWithWorkflow(input: SubmitExpenseInput) {
  const { company, chain } = await buildApprovalChain(input.companyId, input.submittedById);

  return db.expense.create({
    data: {
      companyId: input.companyId,
      submittedById: input.submittedById,
      title: input.title,
      amount: input.amount,
      currency: input.currency,
      amountInCompanyCurrency: convertCurrency(
        input.amount,
        input.currency,
        company.defaultCurrency,
      ),
      category: input.category,
      description: input.description,
      spentAt: input.spentAt,
      merchantName: input.merchantName,
      receiptText: input.receiptText,
      status: chain.length ? ExpenseStatus.PENDING : ExpenseStatus.APPROVED,
      approvals: {
        create: chain.map((item, index) => ({
          approverId: item.approverId,
          sequence: item.sequence,
          roleLabel: item.roleLabel,
          status: getFirstApprovalStatus(index),
        })),
      },
    },
    include: {
      approvals: {
        include: {
          approver: true,
        },
        orderBy: { sequence: "asc" },
      },
    },
  });
}

function meetsPercentRule(
  totalApprovers: number,
  approvedCount: number,
  minApprovalPercent: number,
) {
  if (!totalApprovers) {
    return true;
  }

  return approvedCount / totalApprovers >= minApprovalPercent / 100;
}

async function isVipApproval(companyId: string, approverId: string) {
  const vip = await db.companyRuleOverride.findFirst({
    where: {
      companyId,
      userId: approverId,
      actsAsVip: true,
    },
  });

  return Boolean(vip);
}

export async function handleExpenseDecision(input: {
  expenseId: string;
  approverId: string;
  decision: "approve" | "reject";
  comment?: string;
}) {
  const expense = await db.expense.findUnique({
    where: { id: input.expenseId },
    include: {
      company: true,
      approvals: {
        include: { approver: true },
        orderBy: { sequence: "asc" },
      },
    },
  });

  if (!expense) {
    throw new Error("Expense not found.");
  }

  const approval = expense.approvals.find(
    (entry) => entry.approverId === input.approverId && entry.status === ApprovalStatus.PENDING,
  );

  if (!approval) {
    throw new Error("This expense is not awaiting your approval.");
  }

  if (input.decision === "reject") {
    await db.expenseApproval.update({
      where: { id: approval.id },
      data: {
        status: ApprovalStatus.REJECTED,
        comment: input.comment,
        decidedAt: new Date(),
      },
    });

    await db.expense.update({
      where: { id: expense.id },
      data: {
        status: ExpenseStatus.REJECTED,
        lastDecisionComment: input.comment,
      },
    });

    return;
  }

  await db.expenseApproval.update({
    where: { id: approval.id },
    data: {
      status: ApprovalStatus.APPROVED,
      comment: input.comment,
      decidedAt: new Date(),
    },
  });

  const refreshedExpense = await db.expense.findUnique({
    where: { id: expense.id },
    include: {
      company: true,
      approvals: {
        orderBy: { sequence: "asc" },
      },
    },
  });

  if (!refreshedExpense) {
    return;
  }

  const approvedCount = refreshedExpense.approvals.filter(
    (entry) => entry.status === ApprovalStatus.APPROVED,
  ).length;
  const totalApprovers = refreshedExpense.approvals.length;
  const vipApproved = await isVipApproval(expense.companyId, input.approverId);
  const percentMet = meetsPercentRule(
    totalApprovers,
    approvedCount,
    expense.company.minApprovalPercent,
  );

  const shouldAutoApprove =
    expense.company.ruleMode === RuleMode.SPECIFIC
      ? vipApproved
      : expense.company.ruleMode === RuleMode.PERCENTAGE
        ? percentMet
        : expense.company.ruleMode === RuleMode.HYBRID
          ? vipApproved || percentMet
          : false;

  if (shouldAutoApprove || approvedCount === totalApprovers) {
    await db.expense.update({
      where: { id: expense.id },
      data: {
        status: ExpenseStatus.APPROVED,
        currentApprovalIndex: totalApprovers,
        lastDecisionComment: input.comment,
      },
    });
    return;
  }

  const nextApproval = refreshedExpense.approvals.find(
    (entry) => entry.status === ApprovalStatus.SKIPPED,
  );

  if (!nextApproval) {
    await db.expense.update({
      where: { id: expense.id },
      data: {
        status: ExpenseStatus.APPROVED,
        currentApprovalIndex: totalApprovers,
        lastDecisionComment: input.comment,
      },
    });
    return;
  }

  await db.expenseApproval.update({
    where: { id: nextApproval.id },
    data: {
      status: ApprovalStatus.PENDING,
    },
  });

  await db.expense.update({
    where: { id: expense.id },
    data: {
      currentApprovalIndex: nextApproval.sequence - 1,
      lastDecisionComment: input.comment,
    },
  });
}

export function canApproveExpense(user: Pick<User, "role" | "id">, approverId: string) {
  return user.role === Role.ADMIN || user.role === Role.MANAGER || user.id === approverId;
}

export function getRuleSummary(company: CompanyWithTemplates, vipName?: string | null) {
  const steps = company.approverTemplates
    .sort((first, second) => first.sequence - second.sequence)
    .map((item) => `${item.sequence}. ${item.label}`)
    .join(" -> ");

  const conditional =
    company.ruleMode === RuleMode.SEQUENTIAL
      ? "Pure sequential approval"
      : company.ruleMode === RuleMode.PERCENTAGE
        ? `${company.minApprovalPercent}% approval threshold`
        : company.ruleMode === RuleMode.SPECIFIC
          ? `Auto-approve when ${vipName ?? "VIP approver"} approves`
          : `${company.minApprovalPercent}% approvals or ${vipName ?? "VIP approver"} approval`;

  return `${steps || "Manager only"} | ${conditional}`;
}
