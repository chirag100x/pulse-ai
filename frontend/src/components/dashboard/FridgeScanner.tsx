"use client"
import { useState, useRef } from "react"
import { scanFridge } from "../../lib/api"

interface FridgeScanResult {
  found_ingredients: string[]
  ingredient_count: number
  macro_gaps: Record<string, number>
  recipe: {
    recipe_name: string
    description: string
    estimated_macros: { calories: number; protein_g: number; carbs_g: number; fat_g: number }
    ingredients_used: Array<{ item: string; amount: string }>
    steps: string[]
    why_this_works: string
  }
}

export default function FridgeScanner() {
  const [phase, setPhase] = useState<"idle" | "scanning" | "done" | "error">("idle")
  const [result, setResult] = useState<FridgeScanResult | null>(null)
  const [errorMsg, setErrorMsg] = useState("")
  const inputRef = useRef<HTMLInputElement>(null)

  const handleFile = async (file: File) => {
    setPhase("scanning")
    setErrorMsg("")
    try {
      const data = await scanFridge(file)
      setResult(data)
      setPhase("done")
    } catch (e: unknown) {
      setErrorMsg(e instanceof Error ? e.message : "Scan failed")
      setPhase("error")
    }
  }

  const G = {
    green: "#B8FF57", amber: "#FF9B3D", blue: "#60C4FF",
    pink: "#FF6B9D", tp: "#F0F2FF", ts: "#7B7F94", tm: "#3A3D50"
  }

  if (phase === "idle" || phase === "error") return (
    <div style={{ textAlign: "center", padding: "1.5rem 1rem" }}>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        style={{ display: "none" }}
        onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f) }}
      />
      <div style={{
        position: "relative", width: 88, height: 88,
        margin: "0 auto 1.2rem", display: "flex",
        alignItems: "center", justifyContent: "center"
      }}>
        <div style={{
          position: "absolute", inset: 0, borderRadius: "50%",
          border: "1.5px dashed rgba(96,196,255,.35)",
          animation: "spin 8s linear infinite"
        }} />
        <div style={{
          width: 88, height: 88, borderRadius: "50%",
          background: "rgba(96,196,255,.07)",
          border: "1px solid rgba(96,196,255,.15)",
          display: "flex", alignItems: "center",
          justifyContent: "center", fontSize: 38
        }}>🧊</div>
      </div>
      <h3 style={{
        fontFamily: "Syne, sans-serif", fontSize: 18,
        fontWeight: 800, marginBottom: 8, color: G.tp
      }}>What's in your fridge?</h3>
      <p style={{
        fontSize: 13, color: G.ts, lineHeight: 1.6, marginBottom: "1rem"
      }}>
        Upload a fridge photo. PulseAI will identify your ingredients
        and suggest the perfect recipe to fill your remaining targets.
      </p>
      {phase === "error" && (
        <p style={{
          fontSize: 13, color: "#FF5C5C",
          marginBottom: "1rem", padding: "8px 12px",
          borderRadius: 10, background: "rgba(255,92,92,.08)",
          border: "1px solid rgba(255,92,92,.2)"
        }}>{errorMsg}</p>
      )}
      <button
        onClick={() => inputRef.current?.click()}
        style={{
          padding: "12px 30px", borderRadius: 100,
          background: G.green, color: "#08090C",
          border: "none", fontSize: 14, fontWeight: 600,
          cursor: "pointer", fontFamily: "DM Sans, sans-serif"
        }}
      >
        📷 Upload Fridge Photo
      </button>
    </div>
  )

  if (phase === "scanning") return (
    <div style={{ textAlign: "center", padding: "2rem 1rem" }}>
      <div style={{
        width: 80, height: 80, borderRadius: "50%",
        border: "2px solid rgba(96,196,255,.25)",
        margin: "0 auto 1.2rem",
        animation: "spin 1.8s linear infinite",
        position: "relative", display: "flex",
        alignItems: "center", justifyContent: "center"
      }}>
        <div style={{
          width: 9, height: 9, borderRadius: "50%",
          background: G.blue, position: "absolute",
          top: -4, left: "50%", transform: "translateX(-50%)"
        }} />
        <span style={{ fontSize: 28 }}>🧊</span>
      </div>
      <p style={{
        fontFamily: "Syne, sans-serif", fontSize: 17,
        fontWeight: 800, marginBottom: 7, color: G.tp
      }}>Scanning your fridge…</p>
      <p style={{ fontSize: 13, color: G.ts, lineHeight: 1.6 }}>
        Gemini Vision is identifying ingredients<br />
        GPT-4o is building your personalised recipe
      </p>
    </div>
  )

  if (phase === "done" && result) {
    const { recipe } = result
    const macros = recipe.estimated_macros || ({} as Partial<FridgeScanResult["recipe"]["estimated_macros"]>)
    return (
      <div>
        <div style={{ marginBottom: "1rem" }}>
          <p style={{
            fontSize: 11, color: G.ts,
            textTransform: "uppercase", letterSpacing: ".08em",
            marginBottom: 8
          }}>
            {result.ingredient_count} Ingredients Found
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {result.found_ingredients.map((item) => (
              <div key={item} style={{
                padding: "5px 12px", borderRadius: 100,
                border: "1px solid rgba(96,196,255,.25)",
                background: "rgba(96,196,255,.07)",
                fontSize: 12, color: G.blue
              }}>✓ {item}</div>
            ))}
          </div>
        </div>
        <div style={{
          borderRadius: 16,
          border: "1px solid rgba(184,255,87,.22)",
          background: "rgba(184,255,87,.04)",
          padding: "1.2rem", marginBottom: "1rem"
        }}>
          <div style={{
            display: "flex", alignItems: "flex-start",
            gap: 10, marginBottom: 10
          }}>
            <div style={{
              width: 36, height: 36, borderRadius: 10,
              background: "rgba(184,255,87,.15)",
              border: "1px solid rgba(184,255,87,.25)",
              display: "flex", alignItems: "center",
              justifyContent: "center", fontSize: 18, flexShrink: 0
            }}>✨</div>
            <div>
              <div style={{ fontSize: 14, fontWeight: 700, color: G.tp }}>
                {recipe.recipe_name}
              </div>
              <div style={{ fontSize: 11, color: G.ts, marginTop: 2 }}>
                {recipe.description}
              </div>
            </div>
          </div>
          <div style={{
            display: "flex", gap: 7,
            marginBottom: 10, flexWrap: "wrap" as const
          }}>
            {[
              [`🔥 ${macros.calories ?? "—"} kcal`, G.amber],
              [`💪 ${macros.protein_g ?? "—"}g protein`, G.green],
              [`⚡ ${macros.carbs_g ?? "—"}g carbs`, G.blue],
            ].map(([v, c]) => (
              <div key={String(v)} style={{
                padding: "5px 10px", borderRadius: 8,
                background: "rgba(255,255,255,.04)",
                border: "1px solid rgba(255,255,255,.07)",
                fontSize: 11, color: String(c)
              }}>{v}</div>
            ))}
          </div>
          {recipe.why_this_works && (
            <p style={{
              fontSize: 12, color: G.green,
              marginBottom: 10, fontWeight: 500
            }}>→ {recipe.why_this_works}</p>
          )}
          <div style={{
            borderTop: "1px solid rgba(255,255,255,.06)",
            paddingTop: 10
          }}>
            {(recipe.steps || []).map((step, i) => (
              <div key={i} style={{
                display: "flex", gap: 9,
                marginBottom: 7, alignItems: "flex-start"
              }}>
                <div style={{
                  width: 20, height: 20, borderRadius: "50%",
                  background: "rgba(184,255,87,.12)",
                  border: "1px solid rgba(184,255,87,.2)",
                  display: "flex", alignItems: "center",
                  justifyContent: "center", fontSize: 9,
                  fontWeight: 800, color: G.green,
                  flexShrink: 0, marginTop: 1
                }}>{i + 1}</div>
                <span style={{
                  fontSize: 12.5, color: G.ts, lineHeight: 1.55
                }}>{step}</span>
              </div>
            ))}
          </div>
        </div>
        <button
          onClick={() => { setPhase("idle"); setResult(null) }}
          style={{
            width: "100%", padding: "11px 22px",
            borderRadius: 100,
            border: "1px solid rgba(255,255,255,.07)",
            background: "none", color: G.ts,
            fontSize: 13, cursor: "pointer",
            fontFamily: "DM Sans, sans-serif"
          }}
        >← Scan again</button>
      </div>
    )
  }

  return null
}
