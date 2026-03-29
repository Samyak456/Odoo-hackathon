"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma, Role, RuleMode } from "@prisma/client";
import { z } from "zod";
import { clearSession, createSession, hashPassword, requireRole, requireSession, verifyPassword } from "@/lib/auth";
import { COUNTRY_CURRENCY_MAP, EXPENSE_CATEGORIES } from "@/lib/constants";
import { db } from "@/lib/db";
import { createExpenseWithWorkflow, handleExpenseDecision } from "@/lib/workflow";

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().trim().min(6),
});

const signupSchema = z.object({
  name: z.string().min(2),
  companyName: z.string().min(2),
  country: z.string().min(2),
  email: z.string().trim().email(),
  password: z.string().trim().min(6),
});

const userSchema = z.object({
  name: z.string().min(2),
  email: z.string().trim().email(),
  password: z.string().trim().min(6),
  role: z.nativeEnum(Role),
  title: z.string().optional(),
  managerId: z.string().optional(),
  isFinanceApprover: z.boolean().optional(),
  isDirectorApprover: z.boolean().optional(),
  isSpecialApprover: z.boolean().optional(),
});

const settingsSchema = z.object({
  companyName: z.string().min(2),
  country: z.string().min(2),
  requireManagerApproval: z.boolean(),
  minApprovalPercent: z.coerce.number().min(1).max(100),
  ruleMode: z.nativeEnum(RuleMode),
  vipApproverId: z.string().optional(),
});

const approvalFlowSchema = z.object({
  stepOneApproverId: z.string().optional(),
  stepOneLabel: z.string().trim().min(2),
  stepTwoApproverId: z.string().optional(),
  stepTwoLabel: z.string().trim().min(2),
  stepThreeApproverId: z.string().optional(),
  stepThreeLabel: z.string().trim().min(2),
});

const expenseSchema = z.object({
  title: z.string().min(2),
  amount: z.coerce.number().positive(),
  currency: z.string().length(3),
  category: z.enum(EXPENSE_CATEGORIES as [string, ...string[]]),
  description: z.string().min(5),
  spentAt: z.string(),
  merchantName: z.string().optional(),
  receiptText: z.string().optional(),
});

const resetPasswordSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().trim().min(6),
});

function normalizeBoolean(value: FormDataEntryValue | null) {
  return value === "on" || value === "true";
}

export type FormActionState = {
  error?: string;
  success?: string;
};

