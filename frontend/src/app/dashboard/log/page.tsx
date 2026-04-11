"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { logFoodText, logFoodPhoto, getDailyProgress } from "../../../lib/api";
import { useUserStore } from "../../../store/userStore";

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

export default function Log() {
  const router = useRouter();
  const [text, setText] = useState("");
  const [mealType, setMealType] = useState("🌅 Breakfast");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const handleSubmit = async () => {
    if (!text.trim()) {
      setErr("Please describe what you ate.");
      return;
    }
    setLoading(true);
    setErr("");
    try {
      await logFoodText(text, mealType.split(" ")[1] || "snack");
      router.push("/dashboard");
    } catch (e: any) {
      setErr(e.message || "Failed to log food");
      setLoading(false);
    }
  };

  const handlePhotoUpload = async (e: any) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoading(true);
    setErr("");
    try {
      await logFoodPhoto(file, mealType.split(" ")[1] || "snack");
      router.push("/dashboard");
    } catch (err: any) {
      setErr(err.message || "Failed to log photo");
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 480, margin: "0 auto", padding: "1.5rem 1.2rem", background: "#08090C", minHeight: "100vh", color: G.tp, fontFamily: "'DM Sans', sans-serif" }}>
      <div className="fu" style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: "1.5rem" }}>
        <button className="btn-o" onClick={() => router.push("/dashboard")} style={{ padding: "8px 14px", fontSize: 12 }}>← Back</button>
        <h2 style={{ fontFamily: "'Syne', sans-serif", fontSize: 18, fontWeight: 800 }}>Log What You Ate</h2>
      </div>
      <div className="fu1" style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: "1.3rem" }}>
        <div>
          <p style={{ fontSize: 11, color: G.ts, marginBottom: 7, textTransform: "uppercase", letterSpacing: ".08em" }}>Describe your meal</p>
          <textarea className="inp" value={text} onChange={e => setText(e.target.value)} style={{ height: 90 }} placeholder="e.g. 2 boiled eggs, 150g grilled chicken, 200g white rice, mixed salad with 1 tsp olive oil…"></textarea>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ flex: 1, height: 1, background: "rgba(255,255,255,.06)" }}></div>
          <span style={{ fontSize: 11, color: G.tm }}>or</span>
          <div style={{ flex: 1, height: 1, background: "rgba(255,255,255,.06)" }}></div>
        </div>
        <div style={{ position: "relative", border: "1.5px dashed rgba(255,255,255,.1)", borderRadius: 14, padding: "1.5rem", textAlign: "center", cursor: "pointer", transition: "border-color .2s" }} onMouseOver={e => e.currentTarget.style.borderColor = "rgba(184,255,87,.4)"} onMouseOut={e => e.currentTarget.style.borderColor = "rgba(255,255,255,.1)"}>
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhotoUpload} style={{ position: "absolute", inset: 0, opacity: 0, cursor: "pointer", zIndex: 10 }} />
          <span style={{ fontSize: 32 }}>📸</span>
          <p style={{ fontSize: 13, fontWeight: 600, marginTop: 9 }}>Take photo of your plate</p>
          <p style={{ fontSize: 12, color: G.ts, marginTop: 4 }}>AI analyzes ingredients + calculates macros</p>
        </div>
        <div>
          <p style={{ fontSize: 11, color: G.ts, marginBottom: 7, textTransform: "uppercase", letterSpacing: ".08em" }}>Meal Type</p>
          <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
            {["🌅 Breakfast", "☀️ Lunch", "🌙 Dinner", "🍎 Snack"].map((m) => (
              <button key={m} onClick={() => setMealType(m)} className={`pill ${mealType === m ? "sel" : ""}`}>{m}</button>
            ))}
          </div>
        </div>
        {err && <div style={{ color: G.red, fontSize: 13, textAlign: "center", padding: "8px", background: "rgba(255,92,92,0.1)", borderRadius: 8 }}>{err}</div>}
      </div>
      <button className="btn-g fu2" onClick={handleSubmit} style={{ width: "100%", opacity: loading ? 0.7 : 1 }}>
        {loading ? "Analyzing..." : "Calculate Macros & Log →"}
      </button>
    </div>
  );
}
