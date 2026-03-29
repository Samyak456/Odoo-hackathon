"use client";

import { useState } from "react";
import { createExpenseAction } from "@/app/actions";
import { ReceiptScanner } from "@/components/receipt-scanner";
import { EXPENSE_CATEGORIES } from "@/lib/constants";

export function ExpenseForm({ defaultCurrency }: { defaultCurrency: string }) {
  const [values, setValues] = useState({
    title: "",
    amount: "",
    currency: defaultCurrency,
    category: EXPENSE_CATEGORIES[0],
    description: "",
    spentAt: new Date().toISOString().slice(0, 10),
    merchantName: "",
    receiptText: "",
  });

  return (
    <div className="form-stack">
      <ReceiptScanner
        onParsed={(payload) =>
          setValues((current) => ({
            ...current,
            title: payload.title || current.title,
            amount: payload.amount || current.amount,
            category: payload.category || current.category,
            description: payload.description || current.description,
            spentAt: payload.date || current.spentAt,
            merchantName: payload.merchantName || current.merchantName,
            receiptText: payload.receiptText || current.receiptText,
          }))
        }
      />
      <form action={createExpenseAction} className="panel form-grid">
        <label>
          Title
          <input name="title" value={values.title} onChange={(e) => setValues({ ...values, title: e.target.value })} required />
        </label>
        <label>
          Amount
          <input name="amount" type="number" min="0" step="0.01" value={values.amount} onChange={(e) => setValues({ ...values, amount: e.target.value })} required />
        </label>
        <label>
          Currency
          <input name="currency" maxLength={3} value={values.currency} onChange={(e) => setValues({ ...values, currency: e.target.value.toUpperCase() })} required />
        </label>
        <label>
          Category
          <select name="category" value={values.category} onChange={(e) => setValues({ ...values, category: e.target.value })}>
            {EXPENSE_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </label>
        <label>
          Spend Date
          <input name="spentAt" type="date" value={values.spentAt} onChange={(e) => setValues({ ...values, spentAt: e.target.value })} required />
        </label>
        <label>
          Merchant
          <input name="merchantName" value={values.merchantName} onChange={(e) => setValues({ ...values, merchantName: e.target.value })} />
        </label>
        <label className="form-grid__full">
          Description
          <textarea name="description" rows={4} value={values.description} onChange={(e) => setValues({ ...values, description: e.target.value })} required />
        </label>
        <label className="form-grid__full">
          OCR Text
          <textarea name="receiptText" rows={5} value={values.receiptText} onChange={(e) => setValues({ ...values, receiptText: e.target.value })} />
        </label>
        <div className="form-grid__full form-actions">
          <button className="primary-button" type="submit">
            Submit Expense
          </button>
        </div>
      </form>
    </div>
  );
}
