import React, { useEffect, useRef } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Flame,
  Hand,
} from 'lucide-react';
import {
  CarState,
  DriftSimulation,
  InputState,
  TelemetrySnapshot,
  TrackId,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  getTrackConfig,
} from '../physics/driftEngine';

interface DriftCanvasProps {
  simRef: React.MutableRefObject<DriftSimulation>;
  telemetry: TelemetrySnapshot;
  trackId: TrackId;
  showVectors: boolean;
  showGripCircle: boolean;
  showEffects: boolean;
  autoDemo: boolean;
  onManualInputStart: () => void;
  touchInputRef: React.MutableRefObject<InputState>;
  keyInputRef: React.MutableRefObject<InputState>;
}

export const DriftCanvas: React.FC<DriftCanvasProps> = ({
  simRef,
  telemetry,
  trackId,
  showVectors,
  showGripCircle,
  showEffects,
  autoDemo,
  onManualInputStart,
  touchInputRef,
  keyInputRef,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cameraRef = useRef({ x: WORLD_WIDTH / 2, y: WORLD_HEIGHT / 2, zoom: 11.5 });
  const shakeRef = useRef({ x: 0, y: 0 });
  const propsRef = useRef({
    trackId,
    showVectors,
    showGripCircle,
    showEffects,
    telemetry,
  });

  propsRef.current = {
    trackId,
    showVectors,
    showGripCircle,
    showEffects,
    telemetry,
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = parent.getBoundingClientRect();
      canvas.width = Math.max(320, Math.floor(rect.width * dpr));
      canvas.height = Math.max(260, Math.floor(rect.height * dpr));
    };

    resize();
    const observer = new ResizeObserver(resize);
    if (canvas.parentElement) observer.observe(canvas.parentElement);

    const drawArrow = (
      x1: number,
      y1: number,
      x2: number,
      y2: number,
      color: string,
      width: number,
      dashed = false,
      label?: string
    ) => {
      const len = Math.hypot(x2 - x1, y2 - y1);
      if (len < 0.35) return;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      if (dashed) ctx.setLineDash([0.55, 0.45]);

      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      ctx.setLineDash([]);
      const angle = Math.atan2(y2 - y1, x2 - x1);
      const headLen = Math.min(1.15, Math.max(0.55, len * 0.25));
      ctx.beginPath();
      ctx.moveTo(x2, y2);
      ctx.lineTo(
        x2 - headLen * Math.cos(angle - Math.PI / 6),
        y2 - headLen * Math.sin(angle - Math.PI / 6)
      );
      ctx.lineTo(
        x2 - headLen * Math.cos(angle + Math.PI / 6),
        y2 - headLen * Math.sin(angle + Math.PI / 6)
      );
      ctx.closePath();
      ctx.fill();

      if (label) {
        ctx.font = '600 1.45px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(label, x2 + Math.cos(angle) * 0.9, y2 + Math.sin(angle) * 0.9 - 0.3);
      }
      ctx.restore();
    };

    const drawCar = (car: CarState, isHandbraking: boolean, isBraking: boolean, isCounterSteering: boolean) => {
      ctx.save();
      ctx.translate(car.x, car.y);
      ctx.rotate(car.heading);

      // Soft ground shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.beginPath();
      ctx.roundRect(-2.2, -1.02, 4.45, 2.04, 0.42);
      ctx.fill();

      // Wheels (draw before body slightly protruding or tucked in wheel wells)
      const wheelW = 0.72;
      const wheelH = 0.28;
      const drawWheel = (wx: number, wy: number, angle: number, highlight: boolean) => {
        ctx.save();
        ctx.translate(wx, wy);
        ctx.rotate(angle);
        ctx.fillStyle = highlight ? '#38BDF8' : '#0F172A';
        ctx.strokeStyle = highlight ? '#BAE6FD' : '#334155';
        ctx.lineWidth = 0.06;
        ctx.beginPath();
        ctx.roundRect(-wheelW / 2, -wheelH / 2, wheelW, wheelH, 0.08);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      };

      // Rear wheels
      drawWheel(-1.35, -0.88, 0, isHandbraking);
      drawWheel(-1.35, 0.88, 0, isHandbraking);
      // Front steerable wheels
      drawWheel(1.32, -0.88, car.steerAngle, isCounterSteering);
      drawWheel(1.32, 0.88, car.steerAngle, isCounterSteering);

      // Car body chassis (sleek coupe silhouette)
      ctx.fillStyle = '#E2E8F0';
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 0.07;
      ctx.beginPath();
      ctx.roundRect(-2.15, -0.94, 4.3, 1.88, 0.36);
      ctx.fill();
      ctx.stroke();

      // Center racing stripe
      ctx.fillStyle = '#F97316';
      ctx.fillRect(-2.12, -0.18, 4.24, 0.36);

      // Hood vents
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.roundRect(0.85, -0.56, 0.65, 0.22, 0.05);
      ctx.roundRect(0.85, 0.34, 0.65, 0.22, 0.05);
      ctx.fill();

      // Cabin & windshield
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.roundRect(-1.05, -0.72, 1.8, 1.44, 0.22);
      ctx.fill();

      // Roof panel
      ctx.fillStyle = '#CBD5E1';
      ctx.beginPath();
      ctx.roundRect(-0.78, -0.6, 0.95, 1.2, 0.14);
      ctx.fill();

      // Rear wing
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.roundRect(-2.18, -0.96, 0.28, 1.92, 0.06);
      ctx.fill();

      // Headlights
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.roundRect(2.02, -0.76, 0.12, 0.34, 0.04);
      ctx.roundRect(2.02, 0.42, 0.12, 0.34, 0.04);
      ctx.fill();

      // Tail lights (glow brighter when braking or handbraking)
      const tailActive = isBraking || isHandbraking;
      ctx.fillStyle = tailActive ? '#EF4444' : '#7F1D1D';
      ctx.beginPath();
      ctx.roundRect(-2.15, -0.76, 0.1, 0.36, 0.03);
      ctx.roundRect(-2.15, 0.4, 0.1, 0.36, 0.03);
      ctx.fill();

      if (tailActive) {
        ctx.fillStyle = 'rgba(239, 68, 68, 0.28)';
        ctx.beginPath();
        ctx.arc(-2.2, -0.58, 0.55, 0, Math.PI * 2);
        ctx.arc(-2.2, 0.58, 0.55, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    };

    const render = () => {
      const sim = simRef.current;
      const { car } = sim;
      const {
        trackId: currentTrack,
        showVectors: vectorsOn,
        showGripCircle: gripOn,
        showEffects: effectsOn,
        telemetry: snap,
      } = propsRef.current;

      const w = canvas.width;
      const h = canvas.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      // Dynamic camera target & subtle speed/drift FOV zoom
      const baseZoom = Math.min(w, h) / (dpr * 44);
      const targetZoom = Math.max(8, Math.min(15.5, baseZoom * (1 - Math.min(0.16, snap.speedMs / 170))));
      const cam = cameraRef.current;
      const lookAheadX = car.x + car.vx * 0.22;
      const lookAheadY = car.y + car.vy * 0.22;
      cam.x += (lookAheadX - cam.x) * 0.14;
      cam.y += (lookAheadY - cam.y) * 0.14;
      cam.zoom += (targetZoom - cam.zoom) * 0.08;

      // Subtle camera shake when drifting hard (respects prefers-reduced-motion)
      if (!prefersReducedMotion && snap.state === 'DRIFTING' && effectsOn) {
        const shakeMag = Math.min(0.18, (Math.abs(snap.driftAngleDeg) / 60) * 0.12);
        shakeRef.current.x = (Math.random() - 0.5) * shakeMag;
        shakeRef.current.y = (Math.random() - 0.5) * shakeMag;
      } else {
        shakeRef.current.x = 0;
        shakeRef.current.y = 0;
      }

      // Clear background asphalt
      ctx.fillStyle = '#0D131E';
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.translate(w / 2, h / 2);
      const scale = cam.zoom * dpr;
      ctx.scale(scale, scale);
      ctx.translate(-(cam.x + shakeRef.current.x), -(cam.y + shakeRef.current.y));

      // Arena tarmac surface
      ctx.fillStyle = '#131B29';
      ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

      // Subtle 10m metric grid for unmistakable sense of speed & slide
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.07)';
      ctx.lineWidth = 0.08;
      ctx.beginPath();
      for (let gx = 0; gx <= WORLD_WIDTH; gx += 10) {
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, WORLD_HEIGHT);
      }
      for (let gy = 0; gy <= WORLD_HEIGHT; gy += 10) {
        ctx.moveTo(0, gy);
        ctx.lineTo(WORLD_WIDTH, gy);
      }
      ctx.stroke();

      // Track markings & clipping zones
      const worldCfg = getTrackConfig(currentTrack);
      const cx = WORLD_WIDTH / 2;
      const cy = WORLD_HEIGHT / 2;

      if (currentTrack === 'skidpad') {
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.14)';
        ctx.lineWidth = 0.35;
        ctx.setLineDash([1.6, 1.4]);
        ctx.beginPath();
        ctx.arc(cx - 26, cy, 24, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx + 26, cy, 24, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (currentTrack === 'hairpin') {
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.16)';
        ctx.lineWidth = 0.4;
        ctx.beginPath();
        ctx.moveTo(cx - 60, cy - 34);
        ctx.lineTo(cx + 32, cy - 34);
        ctx.arc(cx + 32, cy, 34, -Math.PI / 2, Math.PI / 2);
        ctx.lineTo(cx - 60, cy + 34);
        ctx.stroke();

        // Apex red/white curbing
        ctx.strokeStyle = 'rgba(249, 115, 22, 0.5)';
        ctx.lineWidth = 0.7;
        ctx.setLineDash([1.4, 1.4]);
        ctx.beginPath();
        ctx.arc(cx + 32, cy, 16, -Math.PI / 2, Math.PI / 2);
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        // Gymkhana slalom guide line
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.12)';
        ctx.lineWidth = 0.3;
        ctx.setLineDash([1.8, 1.8]);
        ctx.strokeRect(cx - 62, cy - 34, 124, 68);
        ctx.setLineDash([]);
      }

      // Clipping zone rings
      for (const zone of worldCfg.clipZones) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.18)';
        ctx.lineWidth = 0.25;
        ctx.beginPath();
        ctx.arc(zone.x, zone.y, zone.r, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Arena perimeter curbing
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 0.6;
      ctx.strokeRect(2, 2, WORLD_WIDTH - 4, WORLD_HEIGHT - 4);

      // Persistent rubber skid marks
      if (effectsOn && sim.skidMarks.length > 0) {
        ctx.lineCap = 'round';
        for (const seg of sim.skidMarks) {
          ctx.strokeStyle = `rgba(6, 9, 14, ${seg.alpha})`;
          ctx.lineWidth = seg.width;
          ctx.beginPath();
          ctx.moveTo(seg.x1, seg.y1);
          ctx.lineTo(seg.x2, seg.y2);
          ctx.stroke();
        }
      }

      // Cones
      for (const cone of worldCfg.cones) {
        ctx.fillStyle = '#F97316';
        ctx.beginPath();
        ctx.arc(cone.x, cone.y, 0.62, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#F8FAFC';
        ctx.beginPath();
        ctx.arc(cone.x, cone.y, 0.26, 0, Math.PI * 2);
        ctx.fill();
      }

      // Rear Grip Circle & Slip Envelope visualization
      if (gripOn) {
        const cosH = Math.cos(car.heading);
        const sinH = Math.sin(car.heading);
        const rearX = car.x - cosH * 1.38;
        const rearY = car.y - sinH * 1.38;

        const maxRadius = 2.6 * Math.max(0.35, snap.rearGripLimitNorm);
        ctx.save();
        ctx.strokeStyle = snap.state === 'DRIFTING' ? 'rgba(249, 115, 22, 0.65)' : 'rgba(16, 185, 129, 0.55)';
        ctx.lineWidth = 0.12;
        ctx.setLineDash([0.3, 0.25]);
        ctx.beginPath();
        ctx.arc(rearX, rearY, maxRadius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Filled current lateral load ratio
        const loadR = Math.min(maxRadius * 1.15, maxRadius * snap.rearLateralForceNorm);
        ctx.fillStyle =
          snap.rearLateralForceNorm >= 0.92
            ? 'rgba(249, 115, 22, 0.18)'
            : 'rgba(56, 189, 248, 0.14)';
        ctx.beginPath();
        ctx.arc(rearX, rearY, loadR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Car sprite
      const activeBrake = keyInputRef.current.brake > 0 || touchInputRef.current.brake > 0;
      const activeHandbrake =
        keyInputRef.current.handbrake || touchInputRef.current.handbrake || snap.isHandbraking;
      drawCar(car, activeHandbrake, activeBrake, snap.isCounterSteering);

      // Tire Smoke Particles
      if (effectsOn && sim.smokeParticles.length > 0) {
        for (const p of sim.smokeParticles) {
          const progress = p.life / p.maxLife;
          const alpha = p.alpha * (1 - progress);
          if (alpha <= 0.01) continue;
          ctx.fillStyle = `rgba(226, 232, 240, ${alpha})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Live Physics Velocity Vectors
      if (vectorsOn && snap.speedMs > 0.6) {
        const cosH = Math.cos(car.heading);
        const sinH = Math.sin(car.heading);
        const vecScale = 0.34;

        // Forward velocity component along car nose
        const fwdX = car.x + cosH * snap.forwardSpeed * vecScale;
        const fwdY = car.y + sinH * snap.forwardSpeed * vecScale;

        // Sideways velocity component perpendicular to car nose
        const sideX = car.x + -sinH * snap.sidewaysSpeed * vecScale;
        const sideY = car.y + cosH * snap.sidewaysSpeed * vecScale;

        // Total resultant velocity
        const totX = car.x + car.vx * vecScale;
        const totY = car.y + car.vy * vecScale;

        // Drift angle arc
        if (Math.abs(snap.driftAngleDeg) > 4) {
          const velAngle = Math.atan2(car.vy, car.vx);
          ctx.save();
          ctx.strokeStyle = 'rgba(249, 115, 22, 0.7)';
          ctx.lineWidth = 0.14;
          ctx.beginPath();
          const diff = ((velAngle - car.heading + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
          ctx.arc(car.x, car.y, 3.2, car.heading, car.heading + diff, diff < 0);
          ctx.stroke();
          ctx.restore();
        }

        drawArrow(car.x, car.y, totX, totY, 'rgba(248, 250, 252, 0.85)', 0.14, true, 'v_total');
        drawArrow(car.x, car.y, fwdX, fwdY, '#38BDF8', 0.18, false, 'v_fwd');
        if (Math.abs(snap.sidewaysSpeed) > 0.8) {
          drawArrow(car.x, car.y, sideX, sideY, '#F97316', 0.2, false, 'v_side');
        }
      }

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [simRef, keyInputRef, touchInputRef]);

  const setTouchControl = (key: keyof InputState, value: number | boolean) => {
    onManualInputStart();
    (touchInputRef.current[key] as number | boolean) = value;
  };

  const stateDisplay =
    telemetry.state === 'SPINOUT'
      ? {
          label: 'SPINOUT',
          cls: 'text-rose-400',
          icon: <AlertTriangle className="h-3.5 w-3.5 text-rose-400" aria-hidden="true" />,
        }
      : telemetry.state === 'DRIFTING'
      ? {
          label: 'DRIFTING',
          cls: 'text-orange-400',
          icon: <Flame className="h-3.5 w-3.5 text-orange-400" aria-hidden="true" />,
        }
      : {
          label: 'GRIP',
          cls: 'text-emerald-400',
          icon: <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />,
        };

  return (
    <div className="relative flex h-full flex-col overflow-hidden rounded-xl border border-slate-800 bg-[#0D131E]">
      {/* Unobtrusive Top Telemetry HUD */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/80 bg-[#111826] px-4 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-4 font-[family-name:var(--font-mono)] tabular-nums">
          <div className="flex items-center gap-1.5">
            {stateDisplay.icon}
            <span className={`font-semibold tracking-wide ${stateDisplay.cls}`}>
              {stateDisplay.label}
            </span>
          </div>
          <span className="text-slate-600" aria-hidden="true">
            ·
          </span>
          <span className="text-slate-300">
            <span className="text-slate-500">Speed</span>{' '}
            <strong className="text-slate-100">{Math.round(telemetry.speedKmh)}</strong> km/h
          </span>
          <span className="text-slate-600" aria-hidden="true">
            ·
          </span>
          <span className="text-slate-300">
            <span className="text-slate-500">Drift Angle</span>{' '}
            <strong
              className={
                Math.abs(telemetry.driftAngleDeg) > 10 ? 'text-orange-400' : 'text-slate-100'
              }
            >
              {Math.abs(telemetry.driftAngleDeg).toFixed(1)}°
            </strong>
          </span>
          {telemetry.isCounterSteering && (
            <>
              <span className="text-slate-600" aria-hidden="true">
                ·
              </span>
              <span className="font-semibold text-sky-400">Counter-Steer Active</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-4 font-[family-name:var(--font-mono)] tabular-nums text-slate-300">
          <span>
            <span className="text-slate-500">Slide</span>{' '}
            <strong className="text-orange-400">+{telemetry.currentDriftScore}</strong>
          </span>
          <span className="text-slate-600" aria-hidden="true">
            ·
          </span>
          <span>
            <span className="text-slate-500">Total</span>{' '}
            <strong className="text-slate-100">{telemetry.totalScore.toLocaleString()}</strong> pts
          </span>
        </div>
      </div>

      {/* Main 60FPS Simulation Stage */}
      <div className="relative flex-1 min-h-[420px] sm:min-h-[480px] w-full select-none">
        <canvas ref={canvasRef} className="block h-full w-full" />

        {/* Subtle vector legend in bottom-left of viewport */}
        {showVectors && (
          <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap items-center gap-3 rounded-md bg-[#0B0F17]/80 px-2.5 py-1.5 text-[11px] font-[family-name:var(--font-mono)] text-slate-300 backdrop-blur-sm">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-3 bg-sky-400" />
              v_forward
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-3 bg-orange-500" />
              v_sideways
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-3 border-b border-dashed border-slate-100" />
              v_total
            </span>
          </div>
        )}

        {/* Mode hint top-right */}
        <div className="pointer-events-none absolute right-3 top-3 rounded-md bg-[#0B0F17]/80 px-2.5 py-1.5 text-[11px] text-slate-400 backdrop-blur-sm">
          {autoDemo ? 'Auto-Drift Demo · Press WASD or Arrows to Drive' : 'Manual Control Active'}
        </div>
      </div>

      {/* Touch & Mouse Driving Controls + Keyboard Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 bg-[#111826] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onMouseDown={() => setTouchControl('steer', -1)}
            onMouseUp={() => setTouchControl('steer', 0)}
            onMouseLeave={() => setTouchControl('steer', 0)}
            onTouchStart={(e) => {
              e.preventDefault();
              setTouchControl('steer', -1);
            }}
            onTouchEnd={() => setTouchControl('steer', 0)}
            aria-label="Steer Left"
            className="inline-flex h-10 min-w-[44px] items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3 text-xs font-medium text-slate-200 hover:bg-slate-700 active:bg-orange-500 active:text-slate-950 transition-colors cursor-pointer select-none"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Left (A)</span>
          </button>
          <button
            type="button"
            onMouseDown={() => setTouchControl('steer', 1)}
            onMouseUp={() => setTouchControl('steer', 0)}
            onMouseLeave={() => setTouchControl('steer', 0)}
            onTouchStart={(e) => {
              e.preventDefault();
              setTouchControl('steer', 1);
            }}
            onTouchEnd={() => setTouchControl('steer', 0)}
            aria-label="Steer Right"
            className="inline-flex h-10 min-w-[44px] items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3 text-xs font-medium text-slate-200 hover:bg-slate-700 active:bg-orange-500 active:text-slate-950 transition-colors cursor-pointer select-none"
          >
            <span className="hidden sm:inline">Right (D)</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className="hidden xl:block text-xs text-slate-400">
          Drive: <span className="font-[family-name:var(--font-mono)] text-slate-200">W A S D</span> or{' '}
          <span className="font-[family-name:var(--font-mono)] text-slate-200">Arrow Keys</span> · Handbrake:{' '}
          <span className="font-[family-name:var(--font-mono)] text-slate-200">Space</span>
        </p>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onMouseDown={() => setTouchControl('handbrake', true)}
            onMouseUp={() => setTouchControl('handbrake', false)}
            onMouseLeave={() => setTouchControl('handbrake', false)}
            onTouchStart={(e) => {
              e.preventDefault();
              setTouchControl('handbrake', true);
            }}
            onTouchEnd={() => setTouchControl('handbrake', false)}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3.5 text-xs font-medium text-slate-200 hover:bg-slate-700 active:bg-rose-500 active:text-white transition-colors cursor-pointer select-none whitespace-nowrap"
          >
            <Hand className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Handbrake (Space)</span>
          </button>
          <button
            type="button"
            onMouseDown={() => setTouchControl('brake', 1)}
            onMouseUp={() => setTouchControl('brake', 0)}
            onMouseLeave={() => setTouchControl('brake', 0)}
            onTouchStart={(e) => {
              e.preventDefault();
              setTouchControl('brake', 1);
            }}
            onTouchEnd={() => setTouchControl('brake', 0)}
            className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-700 bg-slate-800/80 px-3.5 text-xs font-medium text-slate-200 hover:bg-slate-700 active:bg-rose-600 active:text-white transition-colors cursor-pointer select-none whitespace-nowrap"
          >
            Brake (S)
          </button>
          <button
            type="button"
            onMouseDown={() => setTouchControl('throttle', 1)}
            onMouseUp={() => setTouchControl('throttle', 0)}
            onMouseLeave={() => setTouchControl('throttle', 0)}
            onTouchStart={(e) => {
              e.preventDefault();
              setTouchControl('throttle', 1);
            }}
            onTouchEnd={() => setTouchControl('throttle', 0)}
            className="inline-flex h-10 items-center justify-center rounded-lg bg-orange-500 px-4 text-xs font-semibold text-slate-950 hover:bg-orange-400 active:bg-orange-600 transition-colors cursor-pointer select-none whitespace-nowrap"
          >
            Throttle (W)
          </button>
        </div>
      </div>
    </div>
  );
};
