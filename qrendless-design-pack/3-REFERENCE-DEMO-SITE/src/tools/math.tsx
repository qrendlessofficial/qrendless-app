import { useMemo, useState } from "react";
import { Btn, Field, IcSwap, Panel, Seg, Stat, copyText } from "../lib/core";
import { cn } from "../utils/cn";

/* ------------------------------------------------------------------ */
/* Unit Converter                                                      */
/* ------------------------------------------------------------------ */

type UnitCat = {
  name: string;
  units: Record<string, number>; // factor to base
  special?: boolean;
};

const CATS: Record<string, UnitCat> = {
  Length: {
    name: "Length",
    units: { mm: 0.001, cm: 0.01, m: 1, km: 1000, inch: 0.0254, ft: 0.3048, yd: 0.9144, mi: 1609.344 },
  },
  Weight: {
    name: "Weight",
    units: { mg: 1e-6, g: 0.001, kg: 1, tonne: 1000, oz: 0.028349523125, lb: 0.45359237, stone: 6.35029318 },
  },
  Temperature: { name: "Temperature", units: { "°C": 1, "°F": 1, K: 1 }, special: true },
  Area: {
    name: "Area",
    units: { "cm²": 1e-4, "m²": 1, hectare: 10000, "km²": 1e6, "in²": 0.00064516, "ft²": 0.09290304, acre: 4046.8564224, "mi²": 2589988.110336 },
  },
  Volume: {
    name: "Volume",
    units: { mL: 0.001, L: 1, "m³": 1000, tsp: 0.00492892159375, tbsp: 0.01478676478125, "fl oz": 0.0295735295625, cup: 0.2365882365, pint: 0.473176473, "gal (US)": 3.785411784 },
  },
  Speed: {
    name: "Speed",
    units: { "m/s": 1, "km/h": 0.2777777778, mph: 0.44704, knot: 0.5144444444, "ft/s": 0.3048 },
  },
  Data: {
    name: "Data",
    units: { B: 1, KB: 1e3, MB: 1e6, GB: 1e9, TB: 1e12, KiB: 1024, MiB: 1024 ** 2, GiB: 1024 ** 3, TiB: 1024 ** 4 },
  },
  Time: {
    name: "Time",
    units: { ms: 0.001, s: 1, min: 60, h: 3600, day: 86400, week: 604800, "month (avg)": 2629800, "year (avg)": 31557600 },
  },
};

const tempToC = (v: number, u: string) => (u === "°C" ? v : u === "°F" ? ((v - 32) * 5) / 9 : v - 273.15);
const cToTemp = (c: number, u: string) => (u === "°C" ? c : u === "°F" ? (c * 9) / 5 + 32 : c + 273.15);

const fmtNum = (n: number): string => {
  if (!isFinite(n)) return "—";
  if (n === 0) return "0";
  const abs = Math.abs(n);
  if (abs >= 1e15 || abs < 1e-9) return n.toExponential(6);
  const s = Number(n.toPrecision(10)).toString();
  return s;
};

