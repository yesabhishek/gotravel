"use client";

import { useEffect, useRef } from "react";
import { geoCircle, geoDistance, geoInterpolate, geoPath, geoProjection } from "d3-geo";
import { feature, mesh, neighbors } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import world from "world-atlas/countries-110m.json";
import type { Pick } from "@/lib/score";
import type { City } from "@/lib/types";

const topo = world as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>;
const COUNTRIES = feature(topo, topo.objects.countries).features;
const OUTLINES = mesh(topo, topo.objects.countries);
const COLORS = 6;

/** Countries grouped by colour so that no two neighbours match, using each colour about equally. */
const TINTS = (() => {
  const touching = neighbors(topo.objects.countries.geometries);
  const groups: (typeof COUNTRIES)[] = Array.from({ length: COLORS }, () => []);
  const tint: number[] = [];
  COUNTRIES.forEach((country, i) => {
    const taken = new Set(touching[i].map((n) => tint[n]));
    const free = groups.map((_, c) => c).filter((c) => !taken.has(c));
    tint[i] = free.sort((a, b) => groups[a].length - groups[b].length)[0] ?? 0;
    groups[tint[i]].push(country);
  });
  return groups.map((features) => ({ type: "FeatureCollection" as const, features }));
})();

const MAP_NAMES: Record<string, string> = { "Türkiye": "Turkey", "United States": "United States of America" };
/** Tiny places such as Singapore or Malta are not on this map, so this can be undefined. */
const shapeOf = (country: string) => COUNTRIES.find((c) => c.properties.name === (MAP_NAMES[country] ?? country));

const DEG = 180 / Math.PI;
const FLY_MS = 1900;
const PLANE_MS = 1100;
const RING_HOURS = [3, 6, 9, 12, 15];
const ringRadius = (hours: number) => ((hours - 0.6) * 850) / 111.19;
const PLANE = "M11 0 3 -1.6 -1.5 -9 -4 -9 -1.8 -1.7 -7 -1.3 -9 -4 -10.5 -4 -9.4 0 -10.5 4 -9 4 -7 1.3 -1.8 1.7 -4 9 -1.5 9 3 1.6Z";

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/**
 * One family of azimuthal projections. At flat = 0 this is a globe seen from
 * space. At flat = 1 distances and directions from the centre are true, so the
 * globe can peel open into a map of "how far is everything from me".
 * `reach` is how many degrees from the centre the edge of the disc shows.
 */
function peel(flat: number, reach: number) {
  const a = 1 - flat;
  const theta = reach / DEG;
  const edge = a > 1e-3 ? Math.sin(a * theta) : theta;
  return (lambda: number, phi: number): [number, number] => {
    const c = Math.acos(clamp(Math.cos(lambda) * Math.cos(phi), -1, 1));
    const s = Math.sin(c);
    const r = a > 1e-3 ? Math.sin(a * c) : c;
    const k = (s < 1e-6 ? (a > 1e-3 ? a : 1) : r / s) / edge;
    return [k * Math.cos(phi) * Math.sin(lambda), k * Math.sin(phi)];
  };
}

type Point = [number, number];
type Ray = { country: string; to: Point; grow: number; wait: number; live: boolean };

type Props = {
  origin: City | null;
  picks: Pick[];
  activeId: string | null;
  spinning: boolean;
  onHover: (id: string | null) => void;
  onSelect: (id: string) => void;
};

