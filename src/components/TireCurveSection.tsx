import React from 'react';
import {
  PhysicsModelType,
  RealisticParams,
  SimpleParams,
  TelemetrySnapshot,
  pacejkaNormalized,
  simpleCurveNormalized,
} from '../physics/driftEngine';

interface TireCurveSectionProps {
  model: PhysicsModelType;
  telemetry: TelemetrySnapshot;
  simpleParams: SimpleParams;
  realisticParams: RealisticParams;
}

export const TireCurveSection: React.FC<TireCurveSectionProps> = ({
  model,
  telemetry,
  simpleParams,
  realisticParams,
}) => {
  // SVG coordinate space: 640 x 270
  const width = 640;
  const height = 270;
  const padL = 56;
  const padR = 24;
  const padT = 24;
  const padB = 42;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const maxDeg = 32;
  const maxForce = 1.25;

  const toX = (deg: number) => padL + (Math.min(maxDeg, Math.max(0, deg)) / maxDeg) * plotW;
  const toY = (f: number) => padT + plotH - (Math.min(maxForce, Math.max(0, f)) / maxForce) * plotH;

  // Build Pacejka curve path
  const pacejkaPoints: string[] = [];
  for (let deg = 0; deg <= maxDeg; deg += 0.5) {
    const rad = (deg * Math.PI) / 180;
    const f = Math.abs(pacejkaNormalized(rad, realisticParams.pacejkaStiffness)) * realisticParams.peakFriction;
    pacejkaPoints.push(`${deg === 0 ? 'M' : 'L'} ${toX(deg).toFixed(1)} ${toY(f).toFixed(1)}`);
  }

  // Build Simple Threshold curve path
  const simplePoints: string[] = [];
  for (let deg = 0; deg <= maxDeg; deg += 0.5) {
    const f = Math.abs(simpleCurveNormalized(deg, simpleParams.gripThreshold));
    simplePoints.push(`${deg === 0 ? 'M' : 'L'} ${toX(deg).toFixed(1)} ${toY(f).toFixed(1)}`);
  }

  // Live operating point on the curve
  const liveDeg = Math.min(maxDeg, Math.abs(telemetry.rearSlipDeg));
  const liveForce =
    model === 'realistic'
      ? Math.abs(
          pacejkaNormalized(
            (liveDeg * Math.PI) / 180,
            realisticParams.pacejkaStiffness
          )
        ) * realisticParams.peakFriction
      : Math.abs(simpleCurveNormalized(liveDeg, simpleParams.gripThreshold));

  const liveX = toX(liveDeg);
  const liveY = toY(liveForce);

  return (
    <div className="space-y-16">
      {/* 4 Core Mechanics Grid */}
      <section id="mechanics" className="scroll-mt-20 space-y-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-slate-100">
              How Drift Physics Works
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-slate-400">
              Drifting balances the car between spinning out and snapping back into grip by managing rear tire saturation.
            </p>
          </div>
          <div className="text-xs font-[family-name:var(--font-mono)] text-slate-400">
            4 Core Principles · Real-Time Vectors
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-800/90 bg-[#111826] p-5 space-y-2.5">
            <h3 className="text-base font-semibold text-slate-100">01. Grip &amp; Friction Limit</h3>
            <p className="text-sm leading-relaxed text-slate-400">
              Every tire has a finite friction circle. Once sideways cornering force plus rear wheel drive force exceeds peak grip, the tire breaks traction and slides.
            </p>
          </div>

          <div className="rounded-xl border border-slate-800/90 bg-[#111826] p-5 space-y-2.5">
            <h3 className="text-base font-semibold text-slate-100">02. Velocity Breakdown</h3>
            <p className="text-sm leading-relaxed text-slate-400">
              Physics engines project velocity onto the car&apos;s nose (<span className="font-[family-name:var(--font-mono)] text-sky-400">v_fwd</span>) and right axis (<span className="font-[family-name:var(--font-mono)] text-orange-400">v_side</span>). Drift begins when sideways speed exceeds the grip threshold.
            </p>
          </div>

          <div className="rounded-xl border border-slate-800/90 bg-[#111826] p-5 space-y-2.5">
            <h3 className="text-base font-semibold text-slate-100">03. Oversteer Triggers</h3>
            <p className="text-sm leading-relaxed text-slate-400">
              Initiated by sharp high-speed steering, heavy throttle mid-corner (power oversteer), or tapping the handbrake to lock the rear wheels and drop rear lateral grip.
            </p>
          </div>

          <div className="rounded-xl border border-slate-800/90 bg-[#111826] p-5 space-y-2.5">
            <h3 className="text-base font-semibold text-slate-100">04. Counter-Steer Balance</h3>
            <p className="text-sm leading-relaxed text-slate-400">
              Pointing the front wheels opposite the turn aims the nose along the slide direction. More throttle deepens the angle; lifting off restores rear grip.
            </p>
          </div>
        </div>
      </section>

      {/* Interactive Tire Force vs Slip Angle Curve */}
      <section
        id="tire-curve"
        className="scroll-mt-20 grid grid-cols-1 gap-8 rounded-xl border border-slate-800 bg-[#111826] p-6 lg:grid-cols-12 lg:items-center"
      >
        <div className="space-y-4 lg:col-span-5">
          <h2 className="font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-slate-100">
            Simple Threshold vs. Pacejka Tire Curve
          </h2>
          <p className="text-sm leading-relaxed text-slate-400">
            This live graph plots lateral tire grip against rear <strong className="text-slate-200 font-medium">slip angle</strong> (the difference between where the rear tire points and where it is moving). Watch the live marker move as you drive above.
          </p>

          <div className="space-y-3 pt-1 text-xs">
            <div className="flex items-start gap-3">
              <span className="mt-1.5 h-0.5 w-5 shrink-0 border-b-2 border-dashed border-sky-400" />
              <div>
                <div className="font-semibold text-slate-200">1. Simple Game Formula</div>
                <p className="text-slate-400 mt-0.5">
                  Uses a binary threshold: full lateral grip below <span className="font-[family-name:var(--font-mono)] text-slate-300">grip_threshold</span>, then drops to a steady slide damping constant.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <span className="mt-1.5 h-0.5 w-5 shrink-0 bg-orange-500" />
              <div>
                <div className="font-semibold text-slate-200">2. Realistic Pacejka Magic Formula</div>
                <p className="text-slate-400 mt-0.5">
                  Grip builds smoothly to a peak around 8°–12° slip angle, then tapers progressively into controllable sliding friction.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-2 font-[family-name:var(--font-mono)] text-xs tabular-nums text-slate-300">
            <span>
              <span className="text-slate-500">Current Slip:</span>{' '}
              <strong className="text-slate-100">{liveDeg.toFixed(1)}°</strong>
            </span>
            <span className="text-slate-700" aria-hidden="true">
              ·
            </span>
            <span>
              <span className="text-slate-500">Normalized Grip:</span>{' '}
              <strong className={model === 'realistic' ? 'text-orange-400' : 'text-sky-400'}>
                {liveForce.toFixed(2)} g
              </strong>
            </span>
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="overflow-hidden rounded-lg border border-slate-800/90 bg-[#0B0F17] p-3">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="w-full h-auto"
              role="img"
              aria-label="Lateral tire grip versus slip angle curve comparing Simple Game Threshold and Pacejka Realistic model"
            >
              {/* Horizontal Grid Lines */}
              {[0.25, 0.5, 0.75, 1.0].map((val) => {
                const y = toY(val);
                return (
                  <g key={val}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={width - padR}
                      y2={y}
                      stroke="#1E293B"
                      strokeWidth="1"
                    />
                    <text
                      x={padL - 8}
                      y={y + 4}
                      textAnchor="end"
                      fill="#64748B"
                      fontSize="10"
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      {val.toFixed(2)}
                    </text>
                  </g>
                );
              })}

              {/* Vertical Grid Lines */}
              {[0, 8, 16, 24, 32].map((deg) => {
                const x = toX(deg);
                return (
                  <g key={deg}>
                    <line
                      x1={x}
                      y1={padT}
                      x2={x}
                      y2={height - padB}
                      stroke="#1E293B"
                      strokeWidth="1"
                    />
                    <text
                      x={x}
                      y={height - padB + 16}
                      textAnchor="middle"
                      fill="#64748B"
                      fontSize="10"
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      {deg}°
                    </text>
                  </g>
                );
              })}

              {/* Axes */}
              <line
                x1={padL}
                y1={height - padB}
                x2={width - padR}
                y2={height - padB}
                stroke="#475569"
                strokeWidth="1.5"
              />
              <line
                x1={padL}
                y1={padT}
                x2={padL}
                y2={height - padB}
                stroke="#475569"
                strokeWidth="1.5"
              />

              {/* Axis Labels */}
              <text
                x={padL + plotW / 2}
                y={height - 8}
                textAnchor="middle"
                fill="#94A3B8"
                fontSize="11"
              >
                Rear Tire Slip Angle (degrees)
              </text>
              <text
                x={16}
                y={padT + plotH / 2}
                textAnchor="middle"
                fill="#94A3B8"
                fontSize="11"
                transform={`rotate(-90 16 ${padT + plotH / 2})`}
              >
                Lateral Grip (Fy / Fz)
              </text>

              {/* Simple Threshold Curve */}
              <path
                d={simplePoints.join(' ')}
                fill="none"
                stroke="#38BDF8"
                strokeWidth={model === 'simple' ? '2.5' : '1.75'}
                strokeDasharray="6 4"
                opacity={model === 'simple' ? 1 : 0.55}
              />

              {/* Pacejka Curve */}
              <path
                d={pacejkaPoints.join(' ')}
                fill="none"
                stroke="#F97316"
                strokeWidth={model === 'realistic' ? '2.75' : '1.75'}
                opacity={model === 'realistic' ? 1 : 0.55}
              />

              {/* Live Operating Point */}
              <line
                x1={liveX}
                y1={padT}
                x2={liveX}
                y2={height - padB}
                stroke="rgba(248, 250, 252, 0.25)"
                strokeDasharray="3 3"
              />
              <circle
                cx={liveX}
                cy={liveY}
                r="6"
                fill={model === 'realistic' ? '#F97316' : '#38BDF8'}
                stroke="#F8FAFC"
                strokeWidth="2"
              />
            </svg>
          </div>
        </div>
      </section>
    </div>
  );
};
