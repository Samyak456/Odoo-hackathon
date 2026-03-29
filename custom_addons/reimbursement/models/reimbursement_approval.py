# -*- coding: utf-8 -*-

from odoo import _, api, fields, models
from odoo.exceptions import AccessError, UserError


class ReimbursementApproval(models.Model):
    _name = "reimbursement.approval"
    _description = "Reimbursement Approval Step"
    _order = "sequence, id"

    expense_id = fields.Many2one(
        "reimbursement.expense",
        required=True,
        ondelete="cascade",
    )
    approver_id = fields.Many2one(
        "res.users",
        required=True,
        string="Approver",
    )
    sequence = fields.Integer(default=10, index=True)
    status = fields.Selection(
        [
            ("pending", "Pending"),
            ("approved", "Approved"),
            ("rejected", "Rejected"),
        ],
        default="pending",
        required=True,
    )
    comments = fields.Text()
    step_level = fields.Selection(
        [
            ("manager", "Line Manager"),
            ("finance", "Finance"),
            ("director", "Director"),
            ("custom", "Custom"),
        ],
        string="Step Type",
        required=True,
    )
    batch_key = fields.Char(
        index=True,
        help="Same key groups parallel pool approvers for one policy step.",
    )
    pool_threshold_percent = fields.Float(
        help="For pool steps: required approval share inside the pool.",
    )

    def action_approve(self):
        for rec in self:
            if rec.status != "pending":
                raise UserError(_("This approval is not pending."))
            if rec.approver_id != self.env.user:
                raise AccessError(_("Only the assigned approver can approve this step."))
            rec._apply_approve()
        return True

    def action_reject(self):
        for rec in self:
            if rec.status != "pending":
                raise UserError(_("This approval is not pending."))
            if rec.approver_id != self.env.user:
                raise AccessError(_("Only the assigned approver can reject this step."))
            rec._apply_reject()
        return True

    def _check_sequential_gate(self):
        """Block until the earliest pending step (by sequence) is addressed."""
        self.ensure_one()
        pending = self.expense_id.approval_ids.filtered(lambda a: a.status == "pending")
        if not pending:
            return
        min_seq = min(pending.mapped("sequence"))
        if self.sequence != min_seq:
            raise UserError(_("Earlier approval steps are still pending."))

    def _apply_approve(self):
        self.ensure_one()
        self._check_sequential_gate()
        self.write({"status": "approved"})
        self.expense_id._on_approval_updated(self)

    def _apply_reject(self):
        self.ensure_one()
        self._check_sequential_gate()
        self.write({"status": "rejected"})
        self.expense_id._on_rejection(self)
