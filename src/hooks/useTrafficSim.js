import { useEffect, useRef, useState } from 'react';

const NORMAL_RATE = 5;
const RUSH_RATE = 19;
const RUSH_SECONDS = 8;
const WORK_PER_SECOND = 4;
const MAX_PER_SERVER = 7;
const RESTART_SECONDS = 6;
const BOOT_SECONDS = 1.2;
const LEG_SECONDS = 0.75;

const NAMES = ['A', 'B', 'C', 'D'];
const STANDBY = 3;

function createState() {
  return {
    servers: NAMES.map((name, i) => ({
      name,
      status: i === STANDBY ? 'standby' : 'on',
      queue: 0,
      incoming: 0,
      work: 0,
      timer: 0,
      quiet: 0,
    })),
    dots: [],
    waiting: 0,
    created: 0,
    saved: 0,
    rerouted: 0,
    rush: 0,
    spawn: 0,
    message: 'All servers are running. Switch one off and see what happens.',
  };
}

const isOn = (server) => server.status === 'on';

function nextServer(state) {
  let best = -1;
  let bestLoad = MAX_PER_SERVER;
  state.servers.forEach((server, i) => {
    const load = server.queue + server.incoming;
    if (isOn(server) && load < bestLoad) {
      best = i;
      bestLoad = load;
    }
  });
  return best;
}

function step(state, dt) {
  const { servers } = state;

  state.rush = Math.max(0, state.rush - dt);
  state.spawn += dt * (state.rush > 0 ? RUSH_RATE : NORMAL_RATE);
  while (state.spawn >= 1) {
    state.spawn -= 1;
    state.created += 1;
    state.dots.push({ leg: 'arrive', t: 0, server: -1 });
  }

  servers.forEach((server, i) => {
    if (server.status === 'off' || server.status === 'starting') {
      server.timer -= dt;
      if (server.timer <= 0) {
        server.status = 'on';
        server.quiet = 0;
        state.message =
          i === STANDBY
            ? 'Spare server D has joined to handle the extra customers.'
            : `Server ${server.name} restarted by itself and is taking orders again.`;
      }
      return;
    }
    if (server.status !== 'on') return;

    if (server.queue > 0) {
      server.work += dt * WORK_PER_SECOND;
      while (server.work >= 1 && server.queue > 0) {
        server.work -= 1;
        server.queue -= 1;
        state.dots.push({ leg: 'save', t: 0, server: i });
      }
    } else {
      server.work = 0;
    }

    if (i === STANDBY) {
      const needed =
        state.rush > 0 || state.waiting > 0 || servers.filter(isOn).length < 4;
      server.quiet = needed ? 0 : server.quiet + dt;
      if (server.quiet > 3 && server.queue + server.incoming === 0) {
        server.status = 'standby';
        state.message = 'Things are calm again, so spare server D went back.';
      }
    }
  });

  const spare = servers[STANDBY];
  if (spare.status === 'standby' && state.waiting > 5) {
    spare.status = 'starting';
    spare.timer = BOOT_SECONDS;
  }

  state.dots = state.dots.filter((dot) => {
    dot.t += dt / LEG_SECONDS;
    if (dot.t < 1) return true;
    if (dot.leg === 'arrive' || dot.leg === 'return') state.waiting += 1;
    if (dot.leg === 'send') {
      servers[dot.server].incoming -= 1;
      servers[dot.server].queue += 1;
    }
    if (dot.leg === 'save') state.saved += 1;
    return false;
  });

  while (state.waiting > 0) {
    const target = nextServer(state);
    if (target < 0) break;
    state.waiting -= 1;
    servers[target].incoming += 1;
    state.dots.push({ leg: 'send', t: 0, server: target });
  }
}