export async function signupAction(formData: FormData) {
  const values = signupSchema.parse({
    name: formData.get("name"),
    companyName: formData.get("companyName"),
    country: formData.get("country"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  const existing = await db.user.findUnique({
    where: { email: values.email.toLowerCase() },
  });

  if (existing) {
    throw new Error("An account already exists for this email.");
  }

  const company = await db.company.create({
    data: {
      name: values.companyName,
      country: values.country,
      defaultCurrency: COUNTRY_CURRENCY_MAP[values.country] ?? "USD",
      requireManagerApproval: true,
      minApprovalPercent: 60,
      ruleMode: RuleMode.HYBRID,
    },
  });

  const user = await db.user.create({
    data: {
      companyId: company.id,
      name: values.name,
      email: values.email.toLowerCase(),
      passwordHash: await hashPassword(values.password),
      role: Role.ADMIN,
      title: "Company Admin",
    },
  });

  await createSession({
    userId: user.id,
    companyId: company.id,
    role: user.role,
    email: user.email,
  });

  redirect("/dashboard");
}

export async function loginAction(formData: FormData) {
  const values = loginSchema.parse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  const user = await db.user.findUnique({
    where: { email: values.email.toLowerCase() },
  });

  if (!user) {
    throw new Error("No account found for that email.");
  }

  const validPassword = await verifyPassword(values.password, user.passwordHash);
  if (!validPassword) {
    throw new Error("Incorrect password.");
  }

  await createSession({
    userId: user.id,
    companyId: user.companyId,
    role: user.role,
    email: user.email,
  });

  redirect("/dashboard");
}

export async function logoutAction() {
  await clearSession();
  redirect("/login");
}

export async function demoLoginAction(formData: FormData) {
  const email = String(formData.get("email") || "").trim().toLowerCase();

  const user = await db.user.findUnique({
    where: { email },
  });

  if (!user) {
    throw new Error("Demo account not found.");
  }

  await createSession({
    userId: user.id,
    companyId: user.companyId,
    role: user.role,
    email: user.email,
  });

  redirect("/dashboard");
}

export async function resetPasswordAction(formData: FormData) {
  const values = resetPasswordSchema.parse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  const user = await db.user.findUnique({
    where: { email: values.email.toLowerCase() },
  });

  if (!user) {
    throw new Error("No account found for that email.");
  }

  await db.user.update({
    where: { id: user.id },
    data: {
      passwordHash: await hashPassword(values.password),
    },
  });

  await createSession({
    userId: user.id,
    companyId: user.companyId,
    role: user.role,
    email: user.email,
  });

  redirect("/dashboard");
}

export async function createUserAction(formData: FormData) {
  const session = await requireRole([Role.ADMIN]);
  const values = userSchema.parse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
    role: formData.get("role"),
    title: formData.get("title")?.toString() || undefined,
    managerId: formData.get("managerId")?.toString() || undefined,
    isFinanceApprover: normalizeBoolean(formData.get("isFinanceApprover")),
    isDirectorApprover: normalizeBoolean(formData.get("isDirectorApprover")),
    isSpecialApprover: normalizeBoolean(formData.get("isSpecialApprover")),
  });

  const normalizedEmail = values.email.toLowerCase();
  const normalizedTitle = values.title?.trim() ? values.title.trim() : null;
  const normalizedManagerId = values.managerId?.trim() ? values.managerId.trim() : null;

  const existingUser = await db.user.findUnique({
    where: { email: normalizedEmail },
  });

  if (existingUser) {
    throw new Error("A team member with this email already exists.");
  }

  if (normalizedManagerId) {
    const manager = await db.user.findFirst({
      where: {
        id: normalizedManagerId,
        companyId: session.companyId,
      },
    });

    if (!manager) {
      throw new Error("Selected manager was not found in this company.");
    }
  }

  try {
    await db.user.create({
      data: {
        companyId: session.companyId,
        name: values.name.trim(),
        email: normalizedEmail,
        passwordHash: await hashPassword(values.password),
        role: values.role,
        title: normalizedTitle,
        managerId: normalizedManagerId,
        isFinanceApprover: values.isFinanceApprover ?? false,
        isDirectorApprover: values.isDirectorApprover ?? false,
        isSpecialApprover: values.isSpecialApprover ?? false,
      },
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new Error("A team member with this email already exists.");
    }

    throw new Error("Unable to create the team member right now. Please review the form and try again.");
  }

  revalidatePath("/dashboard/admin");
}

export async function createUserActionState(
  _previousState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  try {
    await createUserAction(formData);
    return {
      success: "Team member created successfully.",
    };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Unable to create the team member.",
    };
  }
}

export async function updateSettingsAction(formData: FormData) {
  const session = await requireRole([Role.ADMIN]);
  const values = settingsSchema.parse({
    companyName: formData.get("companyName"),
    country: formData.get("country"),
    requireManagerApproval: normalizeBoolean(formData.get("requireManagerApproval")),
    minApprovalPercent: formData.get("minApprovalPercent"),
    ruleMode: formData.get("ruleMode"),
    vipApproverId: formData.get("vipApproverId")?.toString() || undefined,
  });

  const company = await db.company.update({
    where: { id: session.companyId },
    data: {
      name: values.companyName,
      country: values.country,
      defaultCurrency: COUNTRY_CURRENCY_MAP[values.country] ?? "USD",
      requireManagerApproval: values.requireManagerApproval,
      minApprovalPercent: values.minApprovalPercent,
      ruleMode: values.ruleMode,
    },
  });

  await db.companyRuleOverride.deleteMany({
    where: { companyId: company.id },
  });

  if (values.vipApproverId) {
    await db.companyRuleOverride.create({
      data: {
        companyId: company.id,
        userId: values.vipApproverId,
        actsAsVip: true,
      },
    });
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/admin");
}

export async function createExpenseAction(formData: FormData) {
  const session = await requireSession();
  const values = expenseSchema.parse({
    title: formData.get("title"),
    amount: formData.get("amount"),
    currency: formData.get("currency"),
    category: formData.get("category"),
    description: formData.get("description"),
    spentAt: formData.get("spentAt"),
    merchantName: formData.get("merchantName")?.toString() || undefined,
    receiptText: formData.get("receiptText")?.toString() || undefined,
  });

  await createExpenseWithWorkflow({
    companyId: session.companyId,
    submittedById: session.userId,
    title: values.title,
    amount: values.amount,
    currency: values.currency.toUpperCase(),
    category: values.category,
    description: values.description,
    spentAt: new Date(values.spentAt),
    merchantName: values.merchantName,
    receiptText: values.receiptText,
  });

  revalidatePath("/dashboard");
  redirect("/dashboard?created=1");
}

export async function updateApprovalFlowAction(formData: FormData) {
  const session = await requireRole([Role.ADMIN]);
  const values = approvalFlowSchema.parse({
    stepOneApproverId: formData.get("stepOneApproverId")?.toString() || undefined,
    stepOneLabel: formData.get("stepOneLabel"),
    stepTwoApproverId: formData.get("stepTwoApproverId")?.toString() || undefined,
    stepTwoLabel: formData.get("stepTwoLabel"),
    stepThreeApproverId: formData.get("stepThreeApproverId")?.toString() || undefined,
    stepThreeLabel: formData.get("stepThreeLabel"),
  });

  await db.approverTemplate.deleteMany({
    where: { companyId: session.companyId },
  });

  const templates = [
    {
      approverId: values.stepOneApproverId,
      sequence: 1,
      label: values.stepOneLabel,
    },
    {
      approverId: values.stepTwoApproverId,
      sequence: 2,
      label: values.stepTwoLabel,
    },
    {
      approverId: values.stepThreeApproverId,
      sequence: 3,
      label: values.stepThreeLabel,
    },
  ].filter((item) => item.approverId);

  if (templates.length) {
    await db.approverTemplate.createMany({
      data: templates.map((template) => ({
        companyId: session.companyId,
        approverId: template.approverId!,
        sequence: template.sequence,
        label: template.label,
      })),
    });
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/admin");
}

export async function reviewExpenseAction(formData: FormData) {
  const session = await requireRole([Role.ADMIN, Role.MANAGER]);

  await handleExpenseDecision({
    expenseId: String(formData.get("expenseId")),
    approverId: session.userId,
    decision: String(formData.get("decision")) === "reject" ? "reject" : "approve",
    comment: formData.get("comment")?.toString() || undefined,
  });

  revalidatePath("/dashboard");
}
