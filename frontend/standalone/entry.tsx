import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Dashboard } from "../app/Dashboard";
import { useDeviceWorkout } from "./useDeviceWorkout";

const packaged = location.hostname === "appassets.androidplatform.net" ||
  new URLSearchParams(location.search).has("packaged");

function DeviceApp() {
  const [exercise,setExercise] = useState("Squat");
  const [cacheStatus,setStatus] = useState(packaged ? "" : "Preparing offline files…");
  const workout = useDeviceWorkout(exercise);
  useEffect(() => {
    if (packaged) return;
    async function prepare() {
      try {
        const scope = new URL("./", location.href).href;
        const installed = await navigator.serviceWorker.getRegistration(scope);
        if (installed?.scope === scope && installed.active) {
          setStatus("Ready offline");
          void installed.update().catch(() => {});
          return;
        }
        const registration = await navigator.serviceWorker.register("./offline.js");
        const worker = registration.installing;
        if (worker) {
          await new Promise<void>((resolve,reject) => {
            const changed = () => {
              if (worker.state === "activated") resolve();
              if (worker.state === "redundant") reject(new Error("Offline download failed"));
            };
            worker.addEventListener("statechange",changed);
            changed();
          });
        }
        await navigator.serviceWorker.ready;
        setStatus("Ready offline");
      } catch { setStatus("Offline setup incomplete. Reconnect to the PC and reload."); }
    }
    void prepare();
  }, []);
  return <>
    {cacheStatus && <div role="status" className="offline-status">{cacheStatus}</div>}
    <Dashboard exercise={exercise} setExercise={setExercise} workout={workout} deviceMode/>
  </>;
}

createRoot(document.getElementById("app")!).render(<DeviceApp/>);

