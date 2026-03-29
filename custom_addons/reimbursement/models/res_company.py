# -*- coding: utf-8 -*-

from odoo import fields, models


class ResCompany(models.Model):
    _inherit = "res.company"

    reimbursement_default_policy_id = fields.Many2one(
        "reimbursement.policy",
        string="Default Reimbursement Policy",
        domain="[('company_id', '=', id), ('active', '=', True)]",
    )
