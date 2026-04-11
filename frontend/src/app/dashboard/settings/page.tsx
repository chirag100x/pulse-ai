"use client";
import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useUserStore } from "../../../store/userStore";
import { updateProfile, getProfile } from "../../../lib/api";
import { calculateTargets } from "../../../lib/tdee";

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

const goals = [
  { id: "muscle_gain", label: "Muscle Gain", emoji: "💪" },
  { id: "weight_loss", label: "Weight Loss", emoji: "🔥" },
  { id: "athlete", label: "Athletic", emoji: "⚡" },
  { id: "maintenance", label: "Maintenance", emoji: "⚖️" },
  { id: "fitness", label: "General Fitness", emoji: "🌿" }
];

const diets = [
  { id: "non_veg", label: "Non-Veg", emoji: "🍗" },
  { id: "veg", label: "Vegetarian", emoji: "🥗" },
  { id: "vegan", label: "Vegan", emoji: "🌱" },
  { id: "keto", label: "Keto", emoji: "🥑" },
  { id: "pescatarian", label: "Pescatarian", emoji: "🐟" },
  { id: "lactose_free", label: "Lactose-free", emoji: "🥛" }
];

const levels = [
  { id: "novice", label: "Novice" },
  { id: "intermediate", label: "Intermediate" },
  { id: "advanced", label: "Advanced" }
];

