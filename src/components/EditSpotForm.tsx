"use client";

import { useActionState } from "react";
import { updateSpot, type FormState } from "@/app/actions";
import { ACCESS_LABEL, SPOT_TYPE_LABEL, type OwnSpot } from "@/lib/types";

type Props = Pick<OwnSpot, "id" | "neighborhood" | "address" | "spotType" | "access" | "hasEv" | "priceHourAgorot" | "priceDayAgorot" | "description" | "accessInstructions">;

export function EditSpotForm({ spot }: { spot: Props }) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateSpot, {});
  return (
    <form action={action} className="panel">
      <h2>עריכת החניה ב{spot.neighborhood}</h2>
      <p className="meta" style={{ margin: 0 }}>
        {spot.address} · {SPOT_TYPE_LABEL[spot.spotType]} · {ACCESS_LABEL[spot.access]}
      </p>
      <input type="hidden" name="id" value={spot.id} />
      <div className="row">
        <div className="field">
          <label htmlFor="priceHour">מחיר לשעה (₪)</label>
          <input id="priceHour" name="priceHour" type="number" min={1} max={100} step="0.5" defaultValue={spot.priceHourAgorot / 100} required />
        </div>
        <div className="field">
          <label htmlFor="priceDay">מחיר ליום (₪)</label>
          <input id="priceDay" name="priceDay" type="number" min={10} max={500} step="0.5" defaultValue={spot.priceDayAgorot / 100} required />
        </div>
      </div>
      <div className="field">
        <label htmlFor="accessInstructions">הוראות כניסה (קוד, מספר חניה). נחשפות רק לנהג שהזמין</label>
        <input id="accessInstructions" name="accessInstructions" defaultValue={spot.accessInstructions ?? ""} maxLength={500} />
      </div>
      <label className="check"><input type="checkbox" name="hasEv" defaultChecked={spot.hasEv} /> יש עמדת טעינה לרכב חשמלי</label>
      <div className="field">
        <label htmlFor="description">תיאור קצר</label>
        <textarea id="description" name="description" rows={2} defaultValue={spot.description ?? ""} maxLength={500} />
      </div>
      {state.error && <div className="error" role="alert">{state.error}</div>}
      {state.ok && <div className="ok" role="status">{state.ok}</div>}
      <button className="primary" type="submit" disabled={pending}>{pending ? "שומר…" : "שמירת שינויים"}</button>
    </form>
  );
}
