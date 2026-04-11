GYM = {
    "push": [
        {"name":"Barbell Bench Press","sets":4,"reps":"8–10","rest":"90s","tip":"3-sec descent, full control"},
        {"name":"Overhead Press","sets":3,"reps":"8–12","rest":"75s","tip":"Brace core, vertical bar path"},
        {"name":"Incline Dumbbell Press","sets":3,"reps":"10–12","rest":"60s","tip":"Full stretch at bottom"},
        {"name":"Lateral Raises","sets":4,"reps":"12–15","rest":"45s","tip":"Lead with elbows, not wrists"},
        {"name":"Tricep Pushdown","sets":3,"reps":"12–15","rest":"45s","tip":"Lock elbows at sides"},
        {"name":"Cable Fly","sets":3,"reps":"12–15","rest":"45s","tip":"Squeeze chest at peak contraction"},
    ],
    "pull": [
        {"name":"Deadlift","sets":4,"reps":"5–6","rest":"120s","tip":"Neutral spine, drive through floor"},
        {"name":"Barbell Row","sets":4,"reps":"8–10","rest":"75s","tip":"Drive elbows back, not up"},
        {"name":"Pull-ups","sets":3,"reps":"6–10","rest":"90s","tip":"Full hang each rep, chin over bar"},
        {"name":"Face Pulls","sets":3,"reps":"15–20","rest":"45s","tip":"External rotation at end"},
        {"name":"Barbell Curl","sets":3,"reps":"10–12","rest":"60s","tip":"No swinging, strict form"},
        {"name":"Lat Pulldown","sets":3,"reps":"10–12","rest":"60s","tip":"Pull to upper chest"},
    ],
    "legs": [
        {"name":"Barbell Squat","sets":4,"reps":"8–10","rest":"120s","tip":"Knees track toes, depth below parallel"},
        {"name":"Romanian Deadlift","sets":3,"reps":"10–12","rest":"90s","tip":"Hip hinge, not a squat"},
        {"name":"Leg Press","sets":3,"reps":"12–15","rest":"60s","tip":"Don't lock out knees at top"},
        {"name":"Walking Lunges","sets":3,"reps":"12 each leg","rest":"60s","tip":"Keep torso upright"},
        {"name":"Leg Curl","sets":3,"reps":"12–15","rest":"45s","tip":"Squeeze hamstring at top"},
        {"name":"Calf Raises","sets":4,"reps":"15–20","rest":"30s","tip":"Full range of motion"},
    ],
    "full_body": [
        {"name":"Barbell Squat","sets":3,"reps":"8–10","rest":"90s","tip":"Full depth, controlled"},
        {"name":"Bench Press","sets":3,"reps":"8–10","rest":"90s","tip":"Control the descent"},
        {"name":"Barbell Row","sets":3,"reps":"8–10","rest":"75s","tip":"Elbows back"},
        {"name":"Overhead Press","sets":3,"reps":"10–12","rest":"60s","tip":"Core tight"},
        {"name":"Romanian Deadlift","sets":3,"reps":"10–12","rest":"75s","tip":"Hip hinge"},
        {"name":"Plank","sets":3,"reps":"45-60 sec","rest":"45s","tip":"Straight line head to heel"},
    ]
}

