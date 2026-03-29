# -*- coding: utf-8 -*-

from odoo import api, fields, models


class ResUsers(models.Model):
    _inherit = "res.users"

    reimbursement_role = fields.Selection(
        [
            ("employee", "Employee"),
            ("manager", "Manager"),
            ("admin", "Admin"),
        ],
        string="Reimbursement Role",
        default="employee",
        required=True,
    )
    manager_id = fields.Many2one(
        "res.users",
        string="Expense Manager",
        domain="[('id', '!=', id)]",
        help="Manager who approves this user's expenses (first approval level).",
    )

    @api.model_create_multi
    def create(self, vals_list):
        users = super().create(vals_list)
        users._sync_reimbursement_groups()
        return users

    def write(self, vals):
        res = super().write(vals)
        if "reimbursement_role" in vals:
            self._sync_reimbursement_groups()
        return res

    def _sync_reimbursement_groups(self):
        g_emp = self.env.ref("reimbursement.group_reimbursement_employee", raise_if_not_found=False)
        g_mgr = self.env.ref("reimbursement.group_reimbursement_manager", raise_if_not_found=False)
        g_adm = self.env.ref("reimbursement.group_reimbursement_admin", raise_if_not_found=False)
        if not all([g_emp, g_mgr, g_adm]):
            return
        for user in self:
            user.group_ids -= g_emp | g_mgr | g_adm
            role = user.reimbursement_role
            if role == "employee":
                user.group_ids |= g_emp
            elif role == "manager":
                user.group_ids |= g_emp | g_mgr
            elif role == "admin":
                user.group_ids |= g_emp | g_mgr | g_adm
