"use client";

import { useEffect, useRef, useState } from "react";

const api = process.env.NEXT_PUBLIC_API_URL ||
  (process.env.NODE_ENV === "production"
    ? "https://ai-powered-home-physical-therapy-coaching.onrender.com"
    : "/api");

export type Metrics = {
  exercise: string;
  reps: number;
  knee_angle: number | null;
  elbow_angle: number | null;
  score: number;
  state: string;
  feedback: string;
};

export type WorkoutSession = {
  id: number;
  exercise: string;
  total_reps: number;
  average_score: number;
  duration_seconds: number;
  feedback_count: number;
};

const initial: Metrics = {
  exercise: "UNKNOWN", reps: 0, knee_angle: null, elbow_angle: null, score: 0,
  state: "READY", feedback: "Choose an exercise and start a session.",
};

export function useWorkout(selectedExercise: string) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const socket = useRef<WebSocket | null>(null);
  const cameraGeneration = useRef(0);
  const finishing = useRef(false);
  const [cameraOn, setCameraOn] = useState(false);
  const [openingCamera, setOpeningCamera] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [phase, setPhase] = useState<"idle" | "starting" | "active" | "saving">("idle");
  const [metrics, setMetrics] = useState(initial);
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [historyError, setHistoryError] = useState(false);
  const [apiOnline, setApiOnline] = useState(false);
  const [sessionSeconds, setSessionSeconds] = useState(0);
  const [startedAt, setStartedAt] = useState(0);

  useEffect(() => {
    const generation = cameraGeneration;
    let mounted = true;
    let previousDesktop = "";
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      try {
        const response = await fetch(api + "/live-metrics", { cache: "no-store" });
        if (!response.ok) throw Error();
        const data: Metrics = await response.json();
        const snapshot = JSON.stringify(data);
        if (mounted) {
          setApiOnline(true);
          if (!socket.current && data.exercise !== "UNKNOWN" && snapshot !== previousDesktop) setMetrics(data);
        }
        previousDesktop = snapshot;
      } catch {
        if (mounted) setApiOnline(false);
      }
      try {
        const response = await fetch(api + "/sessions/", { cache: "no-store" });
        if (!response.ok) throw Error();
        const rows = await response.json();
        if (mounted) { setSessions(rows); setHistoryError(false); }
      } catch {
        if (mounted) setHistoryError(true);
      }
      if (mounted) timer = setTimeout(poll, 1500);
    }
    void poll();
    return () => {
      mounted = false;
      clearTimeout(timer);
      generation.current++;
      socket.current?.close();
      socket.current = null;
      stream.current?.getTracks().forEach(track => track.stop());
    };
  }, []);

  useEffect(() => {
    if (phase !== "active") return;
    const timer = setInterval(() => setSessionSeconds(Math.floor((Date.now() - startedAt) / 1000)), 250);
    return () => clearInterval(timer);
  }, [phase, startedAt]);

  async function startCamera() {
    if (stream.current) return true;
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setCameraError("Open the HTTPS phone link in Safari or Chrome to use your camera.");
      return false;
    }
    const version = ++cameraGeneration.current;
    setOpeningCamera(true);
    setCameraError("");
    try {
      const media = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "user" }, width: { ideal: 640 }, height: { ideal: 480 } }, audio: false,
      });
      if (version !== cameraGeneration.current || !videoRef.current) {
        media.getTracks().forEach(track => track.stop());
        return false;
      }
      stream.current = media;
      videoRef.current.srcObject = media;
      await videoRef.current.play();
      media.getVideoTracks()[0].onended = () => {
        stopCamera();
        setCameraError("Camera disconnected. Reconnect it to start another session.");
      };
      setCameraOn(true);
      return true;
    } catch {
      if (version === cameraGeneration.current) {
        stopCamera();
        setCameraError("Could not open the camera. Allow camera access and close other apps using it.");
      }
      return false;
    } finally {
      if (version === cameraGeneration.current) setOpeningCamera(false);
    }
  }

  function finishSession() {
    const ws = socket.current;
    if (ws?.readyState === WebSocket.OPEN && !finishing.current) {
      finishing.current = true;
      setPhase("saving");
      ws.send("finish");
    }
  }

  function stopCamera() {
    finishSession();
    stream.current?.getTracks().forEach(track => track.stop());
    stream.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraOn(false);
  }

  async function startSession() {
    setPhase("starting");
    if (!await startCamera()) { setPhase("idle"); return; }
    setCameraError("");
    const exercise = selectedExercise === "Squat" ? "squat" : "bicep-curl";
    const url = new URL(api + "/workout/" + exercise, window.location.origin);
    url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
    const ws = new WebSocket(url);
    socket.current = ws;
    finishing.current = false;
    const canvas = document.createElement("canvas");
    let timer: ReturnType<typeof setTimeout>;
    let saved = false;

    function sendFrame() {
      if (socket.current !== ws || ws.readyState !== WebSocket.OPEN || finishing.current) return;
      const video = videoRef.current;
      if (!video || video.readyState < 2 || !video.videoWidth || !video.videoHeight) { timer = setTimeout(sendFrame, 100); return; }
      const scale = Math.min(1, 640 / Math.max(video.videoWidth, video.videoHeight));
      canvas.width = Math.round(video.videoWidth * scale);
      canvas.height = Math.round(video.videoHeight * scale);
      canvas.getContext("2d")?.drawImage(video, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(blob => {
        if (ws.readyState !== WebSocket.OPEN || finishing.current) return;
        if (blob) ws.send(blob);
        else timer = setTimeout(sendFrame, 100);
      }, "image/jpeg", 0.8);
    }

    ws.onmessage = event => {
      if (socket.current !== ws) return;
      const data = JSON.parse(event.data);
      if (data.type === "saved") {
        saved = true;
        setSessions(rows => [data, ...rows.filter(row => row.id !== data.id)]);
        setSessionSeconds(data.duration_seconds);
      } else if (data.type === "ready" && !finishing.current) {
        setStartedAt(Date.now());
        setSessionSeconds(0);
        setPhase("active");
        setMetrics({ ...initial, feedback: "Looking for your movement..." });
        sendFrame();
      } else if (data.type === "metrics") {
        setMetrics(data);
        timer = setTimeout(sendFrame, 60);
      }
    };
    ws.onclose = () => {
      clearTimeout(timer);
      if (socket.current !== ws) return;
      socket.current = null;
      setPhase("idle");
      if (!saved) setCameraError("Analysis disconnected before the save was confirmed. Check backend status and session history.");
    };
  }

  function resetDashboard() {
    setMetrics(initial);
    setSessionSeconds(0);
    setCameraError("");
  }

  return { videoRef, cameraOn, cameraError, openingCamera, phase, metrics, sessions, historyError,
    apiOnline, sessionSeconds, startCamera, stopCamera, startSession, finishSession, resetDashboard };
}

