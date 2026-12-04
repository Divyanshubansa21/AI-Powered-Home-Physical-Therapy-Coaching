import { useEffect, useEffectEvent, useRef, useState } from "react";
import { FilesetResolver, PoseLandmarker } from "@mediapipe/tasks-vision";
import type { WorkoutSession } from "../app/useWorkout";
import { Counter, ready } from "./analyze";
import { historyRows, save } from "./history";

export function useDeviceWorkout(exercise: string) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const camera = useRef<MediaStream | null>(null);
  const generation = useRef(0);
  const frame = useRef(0);
  const model = useRef<PoseLandmarker | null>(null);
  const session = useRef<{ counter: Counter; start: number } | null>(null);
  const [metrics, setMetrics] = useState(ready);
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [phase,setPhase] = useState<"idle" | "starting" | "active" | "saving">("idle");
  const [cameraOn,setCameraOn] = useState(false);
  const [openingCamera,setOpeningCamera] = useState(false);
  const [cameraError,setCameraError] = useState("");
  const [historyError,setHistoryError] = useState(false);
  const [sessionSeconds,setSeconds] = useState(0);
  const pendingSave = useRef<WorkoutSession | null>(null);
  // Android's first camera permission prompt can temporarily hide the WebView.
  // Let that request finish. Release a running camera when the app backgrounds.
  const onVisibility = useEffectEvent(() => { if (document.hidden && camera.current) stopCamera(); });

  useEffect(() => {
    historyRows().then(setSessions).catch(() => setHistoryError(true));
    const epoch = generation;
    document.addEventListener("visibilitychange",onVisibility);
    return () => {
      document.removeEventListener("visibilitychange",onVisibility);
      epoch.current++;
      window.clearTimeout(frame.current);
      camera.current?.getTracks().forEach(t => t.stop());
      model.current?.close();
    };
  }, []);

  async function startCamera() {
    if (camera.current) return true;
    const epoch = generation.current;
    setOpeningCamera(true);
    setCameraError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio:false, video:{
        facingMode:{ideal:"user"}, width:{ideal:640}, height:{ideal:480} } });
      if (epoch !== generation.current || !videoRef.current) {
        stream.getTracks().forEach(t => t.stop()); return false;
      }
      camera.current = stream;
      videoRef.current.srcObject = stream;
      await videoRef.current.play();
      if (!camera.current) return false;
      stream.getVideoTracks()[0].onended = stopCamera;
      setCameraOn(true);
      return true;
    } catch {
      stopCamera();
      setCameraError("Camera unavailable. Allow camera access in your phone settings and try again.");
      return false;
    } finally { setOpeningCamera(false); }
  }

  async function persist(row: WorkoutSession) {
    pendingSave.current = row;
    await save(row);
    pendingSave.current = null;
    setSessions(rows => [row,...rows.filter(s => s.id !== row.id)]);
    setHistoryError(false);
  }

  async function finishSession() {
    const run = session.current;
    if (!run) return;
    session.current = null;
    window.clearTimeout(frame.current);
    model.current?.close();
    model.current = null;
    const seconds = Math.floor((Date.now()-run.start)/1000);
    setSeconds(seconds);
    setPhase("saving");
    const { counter } = run;
    try {
      await persist({ id:run.start, exercise:counter.exercise, total_reps:counter.reps,
        average_score:counter.reps ? Math.round(counter.scoreSum/counter.reps) : 0,
        duration_seconds:seconds, feedback_count:counter.reps });
    } catch {
      setHistoryError(true);
      setCameraError("Could not save to this device. Free some storage, then start a session to retry saving.");
    } finally { setPhase("idle"); }
  }

  function stopCamera() {
    generation.current++;
    void finishSession();
    camera.current?.getTracks().forEach(t => { t.onended = null; t.stop(); });
    camera.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraOn(false);
  }

  async function startSession() {
    const epoch = generation.current;
    setPhase("starting");
    try {
      if (pendingSave.current) await persist(pendingSave.current);
      if (!await startCamera()) { setPhase("idle"); return; }
      setCameraError("");
      const files = await FilesetResolver.forVisionTasks(new URL("./wasm",location.href).href);
      const pose = await PoseLandmarker.createFromOptions(files, {
        baseOptions:{ modelAssetPath:new URL("./pose.task",location.href).href, delegate:"CPU" },
        runningMode:"VIDEO", numPoses:1,
      });
      if (epoch !== generation.current || !camera.current) { pose.close(); setPhase("idle"); return; }
      model.current = pose;
      const run = { counter:new Counter(exercise), start:Date.now() };
      session.current = run;
      setSeconds(0);
      setMetrics(ready);
      setPhase("active");
      let lastTime = -1;
      function analyze() {
        if (session.current !== run) return;
        const video = videoRef.current;
        try {
          if (video && video.readyState >= 2 && video.currentTime !== lastTime) {
            lastTime = video.currentTime;
            const result = pose.detectForVideo(video, performance.now());
            setMetrics(run.counter.read(result.landmarks[0] ?? [],video.videoWidth,video.videoHeight));
          }
          setSeconds(Math.floor((Date.now()-run.start)/1000));
          frame.current = window.setTimeout(analyze,100);
        } catch {
          stopCamera();
          setCameraError("Movement tracking stopped. Try opening the camera again.");
        }
      }
      analyze();
    } catch {
      stopCamera();
      setPhase("idle");
      setCameraError(pendingSave.current ? "Storage is full. Free space to save the previous workout." :
        "The on-device model could not start. Check the offline download or update your device browser.");
    }
  }

  function resetDashboard() { setMetrics(ready); setSeconds(0); setCameraError(""); }
  return { videoRef, metrics, sessions, phase, historyError, apiOnline:true, sessionSeconds, cameraOn,
    openingCamera, cameraError, startCamera, stopCamera, startSession, finishSession, resetDashboard };
}

