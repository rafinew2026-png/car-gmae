import { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, Eraser } from 'lucide-react';
import { DriftAudioSynthesizer } from './audio/driftAudio';
import { CodeCompareSection } from './components/CodeCompareSection';
import { DriftCanvas } from './components/DriftCanvas';
import { TelemetryDeck } from './components/TelemetryDeck';
import { TireCurveSection } from './components/TireCurveSection';
import { TopBar } from './components/TopBar';
import {
  DEFAULT_REALISTIC_PARAMS,
  DEFAULT_SIMPLE_PARAMS,
  DriftSimulation,
  InputState,
  PhysicsModelType,
  RealisticParams,
  SimpleParams,
  TelemetrySnapshot,
  TrackId,
  computeDemoInput,
} from './physics/driftEngine';

const INITIAL_TELEMETRY: TelemetrySnapshot = {
  speedKmh: 0,
  speedMs: 0,
  forwardSpeed: 0,
  sidewaysSpeed: 0,
  driftAngleDeg: 0,
  frontSlipDeg: 0,
  rearSlipDeg: 0,
  rearLateralForceNorm: 0,
  rearGripLimitNorm: 1,
  frontLoadPct: 50,
  rearLoadPct: 50,
  state: 'GRIP',
  isCounterSteering: false,
  isHandbraking: false,
  rpmNorm: 0.18,
  currentDriftScore: 0,
  totalScore: 0,
  bestDriftScore: 0,
  driftDuration: 0,
  coachingTip: 'Accelerate into a turn and tap Space (Handbrake) or apply sharp throttle to break rear grip.',
};

