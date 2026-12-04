import type { NormalizedLandmark } from "@mediapipe/tasks-vision";
import type { Metrics } from "../app/useWorkout";

export const ready: Metrics = { exercise: "UNKNOWN", state: "READY", reps: 0,
  score: 0, knee_angle: null, elbow_angle: null, feedback: "Choose an exercise and start a session." };

function joint(points: NormalizedLandmark[], sides: number[][], width: number, height: number) {
  const candidates = sides.map(side => side.map(i => points[i]));
  const confidence = (side: NormalizedLandmark[]) => Math.min(...side.map(p => p?.visibility ?? 0));
  const [a,b,c] = candidates.sort((a,b) => confidence(b) - confidence(a))[0];
  if (confidence([a,b,c]) < 0.5) return null;
  const angle = Math.abs(Math.atan2((a.y-b.y)*height,(a.x-b.x)*width)
    - Math.atan2((c.y-b.y)*height,(c.x-b.x)*width)) * 180 / Math.PI;
  return Math.min(angle, 360-angle);
}

export class Counter {
  reps = 0;
  scoreSum = 0;
  bent = false;
  constructor(readonly exercise: string) {}

  read(points: NormalizedLandmark[], width: number, height: number): Metrics {
    const curl = this.exercise === "Bicep Curl";
    const knee = joint(points, [[23,25,27],[24,26,28]],width,height);
    const elbow = joint(points, [[11,13,15],[12,14,16]],width,height);
    const value = curl ? elbow : knee;
    if (value === null) return { ...ready, state: "WAITING", reps: this.reps, knee_angle: knee, elbow_angle: elbow,
      feedback: "Move into view so your " + (curl ? "shoulder, elbow and wrist" : "hip, knee and ankle") + " are visible." };
    let score = 100;
    let feedback: string;
    if (curl) {
      score = value < 30 ? 55 : value < 45 ? 90 : 100;
      feedback = value < 30 ? "Avoid curling your arm too far." : value <= 60 ? "Good curl! Keep your elbow controlled."
        : value >= 150 ? "Good extension. Curl your arm slowly." : "Keep your movement controlled.";
    } else {
      score = value < 70 ? 55 : value < 80 ? 90 : value < 100 ? 95 : 100;
      feedback = value < 70 ? "Avoid going too low." : value <= 100 ? "Good depth! Keep your movement controlled."
        : value >= 160 ? "Good! Return to the starting position." : "Keep your back stable and movement controlled.";
    }
    if (value <= (curl ? 60 : 120)) this.bent = true;
    if (this.bent && value >= (curl ? 150 : 160)) {
      this.reps++;
      this.scoreSum += score;
      this.bent = false;
    }
    return { exercise: this.exercise.toUpperCase(), knee_angle: knee, elbow_angle: elbow,
      state: (curl ? this.bent : !this.bent) ? "UP" : "DOWN", reps: this.reps, score, feedback };
  }
}

