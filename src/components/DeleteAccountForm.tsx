"use client";

import { useActionState } from "react";
import { deleteAccount, type FormState } from "@/app/actions";

export function DeleteAccountForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(deleteAccount, {});
  return (
    <form action={action} className="panel" style={{ maxWidth: 520 }}>
      <h2>מחיקת החשבון</h2>
      <p className="meta" style={{ margin: 0 }}>
        המחיקה סופית: החשבון, החניות שפרסמתם, ההזמנות והדירוגים שלכם יימחקו ולא יהיה אפשר לשחזר אותם.
        אי אפשר למחוק חשבון כל עוד יש הזמנה שעוד לא הסתיימה.
      </p>
      <div className="field">
        <label htmlFor="confirm">כדי לאשר, הקלידו: מחיקה</label>
        <input id="confirm" name="confirm" autoComplete="off" required />
      </div>
      {state.error && <div className="error" role="alert">{state.error}</div>}
      <button className="danger" type="submit" disabled={pending}>{pending ? "מוחק…" : "מחיקת החשבון לצמיתות"}</button>
    </form>
  );
}
