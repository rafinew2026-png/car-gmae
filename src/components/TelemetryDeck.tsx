import React from 'react';
import {
  DEFAULT_REALISTIC_PARAMS,
  DEFAULT_SIMPLE_PARAMS,
  PhysicsModelType,
  RealisticParams,
  SimpleParams,
  TelemetrySnapshot,
} from '../physics/driftEngine';

interface TelemetryDeckProps {
  model: PhysicsModelType;
  telemetry: TelemetrySnapshot;
  simpleParams: SimpleParams;
  realisticParams: RealisticParams;
  onUpdateSimple: (next: SimpleParams) => void;
  onUpdateRealistic: (next: RealisticParams) => void;
  autoDemo: boolean;
  onToggleAutoDemo: (val: boolean) => void;
}

interface SliderRowProps {
  label: string;
  value: number;
  unit: string;
  min: number;
  max: number;
  step: number;
  decimals?: number;
  onChange: (val: number) => void;
}

const SliderRow: React.FC<SliderRowProps> = ({
  label,
  value,
  unit,
  min,
  max,
  step,
  decimals = 2,
  onChange,
}) => {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <label className="font-medium text-slate-300">{label}</label>
        <span className="font-[family-name:var(--font-mono)] tabular-nums text-slate-200">
          {value.toFixed(decimals)} <span className="text-slate-500">{unit}</span>
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="telemetry-slider w-full"
      />
    </div>
  );
};

