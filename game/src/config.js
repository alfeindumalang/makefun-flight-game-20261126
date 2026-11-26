// Tuning and fixed course data for Langit Nusantara — Misi Cincin.
// Everything the world and the renderer need to agree on lives here, so a
// balance change touches one file. Distances are in nautical miles along the
// course, altitudes in feet, speeds in knots.

export const VIEW = {
  width: 1280,
  height: 720,
  horizon: 296,
};

// The simulation's fixed step, in seconds: the world advances in thirtieths
// of a second so a screenshot scene always plays the same way.
export const STEP = 1 / 30;

export const PLANE = {
  startSpeed: 170,
  minSpeed: 120,
  maxSpeed: 280,
  throttleStep: 55,
  turnRate: 26, // degrees of heading per second at full bank
  maxBank: 38, // degrees of roll the drawing shows
  climbRate: 620, // feet per second at full pitch
  sinkRate: 180, // feet per second the plane settles when nobody pitches
  minSafeAlt: 120, // below this the plane splashes into the sea
  maxAlt: 3200,
  lateralRange: 3.2, // nautical miles either side of the course line
  lateralSpeed: 1.5, // nautical miles per second at full bank
};

export const GAME = {
  timeLimit: 120, // seconds on the clock
  lives: 3,
  ringPoints: 100,
  ringTimeBonus: 4, // extra seconds for every ring cleared
  ringLateral: 0.45, // nautical miles of slack around a ring's line
  ringVertical: 320, // feet of slack around a ring's altitude
  ringAhead: 14, // nautical miles at which a ring first appears
  courseLength: 46, // nautical miles from take-off to the runway island
  invulnerable: 2.5, // seconds of grace after a crash respawn
};

// The eight rings of the course, in order. Each one names how far along the
// course it hangs, how far left (-) or right (+) of the course line, and at
// what altitude. The line weaves gently so the player banks both ways, and
// the last two rings sit low over the runway island's approach.
export const RINGS = [
  { dist: 6, lateral: 0.0, alt: 900 },
  { dist: 11, lateral: -1.4, alt: 1400 },
  { dist: 16, lateral: 1.6, alt: 700 },
  { dist: 21, lateral: -0.6, alt: 1900 },
  { dist: 26, lateral: 2.0, alt: 1100 },
  { dist: 31, lateral: -2.2, alt: 1600 },
  { dist: 36, lateral: 0.8, alt: 600 },
  { dist: 41, lateral: 0.0, alt: 1000 },
];

// Islands the plane passes on the way: how far along the course, how far
// off the line, how wide, and how tall its volcano rises (feet, for the
// drawing only — the volcanoes are scenery, never collidable).
export const ISLANDS = [
  { dist: 4, lateral: -2.4, size: 2.6, peak: 900, name: 'Pulau Karang' },
  { dist: 9, lateral: 2.6, size: 2.0, peak: 500, name: 'Pulau Pasir' },
  { dist: 14, lateral: -2.8, size: 3.1, peak: 1200, name: 'Gunung Api Biru' },
  { dist: 19, lateral: 2.4, size: 1.7, peak: 420, name: 'Pulau Kelapa' },
  { dist: 24, lateral: -2.2, size: 2.4, peak: 800, name: 'Pulau Ombak' },
  { dist: 29, lateral: 2.8, size: 1.9, peak: 650, name: 'Pulau Terumbu' },
  { dist: 34, lateral: -2.6, size: 2.8, peak: 1050, name: 'Gunung Api Merah' },
  { dist: 39, lateral: 2.2, size: 2.2, peak: 700, name: 'Pulau Angin' },
];

// The runway island at the end of the course, where the mission finishes.
export const RUNWAY = {
  dist: 46,
  lateral: 0,
  size: 4.2,
  heading: 90, // the runway points east, the direction the course runs
};

export const COLORS = {
  skyTop: '#16355e',
  skyMid: '#3f6ea6',
  skyLow: '#f2a35e',
  sun: '#ffd98a',
  seaDeep: '#0d3a5c',
  seaShallow: '#1f7a8c',
  sand: '#e8d29a',
  leaf: '#2e7d4f',
  leafDark: '#1f5c39',
  rock: '#5b4a68',
  rockFar: '#3d3350',
  ring: '#ffc93c',
  ringGlow: '#ff9d00',
  hudBack: 'rgba(6, 20, 38, 0.72)',
  hudAmber: '#ffcf5c',
  hudCyan: '#7fe7ff',
  hudGreen: '#8dff9e',
  hudRed: '#ff6b5e',
  planeWhite: '#f4f7fa',
  planeRed: '#d8443c',
  planeDark: '#22303f',
};
