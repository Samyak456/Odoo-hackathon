# -*- coding: utf-8 -*-
{
    "name": "Reimbursement Management",
    "version": "19.0.1.0.0",
    "category": "Human Resources",
    "summary": "Smart reimbursement workflow with multi-level and conditional approvals",
    "description": """
        Employee expense submission, manager/finance approval chains,
        percentage-based and CFO override rules, REST APIs for external frontends.
    """,
    "author": "Odoo Hackathon",
    "license": "LGPL-3",
    "depends": ["base", "web"],
    "data": [
        "data/sequence.xml",
        "security/security.xml",
        "security/ir.model.access.csv",
        "views/policy_views.xml",
        "views/expense_views.xml",
        "views/approval_views.xml",
        "views/res_company_views.xml",
        "views/res_users_views.xml",
        "views/menu.xml",
        "data/default_policy.xml",
    ],
    "installable": True,
    "application": True,
    "auto_install": False,
}