export function UnitConverter() {
  const [cat, setCat] = useState("Length");
  const names = Object.keys(CATS[cat].units);
  const [from, setFrom] = useState(names[0]);
  const [to, setTo] = useState(names[3 % names.length]);
  const [val, setVal] = useState("1");
  const [side, setSide] = useState<"a" | "b">("a");
  const [valB, setValB] = useState("");

  const pickCat = (c: string) => {
    setCat(c);
    const u = Object.keys(CATS[c].units);
    setFrom(u[0]);
    setTo(u[Math.min(3, u.length - 1)]);
    setVal("1");
    setSide("a");
  };

  const convert = (v: number, f: string, t: string, c: string): number => {
    const cfg = CATS[c];
    if (cfg.special) return cToTemp(tempToC(v, f), t);
    return (v * cfg.units[f]) / cfg.units[t];
  };

  const a = parseFloat(val);
  const b = parseFloat(valB);
  const outB = side === "a" && !isNaN(a) ? fmtNum(convert(a, from, to, cat)) : "";
  const outA = side === "b" && !isNaN(b) ? fmtNum(convert(b, to, from, cat)) : "";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {Object.keys(CATS).map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => pickCat(c)}
            className={cn(
              "cursor-pointer rounded-md border px-3 py-1.5 font-mono text-[12.5px] font-semibold transition",
              cat === c
                ? "border-ink bg-ink text-paper shadow-[2px_2px_0_0_var(--color-sig)]"
                : "border-line2 bg-card text-ink2 hover:border-ink hover:text-ink"
            )}
          >
            {c}
          </button>
        ))}
      </div>

      <Panel className="p-5">
        <div className="grid items-end gap-3 sm:grid-cols-[1fr_auto_1fr]">
          <div className="space-y-2">
            <select value={from} onChange={(e) => setFrom(e.target.value)} className="fld font-mono">
              {names.map((u) => (
                <option key={u}>{u}</option>
              ))}
            </select>
            <input
              value={side === "b" ? outA || val : val}
              onChange={(e) => {
                setSide("a");
                setVal(e.target.value);
              }}
              inputMode="decimal"
              className="fld border-2 border-ink font-mono text-xl font-semibold"
              placeholder="0"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              setFrom(to);
              setTo(from);
            }}
            className="mx-auto mb-1 cursor-pointer rounded-md border border-line2 bg-paper p-2.5 text-ink2 transition hover:rotate-180 hover:border-sig hover:text-sig"
            style={{ transitionDuration: "300ms" }}
            title="Swap units"
          >
            <IcSwap className="h-4.5 w-4.5" />
          </button>
          <div className="space-y-2">
            <select value={to} onChange={(e) => setTo(e.target.value)} className="fld font-mono">
              {names.map((u) => (
                <option key={u}>{u}</option>
              ))}
            </select>
            <input
              value={side === "a" ? outB || valB : valB}
              onChange={(e) => {
                setSide("b");
                setValB(e.target.value);
              }}
              inputMode="decimal"
              className="fld border-2 border-sig font-mono text-xl font-semibold text-sig"
              placeholder="0"
            />
          </div>
        </div>
        <p className="mt-4 text-center font-mono text-[12.5px] text-mut">
          {side === "a" && !isNaN(a)
            ? `${fmtNum(a)} ${from} = ${outB} ${to}`
            : side === "b" && !isNaN(b)
              ? `${outA} ${from} = ${fmtNum(b)} ${to}`
              : "Type in either field — converts both ways"}
        </p>
      </Panel>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Date Calculator                                                     */
/* ------------------------------------------------------------------ */

const isoToday = () => new Date().toISOString().slice(0, 10);
const isoPlus = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};