export const TelemetryDeck: React.FC<TelemetryDeckProps> = ({
  model,
  telemetry,
  simpleParams,
  realisticParams,
  onUpdateSimple,
  onUpdateRealistic,
  autoDemo,
  onToggleAutoDemo,
}) => {
  const fwdPct = Math.min(100, (Math.abs(telemetry.forwardSpeed) / 32) * 100);
  const sidePct = Math.min(100, (Math.abs(telemetry.sidewaysSpeed) / 18) * 100);
  const thresholdPct =
    model === 'simple'
      ? Math.min(95, (simpleParams.gripThreshold / 18) * 100)
      : Math.min(95, ((realisticParams.peakFriction * 4.2) / 18) * 100);

  const applyPreset = (preset: 'balanced' | 'ice' | 'race') => {
    if (model === 'simple') {
      if (preset === 'balanced') onUpdateSimple({ ...DEFAULT_SIMPLE_PARAMS });
      if (preset === 'ice')
        onUpdateSimple({
          gripThreshold: 1.5,
          driftLateralGrip: 0.72,
          enginePower: 13.5,
          handbrakeDrop: 0.88,
          rotationAssist: 1.65,
        });
      if (preset === 'race')
        onUpdateSimple({
          gripThreshold: 5.5,
          driftLateralGrip: 3.1,
          enginePower: 16.5,
          handbrakeDrop: 0.65,
          rotationAssist: 0.7,
        });
    } else {
      if (preset === 'balanced') onUpdateRealistic({ ...DEFAULT_REALISTIC_PARAMS });
      if (preset === 'ice')
        onUpdateRealistic({
          peakFriction: 0.58,
          pacejkaStiffness: 6.2,
          weightTransfer: 1.2,
          rearPowerBias: 1.35,
          maxSteerDeg: 42,
        });
      if (preset === 'race')
        onUpdateRealistic({
          peakFriction: 1.3,
          pacejkaStiffness: 11.5,
          weightTransfer: 0.85,
          rearPowerBias: 0.85,
          maxSteerDeg: 32,
        });
    }
  };

  return (
    <aside className="flex h-full flex-col justify-between rounded-xl border border-slate-800 bg-[#111826] p-5 space-y-5">
      {/* Section 1: Live Velocity Breakdown */}
      <div className="space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-100">Velocity Breakdown</h2>
          <span className="font-[family-name:var(--font-mono)] text-xs tabular-nums text-slate-400">
            Slip: {Math.abs(telemetry.rearSlipDeg).toFixed(1)}°
          </span>
        </div>

        <div className="space-y-3">
          {/* Forward Velocity */}
          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-slate-400">Forward Velocity (v_fwd)</span>
              <span className="font-[family-name:var(--font-mono)] tabular-nums text-sky-400">
                {telemetry.forwardSpeed.toFixed(1)} m/s
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-sky-400 transition-[width] duration-75"
                style={{ width: `${fwdPct}%` }}
              />
            </div>
          </div>

          {/* Sideways Velocity vs Grip Threshold */}
          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-slate-400">Sideways Velocity (v_side)</span>
              <span className="font-[family-name:var(--font-mono)] tabular-nums text-orange-400">
                {Math.abs(telemetry.sidewaysSpeed).toFixed(1)} m/s
              </span>
            </div>
            <div className="relative h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className={`h-full rounded-full transition-[width] duration-75 ${
                  telemetry.state === 'DRIFTING' ? 'bg-orange-500' : 'bg-emerald-400'
                }`}
                style={{ width: `${sidePct}%` }}
              />
              <div
                title="Grip Threshold"
                className="absolute top-0 bottom-0 w-0.5 bg-white"
                style={{ left: `${thresholdPct}%` }}
              />
            </div>
            <div className="flex justify-between text-[11px] text-slate-500">
              <span>0 m/s</span>
              <span>
                {model === 'simple'
                  ? `Grip Threshold: ${simpleParams.gripThreshold.toFixed(1)} m/s`
                  : `Peak Grip μ: ${realisticParams.peakFriction.toFixed(2)}`}
              </span>
            </div>
          </div>

          {/* Axle Weight Distribution */}
          <div className="space-y-1 pt-0.5">
            <div className="flex justify-between text-xs">
              <span className="text-slate-400">Axle Load (Weight Transfer)</span>
              <span className="font-[family-name:var(--font-mono)] tabular-nums text-slate-300">
                F {Math.round(telemetry.frontLoadPct)}% · R {Math.round(telemetry.rearLoadPct)}%
              </span>
            </div>
            <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full bg-slate-400 transition-[width] duration-100"
                style={{ width: `${telemetry.frontLoadPct}%` }}
              />
              <div
                className="h-full bg-orange-400/80 transition-[width] duration-100"
                style={{ width: `${telemetry.rearLoadPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      <hr className="border-slate-800/90" />

      {/* Section 2: Driver Mode & Quick Presets */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-200">Driver Input</span>
          <div className="flex items-center rounded-lg bg-slate-900 p-0.5 border border-slate-800">
            <button
              type="button"
              onClick={() => onToggleAutoDemo(true)}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                autoDemo
                  ? 'bg-orange-500 text-slate-950'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Auto-Drift
            </button>
            <button
              type="button"
              onClick={() => onToggleAutoDemo(false)}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                !autoDemo
                  ? 'bg-orange-500 text-slate-950'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Manual Drive
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400 shrink-0">Setup:</span>
          <div className="flex flex-1 gap-1.5">
            <button
              type="button"
              onClick={() => applyPreset('balanced')}
              className="flex-1 rounded-md border border-slate-700/80 bg-slate-800/60 px-2 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 transition-colors whitespace-nowrap cursor-pointer"
            >
              Balanced
            </button>
            <button
              type="button"
              onClick={() => applyPreset('ice')}
              className="flex-1 rounded-md border border-slate-700/80 bg-slate-800/60 px-2 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 transition-colors whitespace-nowrap cursor-pointer"
            >
              Wet / Low Grip
            </button>
            <button
              type="button"
              onClick={() => applyPreset('race')}
              className="flex-1 rounded-md border border-slate-700/80 bg-slate-800/60 px-2 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 transition-colors whitespace-nowrap cursor-pointer"
            >
              Race Grip
            </button>
          </div>
        </div>
      </div>

      <hr className="border-slate-800/90" />

      {/* Section 3: Model-Specific Physics Sliders */}
      <div className="space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-100">
            {model === 'simple' ? 'Simple Model Tuning' : 'Pacejka Tire Tuning'}
          </h2>
          <span className="text-xs text-slate-500">Live Parameters</span>
        </div>

        {model === 'simple' ? (
          <div className="space-y-3">
            <SliderRow
              label="Grip Threshold"
              value={simpleParams.gripThreshold}
              unit="m/s"
              min={1.0}
              max={6.5}
              step={0.1}
              decimals={1}
              onChange={(val) => onUpdateSimple({ ...simpleParams, gripThreshold: val })}
            />
            <SliderRow
              label="Drift Lateral Friction"
              value={simpleParams.driftLateralGrip}
              unit="1/s"
              min={0.5}
              max={3.5}
              step={0.05}
              decimals={2}
              onChange={(val) => onUpdateSimple({ ...simpleParams, driftLateralGrip: val })}
            />
            <SliderRow
              label="Engine Acceleration"
              value={simpleParams.enginePower}
              unit="m/s²"
              min={8.0}
              max={22.0}
              step={0.5}
              decimals={1}
              onChange={(val) => onUpdateSimple({ ...simpleParams, enginePower: val })}
            />
            <SliderRow
              label="Handbrake Grip Drop"
              value={simpleParams.handbrakeDrop * 100}
              unit="%"
              min={30}
              max={95}
              step={1}
              decimals={0}
              onChange={(val) =>
                onUpdateSimple({ ...simpleParams, handbrakeDrop: val / 100 })
              }
            />
            <SliderRow
              label="Drift Rotation Assist"
              value={simpleParams.rotationAssist}
              unit="x"
              min={0.2}
              max={2.4}
              step={0.1}
              decimals={1}
              onChange={(val) => onUpdateSimple({ ...simpleParams, rotationAssist: val })}
            />
          </div>
        ) : (
          <div className="space-y-3">
            <SliderRow
              label="Peak Tire Friction (μ)"
              value={realisticParams.peakFriction}
              unit="μ"
              min={0.45}
              max={1.4}
              step={0.02}
              decimals={2}
              onChange={(val) => onUpdateRealistic({ ...realisticParams, peakFriction: val })}
            />
            <SliderRow
              label="Pacejka Stiffness (B)"
              value={realisticParams.pacejkaStiffness}
              unit="rad⁻¹"
              min={4.0}
              max={14.0}
              step={0.2}
              decimals={1}
              onChange={(val) =>
                onUpdateRealistic({ ...realisticParams, pacejkaStiffness: val })
              }
            />
            <SliderRow
              label="Weight Transfer Scale"
              value={realisticParams.weightTransfer}
              unit="x"
              min={0.0}
              max={1.6}
              step={0.05}
              decimals={2}
              onChange={(val) =>
                onUpdateRealistic({ ...realisticParams, weightTransfer: val })
              }
            />
            <SliderRow
              label="Rear Power Oversteer Bias"
              value={realisticParams.rearPowerBias}
              unit="x"
              min={0.6}
              max={1.6}
              step={0.05}
              decimals={2}
              onChange={(val) =>
                onUpdateRealistic({ ...realisticParams, rearPowerBias: val })
              }
            />
            <SliderRow
              label="Max Steering Lock"
              value={realisticParams.maxSteerDeg}
              unit="deg"
              min={25}
              max={48}
              step={1}
              decimals={0}
              onChange={(val) => onUpdateRealistic({ ...realisticParams, maxSteerDeg: val })}
            />
          </div>
        )}
      </div>

      <hr className="border-slate-800/90" />

      {/* Section 4: Live Physics Coaching Callout */}
      <div className="rounded-lg border border-slate-800 bg-[#0B0F17] p-3.5">
        <div className="text-xs font-semibold text-slate-300 mb-1">Live Physics State</div>
        <p className="text-xs leading-relaxed text-slate-400">{telemetry.coachingTip}</p>
      </div>
    </aside>
  );
};
