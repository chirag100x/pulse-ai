"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useUserStore } from "../../store/userStore";
import { onboardUser } from "../../lib/api";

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

const Dots = ({ active }: { active: number }) => (
  <div style={{ display: "flex", justifyContent: "center", gap: 5, marginBottom: "1.3rem" }}>
    {[0, 1, 2, 3].map(i => (
      <div key={i} style={{ width: i === active ? 24 : 8, height: 4, borderRadius: 100, background: i === active ? G.green : "rgba(255,255,255,.1)", transition: "width .3s" }}></div>
    ))}
  </div>
);

export default function Onboard() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const { setOnboardResult, formData, setFormData } = useUserStore();

  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const update = (key: string, val: any) => {
    setFormData({ ...formData, [key]: val });
  };

  const handleCalculate = async () => {
    setLoading(true);
    setErr("");
    try {
      const fd = useUserStore.getState().formData;
      const payload = {
        name: fd.name || "Alex",
        dob: fd.dob || "1998-05-14",
        gender: fd.gender || "male",
        height_cm: Number(fd.height_cm || 178),
        weight_kg: Number(fd.weight_kg || 75),
        body_type: fd.body_type || "mesomorph",
        goal: fd.goal || "maintenance",
        diet: fd.diet || "non_veg",
        allergies: fd.allergies || "",
        workout_loc: fd.workout_loc || "gym",
        level: fd.level || "intermediate",
        days_per_week: Number(fd.days_per_week || 5),
        session_min: Number(fd.session_min || 60),
        injuries: fd.injuries || ""
      };
      const res = await onboardUser(payload);
      if (res.success) {
        setOnboardResult(res);
        setStep(4);
      } else {
        setErr("Failed to save profile");
      }
    } catch (e: any) {
      setErr(e.message || "Something went wrong.");
    }
    setLoading(false);
  };

  if (step === 1) {
    const bTypes = [
      ["🦴", "ectomorph", "Lean, fast metabolism"],
      ["💪", "mesomorph", "Athletic build"],
      ["🔥", "endomorph", "Stocky, gains fat"]
    ];
    return (
      <div className="grid-bg" style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "2rem 1.5rem" }}>
        <div style={{ width: "100%", maxWidth: 420 }}>
          <div className="fu" style={{ textAlign: "center", marginBottom: "2rem" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 9, marginBottom: 12 }}>
              {LOGO}
              <span style={{ fontFamily: "'Syne', sans-serif", fontSize: 24, fontWeight: 800, letterSpacing: "-.5px" }}>PulseAI</span>
            </div>
            <p style={{ fontSize: 12, color: G.ts, letterSpacing: ".12em", textTransform: "uppercase", marginBottom: 14 }}>AI Fitness & Nutrition Agent</p>
            <Dots active={0} />
            <h2 style={{ fontFamily: "'Syne', sans-serif", fontSize: 22, fontWeight: 800, marginBottom: 5 }}>Tell us about yourself</h2>
            <p style={{ fontSize: 13, color: G.ts }}>Your plan is built around your unique body</p>
          </div>
          <div className="fu1" style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: "1.5rem" }}>
            <div>
              <p style={{ fontSize: 11, color: G.ts, marginBottom: 6, textTransform: "uppercase", letterSpacing: ".08em" }}>Full Name</p>
              <input className="inp" value={formData.name as string || ""} onChange={e => update("name", e.target.value)} placeholder="Alex Johnson" />
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <div>
                <p style={{ fontSize: 11, color: G.ts, marginBottom: 6, textTransform: "uppercase", letterSpacing: ".08em" }}>Date of Birth</p>
                <div style={{ display: "flex", gap: "6px" }}>
                  <select className="inp" style={{ padding: "11px 8px", cursor: "pointer", background: "rgba(255,255,255,.04)", color: "white" }} value={(formData.dob as string || "1998-05-14").split("-")[1]} onChange={e => { const parts = (formData.dob as string || "1998-05-14").split("-"); update("dob", `${parts[0]}-${e.target.value}-${parts[2]}`); }}>
                    {Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, "0")).map(m => <option key={m} value={m} className="bg-[#111318]">{new Date(2000, Number(m)-1, 1).toLocaleString('default', { month: 'short' })}</option>)}
                  </select>
                  <select className="inp" style={{ padding: "11px 8px", cursor: "pointer", background: "rgba(255,255,255,.04)", color: "white" }} value={(formData.dob as string || "1998-05-14").split("-")[2]} onChange={e => { const parts = (formData.dob as string || "1998-05-14").split("-"); update("dob", `${parts[0]}-${parts[1]}-${e.target.value}`); }}>
                    {Array.from({ length: 31 }, (_, i) => String(i + 1).padStart(2, "0")).map(d => <option key={d} value={d} className="bg-[#111318]">{d}</option>)}
                  </select>
                  <select className="inp" style={{ padding: "11px 8px", cursor: "pointer", background: "rgba(255,255,255,.04)", color: "white" }} value={(formData.dob as string || "1998-05-14").split("-")[0]} onChange={e => { const parts = (formData.dob as string || "1998-05-14").split("-"); update("dob", `${e.target.value}-${parts[1]}-${parts[2]}`); }}>
                    {Array.from({ length: 80 }, (_, i) => String(new Date().getFullYear() - 14 - i)).map(y => <option key={y} value={y} className="bg-[#111318]">{y}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <p style={{ fontSize: 11, color: G.ts, marginBottom: 6, textTransform: "uppercase", letterSpacing: ".08em" }}>Gender</p>
                <select className="inp" style={{cursor: "pointer", background: "rgba(255,255,255,.04)", color: "white"}} value={formData.gender as string || "male"} onChange={e => update("gender", e.target.value)}>
                  <option className="bg-[#111318]" value="male">Male</option>
                  <option className="bg-[#111318]" value="female">Female</option>
                  <option className="bg-[#111318]" value="other">Other</option>
                </select>
              </div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <div>
                <p style={{ fontSize: 11, color: G.ts, marginBottom: 6, textTransform: "uppercase", letterSpacing: ".08em" }}>Height (cm)</p>
                <input className="inp" type="number" value={formData.height_cm as string || "178"} onChange={e => update("height_cm", e.target.value)} />
              </div>
              <div>
                <p style={{ fontSize: 11, color: G.ts, marginBottom: 6, textTransform: "uppercase", letterSpacing: ".08em" }}>Weight (kg)</p>
                <input className="inp" type="number" value={formData.weight_kg as string || "75"} onChange={e => update("weight_kg", e.target.value)} />
              </div>
            </div>
            <div>
              <p style={{ fontSize: 11, color: G.ts, marginBottom: 8, textTransform: "uppercase", letterSpacing: ".08em" }}>Body Type</p>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
                {bTypes.map(([e, id, d]) => (
                  <div key={id} onClick={() => update("body_type", id)} className={`opt ${(formData.body_type || "mesomorph") === id ? "sel" : ""}`}>
                    <div style={{ fontSize: 20, marginBottom: 5 }}>{e}</div>
                    <div style={{ fontSize: 12, fontWeight: 600, color: G.tp, textTransform: "capitalize" }}>{id}</div>
                    <div style={{ fontSize: 10, color: G.ts, marginTop: 2, lineHeight: 1.3 }}>{d}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <button className="btn-g fu2" onClick={() => setStep(2)} style={{ width: "100%" }}>Continue → Step 2 of 4</button>
        </div>
      </div>
    );
  }

  if (step === 2) {
    const goals = [
      ["💪", "muscle_gain", "Muscle Gain", "Build strength & size"],
      ["🔥", "weight_loss", "Weight Loss", "Burn fat, lean out"],
      ["⚡", "athlete", "Athletic", "Performance & power"],
      ["⚖️", "maintenance", "Maintenance", "Stay where you are"],
      ["🌿", "fitness", "General Fitness", "Health & longevity"]
    ];
    const diets = [
      ["🍗", "non_veg", "Non-Veg"],
      ["🥗", "veg", "Vegetarian"],
      ["🌱", "vegan", "Vegan"],
      ["🥑", "keto", "Keto"],
      ["🐟", "pescatarian", "Pescatarian"],
      ["🥛", "lactose_free", "Lactose-free"]
    ];
    return (
      <div className="grid-bg" style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "2rem 1.5rem" }}>
        <div style={{ width: "100%", maxWidth: 460 }}>
          <div className="fu" style={{ marginBottom: "1.6rem" }}>
            <Dots active={1} />
            <h2 style={{ fontFamily: "'Syne', sans-serif", fontSize: 22, fontWeight: 800, marginBottom: 5 }}>Your Goal & Diet</h2>
            <p style={{ fontSize: 13, color: G.ts }}>This shapes your entire nutrition plan</p>
          </div>
          <div className="fu1" style={{ marginBottom: "1.3rem" }}>
            <p style={{ fontSize: 11, color: G.ts, marginBottom: 9, textTransform: "uppercase", letterSpacing: ".08em" }}>Primary Fitness Goal</p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              {goals.map(([e, id, l, d]) => (
                <div key={id} onClick={() => update("goal", id)} className={`opt ${id === "fitness" ? "col-span-2" : ""} ${(formData.goal || "muscle_gain") === id ? "sel" : ""}`} style={{ textAlign: "left", display: "flex", alignItems: "center", gap: 10, padding: ".9rem" }}>
                  <span style={{ fontSize: 22, flexShrink: 0 }}>{e}</span>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: G.tp }}>{l}</div>
                    <div style={{ fontSize: 11, color: G.ts }}>{d}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="fu2" style={{ marginBottom: "1.3rem" }}>
            <p style={{ fontSize: 11, color: G.ts, marginBottom: 9, textTransform: "uppercase", letterSpacing: ".08em" }}>Diet Preference</p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>
              {diets.map(([e, id, l]) => (
                <button key={id} onClick={() => update("diet", id)} className={`pill ${(formData.diet || "non_veg") === id ? "sel" : ""}`}>{e} {l}</button>
              ))}
            </div>
          </div>
          <div className="fu3" style={{ marginBottom: "1.2rem" }}>
            <p style={{ fontSize: 11, color: G.ts, marginBottom: 7, textTransform: "uppercase", letterSpacing: ".08em" }}>Allergies / Restrictions</p>
            <input className="inp" value={formData.allergies as string || ""} onChange={e => update("allergies", e.target.value)} placeholder="e.g. lactose intolerant, nut allergy…" />
          </div>
          <div className="fu4" style={{ display: "flex", gap: 10 }}>
            <button className="btn-o" onClick={() => setStep(1)}>← Back</button>
            <button className="btn-g" onClick={() => setStep(3)} style={{ flex: 1 }}>Continue → Step 3 of 4</button>
          </div>
        </div>
      </div>
    );
  }

  if (step === 3) {
    const locs = [
      ["🏋️", "gym", "Gym", "Full equipment"],
      ["🏠", "home", "Home", "Minimal gear"]
    ];
    const levels = [
      ["🌱", "novice", "Novice", "< 1 year", "Simple movements"],
      ["⚡", "intermediate", "Intermediate", "1–3 years", "Progressive overload"],
      ["🔥", "advanced", "Advanced", "3+ years", "Complex splits"]
    ];
    return (
      <div className="grid-bg" style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "2rem 1.5rem" }}>
        <div style={{ width: "100%", maxWidth: 460 }}>
          <div className="fu" style={{ marginBottom: "1.6rem" }}>
            <Dots active={2} />
            <h2 style={{ fontFamily: "'Syne', sans-serif", fontSize: 22, fontWeight: 800, marginBottom: 5 }}>Workout Setup</h2>
            <p style={{ fontSize: 13, color: G.ts }}>We'll build a realistic plan for your life</p>
          </div>
          <div className="fu1" style={{ marginBottom: "1.2rem" }}>
            <p style={{ fontSize: 11, color: G.ts, marginBottom: 8, textTransform: "uppercase", letterSpacing: ".08em" }}>Workout Location</p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              {locs.map(([e, id, l, d]) => (
                <div key={id} onClick={() => update("workout_loc", id)} className={`opt ${(formData.workout_loc || "gym") === id ? "sel" : ""}`} style={{ display: "flex", alignItems: "center", gap: 10, textAlign: "left" }}>
                  <span style={{ fontSize: 26 }}>{e}</span>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 600 }}>{l}</div>
                    <div style={{ fontSize: 11, color: G.ts }}>{d}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="fu2" style={{ marginBottom: "1.2rem" }}>
            <p style={{ fontSize: 11, color: G.ts, marginBottom: 8, textTransform: "uppercase", letterSpacing: ".08em" }}>Experience Level</p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
              {levels.map(([e, id, l, y, d]) => (
                <div key={id} onClick={() => update("level", id)} className={`opt ${(formData.level || "intermediate") === id ? "sel" : ""}`}>
                  <div style={{ fontSize: 22, marginBottom: 5 }}>{e}</div>
                  <div style={{ fontSize: 12, fontWeight: 700 }}>{l}</div>
                  <div style={{ fontSize: 10, color: G.ts, margin: "3px 0" }}>{y}</div>
                  <div style={{ fontSize: 10, color: G.tm, lineHeight: 1.3 }}>{d}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="fu3" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: "1.2rem" }}>
            <div>
              <p style={{ fontSize: 11, color: G.ts, marginBottom: 8, textTransform: "uppercase", letterSpacing: ".08em" }}>Days / Week</p>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {[3, 4, 5, 6].map(n => (
                  <button key={n} onClick={() => update("days_per_week", n)} className={`pill ${(formData.days_per_week || 5) === n ? "sel" : ""}`} style={{ minWidth: 38, textAlign: "center", padding: 7 }}>{n}</button>
                ))}
              </div>
            </div>
            <div>
              <p style={{ fontSize: 11, color: G.ts, marginBottom: 8, textTransform: "uppercase", letterSpacing: ".08em" }}>Session Length</p>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {[30, 45, 60, 90].map(t => (
                  <button key={t} onClick={() => update("session_min", t)} className={`pill ${(formData.session_min || 60) === t ? "sel" : ""}`}>{t}m</button>
                ))}
              </div>
            </div>
          </div>
          <div className="fu4" style={{ marginBottom: "1.2rem" }}>
            <p style={{ fontSize: 11, color: G.ts, marginBottom: 7, textTransform: "uppercase", letterSpacing: ".08em" }}>Injuries / Limitations</p>
            <input className="inp" value={formData.injuries as string || ""} onChange={e => update("injuries", e.target.value)} placeholder="e.g. bad knees, shoulder injury…" />
          </div>
          {err && <div style={{ color: G.red, fontSize: 13, marginBottom: 12, textAlign: "center" }}>{err}</div>}
          <div className="fu5" style={{ display: "flex", gap: 10 }}>
            <button className="btn-o" onClick={() => setStep(2)}>← Back</button>
            <button className="btn-g" onClick={handleCalculate} style={{ flex: 1, opacity: loading ? 0.7 : 1 }}>
              {loading ? "Calculating..." : "Calculate My Plan →"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // SCREEN 4 - Results
  if (step === 4) {
    const { profile: p, targets: t, workout: w } = useUserStore.getState();
    const ts = t as any;
    const ws = w as any;
    const nameStr = ((formData.name as string) || "User").split(" ")[0];
    const circ = 2 * Math.PI * 52;
    
    return (
      <div className="grid-bg" style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "2rem 1.5rem" }}>
        <div style={{ width: "100%", maxWidth: 500 }}>
          <div className="fu" style={{ marginBottom: "1.4rem" }}>
            <Dots active={3} />
            <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 8 }}>
              <div style={{ width: 26, height: 26, borderRadius: "50%", background: "rgba(184,255,87,.15)", border: "1px solid rgba(184,255,87,.3)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={G.green} strokeWidth="2.5"><polyline points="20 6 9 17 4 12" /></svg>
              </div>
              <span style={{ fontSize: 12, color: G.green, fontWeight: 600 }}>Profile complete — {nameStr}</span>
            </div>
            <h2 style={{ fontFamily: "'Syne', sans-serif", fontSize: 24, fontWeight: 800, marginBottom: 5 }}>Your Daily Targets</h2>
            <p style={{ fontSize: 13, color: G.ts }}>Mifflin-St Jeor · BMR {ts?.bmr} kcal · TDEE {ts?.tdee} kcal</p>
          </div>
          <div className="fu1" style={{ textAlign: "center", marginBottom: "1.4rem" }}>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 20, padding: "1.5rem 2rem", borderRadius: 20, border: "1px solid rgba(184,255,87,.2)", background: "rgba(184,255,87,.04)" }}>
              <div style={{ position: "relative", width: 110, height: 110 }}>
                <svg width="110" height="110" viewBox="0 0 110 110">
                  <circle cx="55" cy="55" r="52" fill="none" stroke="rgba(255,255,255,.06)" strokeWidth="6" />
                  <circle cx="55" cy="55" r="52" fill="none" stroke={G.green} strokeWidth="6" strokeDasharray={`${circ * .82} ${circ * .18}`} strokeDashoffset={circ * .25} strokeLinecap="round" transform="rotate(-90 55 55)" />
                </svg>
                <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
                  <div style={{ fontFamily: "'Syne', sans-serif", fontSize: 28, fontWeight: 800, color: G.green, lineHeight: 1 }}>{ts?.calories}</div>
                  <div style={{ fontSize: 11, color: G.ts }}>kcal / day</div>
                </div>
              </div>
              <div style={{ textAlign: "left" }}>
                <div style={{ fontSize: 13, color: G.ts, marginBottom: 4 }}>Daily Calories</div>
                <div style={{ fontSize: 12, color: G.ts, marginBottom: 8 }}>Target aligned to your goal</div>
                <div style={{ fontSize: 11, color: G.tp, marginBottom: 2 }}>BMR: <span style={{ color: G.ts }}>{ts?.bmr} kcal</span></div>
                <div style={{ fontSize: 11, color: G.tp, marginBottom: 2 }}>TDEE: <span style={{ color: G.ts }}>{ts?.tdee} kcal</span></div>
              </div>
            </div>
          </div>
          <div className="fu2" style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: "1.2rem" }}>
            {[
              [ts?.protein_g + "g", "Protein", "Muscle building", G.green, "💪"],
              [ts?.carbs_g + "g", "Carbs", "Energy & power", G.blue, "⚡"],
              [ts?.fat_g + "g", "Fat", "Hormone health", G.pink, "🛢️"]
            ].map(([v, l, s, c, e], i) => (
              <div key={i} className="card" style={{ textAlign: "center", borderColor: `${c}22` }}>
                <div style={{ fontSize: 16, marginBottom: 6 }}>{e}</div>
                <div style={{ fontFamily: "'Syne', sans-serif", fontSize: 22, fontWeight: 800, color: c as string, lineHeight: 1 }}>{v}</div>
                <div style={{ fontSize: 12, fontWeight: 600, marginTop: 4 }}>{l}</div>
                <div style={{ fontSize: 10, color: G.ts, marginTop: 2 }}>{s}</div>
              </div>
            ))}
          </div>
          <div className="fu3" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: "1.2rem" }}>
            {[
              [ts?.fiber_g + "g", "Fiber", "Gut & digestion", G.amber, "🌿"],
              [ts?.water_l + "L", "Water", "Stay hydrated", G.blue, "💧"]
            ].map(([v, l, s, c, e], i) => (
              <div key={i} className="card" style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div style={{ width: 40, height: 40, borderRadius: 10, background: `${c}18`, border: `1px solid ${c}30`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, flexShrink: 0 }}>{e}</div>
                <div>
                  <div style={{ fontFamily: "'Syne', sans-serif", fontSize: 20, fontWeight: 800, color: c as string }}>{v}</div>
                  <div style={{ fontSize: 11, color: G.ts }}>{l} · {s}</div>
                </div>
              </div>
            ))}
          </div>
          <div className="fu4" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: "1.2rem" }}>
            <div className="card" style={{ borderColor: "rgba(96,196,255,.18)", background: "rgba(96,196,255,.04)" }}>
              <div style={{ fontSize: 10, color: G.ts, textTransform: "uppercase", letterSpacing: ".08em", marginBottom: 8 }}>Today's Workout</div>
              <div style={{ fontSize: 14, fontWeight: 600 }}>{ws?.today?.name}</div>
              <div style={{ fontSize: 11, color: G.blue, marginTop: 6 }}>{ws?.today?.exercises?.length} exercises · {ws?.today?.duration_min} min</div>
            </div>
            <div className="card">
              <div style={{ fontSize: 10, color: G.ts, textTransform: "uppercase", letterSpacing: ".08em", marginBottom: 8 }}>Weekly Split</div>
              <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                {ws?.weekly_split?.map((d: any, i: number) => (
                  <div key={i} style={{ padding: "3px 7px", borderRadius: 6, fontSize: 10, background: d.is_rest ? "rgba(255,255,255,.05)" : "rgba(184,255,87,.1)", color: d.is_rest ? G.ts : G.green, border: `1px solid ${d.is_rest ? "var(--border)" : "rgba(184,255,87,.25)"}` }}>
                    {d.is_rest ? "—" : d.type.slice(0, 2).toUpperCase()}
                  </div>
                ))}
              </div>
            </div>
          </div>
          <button className="btn-g fu5" onClick={() => router.push("/dashboard")} style={{ width: "100%", fontSize: 15, padding: 14 }}>Go to My Dashboard →</button>
        </div>
      </div>
    );
  }

  return null;
}