export function DateCalculator() {
  const [tab, setTab] = useState<"diff" | "add">("diff");
  const [d1, setD1] = useState(isoToday());
  const [d2, setD2] = useState(isoPlus(45));
  const [amount, setAmount] = useState(30);
  const [unit, setUnit] = useState<"days" | "weeks" | "months" | "years">("days");
  const [dir, setDir] = useState<"add" | "sub">("add");

  const diff = useMemo(() => {
    const a = new Date(d1 + "T00:00:00");
    const b = new Date(d2 + "T00:00:00");
    if (isNaN(a.getTime()) || isNaN(b.getTime())) return null;
    const totalDays = Math.round((b.getTime() - a.getTime()) / 86400000);
    let y = b.getFullYear() - a.getFullYear();
    let m = b.getMonth() - a.getMonth();
    let d = b.getDate() - a.getDate();
    if (d < 0) {
      m -= 1;
      d += new Date(b.getFullYear(), b.getMonth(), 0).getDate();
    }
    if (m < 0) {
      y -= 1;
      m += 12;
    }
    const abs = Math.abs(totalDays);
    return {
      totalDays,
      y: Math.abs(y),
      m: Math.abs(m),
      d,
      weeks: Math.floor(abs / 7),
      hours: abs * 24,
    };
  }, [d1, d2]);

  const added = useMemo(() => {
    const a = new Date(d1 + "T00:00:00");
    if (isNaN(a.getTime())) return null;
    const r = new Date(a);
    const n = dir === "add" ? amount : -amount;
    if (unit === "days") r.setDate(r.getDate() + n);
    if (unit === "weeks") r.setDate(r.getDate() + n * 7);
    if (unit === "months") r.setMonth(r.getMonth() + n);
    if (unit === "years") r.setFullYear(r.getFullYear() + n);
    return r;
  }, [d1, amount, unit, dir]);

  return (
    <div className="space-y-5">
      <Seg
        options={[
          { v: "diff", l: "Difference between dates" },
          { v: "add", l: "Add / subtract" },
        ]}
        value={tab}
        onChange={setTab}
      />

      {tab === "diff" ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Start date">
              <input type="date" value={d1} onChange={(e) => setD1(e.target.value)} className="fld font-mono" />
            </Field>
            <Field label="End date">
              <input type="date" value={d2} onChange={(e) => setD2(e.target.value)} className="fld font-mono" />
            </Field>
          </div>
          {diff && (
            <Panel className="p-5">
              <p className="text-center font-display text-2xl font-bold tracking-tight sm:text-3xl">
                {diff.y > 0 && <>{diff.y} yr </>}
                {(diff.y > 0 || diff.m > 0) && <>{diff.m} mo </>}
                {diff.d} day{diff.d === 1 ? "" : "s"}
                <span className="ml-2 align-middle font-mono text-[12px] font-medium text-mut">
                  {diff.totalDays < 0 ? "(end is before start)" : ""}
                </span>
              </p>
              <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <Stat label="Total days" value={Math.abs(diff.totalDays).toLocaleString()} accent />
                <Stat label="Weeks" value={diff.weeks.toLocaleString()} />
                <Stat label="Hours" value={diff.hours.toLocaleString()} />
                <Stat label="Weekdays ≈" value={Math.round((Math.abs(diff.totalDays) / 7) * 5).toLocaleString()} />
              </div>
            </Panel>
          )}
        </>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-[1fr_auto_auto_1fr]">
            <Field label="Starting date">
              <input type="date" value={d1} onChange={(e) => setD1(e.target.value)} className="fld font-mono" />
            </Field>
            <Field label="Amount">
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                className="fld w-24 font-mono"
              />
            </Field>
            <Field label="Unit">
              <select value={unit} onChange={(e) => setUnit(e.target.value as typeof unit)} className="fld font-mono">
                {["days", "weeks", "months", "years"].map((u) => (
                  <option key={u}>{u}</option>
                ))}
              </select>
            </Field>
            <Field label="Direction">
              <Seg
                options={[
                  { v: "add", l: "+ Add" },
                  { v: "sub", l: "− Subtract" },
                ]}
                value={dir}
                onChange={setDir}
              />
            </Field>
          </div>
          {added && (
            <Panel className="p-6 text-center">
              <div className="lbl">Result</div>
              <p className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
                {added.toLocaleDateString(undefined, { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
              </p>
              <Btn
                variant="line"
                className="mt-4 px-2.5 py-1.5 font-mono text-[11.5px]"
                onClick={() => copyText(added.toISOString().slice(0, 10))}
              >
                Copy ISO date
              </Btn>
            </Panel>
          )}
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Percentage Calculator                                               */
/* ------------------------------------------------------------------ */

function NumIn({
  value,
  onChange,
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  className?: string;
}) {
  return (
    <input
      value={value}
      onChange={(e) => onChange(e.target.value)}
      inputMode="decimal"
      placeholder="0"
      className={cn("fld font-mono text-lg font-semibold", className)}
    />
  );
}

export function Percentage() {
  const [p1, setP1] = useState("15");
  const [x1, setX1] = useState("240");
  const [y2, setY2] = useState("36");
  const [x2, setX2] = useState("240");
  const [from3, setFrom3] = useState("80");
  const [to3, setTo3] = useState("100");

  const r1 = (parseFloat(p1) / 100) * parseFloat(x1);
  const r2 = (parseFloat(y2) / parseFloat(x2)) * 100;
  const r3 = ((parseFloat(to3) - parseFloat(from3)) / Math.abs(parseFloat(from3))) * 100;

  const Block = ({
    title,
    children,
    result,
  }: {
    title: string;
    children: React.ReactNode;
    result: string;
  }) => (
    <Panel className="p-5 transition hover:border-ink">
      <div className="lbl">{title}</div>
      <div className="mt-3 space-y-3">{children}</div>
      <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-3">
        <span className="font-mono text-[12px] uppercase tracking-wide text-mut">Result</span>
        <button
          type="button"
          onClick={() => copyText(result)}
          className="cursor-pointer font-mono text-2xl font-bold text-sig transition hover:underline"
          title="Click to copy"
        >
          {result}
        </button>
      </div>
    </Panel>
  );

  return (
    <div className="grid gap-5 lg:grid-cols-3">
      <Block title="What is P% of X?" result={isNaN(r1) ? "—" : r1.toLocaleString(undefined, { maximumFractionDigits: 4 })}>
        <div className="flex items-center gap-2">
          <span className="font-mono text-[13px] text-ink2">What is</span>
          <NumIn value={p1} onChange={setP1} className="w-24" />
          <span className="font-mono text-lg font-bold text-sig">%</span>
          <span className="font-mono text-[13px] text-ink2">of</span>
          <NumIn value={x1} onChange={setX1} className="w-28" />
        </div>
      </Block>
      <Block title="Y is what % of X?" result={isNaN(r2) || !isFinite(r2) ? "—" : `${r2.toLocaleString(undefined, { maximumFractionDigits: 2 })}%`}>
        <div className="flex items-center gap-2">
          <NumIn value={y2} onChange={setY2} className="w-24" />
          <span className="font-mono text-[13px] text-ink2">is what</span>
          <span className="font-mono text-lg font-bold text-sig">%</span>
          <span className="font-mono text-[13px] text-ink2">of</span>
          <NumIn value={x2} onChange={setX2} className="w-28" />
        </div>
      </Block>
      <Block
        title="Increase / decrease"
        result={isNaN(r3) || !isFinite(r3) ? "—" : `${r3 >= 0 ? "+" : ""}${r3.toLocaleString(undefined, { maximumFractionDigits: 2 })}%`}
      >
        <div className="flex items-center gap-2">
          <span className="font-mono text-[13px] text-ink2">From</span>
          <NumIn value={from3} onChange={setFrom3} className="w-24" />
          <span className="font-mono text-[13px] text-ink2">to</span>
          <NumIn value={to3} onChange={setTo3} className="w-24" />
        </div>
      </Block>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* BMI Calculator                                                      */
/* ------------------------------------------------------------------ */

export function BmiCalculator() {
  const [system, setSystem] = useState<"metric" | "imperial">("metric");
  const [cm, setCm] = useState("175");
  const [kg, setKg] = useState("70");
  const [ft, setFt] = useState("5");
  const [inch, setInch] = useState("9");
  const [lb, setLb] = useState("155");

  const m = system === "metric" ? parseFloat(cm) / 100 : (parseFloat(ft) * 12 + parseFloat(inch)) * 0.0254;
  const kgs = system === "metric" ? parseFloat(kg) : parseFloat(lb) * 0.45359237;
  const bmi = m > 0 && kgs > 0 ? kgs / (m * m) : NaN;

  const cat =
    bmi < 18.5
      ? ["Underweight", "text-warn", "bg-warn"]
      : bmi < 25
        ? ["Healthy", "text-ok", "bg-ok"]
        : bmi < 30
          ? ["Overweight", "text-warn", "bg-warn"]
          : ["Obese", "text-bad", "bg-bad"];

  const pos = Math.min(100, Math.max(0, ((bmi - 12) / (40 - 12)) * 100));
  const lo = 18.5 * m * m;
  const hi = 24.9 * m * m;

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_1.2fr]">
      <Panel className="space-y-4 p-5">
        <Seg
          options={[
            { v: "metric", l: "Metric (cm·kg)" },
            { v: "imperial", l: "Imperial (ft·lb)" },
          ]}
          value={system}
          onChange={setSystem}
        />
        {system === "metric" ? (
          <div className="grid grid-cols-2 gap-4">
            <Field label="Height (cm)">
              <NumIn value={cm} onChange={setCm} />
            </Field>
            <Field label="Weight (kg)">
              <NumIn value={kg} onChange={setKg} />
            </Field>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-4">
            <Field label="Height (ft)">
              <NumIn value={ft} onChange={setFt} />
            </Field>
            <Field label="(in)">
              <NumIn value={inch} onChange={setInch} />
            </Field>
            <Field label="Weight (lb)">
              <NumIn value={lb} onChange={setLb} />
            </Field>
          </div>
        )}
        <div className="rounded-md border border-line bg-paper p-3 font-mono text-[12.5px] text-ink2">
          Healthy weight for your height:{" "}
          <b className="text-ok">
            {isNaN(lo) ? "—" : `${lo.toFixed(1)}–${hi.toFixed(1)} kg`}
          </b>
        </div>
      </Panel>
      <Panel className="flex flex-col justify-center p-6">
        <div className="text-center">
          <div className="lbl">Body Mass Index</div>
          <p className="font-display text-6xl font-bold tracking-tight">{isNaN(bmi) ? "—" : bmi.toFixed(1)}</p>
          <span className={cn("mt-2 inline-block rounded-full border px-4 py-1 font-mono text-[12.5px] font-bold", cat[0] === "Healthy" ? "border-ok/40 bg-ok/10" : cat[0] === "Obese" ? "border-bad/40 bg-bad/10" : "border-warn/40 bg-warn/10", cat[1])}>
            {isNaN(bmi) ? "enter values" : cat[0]}
          </span>
        </div>
        <div className="relative mt-8">
          <div className="flex h-3 overflow-hidden rounded-full border border-line">
            <div className="bg-warn/60" style={{ width: `${((18.5 - 12) / 28) * 100}%` }} />
            <div className="bg-ok" style={{ width: `${((25 - 18.5) / 28) * 100}%` }} />
            <div className="bg-warn/60" style={{ width: `${((30 - 25) / 28) * 100}%` }} />
            <div className="bg-bad/70" style={{ width: `${((40 - 30) / 28) * 100}%` }} />
          </div>
          <div
            className="absolute -top-1.5 h-6 w-1.5 rounded-full border border-paper bg-ink shadow transition-all duration-500"
            style={{ left: `calc(${isNaN(bmi) ? 0 : pos}% - 3px)` }}
          />
          <div className="mt-2 flex justify-between font-mono text-[10.5px] text-mut">
            <span>12</span>
            <span>18.5</span>
            <span>25</span>
            <span>30</span>
            <span>40</span>
          </div>
        </div>
        <p className="mt-5 text-center font-mono text-[11.5px] text-mut">BMI is a rough population metric — it doesn't measure body composition.</p>
      </Panel>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Loan / EMI Calculator                                               */
/* ------------------------------------------------------------------ */

export function LoanCalculator() {
  const [principal, setPrincipal] = useState("25000");
  const [rate, setRate] = useState("7.5");
  const [years, setYears] = useState("5");
  const [symbol, setSymbol] = useState("$");

  const P = parseFloat(principal) || 0;
  const annual = parseFloat(rate) || 0;
  const n = Math.round((parseFloat(years) || 0) * 12);
  const r = annual / 100 / 12;

  const emi = n > 0 && P > 0 ? (r === 0 ? P / n : (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1)) : NaN;
  const total = emi * n;
  const interest = total - P;
  const iPct = total > 0 ? (interest / total) * 100 : 0;

  const money = (v: number) =>
    isNaN(v) ? "—" : symbol + v.toLocaleString(undefined, { maximumFractionDigits: 0 });

  return (
    <div className="grid gap-5 lg:grid-cols-[1.1fr_1fr]">
      <Panel className="space-y-4 p-5">
        <div className="grid grid-cols-2 gap-4">
          <Field label="Loan amount">
            <div className="flex gap-2">
              <input
                value={symbol}
                onChange={(e) => setSymbol(e.target.value.slice(0, 3))}
                className="fld w-14 text-center font-mono"
                title="Currency symbol"
              />
              <NumIn value={principal} onChange={setPrincipal} />
            </div>
          </Field>
          <Field label="Interest rate (% / year)">
            <NumIn value={rate} onChange={setRate} />
          </Field>
        </div>
        <Field label="Term (years)" hint={`${years} yr · ${n} monthly payments`}>
          <input
            type="range"
            min={1}
            max={40}
            step={0.5}
            value={years}
            onChange={(e) => setYears(e.target.value)}
            className="w-full accent-sig"
          />
        </Field>
        <div className="grid grid-cols-3 gap-2.5">
          <Stat label="Monthly payment" value={money(emi)} accent />
          <Stat label="Total interest" value={money(interest)} />
          <Stat label="Total paid" value={money(total)} />
        </div>
        <div className="rounded-md border border-line bg-paper p-3 font-mono text-[12px] leading-relaxed text-ink2">
          Pay <b className="text-ink">{money(emi)}</b>/mo for <b className="text-ink">{years} years</b> at{" "}
          <b className="text-ink">{rate}%</b> — <b className="text-bad">{isNaN(iPct) ? "—" : iPct.toFixed(1)}%</b> of everything you pay is interest.
        </div>
      </Panel>
      <Panel className="flex flex-col items-center justify-center gap-5 p-6">
        <div
          className="relative h-44 w-44 rounded-full border-4 border-card shadow-[4px_4px_0_0_rgba(25,28,35,0.15)]"
          style={{
            background: isNaN(iPct)
              ? "var(--color-line)"
              : `conic-gradient(var(--color-sig) 0 ${iPct}%, var(--color-ink) ${iPct}% 100%)`,
          }}
        >
          <div className="absolute inset-4 flex flex-col items-center justify-center rounded-full bg-card">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-mut">interest share</span>
            <span className="font-display text-3xl font-bold">{isNaN(iPct) ? "—" : `${iPct.toFixed(0)}%`}</span>
          </div>
        </div>
        <div className="flex gap-5 font-mono text-[12px]">
          <span className="flex items-center gap-1.5 text-ink2">
            <span className="h-2.5 w-2.5 rounded-sm bg-ink" /> Principal {money(P)}
          </span>
          <span className="flex items-center gap-1.5 text-ink2">
            <span className="h-2.5 w-2.5 rounded-sm bg-sig" /> Interest {money(interest)}
          </span>
        </div>
      </Panel>
    </div>
  );
}
