const paths = {
  pulse: "M2 13h5l4-9 3 16 4-10 2 3h2",
  studio: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  history: "M3 10a9 9 0 1 1 1 7 M3 4v6h6 M12 7v5l4 2",
  camera: "M3 6h12v12H3z M15 10l6-3v10l-6-3",
  play: "M7 4l13 8-13 8z", stop: "M6 6h12v12H6z",
  reset: "M3 10a9 9 0 1 1 1 7 M3 4v6h6",
  squat: "M11 6a2 2 0 1 0 0-4 2 2 0 0 0 0 4z M10 8l-3 6 7 1-3 6h5 M10 8l4 3 6-1",
  curl: "M3 9v6 M6 6v12 M6 12h12 M18 6v12 M21 9v6",
  check: "m5 12 4 4 10-10", reps: "M4 8h15l-4-4 M20 16H5l4 4",
  score: "M3 18a9 9 0 1 1 18 0 M12 15l5-6 M5 15h1 M18 15h1",
  angle: "m4 18 13-14 M4 18h17 M10 12a9 9 0 0 1 3 6",
  timer: "M12 6a8 8 0 1 1 0 16 8 8 0 0 1 0-16z M9 2h6 M12 2v4 M12 10v5l3 1",
  info: "M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18z M12 11v5 M12 7v.5",
  download: "M12 3v12m-5-5 5 5 5-5 M4 17v4h16v-4",
} as const;

export type IconName = keyof typeof paths;

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24"
    fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d={paths[name]} />
  </svg>;
}

