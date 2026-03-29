# -*- coding: utf-8 -*-

import uuid

from odoo import _, api, fields, models
from odoo.exceptions import UserError


class ReimbursementExpense(models.Model):
    _name = "reimbursement.expense"
    _description = "Employee Reimbursement Expense"

    name = fields.Char(required=True)
    user_id = fields.Many2one(
        "res.users",
        string="Employee",
        required=True,
        default=lambda self: self.env.user,
        index=True,
    )
    amount = fields.Monetary(required=True)
    currency_id = fields.Many2one(
        "res.currency",
        required=True,
        default=lambda self: self.env.company.currency_id,
    )
    category = fields.Selection(
        [
            ("travel", "Travel"),
            ("meals", "Meals & Entertainment"),
            ("office", "Office & Supplies"),
            ("software", "Software & Subscriptions"),
            ("other", "Other"),
        ],
        required=True,
        default="other",
    )
    description = fields.Text()
    date = fields.Date(required=True, default=fields.Date.context_today)
    receipt_attachment_ids = fields.Many2many(
        "ir.attachment",
        "reimbursement_expense_receipt_rel",
        "expense_id",
        "attachment_id",
        string="Receipts",
        help="Attach receipts; metadata field supports OCR pipeline integration.",
    )
    receipt_ocr_payload = fields.Json(
        string="OCR / Receipt Metadata",
        help="Structured data from OCR (amount, merchant, line items, confidence scores).",
    )
    status = fields.Selection(
        [
            ("draft", "Draft"),
            ("submitted", "Submitted"),
            ("manager_approved", "Manager Approved"),
            ("finance_approved", "Finance Approved"),
            ("approved", "Approved"),
            ("rejected", "Rejected"),
        ],
        default="draft",
        required=True,
        index=True,
    )
    policy_id = fields.Many2one(
        "reimbursement.policy",
        string="Applied Policy",
        readonly=True,
        copy=False,
    )
    approval_ids = fields.One2many(
        "reimbursement.approval",
        "expense_id",
        string="Approvals",
    )

    @api.model_create_multi
    def create(self, vals_list):
        for vals in vals_list:
            vals.setdefault("name", "New")
        expenses = super().create(vals_list)
        seq = self.env["ir.sequence"].sudo()
        for expense in expenses:
            if expense.name == "New":
                expense.name = seq.next_by_code("reimbursement.expense") or "EXP/%s" % expense.id
        return expenses

    def action_submit_expense(self):
        for expense in self:
            if expense.user_id != self.env.user and not self.env.user.has_group(
                "reimbursement.group_reimbursement_admin"
            ):
                raise UserError(_("You can only submit your own expenses."))
            if expense.status != "draft":
                raise UserError(_("Only draft expenses can be submitted."))
            policy = expense._resolve_policy()
            if not policy.line_ids:
                raise UserError(_("No approval steps configured on the reimbursement policy."))
            expense.write({"policy_id": policy.id, "status": "submitted"})
            expense.approval_ids.unlink()
            expense._generate_approval_steps(policy)
            expense._sync_expense_status()
        return True

    def _resolve_policy(self):
        self.ensure_one()
        company = self.user_id.company_id or self.env.company
        policy = company.reimbursement_default_policy_id
        if policy:
            return policy
        policy = self.env["reimbursement.policy"].search(
            [("company_id", "=", company.id), ("active", "=", True)],
            limit=1,
        )
        if not policy:
            raise UserError(_("Configure a default reimbursement policy on the company or create an active policy."))
        return policy

    def _generate_approval_steps(self, policy):
        self.ensure_one()
        Approval = self.env["reimbursement.approval"]
        employee = self.user_id
        lines = policy.line_ids.sorted("sequence")
        for line in lines:
            if line.approver_mode == "single":
                approver = self._resolve_single_approver(line, employee)
                if not approver:
                    raise UserError(
                        _("Could not resolve approver for step %(name)s. Check employee manager or fixed approvers.")
                        % {"name": line.name}
                    )
                Approval.create(
                    {
                        "expense_id": self.id,
                        "approver_id": approver.id,
                        "sequence": line.sequence,
                        "status": "pending",
                        "step_level": line.step_level,
                        "batch_key": False,
                        "pool_threshold_percent": 0.0,
                    }
                )
            else:
                if not line.pool_user_ids:
                    raise UserError(_("Pool step %(name)s has no approvers.") % {"name": line.name})
                batch_key = f"pool-{self.id}-{line.sequence}-{uuid.uuid4().hex[:8]}"
                for user in line.pool_user_ids:
                    Approval.create(
                        {
                            "expense_id": self.id,
                            "approver_id": user.id,
                            "sequence": line.sequence,
                            "status": "pending",
                            "step_level": line.step_level,
                            "batch_key": batch_key,
                            "pool_threshold_percent": line.pool_threshold_percent,
                        }
                    )

    def _resolve_single_approver(self, line, employee):
        self.ensure_one()
        if line.step_level == "manager":
            return employee.manager_id
        if line.step_level in ("finance", "director", "custom"):
            return line.approver_user_id
        return line.approver_user_id

    def _on_approval_updated(self, approval):
        """Called when an approval row is marked approved."""
        self.ensure_one()
        policy = self.policy_id
        if not policy:
            self._sync_expense_status()
            return

        if policy.enable_cfo_override and policy.cfo_user_id and approval.approver_id == policy.cfo_user_id:
            self._finalize_all_approved()
            return

        if approval.batch_key:
            self._evaluate_pool(approval.batch_key)

        if policy.enable_percentage_rule:
            self._try_percentage_auto_approve(policy)

        self._sync_expense_status()

        if self.status != "approved" and not self._has_pending_approvals():
            self._sync_expense_status()

    def _try_percentage_auto_approve(self, policy):
        self.ensure_one()
        if self.approval_ids.filtered(lambda a: a.status == "rejected"):
            return
        apps = self.approval_ids.filtered(lambda a: a.status in ("pending", "approved"))
        total = len(apps)
        if not total:
            return
        approved = len(apps.filtered(lambda a: a.status == "approved"))
        pct = (approved / total) * 100.0
        if pct >= policy.percentage_threshold:
            self._finalize_all_approved()

    def _evaluate_pool(self, batch_key):
        self.ensure_one()
        pool = self.approval_ids.filtered(lambda a: a.batch_key == batch_key)
        if not pool:
            return
        threshold = pool[0].pool_threshold_percent or 60.0
        approved = pool.filtered(lambda a: a.status == "approved")
        share = (len(approved) / len(pool)) * 100.0 if pool else 0.0
        if share >= threshold:
            pending_peers = pool.filtered(lambda a: a.status == "pending")
            pending_peers.write(
                {
                    "status": "approved",
                    "comments": _("Auto-closed: pool approval threshold met."),
                }
            )
            self._sync_expense_status()

    def _finalize_all_approved(self):
        self.ensure_one()
        pending = self.approval_ids.filtered(lambda a: a.status == "pending")
        pending.write(
            {
                "status": "approved",
                "comments": _("Closed: CFO override or percentage rule."),
            }
        )
        self.write({"status": "approved"})

    def _has_pending_approvals(self):
        self.ensure_one()
        return bool(self.approval_ids.filtered(lambda a: a.status == "pending"))

    def _on_rejection(self, approval):
        self.ensure_one()
        self.write({"status": "rejected"})
        pending = self.approval_ids.filtered(lambda a: a.status == "pending")
        pending.unlink()

    def _sync_expense_status(self):
        for expense in self:
            if expense.status in ("draft", "rejected"):
                continue
            if not expense.approval_ids:
                if expense.status != "draft":
                    expense.status = "submitted"
                continue
            pending = expense.approval_ids.filtered(lambda a: a.status == "pending")
            if not pending:
                expense.status = "approved"
                continue
            seqs = sorted(set(expense.approval_ids.mapped("sequence")))
            min_pending_seq = min(pending.mapped("sequence"))
            try:
                idx = seqs.index(min_pending_seq)
            except ValueError:
                idx = 0
            if idx == 0:
                expense.status = "submitted"
            elif idx == 1:
                expense.status = "manager_approved"
            elif idx >= 2:
                expense.status = "finance_approved"
        return True