export default function Settings() {
  const router = useRouter();
  const { profile, targets, setProfile, setTargets, setRecalibration, lastRecalibration, clearRecalibration } = useUserStore();

  const [form, setForm] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showNotification, setShowNotification] = useState(false);
  const [notifFading, setNotifFading] = useState(false);

  useEffect(() => {
    if (!profile) {
      router.push("/onboard");
      return;
    }
    setForm({ ...(profile as Record<string, any>) });
  }, [profile, router]);

  useEffect(() => {
    if (lastRecalibration) {
      setShowNotification(true);
      const timer = setTimeout(() => {
        setNotifFading(true);
        setTimeout(() => {
          setShowNotification(false);
          setNotifFading(false);
          clearRecalibration();
        }, 400);
      }, 12000);
      return () => clearTimeout(timer);
    }
  }, [lastRecalibration, clearRecalibration]);

  // Live-preview targets based on current form state
  // Must be above every conditional return (React hooks rule)
  const liveTargets = useMemo(() => calculateTargets(form), [
    form.weight_kg, form.height_cm, form.goal, form.diet,
    form.days_per_week, form.gender, form.dob,
  ]);

  if (!profile) return null;

  const update = (key: string, val: any) => {
    setForm((prev: Record<string, any>) => ({ ...prev, [key]: val }));
  };

  const getChangedFields = (): Record<string, any> => {
    const changes: Record<string, any> = {};
    const p = profile as Record<string, any>;
    for (const key of Object.keys(form)) {
      if (form[key] !== p[key]) {
        changes[key] = form[key];
      }
    }
    return changes;
  };

  const handleSave = async () => {
    const changes = getChangedFields();
    if (Object.keys(changes).length === 0) {
      setError("No changes detected.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const result = await updateProfile(changes);
      // Update local store with the new profile
      setProfile(changes);
      // Store recalibration result for notification
      setRecalibration(result);
      // Refresh targets from server if diet was rebuilt
      if (result.trigger_diet_rebuild) {
        try {
          const profileData = await getProfile();
          if (profileData?.targets) {
            setTargets(profileData.targets);
          }
        } catch {
          // best-effort refresh
        }
      }
    } catch (e: any) {
      setError(e.message || "Failed to update profile.");
    }
    setLoading(false);
  };

  const changedFields = getChangedFields();
  const hasChanges = Object.keys(changedFields).length > 0;

  const savedTargets = targets as Record<string, any> | null;
  const displayTargets = liveTargets ?? savedTargets;

  // Check if macro targets differ from saved
  const targetsChanged = liveTargets && savedTargets && (
    liveTargets.calories !== savedTargets.calories ||
    liveTargets.protein_g !== savedTargets.protein_g ||
    liveTargets.carbs_g !== savedTargets.carbs_g ||
    liveTargets.fat_g !== savedTargets.fat_g
  );

  return (
    <div style={{ minHeight: "100vh", color: G.tp, fontFamily: "'DM Sans', sans-serif" }}>
      <div style={{ maxWidth: 560, margin: "0 auto", padding: "1.5rem 1.2rem 3.5rem" }}>
        {/* Header */}
        <div className="fu" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.4rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <button onClick={() => router.push("/dashboard")}
              style={{ background: "none", border: "1px solid var(--border)", borderRadius: 10, width: 34, height: 34, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: G.ts, transition: "all .2s" }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M19 12H5" /><polyline points="12 19 5 12 12 5" /></svg>
            </button>
            <span style={{ fontFamily: "'Syne', sans-serif", fontSize: 18, fontWeight: 800 }}>Profile Settings</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {LOGO}
          </div>
        </div>

        {/* Recalibration Notification Banner */}
        {showNotification && lastRecalibration && (
          <div className={`recalib-banner ${notifFading ? "recalib-fade-out" : ""}`}
            style={{
              background: "linear-gradient(135deg, rgba(184,255,87,.08), rgba(96,196,255,.06))",
              border: "1px solid rgba(184,255,87,.25)",
              borderRadius: 16,
              padding: "1rem 1.1rem",
              marginBottom: "1.2rem",
              position: "relative",
              overflow: "hidden",
              animation: notifFading ? "fadeDown .4s ease forwards" : "fadeUp .4s ease both",
            }}>
            <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 3, background: `linear-gradient(90deg, ${G.green}, ${G.blue})`, borderRadius: "16px 16px 0 0" }} />
            <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
              <div style={{ width: 34, height: 34, borderRadius: 10, background: "rgba(184,255,87,.12)", border: "1px solid rgba(184,255,87,.25)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, flexShrink: 0, marginTop: 2 }}>🤖</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: G.green, marginBottom: 4, textTransform: "uppercase", letterSpacing: ".06em" }}>AI Recalibration</div>
                <p style={{ fontSize: 13, lineHeight: 1.55, color: G.tp, margin: 0 }}>{lastRecalibration.user_notification_message}</p>
                <div style={{ display: "flex", gap: 6, marginTop: 8, flexWrap: "wrap" }}>
                  {lastRecalibration.trigger_diet_rebuild && (
                    <span style={{ padding: "3px 10px", borderRadius: 100, fontSize: 10, fontWeight: 600, background: "rgba(255,155,61,.1)", border: "1px solid rgba(255,155,61,.25)", color: G.amber }}>🍽️ Diet Recalculated</span>
                  )}
                  {lastRecalibration.trigger_workout_rebuild && (
                    <span style={{ padding: "3px 10px", borderRadius: 100, fontSize: 10, fontWeight: 600, background: "rgba(96,196,255,.1)", border: "1px solid rgba(96,196,255,.25)", color: G.blue }}>💪 Workout Rebuild</span>
                  )}
                  {lastRecalibration.detected_changes.map((c) => (
                    <span key={c} style={{ padding: "3px 10px", borderRadius: 100, fontSize: 10, fontWeight: 600, background: "rgba(255,255,255,.04)", border: "1px solid var(--border)", color: G.ts }}>{c}</span>
                  ))}
                </div>
              </div>
              <button onClick={() => { setNotifFading(true); setTimeout(() => { setShowNotification(false); setNotifFading(false); clearRecalibration(); }, 400); }}
                style={{ background: "none", border: "none", cursor: "pointer", color: G.ts, fontSize: 16, padding: 4, flexShrink: 0 }}>✕</button>
            </div>
          </div>
        )}

        {/* Current Stats Summary — live preview */}
        <div className="fu1 card" style={{
          marginBottom: "1.2rem",
          borderColor: targetsChanged ? "rgba(255,155,61,.3)" : "rgba(184,255,87,.15)",
          background: targetsChanged ? "rgba(255,155,61,.04)" : "rgba(184,255,87,.03)",
          transition: "all .35s ease",
        }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ fontSize: 11, color: G.ts, textTransform: "uppercase", letterSpacing: ".08em" }}>
                {targetsChanged ? "Preview Targets" : "Current Targets"}
              </span>
              {targetsChanged && (
                <span style={{
                  padding: "2px 7px", borderRadius: 100, fontSize: 9, fontWeight: 700,
                  background: "rgba(255,155,61,.12)", border: "1px solid rgba(255,155,61,.25)",
                  color: G.amber, animation: "fadeUp .3s ease both",
                }}>LIVE</span>
              )}
            </div>
            <span style={{ fontSize: 11, color: G.green, fontWeight: 600 }}>
              {(displayTargets as any)?.goal?.replace("_", " ") || "—"}
            </span>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 6 }}>
            {[
              [displayTargets?.calories, savedTargets?.calories, "kcal", G.amber],
              [displayTargets?.protein_g, savedTargets?.protein_g, "protein", G.green],
              [displayTargets?.carbs_g, savedTargets?.carbs_g, "carbs", G.blue],
              [displayTargets?.fat_g, savedTargets?.fat_g, "fat", G.pink],
            ].map(([live, saved, label, color], i) => {
              const diff = saved != null && live != null ? (live as number) - (saved as number) : 0;
              const unit = label === "kcal" ? "" : "g";
              return (
                <div key={i} style={{ textAlign: "center" }}>
                  <div style={{
                    fontFamily: "'Syne', sans-serif", fontSize: 14, fontWeight: 800,
                    color: color as string, transition: "all .3s ease",
                  }}>
                    {live != null ? `${live}${unit}` : "—"}
                  </div>
                  {diff !== 0 && (
                    <div style={{
                      fontSize: 9, fontWeight: 700, marginTop: 1,
                      color: diff > 0 ? G.green : G.red,
                      animation: "fadeUp .25s ease both",
                    }}>
                      {diff > 0 ? "+" : ""}{diff}{unit}
                    </div>
                  )}
                  <div style={{ fontSize: 9, color: G.ts, marginTop: 2, textTransform: "uppercase", letterSpacing: ".06em" }}>
                    {label as string}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Editable Fields */}
        <div className="fu2" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* Weight & Height */}
          <div>
            <p style={{ fontSize: 11, color: G.ts, marginBottom: 8, textTransform: "uppercase", letterSpacing: ".08em" }}>Body Metrics</p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <div>
                <label style={{ fontSize: 11, color: G.tm, marginBottom: 4, display: "block" }}>Weight (kg)</label>
                <input className="inp" type="number" step="0.1" value={form.weight_kg || ""}
                  onChange={(e) => update("weight_kg", parseFloat(e.target.value) || 0)}
                  style={{ borderColor: changedFields.weight_kg !== undefined ? "rgba(184,255,87,.45)" : undefined }} />
              </div>
              <div>
                <label style={{ fontSize: 11, color: G.tm, marginBottom: 4, display: "block" }}>Height (cm)</label>
                <input className="inp" type="number" step="0.1" value={form.height_cm || ""}
                  onChange={(e) => update("height_cm", parseFloat(e.target.value) || 0)}
                  style={{ borderColor: changedFields.height_cm !== undefined ? "rgba(184,255,87,.45)" : undefined }} />
              </div>
            </div>
          </div>

          {/* Goal */}
          <div>
            <p style={{ fontSize: 11, color: G.ts, marginBottom: 8, textTransform: "uppercase", letterSpacing: ".08em" }}>Fitness Goal</p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              {goals.map((g) => (
                <div key={g.id} onClick={() => update("goal", g.id)}
                  className={`opt ${form.goal === g.id ? "sel" : ""}`}
                  style={{
                    display: "flex", alignItems: "center", gap: 10, padding: ".75rem 1rem", textAlign: "left",
                    borderColor: changedFields.goal !== undefined && form.goal === g.id ? "rgba(184,255,87,.6)" : undefined,
                    boxShadow: changedFields.goal !== undefined && form.goal === g.id ? "0 0 20px rgba(184,255,87,.08)" : undefined,
                  }}>
                  <span style={{ fontSize: 20 }}>{g.emoji}</span>
                  <span style={{ fontSize: 13, fontWeight: 600 }}>{g.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Diet */}
          <div>
            <p style={{ fontSize: 11, color: G.ts, marginBottom: 8, textTransform: "uppercase", letterSpacing: ".08em" }}>Diet Preference</p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>
              {diets.map((d) => (
                <button key={d.id} onClick={() => update("diet", d.id)}
                  className={`pill ${form.diet === d.id ? "sel" : ""}`}
                  style={{
                    borderColor: changedFields.diet !== undefined && form.diet === d.id ? "rgba(184,255,87,.6)" : undefined,
                  }}>
                  {d.emoji} {d.label}
                </button>
              ))}
            </div>
          </div>

          {/* Allergies */}
          <div>
            <p style={{ fontSize: 11, color: G.ts, marginBottom: 6, textTransform: "uppercase", letterSpacing: ".08em" }}>Allergies / Restrictions</p>
            <input className="inp" value={form.allergies || ""}
              onChange={(e) => update("allergies", e.target.value)}
              placeholder="e.g. lactose intolerant, nut allergy…"
              style={{ borderColor: changedFields.allergies !== undefined ? "rgba(184,255,87,.45)" : undefined }} />
          </div>

          {/* Workout Settings */}
          <div>
            <p style={{ fontSize: 11, color: G.ts, marginBottom: 8, textTransform: "uppercase", letterSpacing: ".08em" }}>Workout Configuration</p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 10 }}>
              <div>
                <label style={{ fontSize: 11, color: G.tm, marginBottom: 4, display: "block" }}>Location</label>
                <div style={{ display: "flex", gap: 6 }}>
                  {["gym", "home"].map((loc) => (
                    <button key={loc} onClick={() => update("workout_loc", loc)}
                      className={`pill ${form.workout_loc === loc ? "sel" : ""}`}
                      style={{
                        flex: 1, textAlign: "center",
                        borderColor: changedFields.workout_loc !== undefined && form.workout_loc === loc ? "rgba(184,255,87,.6)" : undefined,
                      }}>
                      {loc === "gym" ? "🏋️" : "🏠"} {loc.charAt(0).toUpperCase() + loc.slice(1)}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label style={{ fontSize: 11, color: G.tm, marginBottom: 4, display: "block" }}>Level</label>
                <select className="inp" value={form.level || "intermediate"}
                  onChange={(e) => update("level", e.target.value)}
                  style={{
                    cursor: "pointer", background: "rgba(255,255,255,.04)", color: "white", padding: "9px 12px",
                    borderColor: changedFields.level !== undefined ? "rgba(184,255,87,.45)" : undefined,
                  }}>
                  {levels.map((l) => (
                    <option key={l.id} value={l.id} className="bg-[#111318]">{l.label}</option>
                  ))}
                </select>
              </div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <div>
                <label style={{ fontSize: 11, color: G.tm, marginBottom: 4, display: "block" }}>Days / Week</label>
                <div style={{ display: "flex", gap: 6 }}>
                  {[3, 4, 5, 6].map((n) => (
                    <button key={n} onClick={() => update("days_per_week", n)}
                      className={`pill ${form.days_per_week === n ? "sel" : ""}`}
                      style={{
                        flex: 1, textAlign: "center", padding: "7px 4px",
                        borderColor: changedFields.days_per_week !== undefined && form.days_per_week === n ? "rgba(184,255,87,.6)" : undefined,
                      }}>
                      {n}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label style={{ fontSize: 11, color: G.tm, marginBottom: 4, display: "block" }}>Session Length</label>
                <div style={{ display: "flex", gap: 6 }}>
                  {[30, 45, 60, 90].map((t) => (
                    <button key={t} onClick={() => update("session_min", t)}
                      className={`pill ${form.session_min === t ? "sel" : ""}`}
                      style={{
                        flex: 1, textAlign: "center", padding: "7px 4px", fontSize: 11,
                        borderColor: changedFields.session_min !== undefined && form.session_min === t ? "rgba(184,255,87,.6)" : undefined,
                      }}>
                      {t}m
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Injuries */}
          <div>
            <p style={{ fontSize: 11, color: G.ts, marginBottom: 6, textTransform: "uppercase", letterSpacing: ".08em" }}>Injuries / Limitations</p>
            <textarea className="inp" rows={2} value={form.injuries || ""}
              onChange={(e) => update("injuries", e.target.value)}
              placeholder="e.g. bad knees, lower back pain, shoulder impingement…"
              style={{
                borderColor: changedFields.injuries !== undefined ? "rgba(255,92,92,.45)" : undefined,
                resize: "none", lineHeight: 1.6,
              }} />
            {changedFields.injuries !== undefined && (
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 6 }}>
                <span style={{ fontSize: 10, color: G.red }}>⚠️</span>
                <span style={{ fontSize: 11, color: G.red }}>Injury changes trigger an immediate workout safety rebuild</span>
              </div>
            )}
          </div>
        </div>

        {/* Changed Fields Indicator */}
        {hasChanges && (
          <div className="fu3" style={{
            marginTop: "1.2rem", padding: "10px 14px", borderRadius: 12,
            background: "rgba(184,255,87,.04)", border: "1px solid rgba(184,255,87,.15)",
            display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap",
          }}>
            <span style={{ fontSize: 11, color: G.ts }}>Changed:</span>
            {Object.keys(changedFields).map((f) => (
              <span key={f} style={{
                padding: "2px 8px", borderRadius: 100, fontSize: 10, fontWeight: 600,
                background: "rgba(184,255,87,.1)", border: "1px solid rgba(184,255,87,.2)", color: G.green,
              }}>{f}</span>
            ))}
          </div>
        )}

        {/* Error */}
        {error && (
          <div style={{ color: G.red, fontSize: 13, marginTop: 12, textAlign: "center", padding: "8px 12px", borderRadius: 10, background: "rgba(255,92,92,.06)", border: "1px solid rgba(255,92,92,.15)" }}>
            {error}
          </div>
        )}

        {/* Save Button */}
        <div style={{ marginTop: "1.4rem", display: "flex", gap: 10 }}>
          <button className="btn-o" onClick={() => router.push("/dashboard")} style={{ padding: "12px 20px" }}>Cancel</button>
          <button className="btn-g" onClick={handleSave} disabled={loading || !hasChanges}
            style={{ flex: 1, fontSize: 14, padding: 13, opacity: loading ? 0.6 : hasChanges ? 1 : 0.4 }}>
            {loading ? (
              <span style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
                <svg width="16" height="16" viewBox="0 0 24 24" style={{ animation: "spin 1s linear infinite" }}><circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="2.5" strokeDasharray="40 20" /></svg>
                AI Recalibrating…
              </span>
            ) : (
              `Save & Recalibrate${hasChanges ? ` (${Object.keys(changedFields).length})` : ""}`
            )}
          </button>
        </div>

        {/* Danger Zone */}
        <div style={{ marginTop: "2.5rem", paddingTop: "1.5rem", borderTop: "1px solid rgba(255,92,92,.1)" }}>
          <p style={{ fontSize: 11, color: G.red, textTransform: "uppercase", letterSpacing: ".08em", marginBottom: 10 }}>Danger Zone</p>
          <button onClick={() => {
            if (confirm("Reset your entire profile? You'll need to re-onboard.")) {
              useUserStore.getState().reset();
              router.push("/onboard");
            }
          }}
            style={{
              background: "rgba(255,92,92,.06)", border: "1px solid rgba(255,92,92,.2)",
              borderRadius: 12, color: G.red, padding: "10px 16px", cursor: "pointer",
              fontSize: 12, fontWeight: 600, transition: "all .2s", width: "100%"
            }}>
            🗑️ Reset Profile & Start Over
          </button>
        </div>
      </div>
    </div>
  );
}
