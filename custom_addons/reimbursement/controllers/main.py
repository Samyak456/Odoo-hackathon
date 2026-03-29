# -*- coding: utf-8 -*-

import json
from datetime import date

from odoo import http
from odoo.http import request


def _json_response(payload, status=200):
    return request.make_json_response(payload, status=status)


def _parse_json_body():
    raw = request.httprequest.get_data(cache=False, as_text=True)
    if not raw:
        return {}
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        return {}


def _serialize_expense(expense):
    return {
        "id": expense.id,
        "name": expense.name,
        "user_id": expense.user_id.id,
        "amount": expense.amount,
        "currency_id": expense.currency_id.id,
        "currency_name": expense.currency_id.name,
        "category": expense.category,
        "description": expense.description or "",
        "date": expense.date.isoformat() if expense.date else None,
        "status": expense.status,
        "receipt_attachment_ids": expense.receipt_attachment_ids.ids,
        "receipt_ocr_payload": expense.receipt_ocr_payload,
        "policy_id": expense.policy_id.id if expense.policy_id else None,
    }


def _serialize_approval(appr):
    return {
        "id": appr.id,
        "expense_id": appr.expense_id.id,
        "expense_name": appr.expense_id.name,
        "approver_id": appr.approver_id.id,
        "sequence": appr.sequence,
        "status": appr.status,
        "comments": appr.comments or "",
        "step_level": appr.step_level,
        "batch_key": appr.batch_key,
        "pool_threshold_percent": appr.pool_threshold_percent,
    }


class ReimbursementApi(http.Controller):
    @http.route("/api/expenses/my", type="http", auth="user", methods=["GET"], csrf=False)
    def api_expenses_my(self, **kwargs):
        expenses = request.env["reimbursement.expense"].search([("user_id", "=", request.env.user.id)])
        return _json_response([_serialize_expense(e) for e in expenses])

    @http.route("/api/expense/create", type="http", auth="user", methods=["POST"], csrf=False)
    def api_expense_create(self, **kwargs):
        data = _parse_json_body()
        if not data:
            return _json_response({"error": "Invalid or empty JSON body"}, status=400)
        Expense = request.env["reimbursement.expense"]
        currency_id = data.get("currency_id")
        if not currency_id:
            currency_id = request.env.company.currency_id.id
        try:
            expense = Expense.create(
                {
                    "name": data.get("name") or "New",
                    "amount": float(data.get("amount", 0)),
                    "currency_id": int(currency_id),
                    "category": data.get("category") or "other",
                    "description": data.get("description"),
                    "date": data.get("date") or date.today().isoformat(),
                    "user_id": request.env.user.id,
                    "receipt_ocr_payload": data.get("receipt_ocr_payload"),
                }
            )
        except Exception as err:
            return _json_response({"error": str(err)}, status=400)
        return _json_response({"id": expense.id, "expense": _serialize_expense(expense)})

    @http.route("/api/expense/submit", type="http", auth="user", methods=["POST"], csrf=False)
    def api_expense_submit(self, **kwargs):
        data = _parse_json_body()
        expense_id = data.get("expense_id")
        if not expense_id:
            return _json_response({"error": "expense_id is required"}, status=400)
        expense = request.env["reimbursement.expense"].browse(int(expense_id))
        if not expense.exists():
            return _json_response({"error": "Expense not found"}, status=404)
        try:
            expense.action_submit_expense()
        except Exception as err:
            return _json_response({"error": str(err)}, status=400)
        return _json_response({"ok": True, "expense": _serialize_expense(expense)})

    @http.route("/api/approvals/pending", type="http", auth="user", methods=["GET"], csrf=False)
    def api_approvals_pending(self, **kwargs):
        approvals = request.env["reimbursement.approval"].search(
            [("approver_id", "=", request.env.user.id), ("status", "=", "pending")]
        )
        return _json_response([_serialize_approval(a) for a in approvals])

    @http.route(
        "/api/approval/<int:approval_id>/approve",
        type="http",
        auth="user",
        methods=["POST"],
        csrf=False,
    )
    def api_approval_approve(self, approval_id, **kwargs):
        data = _parse_json_body()
        appr = request.env["reimbursement.approval"].browse(approval_id)
        if not appr.exists():
            return _json_response({"error": "Approval not found"}, status=404)
        comments = data.get("comments")
        if comments:
            appr.comments = comments
        try:
            appr.action_approve()
        except Exception as err:
            return _json_response({"error": str(err)}, status=400)
        return _json_response({"ok": True, "approval": _serialize_approval(appr)})

    @http.route(
        "/api/approval/<int:approval_id>/reject",
        type="http",
        auth="user",
        methods=["POST"],
        csrf=False,
    )
    def api_approval_reject(self, approval_id, **kwargs):
        data = _parse_json_body()
        appr = request.env["reimbursement.approval"].browse(approval_id)
        if not appr.exists():
            return _json_response({"error": "Approval not found"}, status=404)
        comments = data.get("comments")
        if comments:
            appr.comments = comments
        try:
            appr.action_reject()
        except Exception as err:
            return _json_response({"error": str(err)}, status=400)
        return _json_response({"ok": True, "approval": _serialize_approval(appr)})
