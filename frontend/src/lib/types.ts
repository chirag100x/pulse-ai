export interface UserProfile {
    name: string;
    dob: string;
    gender: string;
    height_cm: number;
    weight_kg: number;
    body_type: string;
    goal: "muscle_gain" | "weight_loss" | "athlete" | "maintenance" | "fitness";
    diet: "non_veg" | "veg" | "vegan" | "keto" | "pescatarian" | "lactose_free";
    allergies: string;
    workout_loc: string;
    level: "novice" | "intermediate" | "advanced";
    days_per_week: number;
    session_min: number;
    injuries: string;
}

export interface DailyTargets {
    calories: number;
    protein_g: number;
    carbs_g: number;
    fat_g: number;
    fiber_g: number;
    water_l: number;
    bmr: number;
    tdee: number;
    surplus_deficit: number;
    goal: string;
    diet: string;
}

export interface WorkoutExercise {
    name: string;
    sets: number;
    reps: string;
    rest: string;
    tip: string;
    muscle_group: string;
}

export interface WorkoutDay {
    day_type: string;
    name: string;
    exercises: WorkoutExercise[];
    duration_min: number;
    warmup: string;
    cooldown: string;
}

export interface WeeklySplitDay {
    day: string;
    type: string;
    name: string;
    is_rest: boolean;
}

export interface OnboardResponse {
    targets: DailyTargets;
    workout: WorkoutDay;
    weekly_split: WeeklySplitDay[];
    message: string;
}

export interface MacroStatus {
    macro: string;
    eaten: number;
    target: number;
    remaining: number;
    percent: number;
    status: string;
}

export interface DailyProgress {
    progress: Record<string, MacroStatus>;
    over_macros: string[];
    under_macros: string[];
    needs_fridge_scan: boolean;
    overall_status: string;
    calories_remaining: number;
    protein_remaining: number;
    summary_message: string;
}

export interface FoodLogResponse {
    meal_name: string;
    ingredients: any[];
    macros: any;
    daily_progress: DailyProgress;
    suggestion: string;
}

export interface FridgeScanResponse {
    found_ingredients: string[];
    ingredient_count: number;
    macro_gaps: any;
    recipe: RecipeResponse;
    scan_quality: string;
}

export interface RecipeResponse {
    recipe_name: string;
    description: string;
    macros: any;
    ingredients_used: any[];
    steps: string[];
    why_this_works: string;
}

export interface IngredientItem {
    name: string;
    canonical_name: string;
    weight_g: number;
    calories: number;
    protein_g: number;
    carbs_g: number;
    fat_g: number;
    data_source: string;
}

export interface MealMacros {
    total_calories: number;
    total_protein_g: number;
    total_carbs_g: number;
    total_fat_g: number;
    total_fiber_g: number;
    total_sugar_g: number;
    macro_ratio: any;
    ingredients: IngredientItem[];
}

export interface AnalysisResult {
    meal_name: string;
    ingredients: IngredientItem[];
    macros: MealMacros;
    health_score: number;
    recipe: RecipeResponse;
    suggestions: any[];
    goal_comparison: string;
    processing_time_ms: number;
}


// ── AI Workout Generation Types ──────────────────────────────

export interface GenerateWorkoutRequest {
    days_per_week: number;
    location: "gym" | "home";
    fitness_level: "beginner" | "novice" | "intermediate" | "advanced";
    injuries?: string;
}

export interface AIWorkoutExercise {
    name: string;
    sets: number;
    reps: string;
    rest_time: string;
    injury_sub_notes: string | null;
}

export interface AIWorkoutDay {
    day_name: string;
    focus_area: string;
    exercises: AIWorkoutExercise[];
}

export interface AIWorkoutPlan {
    split_type: string;
    safety_overview: string;
    workouts: AIWorkoutDay[];
}

// ── Re-calibration Engine Types ──────────────────────────────

export interface RecalibrationResponse {
    detected_changes: string[];
    trigger_workout_rebuild: boolean;
    trigger_diet_rebuild: boolean;
    system_recalculation_notes: string;
    user_notification_message: string;
}

