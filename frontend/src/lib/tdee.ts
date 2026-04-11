/**
 * Client-side TDEE & macro calculator — mirrors backend logic in tdee_calculator.py.
 * Used for live preview in the Profile Settings page.
 */

export interface MacroTargets {
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fiber_g: number;
  water_l: number;
  bmr: number;
  tdee: number;
  goal: string;
  diet: string;
}

function calculateAge(dob: string): number {
  const birth = new Date(dob);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age;
}

export function calculateTargets(profile: Record<string, any>): MacroTargets | null {
  const { dob, gender, weight_kg, height_cm, days_per_week, goal, diet } = profile;

  // Guard: need all required fields
  if (!dob || !gender || !weight_kg || !height_cm || !days_per_week || !goal || !diet) {
    return null;
  }

  const w = Number(weight_kg);
  const h = Number(height_cm);
  const age = calculateAge(dob);

  // Mifflin-St Jeor BMR
  let bmr: number;
  if (gender === "male") {
    bmr = 10 * w + 6.25 * h - 5 * age + 5;
  } else if (gender === "female") {
    bmr = 10 * w + 6.25 * h - 5 * age - 161;
  } else {
    bmr = 10 * w + 6.25 * h - 5 * age - 78;
  }

  // Activity multiplier based on training days
  const activityMap: Record<number, number> = { 3: 1.375, 4: 1.375, 5: 1.55, 6: 1.725 };
  const activity = activityMap[days_per_week] ?? 1.55;
  const tdee = bmr * activity;

  // Goal adjustment
  const goalAdj: Record<string, number> = {
    muscle_gain: 1.10,
    weight_loss: 0.80,
    athlete: 1.15,
    maintenance: 1.00,
    fitness: 0.95,
  };
  const calories = Math.round(tdee * (goalAdj[goal] ?? 1.0));

  // Macro split
  const protMult: Record<string, number> = {
    muscle_gain: 2.2,
    weight_loss: 1.8,
    athlete: 2.0,
    maintenance: 1.4,
    fitness: 1.6,
  };

  let protein_g: number;
  let fat_g: number;
  let carbs_g: number;

  if (diet === "keto") {
    protein_g = Math.round((calories * 0.25) / 4);
    fat_g = Math.round((calories * 0.70) / 9);
    carbs_g = Math.round((calories * 0.05) / 4);
  } else {
    protein_g = Math.round(w * (protMult[goal] ?? 1.6));
    fat_g = Math.round((calories * 0.25) / 9);
    carbs_g = Math.round((calories - protein_g * 4 - fat_g * 9) / 4);
  }

  carbs_g = Math.max(carbs_g, 0);

  return {
    calories,
    protein_g,
    carbs_g,
    fat_g,
    fiber_g: Math.round((calories / 1000) * 14),
    water_l: Math.round(w * 0.033 * 10) / 10,
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
    goal,
    diet,
  };
}