export default function App() {
  const simRef = useRef<DriftSimulation>(new DriftSimulation('skidpad'));
  const audioRef = useRef<DriftAudioSynthesizer>(new DriftAudioSynthesizer());

  const [model, setModel] = useState<PhysicsModelType>('simple');
  const [trackId, setTrackId] = useState<TrackId>('skidpad');
  const [simpleParams, setSimpleParams] = useState<SimpleParams>(DEFAULT_SIMPLE_PARAMS);
  const [realisticParams, setRealisticParams] = useState<RealisticParams>(DEFAULT_REALISTIC_PARAMS);
  const [telemetry, setTelemetry] = useState<TelemetrySnapshot>(INITIAL_TELEMETRY);

  const [showVectors, setShowVectors] = useState(true);
  const [showGripCircle, setShowGripCircle] = useState(true);
  const [showEffects, setShowEffects] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [autoDemo, setAutoDemo] = useState(true);

  const keyInputRef = useRef<InputState>({
    throttle: 0,
    brake: 0,
    steer: 0,
    handbrake: false,
  });

  const touchInputRef = useRef<InputState>({
    throttle: 0,
    brake: 0,
    steer: 0,
    handbrake: false,
  });

  const autoDemoRef = useRef(autoDemo);
  autoDemoRef.current = autoDemo;

  const trackIdRef = useRef(trackId);
  trackIdRef.current = trackId;

  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;

  // Sync tuning parameters into simulation instance
  useEffect(() => {
    simRef.current.model = model;
    simRef.current.simpleParams = simpleParams;
    simRef.current.realisticParams = realisticParams;
  }, [model, simpleParams, realisticParams]);

  // Keyboard listener for WASD / Arrow Keys / Space
  useEffect(() => {
    const pressed = new Set<string>();

    const updateKeys = () => {
      const throttle = pressed.has('KeyW') || pressed.has('ArrowUp') ? 1 : 0;
      const brake = pressed.has('KeyS') || pressed.has('ArrowDown') ? 1 : 0;
      const left = pressed.has('KeyA') || pressed.has('ArrowLeft') ? 1 : 0;
      const right = pressed.has('KeyD') || pressed.has('ArrowRight') ? 1 : 0;
      const handbrake = pressed.has('Space');

      keyInputRef.current = {
        throttle,
        brake,
        steer: right - left,
        handbrake,
      };
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        if (e.code !== 'Space') return;
      }

      if (
        ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(
          e.code
        )
      ) {
        if (e.code === 'Space' || e.code.startsWith('Arrow')) {
          e.preventDefault();
        }
        pressed.add(e.code);
        if (autoDemoRef.current) {
          setAutoDemo(false);
        }
        updateKeys();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (pressed.has(e.code)) {
        pressed.delete(e.code);
        updateKeys();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // Main 60Hz simulation loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let elapsedDemo = 0;
    let uiTick = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsedDemo += dt;

      let activeInput: InputState;
      if (autoDemoRef.current) {
        activeInput = computeDemoInput(simRef.current.car, trackIdRef.current, elapsedDemo);
      } else {
        const k = keyInputRef.current;
        const t = touchInputRef.current;
        activeInput = {
          throttle: Math.max(k.throttle, t.throttle),
          brake: Math.max(k.brake, t.brake),
          steer: Math.abs(k.steer) > 0 ? k.steer : t.steer,
          handbrake: k.handbrake || t.handbrake,
        };
      }

      const snapshot = simRef.current.step(dt, activeInput);

      if (soundEnabledRef.current) {
        audioRef.current.update(
          snapshot.rpmNorm,
          snapshot.state === 'DRIFTING' || snapshot.state === 'SPINOUT',
          snapshot.driftAngleDeg,
          snapshot.speedMs
        );
      }

      uiTick++;
      if (uiTick % 2 === 0) {
        setTelemetry(snapshot);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      audioRef.current.stop();
    };
  }, []);

  const handleReset = useCallback(() => {
    simRef.current.reset(trackId);
  }, [trackId]);

  const handleTrackChange = (nextTrack: TrackId) => {
    setTrackId(nextTrack);
    simRef.current.reset(nextTrack);
  };

  const handleToggleSound = () => {
    if (soundEnabled) {
      audioRef.current.stop();
      setSoundEnabled(false);
    } else {
      audioRef.current.start();
      setSoundEnabled(true);
    }
  };

  const handleManualInputStart = useCallback(() => {
    if (autoDemoRef.current) {
      setAutoDemo(false);
    }
  }, []);

  return (
    <div id="top" className="min-h-screen bg-[#0B0F17] text-slate-100 flex flex-col">
      <TopBar onReset={handleReset} />

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-6 py-8 space-y-16">
        {/* Sandbox Hero & Interactive Stage */}
        <section id="sandbox" className="scroll-mt-20 space-y-5">
          {/* Concise Header & Workspace Toolbar */}
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-1.5">
              <h1 className="font-[family-name:var(--font-display)] text-4xl font-bold tracking-tight text-slate-100 text-balance">
                Interactive Drift Physics &amp; Tire Model Lab
              </h1>
              <p className="max-w-2xl text-sm text-slate-400">
                Compare simplified velocity-projection arcade physics against a dynamic Pacejka tire slip-angle model in real time.
              </p>
            </div>

            {/* Segmented Physics Model Toggle */}
            <div className="flex flex-wrap items-center gap-3">
              <div
                role="group"
                aria-label="Physics Model Selection"
                className="flex items-center rounded-lg border border-slate-800 bg-[#111826] p-1"
              >
                <button
                  type="button"
                  onClick={() => setModel('simple')}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    model === 'simple'
                      ? 'bg-sky-500 text-slate-950 font-semibold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  1. Simple Game Physics
                </button>
                <button
                  type="button"
                  onClick={() => setModel('realistic')}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    model === 'realistic'
                      ? 'bg-orange-500 text-slate-950 font-semibold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  2. Realistic Tire Model
                </button>
              </div>
            </div>
          </div>

          {/* Workspace Secondary Controls: Track + Visual Overlays + Sound */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800/90 bg-[#111826] px-4 py-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-slate-400 mr-1">Track:</span>
              {(
                [
                  { id: 'skidpad', label: 'Figure-8 Skidpad' },
                  { id: 'hairpin', label: 'Hairpin Corner' },
                  { id: 'gymkhana', label: 'Gymkhana Slalom' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleTrackChange(t.id)}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    trackId === t.id
                      ? 'bg-slate-700 text-slate-100'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowVectors((v) => !v)}
                className={`px-3 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                  showVectors
                    ? 'border-sky-500/40 bg-sky-500/15 text-sky-300'
                    : 'border-slate-700/80 text-slate-400 hover:text-slate-200'
                }`}
              >
                Velocity Vectors
              </button>
              <button
                type="button"
                onClick={() => setShowGripCircle((v) => !v)}
                className={`px-3 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                  showGripCircle
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                    : 'border-slate-700/80 text-slate-400 hover:text-slate-200'
                }`}
              >
                Grip Circle
              </button>
              <button
                type="button"
                onClick={() => setShowEffects((v) => !v)}
                className={`px-3 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                  showEffects
                    ? 'border-orange-500/40 bg-orange-500/15 text-orange-300'
                    : 'border-slate-700/80 text-slate-400 hover:text-slate-200'
                }`}
              >
                Smoke &amp; Skids
              </button>
              <button
                type="button"
                onClick={() => simRef.current.clearMarks()}
                className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-md border border-slate-700/80 text-slate-300 hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear Marks</span>
              </button>
              <button
                type="button"
                onClick={handleToggleSound}
                className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                  soundEnabled
                    ? 'border-orange-500/50 bg-orange-500/20 text-orange-300'
                    : 'border-slate-700/80 text-slate-400 hover:text-slate-200'
                }`}
              >
                {soundEnabled ? (
                  <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{soundEnabled ? 'Sound On' : 'Sound Off'}</span>
              </button>
            </div>
          </div>

          {/* Two-Zone Sandbox Split: 65% Interactive Stage + 35% Telemetry & Tuning */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
            <div className="lg:col-span-8">
              <DriftCanvas
                simRef={simRef}
                telemetry={telemetry}
                trackId={trackId}
                showVectors={showVectors}
                showGripCircle={showGripCircle}
                showEffects={showEffects}
                autoDemo={autoDemo}
                onManualInputStart={handleManualInputStart}
                touchInputRef={touchInputRef}
                keyInputRef={keyInputRef}
              />
            </div>

            <div className="lg:col-span-4">
              <TelemetryDeck
                model={model}
                telemetry={telemetry}
                simpleParams={simpleParams}
                realisticParams={realisticParams}
                onUpdateSimple={setSimpleParams}
                onUpdateRealistic={setRealisticParams}
                autoDemo={autoDemo}
                onToggleAutoDemo={setAutoDemo}
              />
            </div>
          </div>
        </section>

        {/* Core Mechanics & Live Slip Angle Curve */}
        <TireCurveSection
          model={model}
          telemetry={telemetry}
          simpleParams={simpleParams}
          realisticParams={realisticParams}
        />

        {/* Side-by-Side Code Comparison (Simple vs Realistic in JS & Python) */}
        <CodeCompareSection activeModel={model} onSelectModel={setModel} />
      </main>

      <footer className="border-t border-slate-800/80 py-6 text-center text-xs text-slate-500">
        Apex Drift Lab · Interactive Vehicle Dynamics &amp; Drift Physics Sandbox
      </footer>
    </div>
  );
}