HOME = {
    "push": [
        {"name":"Push-ups","sets":4,"reps":"12–15","rest":"60s","tip":"Chest touches floor each rep"},
        {"name":"Pike Push-ups","sets":3,"reps":"10–12","rest":"60s","tip":"Targets shoulders"},
        {"name":"Diamond Push-ups","sets":3,"reps":"10–12","rest":"60s","tip":"Close grip, tricep focus"},
        {"name":"Tricep Dips (chair)","sets":3,"reps":"12–15","rest":"45s","tip":"Elbows close to body"},
    ],
    "pull": [
        {"name":"Door Row","sets":4,"reps":"12–15","rest":"60s","tip":"Pull chest to door handle"},
        {"name":"Superman Hold","sets":3,"reps":"10 × 3s hold","rest":"45s","tip":"Squeeze glutes and back"},
        {"name":"Towel Row","sets":3,"reps":"12–15","rest":"45s","tip":"Use a sturdy door"},
        {"name":"Reverse Snow Angels","sets":3,"reps":"15","rest":"30s","tip":"Keep arms straight"},
    ],
    "legs": [
        {"name":"Bodyweight Squat","sets":4,"reps":"15–20","rest":"45s","tip":"Drive through heels"},
        {"name":"Bulgarian Split Squat","sets":3,"reps":"12 each","rest":"60s","tip":"Front foot far forward"},
        {"name":"Glute Bridge","sets":4,"reps":"15–20","rest":"45s","tip":"Squeeze glutes at top"},
        {"name":"Jump Squats","sets":3,"reps":"10–12","rest":"60s","tip":"Soft landing, absorb impact"},
        {"name":"Step-ups","sets":3,"reps":"12 each","rest":"45s","tip":"Push through heel on step"},
    ],
    "full_body": [
        {"name":"Push-ups","sets":3,"reps":"12–15","rest":"60s","tip":"Full range of motion"},
        {"name":"Bodyweight Squat","sets":3,"reps":"15–20","rest":"45s","tip":"Controlled descent"},
        {"name":"Door Row","sets":3,"reps":"12","rest":"60s","tip":"Pull through elbows"},
        {"name":"Glute Bridge","sets":3,"reps":"15","rest":"45s","tip":"Hold 1 second at top"},
        {"name":"Mountain Climbers","sets":3,"reps":"20","rest":"30s","tip":"Hips stay level"},
        {"name":"Plank","sets":3,"reps":"30–45 sec","rest":"30s","tip":"Don't let hips sag"},
    ]
}

SPLITS = {
    3: ["full_body","rest","full_body","rest","full_body","rest","rest"],
    4: ["push","pull","rest","legs","full_body","rest","rest"],
    5: ["push","pull","legs","rest","push","pull","rest"],
    6: ["push","pull","legs","push","pull","legs","rest"],
}

DAYS = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"]

def generate_plan(profile) -> dict:
    db = GYM if profile.workout_loc == "gym" else HOME
    split = SPLITS.get(profile.days_per_week, SPLITS[5])
    today_type = split[0]
    exercises = db.get(today_type, db["full_body"])

    if profile.level == "novice":
        exercises = [
            {**ex, "sets": max(2, ex["sets"]-1), "rest": "90s"}
            for ex in exercises[:4]
        ]
    elif profile.level == "advanced":
        exercises = [
            {**ex, "tip": ex["tip"] + " — add drop set on last set"}
            for ex in exercises
        ]

    type_names = {
        "push": "Push Day — Chest & Shoulders",
        "pull": "Pull Day — Back & Biceps",
        "legs": "Leg Day — Quads, Hamstrings & Glutes",
        "full_body": "Full Body Day",
        "rest": "Rest & Recovery Day"
    }

    pre_tip = {
        "muscle_gain": "Eat 30–40g protein + 60–80g carbs 60–90 min before training.",
        "weight_loss": "Train fasted or with a light 200 kcal meal 45 min prior.",
        "athlete": "Carb-load with 60–80g complex carbs 90 min before.",
        "maintenance": "Eat a balanced meal 60–90 min before training.",
        "fitness": "A light snack with 15–20g protein 45 min prior works well."
    }

    weekly = [
        {
            "day": DAYS[i],
            "type": d,
            "name": type_names.get(d, d.title()),
            "is_rest": d == "rest"
        }
        for i, d in enumerate(split)
    ]

    return {
        "today": {
            "day_type": today_type,
            "name": type_names.get(today_type, "Training Day"),
            "exercises": exercises,
            "duration_min": profile.session_min,
            "level": profile.level,
            "location": profile.workout_loc,
            "warmup": "5 min light cardio + dynamic stretching",
            "cooldown": "5 min static stretching, focus on worked muscles"
        },
        "weekly_split": weekly,
        "pre_workout_tip": pre_tip.get(profile.goal, pre_tip["maintenance"]),
        "post_workout_tip": "Consume 30–40g protein within 30 min of finishing."
    }
