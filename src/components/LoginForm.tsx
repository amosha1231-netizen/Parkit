"use client";

import { useActionState } from "react";
import { sendMagicLink, verifyEmailCode, type FormState } from "@/app/actions";

export function LoginForm({ next, expired }: { next: string; expired?: boolean }) {
  const [sent, sendAction, sending] = useActionState<FormState, FormData>(sendMagicLink, {});
  const [checked, verifyAction, verifying] = useActionState<FormState, FormData>(verifyEmailCode, {});
  const email = checked.email ?? sent.email;

  if (email) {
    return (
      <form action={verifyAction} className="panel" style={{ maxWidth: 420 }}>
        <h2>הקלידו את הקוד</h2>
        <p className="meta" style={{ margin: 0 }}>{sent.ok ?? `שלחנו קוד ל-${email}.`}</p>
        <input type="hidden" name="email" value={email} />
        <input type="hidden" name="next" value={next} />
        <div className="field">
          <label htmlFor="code">קוד מהמייל</label>
          <input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" dir="ltr" pattern="[0-9 ]*" maxLength={12} required autoFocus />
        </div>
        {checked.error && <div className="error" role="alert">{checked.error}</div>}
        <button className="primary" type="submit" disabled={verifying}>{verifying ? "בודק…" : "כניסה"}</button>
        <button className="ghost" type="button" onClick={() => location.reload()}>שליחה למייל אחר</button>
      </form>
    );
  }

  return (
    <form action={sendAction} className="panel" style={{ maxWidth: 420 }}>
      <h2>כניסה</h2>
      <p className="meta" style={{ margin: 0 }}>נשלח לך קוד כניסה במייל. אין צורך בסיסמה.</p>
      {expired && <div className="error" role="alert">קישור הכניסה פג תוקף או כבר נוצל. בקשו קוד חדש.</div>}
      <input type="hidden" name="next" value={next} />
      <div className="field">
        <label htmlFor="email">מייל</label>
        <input id="email" name="email" type="email" dir="ltr" autoComplete="email" required />
      </div>
      {sent.error && <div className="error" role="alert">{sent.error}</div>}
      <button className="primary" type="submit" disabled={sending}>{sending ? "שולח…" : "שלחו לי קוד"}</button>
    </form>
  );
}
