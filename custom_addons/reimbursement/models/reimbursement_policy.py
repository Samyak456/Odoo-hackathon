# -*- coding: utf-8 -*-

from odoo import api, fields, models


class ReimbursementPolicy(models.Model):
    _name = "reimbursement.policy"
    _description = "Reimbursement Approval Policy"
    _order = "name"

    name = fields.Char(required=True)
    company_id = fields.Many2one(
        "res.company",
        required=True,
        default=lambda self: self.env.company,
    )
    active = fields.Boolean(default=True)
    line_ids = fields.One2many(
        "reimbursement.policy.line",
        "policy_id",
        string="Approval Steps",
        copy=True,
    )
    enable_percentage_rule = fields.Boolean(
        string="Enable Percentage Rule",
        help="If enabled, expense is auto-approved when enough approval steps "
        "(across the chain) are approved to meet the threshold.",
    )
    percentage_threshold = fields.Float(
        string="Approval % Threshold",
        default=60.0,
        help="Minimum percentage of required approval steps that must be approved "
        "(e.g. 60 means 60% of steps).",
    )
    enable_cfo_override = fields.Boolean(
        string="Enable CFO Override",
        help="If the designated CFO approves any step, the expense is fully approved.",
    )
    cfo_user_id = fields.Many2one(
        "res.users",
        string="CFO / Override Approver",
    )

    @api.constrains("percentage_threshold")
    def _check_percentage(self):
        for rec in self:
            if rec.enable_percentage_rule and (rec.percentage_threshold < 0 or rec.percentage_threshold > 100):
                from odoo.exceptions import ValidationError

                raise ValidationError("Percentage threshold must be between 0 and 100.")


class ReimbursementPolicyLine(models.Model):
    _name = "reimbursement.policy.line"
    _description = "Reimbursement Policy Approval Step"
    _order = "sequence, id"

    policy_id = fields.Many2one(
        "reimbursement.policy",
        required=True,
        ondelete="cascade",
    )
    sequence = fields.Integer(default=10)
    name = fields.Char(string="Step Label", required=True)
    step_level = fields.Selection(
        [
            ("manager", "Line Manager"),
            ("finance", "Finance"),
            ("director", "Director"),
            ("custom", "Fixed User"),
        ],
        required=True,
        default="manager",
    )
    approver_mode = fields.Selection(
        [
            ("single", "Single Approver"),
            ("pool", "Approver Pool (%)"),
        ],
        required=True,
        default="single",
    )
    approver_user_id = fields.Many2one(
        "res.users",
        string="Fixed Approver",
        help="Used when step level is Custom or to override resolution for single mode.",
    )
    pool_user_ids = fields.Many2many(
        "res.users",
        "reimbursement_policy_line_pool_rel",
        "line_id",
        "user_id",
        string="Pool Approvers",
        help="For pool mode: approvers who can vote; threshold applies to this pool.",
    )
    pool_threshold_percent = fields.Float(
        string="Pool Approval %",
        default=60.0,
        help="Share of pool members that must approve (e.g. 60 = 60%).",
    )
