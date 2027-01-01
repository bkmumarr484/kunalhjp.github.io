/* HIDE & HUNT — Intelligent AI Bots (Hiders & Seekers) */
window.HHBots = (function () {
  const NAMES = ['Aarav', 'Mira', 'Kabir', 'Zoya', 'Rohan', 'Anaya', 'Vikram', 'Nisha', 'Dev', 'Tara'];

  function pickName(used) {
    for (const n of NAMES) {
      if (!used.has(n)) { used.add(n); return `${n} (AI)`; }
    }
    return `Bot ${Math.floor(Math.random() * 90 + 10)}`;
  }

  function createBotState(id, name, team, avatarIdx, spawnPos) {
    return {
      id,
      name,
      isBot: true,
      team,
      avatarIdx,
      alive: true,
      pos: new THREE.Vector3(spawnPos[0], spawnPos[1], spawnPos[2]),
      vel: new THREE.Vector3(),
      rotY: Math.random() * Math.PI * 2,
      speed: 0,
      grounded: true,
      crouching: false,
      propType: null,
      propVariant: 0,
      propLocked: false,
      propRotY: 0,
      // AI internals
      target: null,
      thinkTimer: 0.4 + Math.random() * 1.2,
      hideTimer: 0,
      stuckTimer: 0,
      lastX: spawnPos[0],
      lastZ: spawnPos[2],
      shootCooldown: 1.8 + Math.random() * 1.2,
      tauntTimer: 16 + Math.random() * 20,
      suspicion: 0,
      score: 0
    };
  }

  function updateHiderBot(bot, dt, ctx) {
    if (!bot.alive) return;
    const { map, phase, moveEntity, onBotTransform, onBotTaunt, seekers } = ctx;

    bot.thinkTimer -= dt;
    bot.tauntTimer -= dt;

    // Pick a prop early in prep phase that exists naturally in this map
    if (!bot.propType && (phase === 'prep' || bot.hideTimer > 2)) {
      const pool = map.props.length > 0 ? map.props : [];
      if (pool.length > 0) {
        // Prefer natural medium/small props for sneaky hiding
        const nice = pool.filter(p => p.meta.r <= 0.65);
        const pick = (nice.length ? nice : pool)[Math.floor(Math.random() * (nice.length ? nice.length : pool.length))];
        bot.propType = pick.type;
        bot.propVariant = pick.variant || 0;
        bot.propRotY = Math.round(Math.random() * 3) * (Math.PI / 2);
        onBotTransform(bot, bot.propType, bot.propVariant);
      }
    }

    // If a seeker gets dangerously close while unlocked or moving, try to flee!
    let danger = null;
    if (phase === 'hunt') {
      for (const s of seekers) {
        if (!s.alive) continue;
        const d = Math.hypot(s.pos.x - bot.pos.x, s.pos.z - bot.pos.z);
        if (d < 4.2 && !bot.propLocked) { danger = s; break; }
      }
    }

    if (danger) {
      const dx = bot.pos.x - danger.pos.x, dz = bot.pos.z - danger.pos.z;
      const len = Math.hypot(dx, dz) || 1;
      moveEntity(bot, (dx / len) * 5.2, (dz / len) * 5.2, dt);
      bot.rotY = Math.atan2(dx, dz);
      bot.speed = 5.2;
      return;
    }

    if (!bot.propLocked) {
      if (!bot.target || bot.thinkTimer <= 0) {
        // Pick a room spot near props to blend in!
        if (map.props.length && Math.random() < 0.72) {
          const p = map.props[Math.floor(Math.random() * map.props.length)];
          const ang = Math.random() * Math.PI * 2;
          const dist = 1.4 + Math.random() * 1.6;
          bot.target = { x: p.x + Math.cos(ang) * dist, z: p.z + Math.sin(ang) * dist, lockWhenDone: true };
        } else if (map.waypoints.length) {
          const wp = map.waypoints[Math.floor(Math.random() * map.waypoints.length)];
          bot.target = { x: wp[0] + (Math.random() - 0.5) * 2.5, z: wp[2] + (Math.random() - 0.5) * 2.5, lockWhenDone: false };
        }
        bot.thinkTimer = 3.5 + Math.random() * 3;
      }

      if (bot.target) {
        const dx = bot.target.x - bot.pos.x, dz = bot.target.z - bot.pos.z;
        const d = Math.hypot(dx, dz);
        if (d < 0.9) {
          bot.speed = 0;
          if (bot.target.lockWhenDone && bot.propType) {
            bot.propLocked = true;
            bot.hideTimer = 22 + Math.random() * 28;
          }
          bot.target = null;
        } else {
          const spd = phase === 'prep' ? 4.8 : 3.6;
          moveEntity(bot, (dx / d) * spd, (dz / d) * spd, dt);
          bot.rotY = Math.atan2(dx, dz);
          bot.speed = spd;
          bot.hideTimer += dt;
        }
      }
      // Stuck recovery
      const moved = Math.hypot(bot.pos.x - bot.lastX, bot.pos.z - bot.lastZ);
      bot.lastX = bot.pos.x; bot.lastZ = bot.pos.z;
      if (moved < 0.01 && bot.speed > 0.5) {
        bot.stuckTimer += dt;
        if (bot.stuckTimer > 1.2) {
          bot.stuckTimer = 0;
          bot.target = null;
          if (bot.propType) bot.propLocked = true;
        }
      } else {
        bot.stuckTimer = 0;
      }
    } else {
      bot.speed = 0;
      bot.hideTimer -= dt;
      // Playful occasional whistle taunt during hunt
      if (phase === 'hunt' && bot.tauntTimer <= 0) {
        bot.tauntTimer = 24 + Math.random() * 26;
        if (onBotTaunt) onBotTaunt(bot);
      }
      // Occasionally relocate if bored
      if (phase === 'hunt' && bot.hideTimer <= 0) {
        bot.propLocked = false;
        bot.target = null;
      }
    }
  }

  function updateSeekerBot(bot, dt, ctx) {
    if (!bot.alive) return;
    const { map, phase, hiders, moveEntity, onBotShoot } = ctx;
    if (phase !== 'hunt') {
      bot.speed = 0;
      return;
    }

    bot.thinkTimer -= dt;
    bot.shootCooldown -= dt;

    // Look for visible nearby hiders (higher chance to spot if moving or untransformed!)
    let targetHider = null;
    let bestScore = 0;
    for (const h of hiders) {
      if (!h.alive) continue;
      const dist = Math.hypot(h.pos.x - bot.pos.x, h.pos.z - bot.pos.z);
      const dy = Math.abs(h.pos.y - bot.pos.y);
      if (dist > 14 || dy > 2.2) continue;

      let spotChance = 0;
      if (!h.propType) spotChance = 1.0; // Human form = obvious!
      else if (h.speed > 0.5) spotChance = 0.9; // Moving prop = very suspicious!
      else if (dist < 4.8) spotChance = 0.32; // Close inspection
      else if (dist < 9.5) spotChance = 0.14;

      if (spotChance > 0 && spotChance > bestScore) {
        bestScore = spotChance;
        targetHider = h;
      }
    }

    if (targetHider) {
      const dx = targetHider.pos.x - bot.pos.x;
      const dz = targetHider.pos.z - bot.pos.z;
      const dist = Math.hypot(dx, dz) || 1;
      bot.rotY = Math.atan2(dx, dz);

      if (dist > 3.2) {
        const spd = 4.9;
        moveEntity(bot, (dx / dist) * spd, (dz / dist) * spd, dt);
        bot.speed = spd;
      } else {
        bot.speed = 0;
      }

      if (bot.shootCooldown <= 0 && dist < 11.5) {
        bot.shootCooldown = 1.6 + Math.random() * 1.1;
        // Slight imperfection so hiders can still outsmart AI seekers!
        const accuracy = !targetHider.propType ? 0.85 : (targetHider.speed > 0.5 ? 0.65 : 0.32);
        const hit = Math.random() < accuracy;
        onBotShoot(bot, targetHider, hit);
      }
      return;
    }

    // Patrol waypoints naturally
    if (!bot.target || bot.thinkTimer <= 0) {
      if (map.waypoints.length) {
        const wp = map.waypoints[Math.floor(Math.random() * map.waypoints.length)];
        bot.target = { x: wp[0] + (Math.random() - 0.5) * 2.2, z: wp[2] + (Math.random() - 0.5) * 2.2 };
      }
      bot.thinkTimer = 4.5 + Math.random() * 3.5;
    }

    if (bot.target) {
      const dx = bot.target.x - bot.pos.x, dz = bot.target.z - bot.pos.z;
      const d = Math.hypot(dx, dz);
      if (d < 1.1) {
        // Pause & inspect suspicious props around
        bot.target = null;
        bot.speed = 0;
        bot.thinkTimer = 1.2 + Math.random() * 1.4;
      } else {
        const spd = 4.3;
        moveEntity(bot, (dx / d) * spd, (dz / d) * spd, dt);
        bot.rotY = Math.atan2(dx, dz);
        bot.speed = spd;
      }
    }

    // Stuck recovery
    const moved = Math.hypot(bot.pos.x - bot.lastX, bot.pos.z - bot.lastZ);
    bot.lastX = bot.pos.x; bot.lastZ = bot.pos.z;
    if (moved < 0.01 && bot.speed > 0.5) {
      bot.stuckTimer += dt;
      if (bot.stuckTimer > 1.3) {
        bot.stuckTimer = 0;
        bot.target = null;
      }
    } else {
      bot.stuckTimer = 0;
    }
  }

  return { pickName, createBotState, updateHiderBot, updateSeekerBot };
})();
