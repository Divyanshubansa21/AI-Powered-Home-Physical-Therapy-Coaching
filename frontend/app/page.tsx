"use client";

import { useState } from "react";
import { Dashboard } from "./Dashboard";
import { InstallApp } from "./InstallApp";
import { useWorkout } from "./useWorkout";

export default function Home() {
  const [exercise, setExercise] = useState("Squat");
  const workout = useWorkout(exercise);
  return <Dashboard exercise={exercise} setExercise={setExercise} workout={workout} installControl={<InstallApp/>}/>;
}
