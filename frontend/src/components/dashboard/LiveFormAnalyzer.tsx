"use client";
import React, { useEffect, useRef, useState } from "react";
import { Pose, Results, Landmark } from "@mediapipe/pose";

// ─── Utility ──────────────────────────────────────────────────────────────────
const calculateAngle = (pointA: Landmark, pointB: Landmark, pointC: Landmark) => {
  const radians =
    Math.atan2(pointC.y - pointB.y, pointC.x - pointB.x) -
    Math.atan2(pointA.y - pointB.y, pointA.x - pointB.x);
  let angle = Math.abs((radians * 180.0) / Math.PI);
  if (angle > 180.0) angle = 360 - angle;
  return angle;
};

// ─── Exercise Configuration Dictionary (Strategy Pattern) ─────────────────────
const EXERCISE_CONFIG = {
  bicep_curl: {
    label: "Bicep Curl",
    repJoints:  { a: 11, b: 13, c: 15 }, // Shoulder → Elbow → Wrist
    thresholds: { up: 30, down: 160 },
    formJoints: { a: 23, b: 11, c: 13 }, // Hip → Shoulder → Elbow
    formWarning: "Keep your upper arm locked against your side.",
    checkForm: (angle: number) => angle > 45,
  },
  squat: {
    label: "Squat",
    repJoints:  { a: 23, b: 25, c: 27 }, // Hip → Knee → Ankle
    thresholds: { up: 160, down: 70 },
    formJoints: { a: 11, b: 23, c: 25 }, // Shoulder → Hip → Knee
    formWarning: "Keep your chest up and back straight.",
    checkForm: (angle: number) => angle < 50,
  },
  pushup: {
    label: "Push-Up",
    repJoints:  { a: 11, b: 13, c: 15 }, // Shoulder → Elbow → Wrist
    thresholds: { up: 160, down: 80 },
    formJoints: { a: 11, b: 23, c: 27 }, // Shoulder → Hip → Ankle
    formWarning: "Keep your body in a straight line. Don't let your hips sag!",
    checkForm: (angle: number) => angle < 150,
  },
} as const;

type ExerciseKey = keyof typeof EXERCISE_CONFIG;

// ─── Speech helper (browser AudioContext unlock compliant) ─────────────────────
const speak = (text: string) => {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = 1.1;
  utterance.pitch = 1;
  window.speechSynthesis.speak(utterance);
};

