import type { WorkoutSession } from "../app/useWorkout";

function database(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("physio-device-history", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("sessions", { keyPath: "id" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function historyRows(): Promise<WorkoutSession[]> {
  const db = await database();
  try {
    return await new Promise((resolve,reject) => {
      const req = db.transaction("sessions").objectStore("sessions").getAll();
      req.onsuccess = () => resolve(req.result.reverse());
      req.onerror = () => reject(req.error);
    });
  } finally { db.close(); }
}

export async function save(row: WorkoutSession) {
  const db = await database();
  try {
    await new Promise<void>((resolve,reject) => {
      const tx = db.transaction("sessions","readwrite");
      tx.objectStore("sessions").put(row);
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
    });
  } finally { db.close(); }
}

