const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"

async function handleResponse(res: Response) {
  if (!res.ok) {
    let detail = "Request failed"
    try {
      const err = await res.json()
      detail = typeof err.detail === "string" 
        ? err.detail 
        : err.detail?.message ?? JSON.stringify(err.detail) ?? "Error"
    } catch {}
    throw new Error(detail)
  }
  return res.json()
}

export async function ping() {
  const res = await fetch(`${API}/ping`)
  return handleResponse(res)
}

export async function onboardUser(profile: Record<string, unknown>) {
  const res = await fetch(`${API}/api/v1/onboard`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(profile)
  })
  return handleResponse(res)
}

export async function getProfile() {
  const res = await fetch(`${API}/api/v1/profile`)
  return handleResponse(res)
}

export async function getDailyProgress() {
  const res = await fetch(`${API}/api/v1/daily-progress`)
  return handleResponse(res)
}

export async function logFoodText(text: string, meal_type: string) {
  const res = await fetch(`${API}/api/v1/log-food/text`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, meal_type })
  })
  return handleResponse(res)
}

export async function logFoodPhoto(file: File, meal_type: string) {
  const form = new FormData()
  form.append("file", file)
  // Do NOT set Content-Type header — browser sets it with boundary
  const res = await fetch(
    `${API}/api/v1/log-food/photo?meal_type=${meal_type}`,
    { method: "POST", body: form }
  )
  return handleResponse(res)
}

export async function scanFridge(file: File) {
  const form = new FormData()
  form.append("file", file)
  // Do NOT set Content-Type header manually
  const res = await fetch(`${API}/api/v1/scan-fridge`, {
    method: "POST",
    body: form
  })
  return handleResponse(res)
}

export async function analyzeFood(file: File, goal: string) {
  const form = new FormData()
  form.append("file", file)
  const res = await fetch(
    `${API}/api/v1/analyze-food?goal=${goal}`,
    { method: "POST", body: form }
  )
  return handleResponse(res)
}

export async function resetDailyLog() {
  const res = await fetch(`${API}/api/v1/daily-log/reset`, {
    method: "DELETE"
  })
  return handleResponse(res)
}

export async function generateWorkout(params: {
  days_per_week: number;
  location: string;
  fitness_level: string;
  injuries?: string;
}) {
  const res = await fetch(`${API}/api/v1/workout/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params)
  })
  return handleResponse(res)
}

export async function getWorkoutPlan() {
  const res = await fetch(`${API}/api/v1/workout/plan`)
  return handleResponse(res)
}

export async function updateProfile(updates: Record<string, unknown>) {
  const res = await fetch(`${API}/api/v1/profile/update`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(updates)
  })
  return handleResponse(res)
}

export async function getGamificationState() {
  const res = await fetch(`${API}/api/v1/gamification/state`)
  return handleResponse(res)
}

export async function dailyCheckin() {
  const res = await fetch(`${API}/api/v1/gamification/checkin`, {
    method: "POST"
  })
  return handleResponse(res)
}

