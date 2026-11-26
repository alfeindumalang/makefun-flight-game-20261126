// The flight itself: where the plane is, how it moves, what happens when
// it meets a ring, the sea or the clock. The renderer only draws this
// state, and the input only steers it, so the same step function drives
// live play, the screenshot autopilot and the headless tests.
//
// Units: distances along the course in nautical miles, lateral offset in
// nautical miles off the course line, altitude in feet, speed in knots,
// heading in degrees (90 is east, the direction the course runs).

import { PLANE, GAME, RINGS, RUNWAY } from './config.js';
import { makeRandom, range } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_RING = 1;
export const EVENT_CRASH = 2;
export const EVENT_WIN = 4;
export const EVENT_LOSE = 8;
export const EVENT_WARN = 16;

const FT_PER_NM = 6076;
const RING_LATERAL = GAME.ringLateral;
const RING_VERTICAL = GAME.ringVertical;
// Arcade pace: the course is 46 nautical miles but the mission lasts two
// minutes, so the plane covers ground ten times faster than its knots say.
// The HUD still shows real knots; only the course moves faster.
const PACE = 10;
const WARN_ALT = 320; // feet: below this the low-altitude alarm sounds

export function makeWorld(seed) {
  const world = {
    seed,
    status: 'fly', // fly | done
    won: false,
    dist: 0,
    lateral: 0,
    alt: 900,
    heading: 90,
    bank: 0,
    speed: PLANE.startSpeed,
    timeLeft: GAME.timeLimit,
    score: 0,
    ringsPassed: 0,
    lives: GAME.lives,
    invulnerable: 0,
    flash: 0,
    warned: false,
    elapsed: 0,
    clouds: [],
    messages: [],
  };

  function buildClouds() {
    const rng = makeRandom(world.seed * 7919 + 13);
    world.clouds = [];
    for (let i = 0; i < 14; i += 1) {
      world.clouds.push({
        x: range(rng, 0, 1280),
        y: range(rng, 30, 260),
        size: range(rng, 50, 170),
        drift: range(rng, 4, 14),
        puff: range(rng, 0.5, 1),
      });
    }
  }

  function reset(nextSeed) {
    if (nextSeed !== undefined) world.seed = nextSeed;
    world.status = 'fly';
    world.won = false;
    world.dist = 0;
    world.lateral = 0;
    world.alt = 900;
    world.heading = 90;
    world.bank = 0;
    world.speed = PLANE.startSpeed;
    world.timeLeft = GAME.timeLimit;
    world.score = 0;
    world.ringsPassed = 0;
    world.lives = GAME.lives;
    world.invulnerable = 0;
    world.flash = 0;
    world.warned = false;
    world.elapsed = 0;
    world.messages = [];
    buildClouds();
  }

  function say(text, seconds = 1.6) {
    world.messages.push({ text, ttl: seconds });
  }

  function nextRing() {
    return world.ringsPassed < RINGS.length ? RINGS[world.ringsPassed] : null;
  }

  // One fixed step of the simulation. `input` is { steer, pitch, throttle }
  // in [-1, 1]. Returns a bitmask of EVENT_* for sounds and screens.
  function step(dt, input) {
    if (world.status !== 'fly') return EVENT_NONE;
    let events = EVENT_NONE;
    world.elapsed += dt;

    // Banking: the roll eases toward what the stick asks for, and the
    // heading follows the bank. Level flight slowly straightens the plane.
    const targetBank = input.steer * PLANE.maxBank;
    world.bank += (targetBank - world.bank) * Math.min(1, dt * 5);
    world.heading += (world.bank / PLANE.maxBank) * PLANE.turnRate * dt;
    if (world.heading < 0) world.heading += 360;
    if (world.heading >= 360) world.heading -= 360;

    // Sideways drift follows the bank, so a turn actually moves the plane
    // across the course line.
    world.lateral += (world.bank / PLANE.maxBank) * PLANE.lateralSpeed * dt;
    world.lateral = Math.max(-PLANE.lateralRange, Math.min(PLANE.lateralRange, world.lateral));

    // Pitch climbs and dives; with no input the nose settles and the plane
    // sinks gently, so the player must keep flying it.
    world.alt += input.pitch * PLANE.climbRate * dt - PLANE.sinkRate * dt * (input.pitch === 0 ? 1 : 0.25);
    world.alt = Math.max(0, Math.min(PLANE.maxAlt, world.alt));

    // Throttle: the speed chases the stick, and drifts back to cruise
    // when the player leaves it alone.
    if (input.throttle !== 0) {
      world.speed += input.throttle * PLANE.throttleStep * dt;
    } else {
      world.speed += (PLANE.startSpeed - world.speed) * Math.min(1, dt * 0.6);
    }
    world.speed = Math.max(PLANE.minSpeed, Math.min(PLANE.maxSpeed, world.speed));

    // Forward motion: a knot is a nautical mile an hour, times the pace.
    world.dist += (world.speed * dt) / 3600 * PACE;
    world.timeLeft -= dt;

    if (world.invulnerable > 0) world.invulnerable -= dt;
    if (world.flash > 0) world.flash -= dt;
    for (let i = world.messages.length - 1; i >= 0; i -= 1) {
      world.messages[i].ttl -= dt;
      if (world.messages[i].ttl <= 0) world.messages.splice(i, 1);
    }
    for (const cloud of world.clouds) {
      cloud.x -= cloud.drift * dt * (0.4 + world.speed / 400);
      if (cloud.x < -200) {
        cloud.x = 1480;
        cloud.y = 30 + ((cloud.y * 7 + 53) % 230);
      }
    }

    // The next ring: once the plane flies past its line, judge the pass by
    // how close it came in both axes.
    const ring = nextRing();
    if (ring && world.dist >= ring.dist) {
      const lateralFt = (world.lateral - ring.lateral) * FT_PER_NM;
      const verticalFt = world.alt - ring.alt;
      const inside =
        (lateralFt / (RING_LATERAL * FT_PER_NM)) ** 2 + (verticalFt / RING_VERTICAL) ** 2 <= 1;
      if (inside) {
        world.ringsPassed += 1;
        world.score += GAME.ringPoints;
        world.timeLeft += GAME.ringTimeBonus;
        world.flash = 0.4;
        say(`CINCIN ${world.ringsPassed}/8  +${GAME.ringPoints}  (+${GAME.ringTimeBonus} detik)`);
        events |= EVENT_RING;
        if (world.ringsPassed >= RINGS.length) {
          world.status = 'done';
          world.won = true;
          say('MISI SELESAI — SEMUA CINCIN DILEWATI!', 4);
          events |= EVENT_WIN;
          return events;
        }
      } else {
        say('CINCIN TERLEWAT — TERBANG LEBIH TEPAT!', 1.4);
        world.ringsPassed += 1;
        if (world.ringsPassed >= RINGS.length) {
          world.status = 'done';
          world.won = false;
          events |= EVENT_LOSE;
          return events;
        }
      }
    }

    // The sea: below the safe floor the plane splashes. A life is lost and
    // the plane restarts just behind the next ring; no lives left ends it.
    if (world.alt <= PLANE.minSafeAlt && world.invulnerable <= 0) {
      world.lives -= 1;
      events |= EVENT_CRASH;
      if (world.lives <= 0) {
        world.status = 'done';
        world.won = false;
        say('PESAWAT JATUH KE LAUT!', 4);
        events |= EVENT_LOSE;
        return events;
      }
      const coming = nextRing();
      world.dist = coming ? Math.max(0, coming.dist - 2) : Math.max(0, world.dist - 2);
      world.lateral = coming ? coming.lateral : 0;
      world.alt = 900;
      world.speed = PLANE.startSpeed;
      world.bank = 0;
      world.heading = 90;
      world.invulnerable = GAME.invulnerable;
      say(`JATUH! SISA ${world.lives} NYAWA`, 2);
    }

    // The low-altitude alarm: once per descent below the warning line.
    if (world.alt < WARN_ALT && !world.warned) {
      world.warned = true;
      events |= EVENT_WARN;
      say('AWAS — TERLALU RENDAH!', 1.6);
    } else if (world.alt > WARN_ALT + 150) {
      world.warned = false;
    }

    // The clock: no time left ends the mission, win or lose by the rings.
    if (world.timeLeft <= 0) {
      world.timeLeft = 0;
      world.status = 'done';
      world.won = world.ringsPassed >= RINGS.length;
      say(world.won ? 'MISI SELESAI!' : 'WAKTU HABIS!', 4);
      events |= EVENT_LOSE;
      return events;
    }

    return events;
  }

  reset(seed);
  return { state: world, reset, step, nextRing, say, runway: RUNWAY };
}
