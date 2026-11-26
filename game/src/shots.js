// The screenshot scenes behind ?shot=start|play|ring|end. Each one plays
// the real rules forward from a fresh world for a fixed number of steps,
// steered by a simple autopilot that chases the next ring (banks toward its
// line, climbs or dives toward its altitude), so the frame is what a real
// game looks like and the same seed always gives the same frame.
import { STEP, GAME, PLANE } from './config.js';
import { EVENT_RING, EVENT_WIN, EVENT_LOSE } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 24;
const END_LIMIT_SECONDS = 240;
const SAMPLE = 1 / 30;

/** Steer toward the next ring: bank to its line, pitch to its height. */
function autopilot(world) {
  const ring = world.nextRing();
  if (!ring) return { steer: 0, pitch: 0, throttle: 0 };
  const steer = Math.max(-1, Math.min(1, (ring.lateral - world.state.lateral) * 2.2));
  let pitch = Math.max(-1, Math.min(1, (ring.alt - world.state.alt) / 350));
  if (world.state.alt < 500) pitch = 1;
  const ahead = ring.dist - world.state.dist;
  const throttle = ahead > 3 ? 0.6 : 0;
  return { steer, pitch, throttle };
}

/**
 * Set `world` to the named scene and return the screen to draw over it and
 * the best score to show. Any unknown name stages the title scene.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'ring') {
    // Fly until a ring is cleared, then a few steps more so the golden
    // flash and the "+100" message are on screen.
    for (let i = 0; i < END_LIMIT_SECONDS / SAMPLE; i += 1) {
      const events = world.step(SAMPLE, autopilot(world));
      if (events & EVENT_RING) {
        for (let j = 0; j < 4; j += 1) world.step(SAMPLE, autopilot(world));
        break;
      }
      if (events & (EVENT_WIN | EVENT_LOSE)) break;
    }
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'play') {
    for (let i = 0; i < PLAY_SECONDS / SAMPLE; i += 1) {
      const events = world.step(SAMPLE, autopilot(world));
      if (events & (EVENT_WIN | EVENT_LOSE)) break;
    }
    const over = world.state.status !== 'fly';
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'end') {
    // A careful pilot finishes the mission: keep flying until the world
    // ends, then show the end screen over the final scene.
    for (let i = 0; i < END_LIMIT_SECONDS / SAMPLE; i += 1) {
      const events = world.step(SAMPLE, autopilot(world));
      if (events & (EVENT_WIN | EVENT_LOSE)) break;
    }
    return { screen: SCREEN_OVER, best: world.state.score };
  }
  // A lively backdrop for the title: a few seconds of flight, then back
  // to the start line with a full clock and cruise speed, so the title
  // shows the mission as it begins, not mid-flight.
  for (let i = 0; i < START_SECONDS / SAMPLE; i += 1) {
    world.step(SAMPLE, autopilot(world));
  }
  world.state.dist = 0;
  world.state.timeLeft = GAME.timeLimit;
  world.state.speed = PLANE.startSpeed;
  world.state.messages = [];
  return { screen: SCREEN_TITLE, best: 0 };
}
