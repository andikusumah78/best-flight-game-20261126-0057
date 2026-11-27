// Sky Courier — tuning, palette and mission definitions.
// One clear job: every number the game balances on lives here.
export const VIEW = { width: 1280, height: 800 };

export const PALETTE = {
  skyTop: '#2f6fb2',
  skyMid: '#7fb2e0',
  skyLow: '#cfe8f5',
  sun: '#ffd76a',
  cloud: '#ffffff',
  hillFar: '#7fae6e',
  hillNear: '#5d9a54',
  fieldA: '#8fbf6a',
  fieldB: '#a8c86e',
  fieldC: '#d9c26a',
  fieldD: '#6fae7a',
  river: '#4f9fd8',
  road: '#6b6258',
  runway: '#3c3f46',
  runwayLine: '#f5f5e8',
  tree: '#2f7a3d',
  houseWall: '#f2e3c2',
  houseRoof: '#b4552d',
  planeBody: '#e8442e',
  planeWing: '#f6f1e6',
  planeGlass: '#bfe6f5',
  ring: '#ffc93c',
  hudPanel: 'rgba(12, 24, 40, 0.78)',
  hudText: '#eaf6ff',
  hudAmber: '#ffc93c',
  hudGreen: '#7dff9a',
  hudRed: '#ff5d4d',
};

// Flight model tuning. Speeds in knots-ish display units, positions in px.
export const FLIGHT = {
  gravity: 26, // px/s^2 pulling the nose down when slow
  liftAtSpeed: 0.0067, // lift per knot of speed (wings hold level at cruise)
  thrust: 34, // px/s^2 at full throttle
  drag: 0.012, // speed loss per knot
  pitchRate: 1.9, // rad/s of pitch authority
  maxSpeed: 260,
  stallSpeed: 62,
  cruiseSpeed: 150,
  fuelBurn: 0.55, // % per second at full throttle
  fuelRingBonus: 12, // % fuel back per ring
  groundY: 660, // terrain surface baseline in world coords
};

export const MISSIONS = [
  {
    id: 'ring-run',
    name: 'Ring Run',
    brief: 'Fly through all 8 golden rings over the Marawa Islands. Each ring refuels you a little.',
    rings: 8,
    runways: 0,
    fuel: 100,
    seed: 11,
  },
  {
    id: 'island-hop',
    name: 'Island Hop',
    brief: 'Take off from Marawa Field, thread 5 rings, and land gently on Coral Strip.',
    rings: 5,
    runways: 1,
    fuel: 100,
    seed: 23,
  },
  {
    id: 'storm-courier',
    name: 'Storm Courier',
    brief: 'Night mail run: 10 rings, low cloud, one tank of fuel. Land on Marawa Field to deliver.',
    rings: 10,
    runways: 1,
    fuel: 78,
    seed: 47,
    night: true,
  },
];

export const SCORE = {
  ring: 250,
  ringComboStep: 50,
  landingSoft: 400,
  landingPerfect: 800,
  timeBonusPerSec: 10,
};