function switchOff(state, index) {
  const server = state.servers[index];
  state.dots.forEach((dot) => {
    if (dot.leg === 'send' && dot.server === index) {
      dot.leg = 'return';
      dot.t = 1 - dot.t;
      state.rerouted += 1;
    }
  });
  for (let i = 0; i < server.queue; i += 1) {
    state.dots.push({ leg: 'return', t: -i * 0.12, server: index });
  }
  state.rerouted += server.queue;
  Object.assign(server, {
    status: 'off',
    timer: RESTART_SECONDS,
    queue: 0,
    incoming: 0,
    work: 0,
  });
  const running = state.servers.filter(isOn).length;
  state.message =
    running === 0
      ? 'Every server is down. Orders are waiting safely until one restarts.'
      : `Server ${server.name} is down. Its orders moved to the ${
          running === 1 ? 'server still running' : 'other servers'
        }.`;
}

function snapshot(state) {
  const held =
    state.dots.length +
    state.waiting +
    state.servers.reduce((sum, server) => sum + server.queue, 0);
  return {
    servers: state.servers.map((server) => ({
      name: server.name,
      status: server.status,
      load: Math.min(1, (server.queue + server.incoming) / MAX_PER_SERVER),
      seconds: Math.ceil(server.timer),
    })),
    saved: state.saved,
    waiting: state.waiting,
    rerouted: state.rerouted,
    lost: state.created - state.saved - held,
    rush: state.rush > 0,
    message: state.message,
  };
}

function draw(canvas, stage, state, showDots) {
  const box = stage.getBoundingClientRect();
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const width = Math.round(box.width * ratio);
  const height = Math.round(box.height * ratio);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const centre = (name) => {
    const r = stage.querySelector(`[data-node="${name}"]`);
    const b = r.getBoundingClientRect();
    return [b.left - box.left + b.width / 2, b.top - box.top + b.height / 2];
  };
  const customers = centre('customers');
  const controller = centre('controller');
  const orders = centre('orders');
  const servers = NAMES.map((name) => centre(name));

  const ctx = canvas.getContext('2d');
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, box.width, box.height);
  ctx.lineWidth = 2;

  const line = (a, b, live) => {
    ctx.strokeStyle = live ? '#5b6478' : '#333b4d';
    ctx.setLineDash(live ? [] : [4, 6]);
    ctx.beginPath();
    ctx.moveTo(...a);
    ctx.lineTo(...b);
    ctx.stroke();
  };
  line(customers, controller, true);
  servers.forEach((point, i) => {
    const live = isOn(state.servers[i]);
    line(controller, point, live);
    line(point, orders, live);
  });
  ctx.setLineDash([]);
  if (!showDots) return;

  const routes = {
    arrive: () => [customers, controller],
    send: (dot) => [controller, servers[dot.server]],
    return: (dot) => [servers[dot.server], controller],
    save: (dot) => [servers[dot.server], orders],
  };
  const colours = {
    arrive: '#ffffff',
    send: '#cefd10',
    return: '#ff6fae',
    save: '#22d3ee',
  };
  state.dots.forEach((dot) => {
    if (dot.t < 0) return;
    const [a, b] = routes[dot.leg](dot);
    ctx.fillStyle = colours[dot.leg];
    ctx.beginPath();
    ctx.arc(
      a[0] + (b[0] - a[0]) * dot.t,
      a[1] + (b[1] - a[1]) * dot.t,
      dot.leg === 'return' ? 6 : 5,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  });
}

export function useTrafficSim() {
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const sim = useRef(null);
  sim.current ??= createState();
  const [view, setView] = useState(() => snapshot(sim.current));

  useEffect(() => {
    const stage = stageRef.current;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let last = 0;
    let published = 0;

    function tick(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      step(sim.current, dt);
      draw(canvasRef.current, stage, sim.current, !reduced.matches);
      if (now - published > 200) {
        published = now;
        setView(snapshot(sim.current));
      }
      frame = requestAnimationFrame(tick);
    }

    // Only runs while the section is on screen.
    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry.isIntersecting) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    });
    observer.observe(stage);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  function toggleServer(index) {
    const server = sim.current.servers[index];
    if (server.status === 'on') switchOff(sim.current, index);
    else if (server.status === 'off') server.timer = 0;
    setView(snapshot(sim.current));
  }

  function startRush() {
    sim.current.rush = RUSH_SECONDS;
    sim.current.message =
      'Festival rush! Almost four times the usual customers are arriving.';
    setView(snapshot(sim.current));
  }

  return { stageRef, canvasRef, view, toggleServer, startRush };
}