// ─── Component ────────────────────────────────────────────────────────────────
export default function LiveFormAnalyzer() {
  const videoRef  = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // ── UI State ──
  const [repCountState,  setRepCountState]  = useState(0);
  const [warningState,   setWarningState]   = useState("");
  const [isReady,        setIsReady]        = useState(false);
  const [detectedLabel,  setDetectedLabel]  = useState<string>("Scanning posture…");
  // detectionMode: true = AI is scanning, false = exercise locked + counting
  const [detectionMode,  setDetectionMode]  = useState(true);

  // ── High-frequency mutable refs ──
  const primaryUserLastKnownPosition = useRef<{ x: number; y: number } | null>(null);
  const repStage       = useRef<"up" | "down">("down");
  const repCount       = useRef(0);
  const currentWarning = useRef("");

  // Stale-closure safe refs readable inside the MediaPipe callback
  const currentExerciseRef  = useRef<ExerciseKey>("bicep_curl");
  const detectionModeRef    = useRef(true);           // mirrors detectionMode state

  // Feature 1 — EMA smoothing
  const smoothedAngleRef = useRef<number | null>(null);
  const EMA_ALPHA        = 0.2;

  // Feature 2 — Audio cooldown
  const lastSpeechTime = useRef(0);
  const SPEECH_COOLDOWN_MS = 3000;

  const poseRef          = useRef<Pose | null>(null);
  const animationFrameId = useRef<number | null>(null);
  const lastVideoTime    = useRef<number>(-1);

  // ── Helpers ──
  const updateRepCount = (n: number) => { repCount.current = n; setRepCountState(n); };
  const updateWarning  = (w: string) => {
    if (currentWarning.current !== w) { currentWarning.current = w; setWarningState(w); }
  };

  // ── Reset / "Re-scan" handler (exposed via button) ──
  const handleReset = () => {
    detectionModeRef.current = true;
    setDetectionMode(true);
    setDetectedLabel("Scanning posture…");
    smoothedAngleRef.current = null;
    repStage.current = "down";
    updateRepCount(0);
    updateWarning("");
  };

  // ── Lock into an exercise (called from detection logic) ──
  const lockExercise = (key: ExerciseKey, announcement: string) => {
    currentExerciseRef.current = key;
    detectionModeRef.current   = false;
    smoothedAngleRef.current   = null;
    repStage.current           = "down";
    updateRepCount(0);
    updateWarning("");
    setDetectionMode(false);
    setDetectedLabel(EXERCISE_CONFIG[key].label);
    speak(announcement);
  };

  // ── MediaPipe Setup (runs once) ──
  useEffect(() => {
    if (!videoRef.current || !canvasRef.current) return;
    const canvasCtx = canvasRef.current.getContext("2d");

    const pose = new Pose({
      locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`,
    });

    pose.setOptions({
      modelComplexity: 1,
      smoothLandmarks: true,
      enableSegmentation: false,
      smoothSegmentation: false,
      minDetectionConfidence: 0.6,
      minTrackingConfidence: 0.6,
    });

    pose.onResults((results: Results) => {
      if (!canvasCtx || !canvasRef.current) return;

      const cw = canvasRef.current.width;
      const ch = canvasRef.current.height;

      canvasCtx.save();
      canvasCtx.clearRect(0, 0, cw, ch);
      canvasCtx.drawImage(results.image, 0, 0, cw, ch);

      const detectedBodies = results.poseLandmarks ? [results.poseLandmarks] : [];

      // ══════════════════════════════════════════════════════════════════════
      // A + C: Robust Primary-User Tracking Pipeline  (PRESERVED, UNTOUCHED)
      // ══════════════════════════════════════════════════════════════════════
      let primaryBody: typeof detectedBodies[0] | null = null;

      if (detectedBodies.length > 0) {
        if (primaryUserLastKnownPosition.current === null) {
          // State 1 — Initialization: Largest Bounding Box
          let maxArea = -1;
          let selectedBody = null;

          for (const body of detectedBodies) {
            if (!body[11] || body[11].visibility! < 0.65) continue;
            let minX = 1, maxX = 0, minY = 1, maxY = 0;
            for (const lm of body) {
              if (lm.x < minX) minX = lm.x;
              if (lm.x > maxX) maxX = lm.x;
              if (lm.y < minY) minY = lm.y;
              if (lm.y > maxY) maxY = lm.y;
            }
            const area = (maxX - minX) * (maxY - minY);
            if (area > maxArea) { maxArea = area; selectedBody = body; }
          }

          if (selectedBody) {
            primaryUserLastKnownPosition.current = {
              x: selectedBody[11].x * cw,
              y: selectedBody[11].y * ch,
            };
            primaryBody = selectedBody;
          }
        } else {
          // State 2 — Continuous Tracking: Euclidean Distance
          let minDistance = Infinity;
          let selectedBody = null;
          const threshold = cw * 0.30;

          for (const body of detectedBodies) {
            if (!body[11] || body[11].visibility! < 0.65) continue;
            const lx = body[11].x * cw;
            const ly = body[11].y * ch;
            const { x: px, y: py } = primaryUserLastKnownPosition.current;
            const dist = Math.sqrt(Math.pow(lx - px, 2) + Math.pow(ly - py, 2));
            if (dist < minDistance) { minDistance = dist; selectedBody = body; }
          }

          // State 3 — Fallback / Reset
          if (minDistance > threshold) {
            primaryUserLastKnownPosition.current = null;
          } else if (selectedBody) {
            primaryUserLastKnownPosition.current = {
              x: selectedBody[11].x * cw,
              y: selectedBody[11].y * ch,
            };
            primaryBody = selectedBody;
          }
        }
      }
      // ══════════════════════════════════════════════════════════════════════
      // End A+C Pipeline
      // ══════════════════════════════════════════════════════════════════════

      if (!primaryBody) { canvasCtx.restore(); return; }

      const landmarks = primaryBody as Landmark[];

      // ──────────────────────────────────────────────────────────────────────
      // Feature 3 — Auto-Exercise Detection (Idle / Scanning State)
      // ──────────────────────────────────────────────────────────────────────
      if (detectionModeRef.current) {
        // Compute full-body bounding box
        let minX = 1, maxX = 0, minY = 1, maxY = 0;
        for (const lm of landmarks) {
          if (lm.x < minX) minX = lm.x;
          if (lm.x > maxX) maxX = lm.x;
          if (lm.y < minY) minY = lm.y;
          if (lm.y > maxY) maxY = lm.y;
        }
        const bbW = (maxX - minX) * cw;
        const bbH = (maxY - minY) * ch;

        // Draw scanning overlay
        canvasCtx.fillStyle = "rgba(184,255,87,0.08)";
        canvasCtx.fillRect(0, 0, cw, ch);
        canvasCtx.strokeStyle = "rgba(184,255,87,0.4)";
        canvasCtx.lineWidth = 2;
        canvasCtx.setLineDash([8, 6]);
        canvasCtx.strokeRect(minX * cw, minY * ch, bbW, bbH);
        canvasCtx.setLineDash([]);
        canvasCtx.fillStyle = "#B8FF57";
        canvasCtx.font = "bold 16px DM Sans, sans-serif";
        canvasCtx.fillText("🔍  Detecting exercise…", 16, 32);

        // ── Push-Up: user is horizontal (width > 1.2 × height) ──
        if (bbW > bbH * 1.2) {
          lockExercise("pushup", "Push-up mode engaged. Let's go!");
          canvasCtx.restore(); return;
        }

        // ── Vertical posture: wrist vs hip comparison ──
        const lWrist = landmarks[15]; const rWrist = landmarks[16];
        const lHip   = landmarks[23]; const rHip   = landmarks[24];
        const lShoulder = landmarks[11];

        const wristVisible =
          lWrist?.visibility! > 0.5 || rWrist?.visibility! > 0.5;
        const hipVisible   =
          lHip?.visibility!  > 0.5 || rHip?.visibility!  > 0.5;

        if (wristVisible && hipVisible) {
          const avgWristY   = ((lWrist?.y ?? 1) + (rWrist?.y ?? 1)) / 2;
          const avgHipY     = ((lHip?.y  ?? 1) + (rHip?.y  ?? 1))  / 2;
          const shoulderY   = lShoulder?.y ?? 0;

          // Wrists near/below hips → bicep curl (arms at side)
          if (avgWristY >= avgHipY - 0.05) {
            lockExercise("bicep_curl", "Bicep curl mode engaged. Let's pump it!");
          }
          // Wrists raised above shoulders → squat (arms held forward/out)
          else if (avgWristY < shoulderY + 0.05) {
            lockExercise("squat", "Squat mode engaged. Time to go deep!");
          }
        }

        canvasCtx.restore();
        return; // Don't count reps while scanning
      }

      // ──────────────────────────────────────────────────────────────────────
      // Dynamic Biomechanical Math (Strategy Pattern)
      // ──────────────────────────────────────────────────────────────────────
      const rules = EXERCISE_CONFIG[currentExerciseRef.current];

      let idxA  = rules.repJoints.a,  idxB  = rules.repJoints.b,  idxC  = rules.repJoints.c;
      let idxFA = rules.formJoints.a, idxFB = rules.formJoints.b, idxFC = rules.formJoints.c;

      // Bilateral side selection for arm-based exercises
      const isArmExercise =
        currentExerciseRef.current === "bicep_curl" ||
        currentExerciseRef.current === "pushup";

      if (isArmExercise) {
        const leftVis  = landmarks[11]?.visibility ?? 0;
        const rightVis = landmarks[12]?.visibility ?? 0;
        if (rightVis > leftVis && rightVis > 0.65) {
          const mirror = (i: number) => {
            const map: Record<number, number> = { 11: 12, 13: 14, 15: 16, 23: 24, 27: 28 };
            return map[i] ?? i;
          };
          idxA  = mirror(idxA);  idxB  = mirror(idxB);  idxC  = mirror(idxC);
          idxFA = mirror(idxFA); idxFB = mirror(idxFB); idxFC = mirror(idxFC);
        }
      }

      const pointA  = landmarks[idxA],  pointB  = landmarks[idxB],  pointC  = landmarks[idxC];
      const formPtA = landmarks[idxFA], formPtB = landmarks[idxFB], formPtC = landmarks[idxFC];

      const minVis = 0.65;
      const primaryVisible =
        pointA?.visibility! > minVis &&
        pointB?.visibility! > minVis &&
        pointC?.visibility! > minVis;

      if (primaryVisible) {
        // ── Feature 1: EMA Kinematic Smoothing ───────────────────────────────
        const rawAngle = calculateAngle(pointA, pointB, pointC);
        const smoothedAngle = smoothedAngleRef.current === null
          ? rawAngle
          : EMA_ALPHA * rawAngle + (1 - EMA_ALPHA) * smoothedAngleRef.current;
        smoothedAngleRef.current = smoothedAngle;

        // ── Feature 2a: Form check first (needed for skeleton color) ──────────
        const formVisible =
          formPtA?.visibility! > minVis &&
          formPtB?.visibility! > minVis &&
          formPtC?.visibility! > minVis;

        let isBadForm = false;
        let formAngle = 0;

        if (formVisible) {
          formAngle = calculateAngle(formPtA, formPtB, formPtC);
          isBadForm = rules.checkForm(formAngle);
        }

        // ── Feature 2a: Skeleton color driven by form quality ─────────────────
        const skeletonColor = isBadForm ? "#FF0000" : "#00FF00";

        canvasCtx.beginPath();
        canvasCtx.moveTo(pointA.x * cw, pointA.y * ch);
        canvasCtx.lineTo(pointB.x * cw, pointB.y * ch);
        canvasCtx.lineTo(pointC.x * cw, pointC.y * ch);
        canvasCtx.strokeStyle = skeletonColor;
        canvasCtx.lineWidth   = 4;
        canvasCtx.stroke();

        [pointA, pointB, pointC].forEach((joint) => {
          canvasCtx.beginPath();
          canvasCtx.arc(joint.x * cw, joint.y * ch, 6, 0, 2 * Math.PI);
          canvasCtx.fillStyle = isBadForm ? "#FF4040" : "#FF9B3D";
          canvasCtx.fill();
        });

        // ── Rep Counting with Hysteresis (uses smoothedAngle) ─────────────────
        const invertedUp = currentExerciseRef.current === "bicep_curl";

        if (invertedUp) {
          if (smoothedAngle < rules.thresholds.up) {
            repStage.current = "up";
          } else if (smoothedAngle > rules.thresholds.down && repStage.current === "up") {
            repStage.current = "down";
            updateRepCount(repCount.current + 1);
          }
        } else {
          if (smoothedAngle > rules.thresholds.up) {
            repStage.current = "up";
          } else if (smoothedAngle < rules.thresholds.down && repStage.current === "up") {
            repStage.current = "down";
            updateRepCount(repCount.current + 1);
          }
        }

        // ── Feature 2b: Form feedback + audio ────────────────────────────────
        if (formVisible) {
          if (isBadForm) {
            updateWarning(rules.formWarning);

            // Canvas warning bar
            canvasCtx.fillStyle = "rgba(255, 30, 30, 0.85)";
            canvasCtx.fillRect(10, 10, cw - 20, 44);
            canvasCtx.fillStyle = "white";
            canvasCtx.font = "bold 17px DM Sans, sans-serif";
            canvasCtx.fillText(`⚠  ${rules.formWarning}`, 18, 38);

            // Feature 2b: SpeechSynthesis with 3 s cooldown
            const now = Date.now();
            if (now - lastSpeechTime.current > SPEECH_COOLDOWN_MS) {
              speak(rules.formWarning);
              lastSpeechTime.current = now;
            }
          } else {
            updateWarning("");
          }
        }

        // ── Draw smoothed angle near pivot joint ──────────────────────────────
        canvasCtx.fillStyle = "white";
        canvasCtx.font = "18px DM Sans, sans-serif";
        canvasCtx.fillText(`${Math.round(smoothedAngle)}°`, pointB.x * cw + 10, pointB.y * ch);
      }
      // ── End Biomechanical Section ─────────────────────────────────────────

      canvasCtx.restore();
    });

    poseRef.current = pose;

    // ── Webcam ──
    const startWebcam = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 640, height: 480 },
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.onloadedmetadata = () => {
            videoRef.current?.play();
            setIsReady(true);
            processVideo();
          };
        }
      } catch (err) {
        console.error("Error accessing webcam:", err);
      }
    };

    const processVideo = async () => {
      if (videoRef.current && poseRef.current) {
        if (videoRef.current.currentTime !== lastVideoTime.current) {
          lastVideoTime.current = videoRef.current.currentTime;
          await poseRef.current.send({ image: videoRef.current });
        }
      }
      animationFrameId.current = requestAnimationFrame(processVideo);
    };

    startWebcam();

    return () => {
      if (animationFrameId.current) cancelAnimationFrame(animationFrameId.current);
      if (poseRef.current) poseRef.current.close();
      if (videoRef.current?.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  // ─── JSX ──────────────────────────────────────────────────────────────────
  return (
    <div
      className="card"
      style={{
        borderColor: "rgba(184,255,87,.18)",
        background: "#0a0a0a",
        display: "flex",
        flexDirection: "column",
        gap: 12,
        padding: "16px",
        marginTop: "1rem",
      }}
    >
      {/* Header row */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
        <h3 style={{ fontFamily: "'Syne', sans-serif", fontSize: 18, fontWeight: 800, color: "#B8FF57", margin: 0 }}>
          🎥 Form Analyzer
        </h3>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {/* Detected exercise badge */}
          <div style={{
            padding: "4px 12px",
            borderRadius: 8,
            background: detectionMode
              ? "rgba(184,255,87,0.08)"
              : "rgba(184,255,87,0.14)",
            border: `1px solid rgba(184,255,87,${detectionMode ? "0.2" : "0.4"})`,
            fontSize: 13,
            fontWeight: 700,
            color: "#B8FF57",
            fontFamily: "'DM Sans', sans-serif",
            transition: "all 0.3s ease",
          }}>
            {detectionMode ? "🔍 " : "🏋️ "}
            {detectedLabel}
          </div>

          {/* Rep counter — hidden while scanning */}
          {!detectionMode && (
            <div style={{
              padding: "4px 10px",
              borderRadius: 8,
              background: "rgba(255,255,255,.05)",
              fontSize: 14,
              fontWeight: 600,
            }}>
              Reps: <span style={{ color: "#B8FF57" }}>{repCountState}</span>
            </div>
          )}

          {/* Reset / Re-scan button */}
          <button
            id="reset-mode-btn"
            onClick={handleReset}
            style={{
              padding: "5px 12px",
              borderRadius: 8,
              background: "rgba(255,255,255,0.06)",
              border: "1px solid rgba(255,255,255,0.12)",
              color: "#e2e8f0",
              fontSize: 12,
              fontWeight: 600,
              cursor: "pointer",
              fontFamily: "'DM Sans', sans-serif",
              transition: "background 0.2s",
            }}
            onMouseEnter={e => (e.currentTarget.style.background = "rgba(255,255,255,0.12)")}
            onMouseLeave={e => (e.currentTarget.style.background = "rgba(255,255,255,0.06)")}
          >
            ↺ Re-scan
          </button>
        </div>
      </div>

      {/* Camera initializing placeholder */}
      {!isReady && (
        <div style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          height: 360,
          background: "rgba(255,255,255,0.02)",
          borderRadius: 12,
        }}>
          <span style={{ color: "#7B7F94" }}>Initializing Camera…</span>
        </div>
      )}

      {/* Video + Canvas */}
      <div style={{
        display: isReady ? "block" : "none",
        position: "relative",
        width: "100%",
        borderRadius: 12,
        overflow: "hidden",
      }}>
        <video ref={videoRef} autoPlay playsInline muted style={{ display: "none" }} width={640} height={480} />
        <canvas ref={canvasRef} width={640} height={480} style={{ width: "100%", height: "auto", display: "block" }} />
      </div>

      {/* Form warning badge */}
      {warningState && (
        <div style={{
          padding: "8px 12px",
          background: "rgba(255,92,92,.1)",
          border: "1px solid rgba(255,92,92,.2)",
          borderRadius: 8,
          color: "#FF5C5C",
          fontSize: 13,
          fontWeight: 600,
          display: "flex",
          alignItems: "center",
          gap: 8,
        }}>
          <span>⚠️</span> {warningState}
        </div>
      )}
    </div>
  );
}
