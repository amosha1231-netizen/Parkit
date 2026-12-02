"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useState } from "react";
import { shekels } from "@/lib/pricing";
import { formatRating } from "@/lib/reviews";
import { spotsForPeriod } from "@/lib/search";
import { formatRange, fromJerusalemInput, toJerusalemInput } from "@/lib/time";
import { ACCESS_LABEL, SPOT_TYPE_LABEL, type SpotWithAvailability } from "@/lib/types";

const SpotMap = dynamic(() => import("./SpotMap"), { ssr: false, loading: () => <div className="map" /> });

type Filter = "now" | "app" | "ev" | "covered";
const FILTERS: [Filter, string][] = [
  ["now", "פנוי עכשיו"],
  ["app", "נפתח מהטלפון"],
  ["ev", "עמדת טעינה"],
  ["covered", "מקורה"],
];

type Sort = "soon" | "price" | "rating";

const DURATIONS: [number, string][] = [
  [1, "שעה"],
  [2, "שעתיים"],
  [4, "4 שעות"],
  [10, "יום עבודה"],
  [24, "יממה"],
];

const roundUpQuarter = (ms: number) => new Date(Math.ceil(ms / 900000) * 900000);

export function isFreeNow(s: SpotWithAvailability, now = new Date()) {
  return s.free.some((w) => w.start <= now && w.end > now);
}

export function SpotBrowser({ spots }: { spots: SpotWithAvailability[] }) {
  const [active, setActive] = useState<Set<Filter>>(new Set());
  const [sort, setSort] = useState<Sort>("soon");
  // The hours the driver needs, as Israel wall-clock input values. Null until they use the search.
  const [period, setPeriod] = useState<{ start: string; end: string } | null>(null);
  const range = useMemo(() => {
    if (!period) return null;
    const start = fromJerusalemInput(period.start);
    const end = fromJerusalemInput(period.end);
    return isNaN(start.getTime()) || isNaN(end.getTime()) || end <= start ? null : { start, end };
  }, [period]);
  const setDuration = (hours: number) => {
    const start = range?.start ?? (period ? fromJerusalemInput(period.start) : new Date(NaN));
    const from = isNaN(start.getTime()) ? roundUpQuarter(Date.now()) : start;
    setPeriod({ start: toJerusalemInput(from), end: toJerusalemInput(new Date(from.getTime() + hours * 3600000)) });
  };
  const totals = useMemo(
    () => (range ? new Map(spotsForPeriod(spots, range).map((m) => [m.spot.id, m.total])) : null),
    [spots, range],
  );
  const visible = useMemo(() => {
    const list = spots.filter(
      (s) =>
        (!active.has("now") || isFreeNow(s)) &&
        (!active.has("app") || s.access === "app") &&
        (!active.has("ev") || s.hasEv) &&
        (!active.has("covered") || s.spotType !== "open") &&
        (!totals || totals.has(s.id)),
    );
    const cost = (s: SpotWithAvailability) => totals?.get(s.id) ?? s.priceHourAgorot;
    return list.sort((a, b) =>
      sort === "price"
        ? cost(a) - cost(b)
        : sort === "rating"
          ? (b.rating?.avg ?? 0) - (a.rating?.avg ?? 0) || (b.rating?.count ?? 0) - (a.rating?.count ?? 0)
          : a.free[0].start.getTime() - b.free[0].start.getTime() || a.priceHourAgorot - b.priceHourAgorot,
    );
  }, [spots, active, sort, totals]);
  const spotHref = (id: string) =>
    range ? `/spots/${id}?${new URLSearchParams({ start: range.start.toISOString(), end: range.end.toISOString() })}` : `/spots/${id}`;
  const toggle = (f: Filter) =>
    setActive((prev) => {
      const next = new Set(prev);
      if (next.has(f)) next.delete(f);
      else next.add(f);
      return next;
    });

  return (
    <div className="grid">
      <SpotMap spots={visible} />
      <div>
        <div className="search">
          <div className="search-head">
            <strong>מתי צריך חניה?</strong>
            {period && <button type="button" className="linkish" onClick={() => setPeriod(null)}>ניקוי</button>}
          </div>
          <div className="row">
            <div className="field">
              <label htmlFor="when-start">מ- (שעון ישראל)</label>
              <input
                id="when-start" type="datetime-local" step={900} value={period?.start ?? ""}
                onChange={(e) => setPeriod((p) => ({ start: e.target.value, end: p?.end ?? "" }))}
              />
            </div>
            <div className="field">
              <label htmlFor="when-end">עד</label>
              <input
                id="when-end" type="datetime-local" step={900} value={period?.end ?? ""}
                onChange={(e) => setPeriod((p) => ({ start: p?.start ?? "", end: e.target.value }))}
              />
            </div>
          </div>
          <div className="chips">
            {DURATIONS.map(([h, label]) => (
              <button key={h} type="button" className="chip" onClick={() => setDuration(h)}>{label}</button>
            ))}
          </div>
          {period && period.start && period.end && !range && <div className="error">שעת הסיום צריכה להיות אחרי שעת ההתחלה.</div>}
        </div>
        <div className="toolbar">
          <div className="chips">
            {FILTERS.map(([f, label]) => (
              <button key={f} className="chip" aria-pressed={active.has(f)} onClick={() => toggle(f)}>
                {label}
              </button>
            ))}
          </div>
          <select aria-label="מיון" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
            <option value="soon">הכי מוקדם</option>
            <option value="price">הכי זול</option>
            <option value="rating">הכי מדורג</option>
          </select>
        </div>
        <p className="meta" style={{ margin: "0 0 8px" }}>
          {visible.length} חניות פנויות{range && " לכל הזמן שבחרתם"}{visible.length !== spots.length && ` מתוך ${spots.length}`}
        </p>
        <div className="list">
          {spots.length === 0 && (
            <div className="empty">
              עוד אין חניות פנויות באזור. יש לכם חניה שעומדת ריקה? <Link href="/host">פרסמו אותה</Link>.
            </div>
          )}
          {spots.length > 0 && visible.length === 0 && <div className="empty">{range ? "אין חניה פנויה לכל הטווח הזה. נסו טווח קצר יותר או שעה אחרת." : "אין חניות שמתאימות לסינון. נסו להסיר מסנן."}</div>}
          {visible.map((s) => (
            <Link key={s.id} href={spotHref(s.id)} className="card">
              <div>
                <h3>{s.neighborhood} {s.rating && <span className="stars">{formatRating(s.rating)}</span>}</h3>
                <div className="meta">{SPOT_TYPE_LABEL[s.spotType]}</div>
                <div className="meta">הזמינות הקרובה: {formatRange(s.free[0])}</div>
              </div>
              {totals?.has(s.id) ? (
                <div className="price">
                  {shekels(totals.get(s.id)!)}
                  <small>סה״כ כולל דמי שירות</small>
                </div>
              ) : (
                <div className="price">
                  {shekels(s.priceHourAgorot)}
                  <small>לשעה · {shekels(s.priceDayAgorot)} ליום</small>
                </div>
              )}
              <div className="tags">
                {isFreeNow(s) && <span className="tag ok">פנוי עכשיו</span>}
                <span className="tag">{ACCESS_LABEL[s.access]}</span>
                {s.hasEv && <span className="tag">⚡ טעינה</span>}
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
