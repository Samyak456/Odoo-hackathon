import { Role, RuleMode } from "@prisma/client";
import { db } from "../src/lib/db";
import { hashPassword } from "../src/lib/auth";
import { convertCurrency } from "../src/lib/currency";

async function main() {
  await db.expenseApproval.deleteMany();
  await db.expense.deleteMany();
  await db.approverTemplate.deleteMany();
  await db.companyRuleOverride.deleteMany();
  await db.user.deleteMany();
  await db.company.deleteMany();

  const company = await db.company.create({
    data: {
      name: "Northstar Labs",
      country: "India",
      defaultCurrency: "INR",
      requireManagerApproval: true,
      minApprovalPercent: 60,
      ruleMode: RuleMode.HYBRID,
    },
  });

  const passwordHash = await hashPassword("demo1234");

  const admin = await db.user.create({
    data: {
      companyId: company.id,
      name: "Avery Admin",
      email: "admin@northstar.test",
      passwordHash,
      role: Role.ADMIN,
      title: "Operations Lead",
    },
  });

  const finance = await db.user.create({
    data: {
      companyId: company.id,
      name: "Finley Finance",
      email: "finance@northstar.test",
      passwordHash,
      role: Role.MANAGER,
      title: "Finance Controller",
      isFinanceApprover: true,
    },
  });

  const director = await db.user.create({
    data: {
      companyId: company.id,
      name: "Dana Director",
      email: "director@northstar.test",
      passwordHash,
      role: Role.MANAGER,
      title: "Regional Director",
      isDirectorApprover: true,
      isSpecialApprover: true,
    },
  });

  const manager = await db.user.create({
    data: {
      companyId: company.id,
      name: "Maya Manager",
      email: "manager@northstar.test",
      passwordHash,
      role: Role.MANAGER,
      title: "Engineering Manager",
    },
  });

  const employee = await db.user.create({
    data: {
      companyId: company.id,
      name: "Ethan Employee",
      email: "employee@northstar.test",
      passwordHash,
      role: Role.EMPLOYEE,
      title: "Software Engineer",
      managerId: manager.id,
    },
  });

  await db.companyRuleOverride.create({
    data: {
      companyId: company.id,
      userId: director.id,
      actsAsVip: true,
    },
  });

  const templateApprovers = [
    { approverId: manager.id, sequence: 1, label: "Reporting Manager" },
    { approverId: finance.id, sequence: 2, label: "Finance" },
    { approverId: director.id, sequence: 3, label: "Director" },
  ];

  await db.approverTemplate.createMany({
    data: templateApprovers.map((item) => ({
      companyId: company.id,
      approverId: item.approverId,
      sequence: item.sequence,
      label: item.label,
    })),
  });

  const expense = await db.expense.create({
    data: {
      companyId: company.id,
      submittedById: employee.id,
      title: "Bengaluru client dinner",
      amount: 86.2,
      currency: "USD",
      amountInCompanyCurrency: convertCurrency(86.2, "USD", "INR"),
      category: "Meals",
      description: "Dinner with the enterprise rollout team after the kickoff workshop.",
      spentAt: new Date("2026-03-20"),
      merchantName: "Olive Beach",
      receiptText: "Olive Beach\nDinner for 4\nTotal 86.20\n20/03/2026",
      status: "PENDING",
      approvals: {
        create: templateApprovers.map((item, index) => ({
          approverId: item.approverId,
          sequence: item.sequence,
          roleLabel: item.label,
          status: index === 0 ? "PENDING" : "SKIPPED",
        })),
      },
    },
  });

  await db.expense.update({
    where: { id: expense.id },
    data: {
      approvals: {
        updateMany: {
          where: { status: "SKIPPED", sequence: 2 },
          data: { status: "SKIPPED" },
        },
      },
    },
  });

  console.log("Seed complete.");
  console.log("Admin login: admin@northstar.test / demo1234");
  console.log("Manager login: manager@northstar.test / demo1234");
  console.log("Employee login: employee@northstar.test / demo1234");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
