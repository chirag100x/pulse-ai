"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useUserStore } from "../../store/userStore";
import { getDailyProgress, resetDailyLog, getGamificationState, dailyCheckin } from "../../lib/api";
import FridgeScanner from "../../components/dashboard/FridgeScanner";
import LiveFormAnalyzer from "../../components/dashboard/LiveFormAnalyzer";

const G = {
  green: "#B8FF57",
  amber: "#FF9B3D",
  blue: "#60C4FF",
  pink: "#FF6B9D",
  red: "#FF5C5C",
  tp: "#F0F2FF",
  ts: "#7B7F94",
  tm: "#3A3D50"
};

const LOGO = (
  <div style={{ width: 30, height: 30, borderRadius: 8, background: G.green, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#08090C" strokeWidth="2.5" strokeLinecap="round">
      <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
    </svg>
  </div>
);

const ring = (e: number, t: number, r: number, col: string, cx: number, cy: number, sw: number) => {
  const c = 2 * Math.PI * r;
  const p = Math.min(e / (t || 1), 1);
  const fill = c * p;
  const ov = e > t;
  const color = ov ? G.red : col;
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(255,255,255,.06)" strokeWidth={sw} />
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={color} strokeWidth={sw} strokeDasharray={`${fill} ${c - fill}`} strokeDashoffset={c * .25} strokeLinecap="round" transform={`rotate(-90 ${cx} ${cy})`} />
    </g>
  );
};

const pct = (e: number, t: number) => Math.min(Math.round(e / (t || 1) * 100), 100);
const rem = (e: number, t: number) => Math.max(0, t - e);

export default function Dashboard() {
  const router = useRouter();
  const { profile, targets, workout, weeklySplit } = useUserStore();
  const [tab, setTab] = useState<"today" | "workout" | "fridge">("today");

  const [dailyProgress, setDailyProgress] = useState<any>(null);
  const [streakData, setStreakData] = useState<any>(null);
  const [streakOpen, setStreakOpen] = useState(false);
  const [checkinLoading, setCheckinLoading] = useState(false);
  const [checkinResult, setCheckinResult] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) {
      router.push("/onboard");
      return;
    }
    const fetchProgress = async () => {
      try {
        const res = await getDailyProgress();
        setDailyProgress(res);
      } catch {}
    };
    const fetchStreak = async () => {
      try {
        const res = await getGamificationState();
        setStreakData(res);
      } catch {}
    };
    fetchProgress();
    fetchStreak();
    // In local dev, frequent fetch is fine
    const iv = setInterval(fetchProgress, 5000);
    return () => clearInterval(iv);
  }, [profile, router]);

  const handleCheckin = async () => {
    setCheckinLoading(true);
    setCheckinResult(null);
    try {
      const res = await dailyCheckin();
      if (res.already_checked_in) {
        setCheckinResult("Already checked in today!");
      } else {
        setCheckinResult(`+${res.tokens_awarded} tokens! Streak: ${res.streak} 🔥`);
      }
      // Refresh gamification state
      const updated = await getGamificationState();
      setStreakData(updated);
    } catch {
      setCheckinResult("Check-in failed. Try again.");
    }
    setCheckinLoading(false);
  };

  if (!profile || !targets || !workout) return null;

  const T: any = targets;
  const p = dailyProgress?.totals || {};
  const C = {
    calories: p.calories || 0,
    protein: p.protein_g || 0,
    carbs: p.carbs_g || 0,
    fat: p.fat_g || 0
  };

  const gC: any = { calories: G.amber, protein: G.green, carbs: G.blue, fat: G.pink };
  const isOver = C.calories > T.calories;

  const renderToday = () => (
    <div className="fu2">
      <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap", marginBottom: "1.2rem" }}>
        <div style={{ flexShrink: 0, position: "relative", width: 140, height: 140 }}>
          <svg width="140" height="140" viewBox="0 0 140 140">
            {ring(C.calories, T.calories, 56, G.amber, 70, 70, 14)}
            {ring(C.protein, T.protein_g, 42, G.green, 70, 70, 9)}
            {ring(C.carbs, T.carbs_g, 29, G.blue, 70, 70, 6)}
            {ring(C.fat, T.fat_g, 18, G.pink, 70, 70, 5)}
          </svg>
          <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
            <div style={{ fontFamily: "'Syne', sans-serif", fontSize: 21, fontWeight: 800 }}>{pct(C.calories, T.calories)}%</div>
            <div style={{ fontSize: 9, color: G.ts, textTransform: "uppercase", letterSpacing: ".08em" }}>of goal</div>
          </div>
        </div>
        <div style={{ flex: 1, minWidth: 160 }}>
          <div style={{ display: "flex", gap: 6, marginBottom: 10, flexWrap: "wrap" }}>
            <div style={{ padding: "4px 11px", borderRadius: 100, fontSize: 11, background: "rgba(184,255,87,.1)", border: "1px solid rgba(184,255,87,.2)", color: G.green, fontWeight: 600 }}>
              {new Date().toLocaleDateString("en", { weekday: "short", month: "short", day: "numeric" })}
            </div>
            <div style={{ padding: "4px 11px", borderRadius: 100, fontSize: 11, background: isOver ? "rgba(255,92,92,.1)" : "rgba(255,255,255,.04)", border: `1px solid ${isOver ? "rgba(255,92,92,.25)" : "var(--border)"}`, color: isOver ? G.red : G.ts }}>
              {isOver ? "⚠️ Over target" : "✓ On track"}
            </div>
          </div>
          {[
            ["calories", "calories", "kcal"],
            ["protein", "protein_g", "g"],
            ["carbs", "carbs_g", "g"],
            ["fat", "fat_g", "g"]
          ].map(([k, tk, u]) => (
            <div key={k} style={{ marginBottom: 7 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 3 }}>
                <span style={{ fontSize: 12, color: G.ts, textTransform: "capitalize" }}>{k}</span>
                <span style={{ fontSize: 12, fontWeight: 600, color: (C as any)[k] > T[tk] ? G.red : gC[k] }}>{(C as any)[k]}{u} / {T[tk]}{u}</span>
              </div>
              <div style={{ height: 5, borderRadius: 100, background: "rgba(255,255,255,.05)", overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${pct((C as any)[k], T[tk])}%`, borderRadius: 100, background: (C as any)[k] > T[tk] ? G.red : gC[k], transition: "width 1.3s cubic-bezier(.4,0,.2,1)" }}></div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {isOver ? (
        <div className="card" style={{ borderColor: "rgba(255,92,92,.2)", background: "rgba(255,92,92,.04)", marginBottom: "1rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
            <span style={{ fontSize: 16 }}>⚠️</span><span style={{ fontSize: 13, fontWeight: 700, color: G.red }}>You've exceeded your calorie target</span>
          </div>
          <p style={{ fontSize: 12, color: G.ts, marginBottom: 11 }}>Here's what to cut to stay on track:</p>
          {[
            ["🍞", "Skip refined carbs at dinner", "White bread, pasta, white rice", "–150 kcal"],
            ["🧈", "Reduce cooking oil", "Use spray oil instead", "–90 kcal"],
            ["🥤", "Cut sugary drinks", "Water or black coffee", "–120 kcal"]
          ].map(([ic, t, d, s], i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 10px", borderRadius: 10, background: "rgba(255,255,255,.03)", border: "1px solid rgba(255,255,255,.05)", marginBottom: 6 }}>
              <span style={{ fontSize: 18, flexShrink: 0 }}>{ic}</span>
              <div style={{ flex: 1 }}><div style={{ fontSize: 12, fontWeight: 600 }}>{t}</div><div style={{ fontSize: 11, color: G.ts }}>{d}</div></div>
              <div style={{ fontSize: 12, color: G.green, fontWeight: 700, flexShrink: 0 }}>{s}</div>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ marginBottom: "1rem" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <p style={{ fontSize: 11, color: G.ts, textTransform: "uppercase", letterSpacing: ".08em", marginBottom: 8 }}>Still needed today</p>
            {C.calories > 0 && <button onClick={async () => { await resetDailyLog(); setDailyProgress(null); }} style={{ fontSize: 11, color: "#666", background: "transparent", border: "none", cursor: "pointer", textDecoration: "underline" }}>Reset today</button>}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 8, marginBottom: "1rem" }}>
            {[
              ["calories", "calories", "kcal", G.amber],
              ["protein", "protein_g", "g", G.green],
              ["carbs", "carbs_g", "g", G.blue],
              ["fat", "fat_g", "g", G.pink]
            ].map(([k, tk, u, c], i) => (
              <div key={i} className="card" style={{ textAlign: "center", padding: ".75rem .4rem", borderColor: `${c}18` }}>
                <div style={{ fontFamily: "'Syne', sans-serif", fontSize: 15, fontWeight: 800, color: c as string }}>{rem((C as any)[k], T[tk as string])}{u}</div>
                <div style={{ fontSize: 10, color: G.ts, marginTop: 3 }}>Remaining<br />{k}</div>
              </div>
            ))}
          </div>
        </div>
      )}
      <div style={{ display: "flex", gap: 8 }}>
        <button onClick={() => router.push("/dashboard/log")} className="btn-g" style={{ flex: 1, fontSize: 13, padding: 11 }}>+ Log Food</button>
        <button onClick={() => setTab("fridge")} className="btn-o" style={{ flex: 1, fontSize: 13 }}>🧊 Scan Fridge</button>
      </div>
    </div>
  );

  const renderWorkout = () => {
    const W = workout as any;
    const wSplit = weeklySplit as any;
    return (
      <div className="fu2">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.2rem", flexWrap: "wrap", gap: 8 }}>
          <div>
            <h3 style={{ fontFamily: "'Syne', sans-serif", fontSize: 18, fontWeight: 800 }}>{W?.today?.name}</h3>
            <p style={{ fontSize: 12, color: G.ts, marginTop: 3 }}>{(profile as any).level} · {(profile as any).workout_loc} · {W?.today?.duration_min} min</p>
          </div>
          <div style={{ display: "flex", gap: 4 }}>
            {wSplit.map((d: any, i: number) => (
              <div key={i} style={{ width: 26, height: 26, borderRadius: 7, background: i === 0 ? "rgba(184,255,87,.15)" : "rgba(255,255,255,.04)", border: `1px solid ${i === 0 ? "rgba(184,255,87,.35)" : "var(--border)"}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9, fontWeight: 600, color: i === 0 ? G.green : G.ts }}>{d.day[0]}</div>
            ))}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 7, marginBottom: "1.2rem" }}>
          {W?.today?.exercises?.map((ex: any, i: number) => (
            <div key={i} className="card" style={{ display: "flex", alignItems: "center", gap: 12, padding: ".85rem 1rem" }}>
              <div style={{ width: 32, height: 32, borderRadius: 9, background: "rgba(184,255,87,.1)", border: "1px solid rgba(184,255,87,.2)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 800, color: G.green, flexShrink: 0 }}>{i + 1}</div>
              <div style={{ flex: 1 }}><div style={{ fontSize: 13, fontWeight: 600 }}>{ex.name}</div><div style={{ fontSize: 11, color: G.ts, marginTop: 2 }}>{ex.sets} sets · {ex.reps} reps · {ex.rest} rest</div></div>
              <div style={{ padding: "4px 9px", borderRadius: 8, background: "rgba(255,255,255,.04)", border: "1px solid var(--border)", maxWidth: 110 }}><div style={{ fontSize: 10, color: G.ts, lineHeight: 1.4 }}>💡 {ex.tip}</div></div>
            </div>
          ))}
        </div>
        <div className="card" style={{ borderColor: "rgba(184,255,87,.18)", background: "rgba(184,255,87,.04)" }}>
          <p style={{ fontSize: 11, color: G.ts, textTransform: "uppercase", letterSpacing: ".08em", marginBottom: 7 }}>Pre-workout Nutrition</p>
          <p style={{ fontSize: 13, lineHeight: 1.6 }}>{W?.pre_workout_tip}</p>
        </div>

        <button onClick={() => router.push("/dashboard/ai-workout")} className="btn-g"
          style={{ width: "100%", marginTop: 12, padding: 13, fontSize: 14, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
          <span>🤖</span> AI Workout Planner
        </button>
      </div>
    );
  };

  const renderFridge = () => (
    <div className="fu2">
      <FridgeScanner />
    </div>
  );

  return (
    <div style={{ minHeight: "100vh", background: G.bg, color: G.tp, fontFamily: "'DM Sans', sans-serif" }}>
      <div style={{ maxWidth: 560, margin: "0 auto", padding: "1.5rem 1.2rem 3.5rem" }}>
        <div className="fu" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.4rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>{LOGO}<span style={{ fontFamily: "'Syne', sans-serif", fontSize: 16, fontWeight: 800 }}>PulseAI</span></div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <button id="streak-btn" onClick={() => setStreakOpen(!streakOpen)}
              style={{ background: streakData?.current_streak > 0 ? "rgba(255,155,61,.12)" : "rgba(255,255,255,.04)", border: `1px solid ${streakData?.current_streak > 0 ? "rgba(255,155,61,.3)" : "var(--border)"}`, borderRadius: 100, padding: "5px 12px", display: "flex", alignItems: "center", gap: 5, cursor: "pointer", transition: "all .2s", flexShrink: 0 }}>
              <span style={{ fontSize: 15 }}>🔥</span>
              <span style={{ fontSize: 13, fontWeight: 700, color: streakData?.current_streak > 0 ? G.amber : G.ts, fontFamily: "'Syne', sans-serif" }}>{streakData?.current_streak ?? 0}</span>
            </button>

            <button onClick={() => router.push("/dashboard/settings")}
              style={{ background: "none", border: "1px solid var(--border)", borderRadius: "50%", width: 30, height: 30, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: G.ts, transition: "all .2s", flexShrink: 0 }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
              </svg>
            </button>
            <div style={{ width: 30, height: 30, borderRadius: "50%", background: "rgba(184,255,87,.12)", border: "1px solid rgba(184,255,87,.25)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, fontWeight: 700, color: G.green }}>{(profile as any)?.name?.[0]?.toUpperCase()}</div>
            <span style={{ fontSize: 13, fontWeight: 500 }}>{((profile as any)?.name || "User").split(" ")[0]}</span>
          </div>
        </div>
        <div className="fu1" style={{ display: "flex", gap: 2, marginBottom: "1.2rem", borderBottom: "1px solid rgba(255,255,255,.06)" }}>
          {[
            ["today", "📊 Today"],
            ["workout", "💪 Workout"],
            ["fridge", "🧊 Fridge"]
          ].map(([k, l]) => (
            <button key={k} className="tab-btn" onClick={() => setTab(k as any)} style={{ flex: 1, padding: "12px 18px", color: tab === k ? G.tp : G.ts, borderBottom: `2px solid ${tab === k ? G.green : "transparent"}`, background: "transparent", cursor: "pointer", fontSize: 14, fontWeight: 600 }}>{l}</button>
          ))}
        </div>
        
        {tab === "today" && renderToday()}
        {tab === "workout" && renderWorkout()}
        {tab === "fridge" && renderFridge()}
      </div>

      {/* ── Streak Modal (rendered at root level, above everything) ── */}
      {streakOpen && (
        <>
          <div onClick={() => setStreakOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 9998, background: "rgba(0,0,0,.55)", backdropFilter: "blur(4px)" }} />
          <div style={{ position: "fixed", top: "50%", left: "50%", transform: "translate(-50%, -50%)", width: "min(320px, 90vw)", borderRadius: 20, background: "#14161C", border: "1px solid rgba(255,155,61,.25)", padding: "1.4rem", zIndex: 9999, boxShadow: "0 20px 60px rgba(0,0,0,.7)", animation: "fadeUp 0.25s ease" }}>

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
              <span style={{ fontFamily: "'Syne', sans-serif", fontSize: 17, fontWeight: 800 }}>🔥 Streak</span>
              <button onClick={() => setStreakOpen(false)} style={{ background: "rgba(255,255,255,.06)", border: "none", color: G.ts, cursor: "pointer", fontSize: 14, padding: "4px 8px", borderRadius: 8 }}>✕</button>
            </div>

            <div style={{ textAlign: "center", padding: "16px 0 20px", borderRadius: 14, background: "rgba(255,155,61,.06)", border: "1px solid rgba(255,155,61,.15)", marginBottom: 16 }}>
              <div style={{ fontFamily: "'Syne', sans-serif", fontSize: 42, fontWeight: 800, color: G.amber }}>{streakData?.current_streak ?? 0}</div>
              <div style={{ fontSize: 11, color: G.ts, textTransform: "uppercase", letterSpacing: ".1em", marginTop: 4 }}>Day Streak</div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginBottom: 16 }}>
              <div style={{ textAlign: "center", padding: "10px 4px", borderRadius: 12, background: "rgba(255,255,255,.03)", border: "1px solid rgba(255,255,255,.06)" }}>
                <div style={{ fontSize: 16, fontWeight: 700, color: G.green }}>{streakData?.current_multiplier ?? 1.0}x</div>
                <div style={{ fontSize: 10, color: G.ts, marginTop: 3 }}>Multiplier</div>
              </div>
              <div style={{ textAlign: "center", padding: "10px 4px", borderRadius: 12, background: "rgba(255,255,255,.03)", border: "1px solid rgba(255,255,255,.06)" }}>
                <div style={{ fontSize: 16, fontWeight: 700, color: G.blue }}>{streakData?.token_balance ?? 0}</div>
                <div style={{ fontSize: 10, color: G.ts, marginTop: 3 }}>Tokens</div>
              </div>
              <div style={{ textAlign: "center", padding: "10px 4px", borderRadius: 12, background: "rgba(255,255,255,.03)", border: "1px solid rgba(255,255,255,.06)" }}>
                <div style={{ fontSize: 16, fontWeight: 700, color: G.pink }}>{streakData?.streak_freeze_inventory ?? 0}</div>
                <div style={{ fontSize: 10, color: G.ts, marginTop: 3 }}>Freezes</div>
              </div>
            </div>

            <button id="checkin-btn" onClick={handleCheckin} disabled={checkinLoading}
              style={{ width: "100%", padding: "12px 0", borderRadius: 100, background: G.amber, color: "#08090C", border: "none", fontSize: 14, fontWeight: 700, cursor: "pointer", transition: "opacity .2s", opacity: checkinLoading ? 0.6 : 1 }}>
              {checkinLoading ? "Checking in..." : "⚡ Daily Check-in"}
            </button>

            {checkinResult && (
              <div style={{ marginTop: 12, padding: "10px 14px", borderRadius: 12, background: "rgba(184,255,87,.08)", border: "1px solid rgba(184,255,87,.18)", fontSize: 13, color: G.green, textAlign: "center", fontWeight: 600 }}>
                {checkinResult}
              </div>
            )}

            <div style={{ marginTop: 16, padding: "12px 14px", borderRadius: 12, background: "rgba(255,255,255,.02)", border: "1px solid rgba(255,255,255,.05)" }}>
              <div style={{ fontSize: 10, color: G.ts, textTransform: "uppercase", letterSpacing: ".08em", marginBottom: 8 }}>Multiplier Tiers</div>
              {[
                ["7 days", "1.5x", streakData?.current_streak >= 7],
                ["30 days", "2.0x", streakData?.current_streak >= 30],
              ].map(([label, mult, active], i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "5px 0" }}>
                  <span style={{ fontSize: 12, color: active ? G.green : G.ts }}>{active ? "✓" : "○"} {label as string}</span>
                  <span style={{ fontSize: 12, fontWeight: 700, color: active ? G.green : G.ts }}>{mult as string}</span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
