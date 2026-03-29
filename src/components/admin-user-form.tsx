"use client";

import { useActionState, useEffect, useRef } from "react";
import { Role } from "@prisma/client";
import { createUserActionState, type FormActionState } from "@/app/actions";

const initialState: FormActionState = {};

type AdminUserFormProps = {
  users: Array<{
    id: string;
    name: string;
  }>;
};

export function AdminUserForm({ users }: AdminUserFormProps) {
  const [state, formAction, isPending] = useActionState(createUserActionState, initialState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.success) {
      formRef.current?.reset();
    }
  }, [state.success]);

  return (
    <form action={formAction} className="form-grid" ref={formRef}>
      <label>
        Name
        <input name="name" required />
      </label>
      <label>
        Email
        <input name="email" type="email" required />
      </label>
      <label>
        Password
        <input name="password" type="password" minLength={6} required />
      </label>
      <label>
        Role
        <select name="role" defaultValue={Role.EMPLOYEE}>
          {Object.values(Role).map((role) => (
            <option key={role} value={role}>
              {role}
            </option>
          ))}
        </select>
      </label>
      <label>
        Title
        <input name="title" />
      </label>
      <label>
        Manager
        <select name="managerId" defaultValue="">
          <option value="">None</option>
          {users.map((member) => (
            <option key={member.id} value={member.id}>
              {member.name}
            </option>
          ))}
        </select>
      </label>
      <label className="stack-row" style={{ alignItems: "end" }}>
        <input name="isFinanceApprover" type="checkbox" style={{ width: 18, height: 18 }} />
        Finance approver
      </label>
      <label className="stack-row" style={{ alignItems: "end" }}>
        <input name="isDirectorApprover" type="checkbox" style={{ width: 18, height: 18 }} />
        Director approver
      </label>
      <label className="stack-row" style={{ alignItems: "end" }}>
        <input name="isSpecialApprover" type="checkbox" style={{ width: 18, height: 18 }} />
        Special approver
      </label>
      {state.error ? (
        <p className="form-message form-message--error">{state.error}</p>
      ) : null}
      {state.success ? (
        <p className="form-message form-message--success">{state.success}</p>
      ) : null}
      <div className="form-grid__full form-actions">
        <button type="submit" className="primary-button" disabled={isPending}>
          {isPending ? "Creating..." : "Create User"}
        </button>
      </div>
    </form>
  );
}