export function Globe({ origin, picks, activeId, spinning, onHover, onSelect }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const homePin = useRef<HTMLDivElement>(null);
  const pins = useRef(new Map<string, HTMLButtonElement>());

  // Everything the animation loop reads. React writes to it from effects only.
  const scene = useRef({
    home: null as Point | null,
    center: [60, 18] as Point,
    offset: [0, 0] as Point,
    velocity: [0, 0] as Point,
    dragging: false,
    flat: 0,
    reach: 90,
    reachTo: 90,
    fly: null as null | { from: Point; to: Point; flat: number; reach: number; start: number },
    rays: new Map<string, Ray>(),
    active: null as string | null,
    planeStart: 0,
    spinning: false,
    dirty: true,
  });

  useEffect(() => {
    const s = scene.current;
    if (!origin) return;
    const to: Point = [origin.lon, origin.lat];
    s.fly = { from: [s.center[0] + s.offset[0], clamp(s.center[1] + s.offset[1], -85, 85)], to, flat: s.flat, reach: s.reach, start: performance.now() };
    s.offset = [0, 0];
    s.velocity = [0, 0];
    s.home = to;
    s.reachTo = 125;
    s.rays.clear();
  }, [origin]);

  useEffect(() => {
    const s = scene.current;
    s.dirty = true;
    const ids = new Set(picks.map((p) => p.dest.id));
    for (const [id, ray] of s.rays) if (!ids.has(id)) s.rays.set(id, { ...ray, live: false });
    if (!origin || !picks.length) return;

    const farthest = Math.max(...picks.map((p) => p.km)) / 111.19;
    s.reachTo = clamp(farthest * 1.13, 32, 172);

    const landing = s.fly ? Math.max(0, FLY_MS * 0.72 - (performance.now() - s.fly.start)) : 0;
    const nearestFirst = [...picks].sort((a, b) => a.km - b.km);
    nearestFirst.forEach(({ dest }, i) => {
      const old = s.rays.get(dest.id);
      if (old) s.rays.set(dest.id, { ...old, live: true });
      else s.rays.set(dest.id, { country: dest.country, to: [dest.lon, dest.lat], grow: 0, wait: landing + i * 45, live: true });
    });
  }, [origin, picks]);

  useEffect(() => {
    const s = scene.current;
    s.active = activeId;
    s.spinning = spinning;
    s.planeStart = performance.now();
    s.dirty = true;
  }, [activeId, spinning]);

  useEffect(() => {
    const s = scene.current;
    const box = wrap.current!;
    const el = canvas.current!;
    const ctx = el.getContext("2d")!;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const css = getComputedStyle(document.documentElement);
    const color = (name: string) => css.getPropertyValue(name).trim();
    const [sea, ink, pin, paper, blue] = ["--sea", "--ink", "--pin", "--paper", "--blue"].map(color);
    const tints = TINTS.map((shape, i) => ({ shape, fill: color(`--land-${i + 1}`) }));
    const font = getComputedStyle(box).fontFamily;
    const planeShape = new Path2D(PLANE);
    let size = 0;
    let frame = 0;
    let last = performance.now();

    const resize = new ResizeObserver(([entry]) => {
      size = entry.contentRect.width;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      el.width = el.height = Math.round(size * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      s.dirty = true;
    });
    resize.observe(box);

    function step(now: number) {
      const dt = Math.min(1, (now - last) / 1000);
      last = now;
      let moving = s.dirty || s.dragging;
      s.dirty = false;

      if (s.fly) {
        const t = still.matches ? 1 : Math.min(1, (now - s.fly.start) / FLY_MS);
        const e = ease(t);
        s.center = geoInterpolate(s.fly.from, s.fly.to)(e);
        s.flat = lerp(s.fly.flat, 1, e);
        s.reach = lerp(s.fly.reach, s.reachTo, e);
        if (t === 1) s.fly = null;
        moving = true;
      } else if (s.home) {
        // Dragged maps drift back home, and the edge follows the farthest pick.
        if (!s.dragging && (Math.abs(s.offset[0]) > 0.02 || Math.abs(s.offset[1]) > 0.02)) {
          const k = still.matches ? 0 : Math.exp(-dt * 5);
          s.offset = [s.offset[0] * k, s.offset[1] * k];
          moving = true;
        }
        if (Math.abs(s.reach - s.reachTo) > 0.05) {
          s.reach = still.matches ? s.reachTo : lerp(s.reachTo, s.reach, Math.exp(-dt * 5));
          moving = true;
        }
      } else if (!s.dragging && !still.matches) {
        const k = Math.exp(-dt * 2.2);
        s.velocity = [s.velocity[0] * k, s.velocity[1] * k];
        s.center = [
          s.center[0] + (s.velocity[0] - 7) * dt,
          clamp(lerp(18, s.center[1], Math.exp(-dt * 0.8)) + s.velocity[1] * dt, -80, 80),
        ];
        moving = true;
      }

      for (const [id, ray] of s.rays) {
        if (ray.wait > 0 && ray.live && !still.matches) {
          ray.wait -= dt * 1000;
          moving = true;
          continue;
        }
        const goal = ray.live ? 1 : 0;
        if (Math.abs(goal - ray.grow) > 0.002) {
          ray.grow = still.matches ? goal : lerp(goal, ray.grow, Math.exp(-dt * 7));
          moving = true;
        } else ray.grow = goal;
        if (!ray.live && ray.grow === 0) s.rays.delete(id);
      }
      if (s.active && now - s.planeStart < PLANE_MS + 100) moving = true;

      if (moving && size) draw(now);
      frame = requestAnimationFrame(step);
    }

    function draw(now: number) {
      const mid = size / 2;
      const R = mid - 2;
      const view: Point = [s.center[0] + s.offset[0], clamp(s.center[1] + s.offset[1], -89, 89)];
      const projection = geoProjection(peel(s.flat, s.reach))
        .scale(R).translate([mid, mid]).rotate([-view[0], -view[1]]).clipAngle(s.reach - 0.01).precision(0.4);
      const path = geoPath(projection, ctx);
      const trace = (shape: Parameters<typeof path>[0]) => { ctx.beginPath(); path(shape); };

      ctx.clearRect(0, 0, size, size);
      ctx.save();
      ctx.beginPath();
      ctx.arc(mid, mid, R, 0, 7);
      ctx.fillStyle = sea;
      ctx.fill();
      ctx.clip();

      for (const { shape, fill } of tints) {
        trace(shape);
        ctx.fillStyle = fill;
        ctx.fill();
      }
      const lit = s.active && shapeOf(s.rays.get(s.active)?.country ?? "");
      if (lit) {
        trace(lit);
        ctx.fillStyle = blue;
        ctx.fill();
      }
      trace(OUTLINES);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 0.6;
      ctx.stroke();

      if (s.home) {
        const { home } = s;
        // Flight-time rings
        ctx.globalAlpha = s.flat;
        for (const hours of RING_HOURS) {
          const radius = ringRadius(hours);
          if (radius > s.reach * 0.97) break;
          trace(geoCircle().center(home).radius(radius).precision(3)());
          ctx.strokeStyle = ink;
          ctx.globalAlpha = 0.22 * s.flat;
          ctx.lineWidth = 1;
          ctx.setLineDash([2, 5]);
          ctx.stroke();
          ctx.setLineDash([]);
          const at = projection([home[0], home[1] - radius]);
          if (at && home[1] - radius > -90) {
            ctx.globalAlpha = s.flat;
            ctx.font = `600 12px ${font}`;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.lineWidth = 4;
            ctx.lineJoin = "round";
            ctx.strokeStyle = sea;
            ctx.strokeText(`${hours} h`, at[0], at[1]);
            ctx.fillStyle = ink;
            ctx.fillText(`${hours} h`, at[0], at[1]);
          }
        }

        // Rays to each pick
        for (const [id, ray] of s.rays) {
          if (ray.grow <= 0.001 || id === s.active) continue;
          trace({ type: "LineString", coordinates: [home, geoInterpolate(home, ray.to)(ray.grow)] });
          ctx.globalAlpha = s.active ? 0.25 : 0.65;
          ctx.strokeStyle = pin;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
        ctx.globalAlpha = 1;

        const chosen = s.active ? s.rays.get(s.active) : null;
        if (chosen && chosen.wait <= 0) {
          const t = s.spinning || still.matches ? 1 : clamp((now - s.planeStart) / PLANE_MS, 0, 1);
          const e = ease(t);
          const along = geoInterpolate(home, chosen.to);
          trace({ type: "LineString", coordinates: [home, along(e)] });
          ctx.strokeStyle = ink;
          ctx.lineWidth = 3;
          ctx.lineCap = "round";
          ctx.stroke();
          const here = projection(along(e));
          const back = projection(along(Math.max(0, e - 0.02)));
          if (t < 1 && t > 0.02 && here && back) {
            ctx.save();
            ctx.translate(here[0], here[1]);
            ctx.rotate(Math.atan2(here[1] - back[1], here[0] - back[0]));
            const scale = 1.1 + Math.sin(e * Math.PI) * 0.9;
            ctx.scale(scale, scale);
            ctx.fillStyle = ink;
            ctx.strokeStyle = paper;
            ctx.lineWidth = 1.5;
            ctx.stroke(planeShape);
            ctx.fill(planeShape);
            ctx.restore();
          }
        }
      }
      ctx.restore();
      placePins(projection, view);
    }

    function placePins(projection: ReturnType<typeof geoProjection>, view: Point) {
      const visible = (p: Point) => geoDistance(p, view) * DEG < s.reach;
      if (homePin.current && s.home) {
        const [x, y] = projection(s.home)!;
        homePin.current.style.transform = `translate(${x}px, ${y}px)`;
        homePin.current.style.opacity = String(visible(s.home) ? clamp(s.flat * 3 - 2, 0, 1) : 0);
      }
      const spots: { el: HTMLButtonElement; x: number; y: number; grow: number }[] = [];
      for (const [id, pinEl] of pins.current) {
        const ray = s.rays.get(id);
        const at = ray && ray.grow > 0.3 && visible(ray.to) ? projection(ray.to) : null;
        pinEl.style.visibility = at ? "visible" : "hidden";
        if (at) spots.push({ el: pinEl, x: at[0], y: at[1], grow: clamp((ray!.grow - 0.3) / 0.65, 0, 1) });
      }
      // Nudge crowded pins apart so every number stays readable.
      const gap = size < 460 ? 19 : 25;
      for (let pass = 0; pass < 8; pass++) {
        for (let i = 0; i < spots.length; i++) {
          for (let j = i + 1; j < spots.length; j++) {
            const a = spots[i], b = spots[j];
            const dx = b.x - a.x, dy = b.y - a.y;
            const dist = Math.hypot(dx, dy) || 0.01;
            if (dist >= gap) continue;
            const push = (gap - dist) / 2 / dist;
            a.x -= dx * push; a.y -= dy * push;
            b.x += dx * push; b.y += dy * push;
          }
        }
      }
      for (const { el: pinEl, x, y, grow } of spots) {
        pinEl.style.transform = `translate(${x}px, ${y}px) scale(${grow})`;
      }
    }

    // Drag to spin the globe, or to peek around the map.
    let grab: { x: number; y: number; time: number } | null = null;
    const down = (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest("button")) return;
      grab = { x: e.clientX, y: e.clientY, time: performance.now() };
      s.dragging = true;
      box.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!grab) return;
      const perPx = s.reach / (size / 2) * (s.home ? 1 : 0.7);
      const now = performance.now();
      const dx = -(e.clientX - grab.x) * perPx;
      const dy = (e.clientY - grab.y) * perPx;
      const secs = Math.max(0.008, (now - grab.time) / 1000);
      if (s.home) s.offset = [s.offset[0] + dx, clamp(s.offset[1] + dy, -80, 80)];
      else {
        s.center = [s.center[0] + dx, clamp(s.center[1] + dy, -80, 80)];
        s.velocity = [clamp(dx / secs, -240, 240), clamp(dy / secs, -120, 120)];
      }
      grab = { x: e.clientX, y: e.clientY, time: now };
    };
    const up = () => { grab = null; s.dragging = false; };
    box.addEventListener("pointerdown", down);
    box.addEventListener("pointermove", move);
    box.addEventListener("pointerup", up);
    box.addEventListener("pointercancel", up);

    frame = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      box.removeEventListener("pointerdown", down);
      box.removeEventListener("pointermove", move);
      box.removeEventListener("pointerup", up);
      box.removeEventListener("pointercancel", up);
    };
  }, []);

  return (
    <div className="globe" ref={wrap}>
      <canvas ref={canvas} aria-hidden="true" />
      {origin && (
        <div className="home-pin" ref={homePin} aria-hidden="true">
          <i />
          <span>{origin.name}</span>
        </div>
      )}
      {/* The list holds the same information, so these stay out of the tab order. */}
      <div aria-hidden="true">
        {picks.map(({ dest }, i) => (
          <button
            key={dest.id}
            type="button"
            tabIndex={-1}
            className="pin"
            data-active={dest.id === activeId || undefined}
            ref={(node) => {
              if (node) pins.current.set(dest.id, node);
              return () => { pins.current.delete(dest.id); };
            }}
            onPointerEnter={(e) => e.pointerType === "mouse" && onHover(dest.id)}
            onPointerLeave={() => onHover(null)}
            onClick={() => onSelect(dest.id)}
          >
            <b>{i + 1}</b>
            <span>{dest.city}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
