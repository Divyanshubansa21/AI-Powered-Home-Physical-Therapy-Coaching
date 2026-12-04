"use client";

import { useState } from "react";
import { Icon, type IconName } from "./Icon";
import type { ReactNode } from "react";
import type { useWorkout } from "./useWorkout";

const exercises = [
  { name: "Squat", area: "Lower body", icon: "squat" },
  { name: "Bicep Curl", area: "Upper body", icon: "curl" },
] as const;

function clockTime(seconds: number) {
  return [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, "0")).join(":");
}

function angle(value: number | null) {
  return value === null ? "—" : value.toFixed(1) + "°";
}

function Metric({ icon, label, value, unit }: { icon: IconName; label: string; value: string; unit?: string }) {
  return <div className="metric">
    <div className="metric-label"><Icon name={icon} size={17} />{label}</div>
    <strong>{value}<small>{unit}</small></strong>
  </div>;
}

type Props = {
  exercise: string;
  setExercise: (value: string) => void;
  workout: ReturnType<typeof useWorkout>;
  installControl?: ReactNode;
  deviceMode?: boolean;
};

export function Dashboard({ exercise, setExercise, workout, installControl, deviceMode }: Props) {
  const [view, setView] = useState<"studio" | "history">("studio");
  const { videoRef, cameraOn, cameraError, openingCamera, phase, metrics, sessions, historyError,
    apiOnline, sessionSeconds, startCamera, stopCamera, startSession, finishSession, resetDashboard
  } = workout;
  const active = phase === "active";
  const busy = phase === "starting" || phase === "saving" || openingCamera;
  const trackingCurl = metrics.exercise === "BICEP CURL" || (metrics.exercise === "UNKNOWN" && exercise === "Bicep Curl");
  const status = phase === "saving" ? "Saving session" : active ? "Session active" : cameraOn ? "Camera on" : "Camera off";

  return <>
    <header className="topbar"><div className="bar-inner">
      <div className="brand"><span className="logo"><Icon name="pulse" size={25}/></span>Physio<span className="brand-light">Coach</span></div>
      <nav aria-label="Workspace">
        <button aria-current={view === "studio" ? "page" : undefined} onClick={() => setView("studio")}><Icon name="studio" size={17}/>Workout studio</button>
        <button aria-current={view === "history" ? "page" : undefined} onClick={() => setView("history")}><Icon name="history" size={18}/>Session history</button>
      </nav>
      <div className="bar-tools">{installControl}<span className={"connection " + (apiOnline ? "online" : "")}><i/>{deviceMode ? "On device" : apiOnline ? "Connected" : "Offline"}</span></div>
    </div></header>
    <main className="workspace">
      <div className="intro"><h1>{view === "studio" ? "Workout studio" : "Session history"}</h1>
        <p>{view === "studio" ? "Set up your camera, choose an exercise, and track your movement." : "Review your saved workouts and movement scores."}</p></div>
      <div hidden={view !== "studio"}>
        <div className="studio-grid">
          <section className="panel camera-panel" aria-labelledby="camera-title">
            <div className="panel-head"><h2 id="camera-title"><Icon name="camera"/>Movement camera</h2><span className={"camera-status " + (cameraOn ? "on" : "")}><i/>{status}</span></div>
            <div className={"viewer " + (cameraOn ? "streaming" : "preview")}>
              <video ref={videoRef} autoPlay muted playsInline hidden={!cameraOn}/>
              {!cameraOn && <><div className="frame-marks" aria-hidden="true"><i/><i/><i/><i/></div>
                <div className="preview-caption"><h3>Camera preview</h3><p>Start your camera to check your position.</p></div></>}
            </div>
            {cameraError && <p role="alert" className="error">{cameraError}</p>}
            <div className="controls">
              <button className="primary" disabled={busy || (!active && !apiOnline)} onClick={active ? finishSession : startSession}>
                <Icon name={active ? "stop" : "play"} size={16}/>{phase === "starting" ? "Starting…" : phase === "saving" ? "Saving…" : active ? "Stop Session" : "Start Session"}
              </button>
              <button className="secondary" disabled={busy} onClick={cameraOn ? stopCamera : startCamera}><Icon name="camera" size={17}/>{cameraOn ? "Stop Camera" : "Start Camera"}</button>
              <button className="reset" title="Reset dashboard" aria-label="Reset dashboard" disabled={phase !== "idle" || busy} onClick={resetDashboard}><Icon name="reset" size={18}/></button>
            </div>
          </section>
          <aside className="side">
            <section className="panel selection"><h2>Exercise selection</h2>
              {exercises.map(item => <button key={item.name} className="exercise" aria-pressed={exercise === item.name}
                disabled={phase !== "idle" || busy} onClick={() => setExercise(item.name)}>
                <span className="exercise-icon"><Icon name={item.icon} size={24}/></span>
                <span className="exercise-name"><b>{item.name}</b><small>{item.area} · Beginner</small></span>
                <span className="radio">{exercise === item.name && <Icon name="check" size={12}/>}</span>
              </button>)}
            </section>
            <section className="coach"><h2><span className="coach-icon"><Icon name="pulse" size={18}/></span>Coach feedback</h2>
              <p aria-live="polite">{metrics.feedback}</p>
              <div className="coach-detail"><span>Movement state</span><b>{metrics.state.toLowerCase()}</b></div>
              {metrics.exercise !== "UNKNOWN" && <div className="coach-detail"><span>Tracking</span><b>{metrics.exercise.toLowerCase()}</b></div>}
            </section>
          </aside>
        </div>
        <section className="measurements"><h2>Session metrics</h2>
          <div className="metrics">
            <Metric icon="reps" label="Repetitions" value={String(metrics.reps)} unit="reps"/>
            <Metric icon="score" label="Movement score" value={String(metrics.score)} unit="/ 100"/>
            <Metric icon="angle" label={trackingCurl ? "Elbow angle" : "Knee angle"} value={angle(trackingCurl ? metrics.elbow_angle : metrics.knee_angle)}/>
            <Metric icon="timer" label="Session time" value={clockTime(sessionSeconds)}/>
          </div>
          {metrics.knee_angle !== null && metrics.elbow_angle !== null && <p className="other-angle">{trackingCurl ? "Knee" : "Elbow"} angle · {angle(trackingCurl ? metrics.knee_angle : metrics.elbow_angle)}</p>}
        </section>
      </div>
      {view === "history" && <section className="panel history"><div className="panel-head"><h2>Saved workouts</h2><span>{sessions.length} {sessions.length === 1 ? "session" : "sessions"}</span></div>
        {historyError && <p role="status" className="error">Could not refresh workout history.</p>}
        {sessions.length ? <div className="records">{sessions.map(row => <article key={row.id} className="record">
          <div className="record-name"><span className="exercise-icon"><Icon name={row.exercise.toLowerCase() === "squat" ? "squat" : "curl"}/></span><b>{row.exercise.toLowerCase()}</b></div>
          <dl>{[["Reps", row.total_reps], ["Score", row.average_score + "/100"], ["Duration", clockTime(row.duration_seconds)], ["Feedback events", row.feedback_count]].map(([label,value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
        </article>)}</div> : !historyError && <p className="empty">Your saved workouts will appear here after you stop a session.</p>}
      </section>}
      <footer><Icon name="info" size={16}/><span>Prototype movement feedback. Consult a qualified physiotherapist for clinical guidance.</span></footer>
    </main>
  </>;
}

