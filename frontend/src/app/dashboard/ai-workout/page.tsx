"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useUserStore } from "../../../store/userStore";
import { generateWorkout } from "../../../lib/api";

const G = {
  green: "#B8FF57", amber: "#FF9B3D", blue: "#60C4FF",
  pink: "#FF6B9D", red: "#FF5C5C", tp: "#F0F2FF",
  ts: "#7B7F94", tm: "#3A3D50", bg: "#08090C"
};

const LOGO = (
  <div style={{ width: 30, height: 30, borderRadius: 8, background: G.green, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#08090C" strokeWidth="2.5" strokeLinecap="round"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" /></svg>
  </div>
);

const SPLIT_COLORS: Record<string, string> = {
  push: "#FF6B9D", pull: "#60C4FF", legs: "#FF9B3D",
  upper: "#B8FF57", lower: "#FF9B3D", full: "#60C4FF",
  rest: "#7B7F94",
};

function getDayColor(dayName: string): string {
  const lower = dayName.toLowerCase();
  for (const [key, color] of Object.entries(SPLIT_COLORS)) {
    if (lower.includes(key)) return color;
  }
  return G.green;
}

function getDayIcon(dayName: string): string {
  const lower = dayName.toLowerCase();
  if (lower.includes("push")) return "🏋️";
  if (lower.includes("pull")) return "🧲";
  if (lower.includes("leg")) return "🦵";
  if (lower.includes("upper")) return "💪";
  if (lower.includes("lower")) return "🦿";
  if (lower.includes("full")) return "⚡";
  if (lower.includes("rest") || lower.includes("recovery")) return "🧘";
  return "🔥";
}

export default function AIWorkoutPage() {
  const router = useRouter();
  const { profile, setAiWorkoutPlan, aiWorkoutPlan } = useUserStore();

  // Form state — pre-fill from profile if available
  const [daysPerWeek, setDaysPerWeek] = useState<number>((profile as any)?.days_per_week || 5);
  const [location, setLocation] = useState<string>((profile as any)?.workout_loc || "gym");
  const [fitnessLevel, setFitnessLevel] = useState<string>((profile as any)?.level || "intermediate");
  const [injuries, setInjuries] = useState<string>((profile as any)?.injuries || "");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [plan, setPlan] = useState<any>(aiWorkoutPlan || null);
  const [expandedDay, setExpandedDay] = useState<number | null>(null);

  const handleGenerate = async () => {
    setLoading(true);
    setError("");
    try {
      const result = await generateWorkout({
        days_per_week: daysPerWeek,
        location,
        fitness_level: fitnessLevel,
        injuries: injuries || "",
      });
      setPlan(result);
      setAiWorkoutPlan(result);
      setExpandedDay(0);
    } catch (err: any) {
      setError(err.message || "Failed to generate workout plan");
    } finally {
      setLoading(false);
    }
  };

  const renderForm = () => (
    <div className="fu2" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div className="card" style={{ borderColor: "rgba(184,255,87,.15)", background: "rgba(184,255,87,.02)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
          <span style={{ fontSize: 18 }}>🤖</span>
          <h3 style={{ fontFamily: "'Syne', sans-serif", fontSize: 16, fontWeight: 800 }}>AI Workout Generator</h3>
        </div>
        <p style={{ fontSize: 12, color: G.ts, lineHeight: 1.7, marginBottom: 0 }}>
          Powered by Gemini AI with sports science and biomechanics. Generates personalized weekly plans with
          <span style={{ color: G.green, fontWeight: 600 }}> injury-safe</span> exercises tailored to your constraints.
        </p>
      </div>

      {/* Days per week */}
      <div>
        <label style={{ fontSize: 12, color: G.ts, textTransform: "uppercase", letterSpacing: ".08em", marginBottom: 8, display: "block" }}>
          Days per week
        </label>
        <div style={{ display: "flex", gap: 6 }}>
          {[2, 3, 4, 5, 6].map(d => (
            <button key={d} className={`pill ${daysPerWeek === d ? "sel" : ""}`}
              onClick={() => setDaysPerWeek(d)}
              style={{ flex: 1, fontWeight: 700, fontSize: 15 }}>
              {d}
            </button>
          ))}
        </div>
        <div style={{ fontSize: 11, color: G.ts, marginTop: 6 }}>
          {daysPerWeek <= 3 ? "→ Full Body split" : daysPerWeek === 4 ? "→ Upper / Lower split" : "→ Push / Pull / Legs split"}
        </div>
      </div>

      {/* Location */}
      <div>
        <label style={{ fontSize: 12, color: G.ts, textTransform: "uppercase", letterSpacing: ".08em", marginBottom: 8, display: "block" }}>
          Workout Location
        </label>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          {[
            { val: "gym", icon: "🏢", label: "Gym", desc: "Full equipment" },
            { val: "home", icon: "🏠", label: "Home", desc: "Bodyweight + bands" }
          ].map(opt => (
            <button key={opt.val} className={`opt ${location === opt.val ? "sel" : ""}`}
              onClick={() => setLocation(opt.val)}>
              <div style={{ fontSize: 22, marginBottom: 4 }}>{opt.icon}</div>
              <div style={{ fontSize: 13, fontWeight: 600 }}>{opt.label}</div>
              <div style={{ fontSize: 10, color: G.ts }}>{opt.desc}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Fitness Level */}
      <div>
        <label style={{ fontSize: 12, color: G.ts, textTransform: "uppercase", letterSpacing: ".08em", marginBottom: 8, display: "block" }}>
          Fitness Level
        </label>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
          {[
            { val: "beginner", icon: "🌱", label: "Beginner" },
            { val: "intermediate", icon: "💪", label: "Intermediate" },
            { val: "advanced", icon: "🔥", label: "Advanced" }
          ].map(opt => (
            <button key={opt.val} className={`opt ${fitnessLevel === opt.val ? "sel" : ""}`}
              onClick={() => setFitnessLevel(opt.val)}>
              <div style={{ fontSize: 18, marginBottom: 2 }}>{opt.icon}</div>
              <div style={{ fontSize: 12, fontWeight: 600 }}>{opt.label}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Injuries */}
      <div>
        <label style={{ fontSize: 12, color: G.ts, textTransform: "uppercase", letterSpacing: ".08em", marginBottom: 8, display: "block" }}>
          Injuries / Conditions <span style={{ color: G.tm }}>(optional)</span>
        </label>
        <textarea
          className="inp"
          value={injuries}
          onChange={(e) => setInjuries(e.target.value)}
          placeholder="e.g., 'left knee ACL tear, mild lower back pain'"
          rows={3}
          style={{ resize: "none", lineHeight: 1.6 }}
        />
        <div style={{ fontSize: 11, color: G.ts, marginTop: 4 }}>
          ⚠️ AI will avoid exercises that could aggravate these conditions
        </div>
      </div>

      {error && (
        <div style={{ padding: "10px 14px", borderRadius: 12, background: "rgba(255,92,92,.08)", border: "1px solid rgba(255,92,92,.2)", fontSize: 12, color: G.red }}>
          {error}
        </div>
      )}

      <button className="btn-g" onClick={handleGenerate} disabled={loading}
        style={{ width: "100%", padding: 14, fontSize: 15, fontWeight: 700, position: "relative" }}>
        {loading ? (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10 }}>
            <div style={{ width: 18, height: 18, border: "2.5px solid rgba(8,9,12,.15)", borderTopColor: "#08090C", borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
            Generating with AI...
          </div>
        ) : (
          plan ? "⚡ Regenerate Plan" : "⚡ Generate AI Workout Plan"
        )}
      </button>
    </div>
  );

  const renderPlan = () => {
    if (!plan) return null;
    return (
      <div className="fu3" style={{ marginTop: 20 }}>
        {/* Split type badge + safety overview */}
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
          <div style={{ padding: "5px 14px", borderRadius: 100, background: "rgba(184,255,87,.1)", border: "1px solid rgba(184,255,87,.25)", fontSize: 12, fontWeight: 700, color: G.green }}>
            {plan.split_type}
          </div>
          <div style={{ padding: "5px 14px", borderRadius: 100, background: "rgba(96,196,255,.08)", border: "1px solid rgba(96,196,255,.2)", fontSize: 11, color: G.blue }}>
            {plan.workouts?.length || 0} training days
          </div>
        </div>

        {/* Safety overview */}
        {plan.safety_overview && injuries && (
          <div className="card" style={{ borderColor: "rgba(255,155,61,.2)", background: "rgba(255,155,61,.03)", marginBottom: 16 }}>
            <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
              <span style={{ fontSize: 16, flexShrink: 0, marginTop: 1 }}>🛡️</span>
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: G.amber, marginBottom: 4 }}>Injury Safety Notes</div>
                <p style={{ fontSize: 12, color: G.ts, lineHeight: 1.7, margin: 0 }}>{plan.safety_overview}</p>
              </div>
            </div>
          </div>
        )}

        {/* Day cards */}
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {plan.workouts?.map((day: any, dayIdx: number) => {
            const isExpanded = expandedDay === dayIdx;
            const color = getDayColor(day.day_name);
            const icon = getDayIcon(day.day_name);
            const injuryExercises = day.exercises?.filter((ex: any) => ex.injury_sub_notes) || [];

            return (
              <div key={dayIdx} className="card"
                style={{
                  borderColor: isExpanded ? `${color}35` : "var(--border)",
                  background: isExpanded ? `${color}05` : "rgba(255,255,255,0.025)",
                  cursor: "pointer",
                  transition: "all 0.25s ease"
                }}>
                {/* Day header */}
                <div onClick={() => setExpandedDay(isExpanded ? null : dayIdx)}
                  style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{
                    width: 38, height: 38, borderRadius: 11,
                    background: `${color}15`, border: `1px solid ${color}30`,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: 18, flexShrink: 0
                  }}>
                    {icon}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: G.tp }}>{day.day_name}</div>
                    <div style={{ fontSize: 11, color: G.ts, marginTop: 2 }}>
                      {day.focus_area} · {day.exercises?.length || 0} exercises
                    </div>
                  </div>
                  <div style={{
                    display: "flex", alignItems: "center", gap: 6
                  }}>
                    {injuryExercises.length > 0 && (
                      <div style={{ padding: "2px 7px", borderRadius: 100, background: "rgba(255,155,61,.1)", border: "1px solid rgba(255,155,61,.2)", fontSize: 9, color: G.amber, fontWeight: 600 }}>
                        {injuryExercises.length} modified
                      </div>
                    )}
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={G.ts} strokeWidth="2"
                      style={{ transition: "transform 0.2s", transform: isExpanded ? "rotate(180deg)" : "rotate(0)" }}>
                      <path d="M6 9l6 6 6-6"/>
                    </svg>
                  </div>
                </div>

                {/* Expanded exercise list */}
                {isExpanded && (
                  <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 6 }}>
                    {day.exercises?.map((ex: any, exIdx: number) => (
                      <div key={exIdx}
                        style={{
                          display: "flex", alignItems: "flex-start", gap: 10,
                          padding: "10px 12px", borderRadius: 12,
                          background: ex.injury_sub_notes ? "rgba(255,155,61,.04)" : "rgba(255,255,255,.03)",
                          border: `1px solid ${ex.injury_sub_notes ? "rgba(255,155,61,.15)" : "rgba(255,255,255,.05)"}`,
                        }}>
                        <div style={{
                          width: 24, height: 24, borderRadius: 7,
                          background: `${color}12`, border: `1px solid ${color}25`,
                          display: "flex", alignItems: "center", justifyContent: "center",
                          fontSize: 10, fontWeight: 800, color, flexShrink: 0, marginTop: 1
                        }}>
                          {exIdx + 1}
                        </div>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: 13, fontWeight: 600 }}>{ex.name}</div>
                          <div style={{ display: "flex", gap: 6, marginTop: 4, flexWrap: "wrap" }}>
                            <span style={{ padding: "2px 8px", borderRadius: 6, background: "rgba(255,255,255,.05)", fontSize: 10, color: G.ts }}>
                              {ex.sets} sets
                            </span>
                            <span style={{ padding: "2px 8px", borderRadius: 6, background: "rgba(255,255,255,.05)", fontSize: 10, color: G.ts }}>
                              {ex.reps} reps
                            </span>
                            <span style={{ padding: "2px 8px", borderRadius: 6, background: "rgba(255,255,255,.05)", fontSize: 10, color: G.ts }}>
                              {ex.rest_time} rest
                            </span>
                          </div>
                          {ex.injury_sub_notes && (
                            <div style={{
                              marginTop: 6, padding: "5px 8px", borderRadius: 8,
                              background: "rgba(255,155,61,.06)", border: "1px solid rgba(255,155,61,.12)",
                              fontSize: 10, color: G.amber, lineHeight: 1.5
                            }}>
                              ⚠️ {ex.injury_sub_notes}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div style={{ minHeight: "100vh", background: G.bg, color: G.tp, fontFamily: "'DM Sans', sans-serif" }}>
      <div style={{ maxWidth: 560, margin: "0 auto", padding: "1.5rem 1.2rem 3.5rem" }}>
        {/* Header */}
        <div className="fu" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.4rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {LOGO}
            <span style={{ fontFamily: "'Syne', sans-serif", fontSize: 16, fontWeight: 800 }}>PulseAI</span>
          </div>
          <button className="btn-o" onClick={() => router.push("/dashboard")} style={{ padding: "7px 16px", fontSize: 12 }}>
            ← Dashboard
          </button>
        </div>

        <div className="fu1" style={{ marginBottom: "1.2rem" }}>
          <h2 style={{ fontFamily: "'Syne', sans-serif", fontSize: 22, fontWeight: 800, marginBottom: 4 }}>
            AI Workout Planner
          </h2>
          <p style={{ fontSize: 13, color: G.ts }}>Generate your personalized injury-safe weekly plan</p>
        </div>

        {renderForm()}
        {renderPlan()}
      </div>
    </div>
  );
}
