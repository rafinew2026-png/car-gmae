export type PhysicsModelType = 'simple' | 'realistic';
export type TrackId = 'skidpad' | 'hairpin' | 'gymkhana';
export type DriftState = 'GRIP' | 'DRIFTING' | 'SPINOUT';

export interface InputState {
  throttle: number; // 0..1
  brake: number; // 0..1
  steer: number; // -1..1 (-1 left, +1 right)
  handbrake: boolean;
}

export interface SimpleParams {
  gripThreshold: number; // m/s sideways speed to trigger drift
  driftLateralGrip: number; // 0.5..4.0 lower = slipperier slide
  enginePower: number; // N/kg acceleration factor (m/s^2)
  handbrakeDrop: number; // 0.3..0.95 % reduction in rear grip
  rotationAssist: number; // 0..2.5 extra yaw torque while drifting
}

export interface RealisticParams {
  peakFriction: number; // mu (0.6..1.35)
  pacejkaStiffness: number; // B factor (4..14)
  weightTransfer: number; // 0..1.5
  rearPowerBias: number; // 0.5..1.6 throttle oversteer multiplier
  maxSteerDeg: number; // 25..48 deg
}

export interface SkidSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  alpha: number;
  width: number;
}

export interface SmokeParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  life: number;
  maxLife: number;
}

export interface CarState {
  x: number; // meters
  y: number; // meters
  vx: number; // world m/s
  vy: number; // world m/s
  heading: number; // radians
  angularVel: number; // rad/s
  steerAngle: number; // rad
  prevRearLeftX: number;
  prevRearLeftY: number;
  prevRearRightX: number;
  prevRearRightY: number;
  hasPrevWheels: boolean;
}

export interface TelemetrySnapshot {
  speedKmh: number;
  speedMs: number;
  forwardSpeed: number;
  sidewaysSpeed: number;
  driftAngleDeg: number;
  frontSlipDeg: number;
  rearSlipDeg: number;
  rearLateralForceNorm: number; // 0..1.2
  rearGripLimitNorm: number; // 0..1.2
  frontLoadPct: number;
  rearLoadPct: number;
  state: DriftState;
  isCounterSteering: boolean;
  isHandbraking: boolean;
  rpmNorm: number; // 0..1
  currentDriftScore: number;
  totalScore: number;
  bestDriftScore: number;
  driftDuration: number;
  coachingTip: string;
}

export interface WorldConfig {
  width: number;
  height: number;
  cones: Array<{ x: number; y: number }>;
  clipZones: Array<{ x: number; y: number; r: number; label: string }>;
}

export const DEFAULT_SIMPLE_PARAMS: SimpleParams = {
  gripThreshold: 3.2,
  driftLateralGrip: 1.45,
  enginePower: 14.5,
  handbrakeDrop: 0.78,
  rotationAssist: 1.3,
};

export const DEFAULT_REALISTIC_PARAMS: RealisticParams = {
  peakFriction: 1.02,
  pacejkaStiffness: 8.5,
  weightTransfer: 1.0,
  rearPowerBias: 1.15,
  maxSteerDeg: 38,
};

export const WORLD_WIDTH = 220;
export const WORLD_HEIGHT = 140;

export function getTrackConfig(trackId: TrackId): WorldConfig {
  const cx = WORLD_WIDTH / 2;
  const cy = WORLD_HEIGHT / 2;

  if (trackId === 'skidpad') {
    const cones: Array<{ x: number; y: number }> = [];
    // Two circle centers for figure-8
    const leftCx = cx - 26;
    const rightCx = cx + 26;
    const rInner = 11;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      cones.push({ x: leftCx + Math.cos(a) * rInner, y: cy + Math.sin(a) * rInner });
      cones.push({ x: rightCx + Math.cos(a) * rInner, y: cy + Math.sin(a) * rInner });
    }
    return {
      width: WORLD_WIDTH,
      height: WORLD_HEIGHT,
      cones,
      clipZones: [
        { x: leftCx, y: cy, r: 24, label: 'West Loop' },
        { x: rightCx, y: cy, r: 24, label: 'East Loop' },
      ],
    };
  }

  if (trackId === 'hairpin') {
    const cones: Array<{ x: number; y: number }> = [];
    // Inner apex cones along hairpin
    for (let i = 0; i <= 8; i++) {
      const a = -Math.PI / 2 + (i / 8) * Math.PI;
      cones.push({ x: cx + 32 + Math.cos(a) * 16, y: cy + Math.sin(a) * 16 });
    }
    // Entry corridor cones
    for (let x = cx - 55; x <= cx + 25; x += 16) {
      cones.push({ x, y: cy - 34 });
      cones.push({ x, y: cy + 34 });
    }
    return {
      width: WORLD_WIDTH,
      height: WORLD_HEIGHT,
      cones,
      clipZones: [
        { x: cx + 48, y: cy, r: 16, label: 'Hairpin Apex' },
        { x: cx + 20, y: cy + 28, r: 12, label: 'Exit Clip' },
      ],
    };
  }

  // Gymkhana open layout with obstacle cones
  const cones = [
    { x: cx - 45, y: cy - 22 },
    { x: cx - 15, y: cy - 22 },
    { x: cx + 15, y: cy - 22 },
    { x: cx + 45, y: cy - 22 },
    { x: cx - 30, y: cy + 22 },
    { x: cx, y: cy + 22 },
    { x: cx + 30, y: cy + 22 },
  ];
  return {
    width: WORLD_WIDTH,
    height: WORLD_HEIGHT,
    cones,
    clipZones: [
      { x: cx - 30, y: cy, r: 15, label: 'Slalom Gate A' },
      { x: cx + 30, y: cy, r: 15, label: 'Slalom Gate B' },
    ],
  };
}

export function createInitialCar(trackId: TrackId): CarState {
  const cx = WORLD_WIDTH / 2;
  const cy = WORLD_HEIGHT / 2;

  if (trackId === 'skidpad') {
    return {
      x: cx - 26,
      y: cy + 22,
      vx: 0,
      vy: 0,
      heading: 0,
      angularVel: 0,
      steerAngle: 0,
      prevRearLeftX: 0,
      prevRearLeftY: 0,
      prevRearRightX: 0,
      prevRearRightY: 0,
      hasPrevWheels: false,
    };
  }

  if (trackId === 'hairpin') {
    return {
      x: cx - 56,
      y: cy - 18,
      vx: 0,
      vy: 0,
      heading: 0,
      angularVel: 0,
      steerAngle: 0,
      prevRearLeftX: 0,
      prevRearLeftY: 0,
      prevRearRightX: 0,
      prevRearRightY: 0,
      hasPrevWheels: false,
    };
  }

  return {
    x: cx - 55,
    y: cy,
    vx: 0,
    vy: 0,
    heading: 0,
    angularVel: 0,
    steerAngle: 0,
    prevRearLeftX: 0,
    prevRearLeftY: 0,
    prevRearRightX: 0,
    prevRearRightY: 0,
    hasPrevWheels: false,
  };
}

/**
 * Evaluates Pacejka Magic Formula lateral tire force normalized by peak load.
 * alphaRad: slip angle in radians
 * B: stiffness factor (typically 6..12)
 */
export function pacejkaNormalized(alphaRad: number, B = 8.5): number {
  const C = 1.45; // Shape factor (controls falloff peak)
  const D = 1.0; // Peak normalized value
  const E = 0.25; // Curvature factor
  const x = B * alphaRad;
  return D * Math.sin(C * Math.atan(x - E * (x - Math.atan(x))));
}

/**
 * Evaluates the simplified game curve: linear grip up to threshold, then sharp drop to slide plateau.
 */
export function simpleCurveNormalized(slipDeg: number, gripThresholdMs: number): number {
  const absDeg = Math.abs(slipDeg);
  const sign = slipDeg >= 0 ? 1 : -1;
  // Map gripThreshold (1.5..6 m/s) roughly to a critical slip angle (6..22 deg)
  const critDeg = Math.max(5, Math.min(26, gripThresholdMs * 3.8));
  if (absDeg <= critDeg) {
    return sign * (absDeg / critDeg) * 0.95;
  }
  return sign * 0.58; // Abrupt drop to constant slide friction
}

function normalizeAngle(a: number): number {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

/**
 * Autopilot demo driver so users can watch live drift initiation, counter-steer, and sustained slide.
 */
export function computeDemoInput(car: CarState, trackId: TrackId, timeSec: number): InputState {
  const cx = WORLD_WIDTH / 2;
  const cy = WORLD_HEIGHT / 2;

  // Target orbits depending on track
  let targetX = cx;
  let targetY = cy;

  if (trackId === 'skidpad') {
    // Figure-8 infinity path
    const phase = (timeSec * 0.52) % (Math.PI * 2);
    const leftOrRight = Math.sin(phase) >= 0 ? 1 : -1;
    const loopCx = cx + leftOrRight * 26;
    const angle = phase * 2 * leftOrRight;
    targetX = loopCx + Math.cos(angle) * 23;
    targetY = cy + Math.sin(angle) * 23;
  } else if (trackId === 'hairpin') {
    const phase = (timeSec * 0.45) % (Math.PI * 2);
    targetX = cx + Math.cos(phase) * 44;
    targetY = cy + Math.sin(phase) * 22;
  } else {
    const phase = (timeSec * 0.48) % (Math.PI * 2);
    targetX = cx + Math.cos(phase) * 52;
    targetY = cy + Math.sin(phase * 2) * 24;
  }

  const dx = targetX - car.x;
  const dy = targetY - car.y;
  const desiredAngle = Math.atan2(dy, dx);
  const headingErr = normalizeAngle(desiredAngle - car.heading);

  const speed = Math.hypot(car.vx, car.vy);
  const velAngle = speed > 1 ? Math.atan2(car.vy, car.vx) : car.heading;
  const driftErr = normalizeAngle(desiredAngle - velAngle);

  // Combine heading error with velocity drift alignment (natural counter-steer)
  const rawSteer = Math.max(-1, Math.min(1, headingErr * 1.15 + driftErr * 1.4));

  // Periodic brief handbrake kick when entering tight bend at speed
  const handbrake = speed > 14 && Math.abs(headingErr) > 0.72 && Math.sin(timeSec * 2.5) > 0.3;

  return {
    throttle: speed > 27 ? 0.55 : 0.92,
    brake: 0,
    steer: rawSteer,
    handbrake,
  };
}

export class DriftSimulation {
  car: CarState;
  model: PhysicsModelType = 'simple';
  trackId: TrackId = 'skidpad';
  simpleParams: SimpleParams = { ...DEFAULT_SIMPLE_PARAMS };
  realisticParams: RealisticParams = { ...DEFAULT_REALISTIC_PARAMS };

  skidMarks: SkidSegment[] = [];
  smokeParticles: SmokeParticle[] = [];

  private currentDriftScore = 0;
  private totalScore = 0;
  private bestDriftScore = 0;
  private driftDuration = 0;
  private spinoutCooldown = 0;
  private lastAx = 0;

  constructor(trackId: TrackId = 'skidpad') {
    this.trackId = trackId;
    this.car = createInitialCar(trackId);
  }

  reset(trackId?: TrackId) {
    if (trackId) {
      this.trackId = trackId;
    }
    this.car = createInitialCar(this.trackId);
    this.skidMarks = [];
    this.smokeParticles = [];
    this.currentDriftScore = 0;
    this.driftDuration = 0;
    this.spinoutCooldown = 0;
    this.lastAx = 0;
  }

  clearMarks() {
    this.skidMarks = [];
    this.smokeParticles = [];
  }

  step(dt: number, input: InputState): TelemetrySnapshot {
    const clampedDt = Math.min(dt, 0.05);
    const substeps = 4;
    const subDt = clampedDt / substeps;

    let latestSnapshot: TelemetrySnapshot | null = null;
    for (let i = 0; i < substeps; i++) {
      latestSnapshot = this.stepPhysics(subDt, input, i === substeps - 1, clampedDt);
    }

    this.updateParticles(clampedDt);
    return latestSnapshot!;
  }

  private stepPhysics(
    dt: number,
    input: InputState,
    emitEffects: boolean,
    frameDt: number
  ): TelemetrySnapshot {
    const { car } = this;
    const maxSteerRad =
      this.model === 'realistic'
        ? (this.realisticParams.maxSteerDeg * Math.PI) / 180
        : (34 * Math.PI) / 180;

    // Smooth steering actuator
    const targetSteer = input.steer * maxSteerRad;
    const steerRate = 7.5;
    car.steerAngle += (targetSteer - car.steerAngle) * Math.min(1, steerRate * dt);

    const cosH = Math.cos(car.heading);
    const sinH = Math.sin(car.heading);
    // Forward unit vector: (cosH, sinH), Right unit vector: (-sinH, cosH)
    const vForward = car.vx * cosH + car.vy * sinH;
    const vSideways = car.vx * -sinH + car.vy * cosH;
    const speed = Math.hypot(car.vx, car.vy);

    let frontSlipDeg = 0;
    let rearSlipDeg = 0;
    let rearLateralForceNorm = 0;
    let rearGripLimitNorm = 1.0;
    let frontLoadPct = 50;
    let rearLoadPct = 50;
    let isDrifting = false;

    if (this.model === 'simple') {
      const p = this.simpleParams;

      // 1. Longitudinal acceleration
      let accel = input.throttle * p.enginePower;
      if (input.brake > 0) {
        if (vForward > 0.8) {
          accel -= input.brake * 21.0;
        } else {
          accel -= input.brake * 8.5; // reverse
        }
      }
      if (input.handbrake) {
        accel -= Math.sign(vForward) * 3.5;
      }

      // 2. Check drift threshold (the core formula from the prompt!)
      const absSideways = Math.abs(vSideways);
      const sharpTurnOversteer = speed > 11 && Math.abs(car.steerAngle) > 0.36 && input.throttle > 0.5;
      isDrifting =
        speed > 2.5 &&
        (absSideways > p.gripThreshold || (input.handbrake && speed > 4.0) || sharpTurnOversteer);

      // 3. Steering & yaw dynamics
      const speedFactor = Math.min(1, speed / 5.0);
      const directionSign = vForward >= -0.5 ? 1 : -1;
      const baseTurnRate = (car.steerAngle / 0.6) * 2.55 * speedFactor * directionSign;

      let targetYawRate = baseTurnRate;
      if (isDrifting) {
        // Extra oversteer rotation when initiating / sliding, modulated by counter-steer
        const slideSign = Math.sign(vSideways) || Math.sign(car.steerAngle);
        const oversteerBoost = slideSign * (input.handbrake ? 1.15 : 0.55) * p.rotationAssist;
        targetYawRate = baseTurnRate * 1.12 - oversteerBoost * 0.45;
      }

      car.angularVel += (targetYawRate - car.angularVel) * Math.min(1, 10.5 * dt);
      car.heading = normalizeAngle(car.heading + car.angularVel * dt);

      // 4. Lateral friction (grip vs slide)
      const gripFactor = input.handbrake
        ? p.driftLateralGrip * (1 - p.handbrakeDrop)
        : isDrifting
        ? p.driftLateralGrip
        : 7.5; // High normal lateral grip when below threshold

      // Slight speed loss while sliding sideways
      const driftDrag = isDrifting ? 0.22 * absSideways * 0.08 : 0;
      const newVForward =
        vForward + (accel - vForward * 0.16 - Math.sign(vForward) * driftDrag) * dt;
      const newVSideways = vSideways * Math.exp(-gripFactor * dt);

      const newCos = Math.cos(car.heading);
      const newSin = Math.sin(car.heading);
      car.vx = newVForward * newCos - newVSideways * newSin;
      car.vy = newVForward * newSin + newVSideways * newCos;

      // Derived telemetry for chart compatibility
      const slipRad = speed > 0.8 ? Math.atan2(vSideways, Math.max(1.0, Math.abs(vForward))) : 0;
      rearSlipDeg = (slipRad * 180) / Math.PI;
      frontSlipDeg = rearSlipDeg - (car.steerAngle * 180) / Math.PI * 0.4;
      rearGripLimitNorm = input.handbrake ? 1 - p.handbrakeDrop : 1.0;
      rearLateralForceNorm = Math.min(1.15, absSideways / Math.max(0.5, p.gripThreshold));
      frontLoadPct = Math.max(32, Math.min(68, 50 - accel * 0.7));
      rearLoadPct = 100 - frontLoadPct;
    } else {
      // REALISTIC BICYCLE + PACEJKA TIRE MODEL
      const p = this.realisticParams;
      const mass = 1350; // kg
      const Iz = 2350; // kg*m^2
      const Lf = 1.32; // m front axle from CG
      const Lr = 1.38; // m rear axle from CG
      const L = Lf + Lr;
      const hCg = 0.52;
      const g = 9.81;

      // Dynamic weight transfer from previous longitudinal acceleration
      const staticFront = (mass * g * Lr) / L;
      const staticRear = (mass * g * Lf) / L;
      const transfer = ((mass * this.lastAx * hCg) / L) * p.weightTransfer;
      const fzFront = Math.max(1800, Math.min(mass * g - 1500, staticFront - transfer));
      const fzRear = Math.max(1500, Math.min(mass * g - 1800, staticRear + transfer));

      frontLoadPct = (fzFront / (fzFront + fzRear)) * 100;
      rearLoadPct = 100 - frontLoadPct;

      // Body-frame velocities: vxBody = forward, vyBody = lateral (right positive)
      const vxBody = vForward;
      const vyBody = vSideways;

      // Slip angles (radians)
      let alphaF = 0;
      let alphaR = 0;
      if (speed > 0.6) {
        const vxEff = Math.max(1.2, Math.abs(vxBody));
        const dir = vxBody >= -0.2 ? 1 : -1;
        alphaF = Math.atan2(vyBody + Lf * car.angularVel, vxEff) - car.steerAngle * dir;
        alphaR = Math.atan2(vyBody - Lr * car.angularVel, vxEff);
      }

      frontSlipDeg = (alphaF * 180) / Math.PI;
      rearSlipDeg = (alphaR * 180) / Math.PI;

      // Drive & brake longitudinal force
      const maxDriveForce = 7800 * p.rearPowerBias;
      let fxRear = input.throttle * maxDriveForce;
      let fxFront = 0;

      if (input.brake > 0) {
        if (vxBody > 0.5) {
          fxFront -= input.brake * 7500;
          fxRear -= input.brake * 4500;
        } else {
          fxRear -= input.brake * 4200; // Reverse
        }
      }

      if (input.handbrake) {
        fxRear -= Math.sign(vxBody || 1) * 5200;
      }

      // Pacejka lateral tire forces (opposing slip angle)
      const muFront = p.peakFriction * 1.04;
      let muRear = p.peakFriction;
      if (input.handbrake) {
        muRear *= 0.22; // Handbrake locks rear wheels -> dramatic lateral grip drop
      }

      // Friction circle coupling on rear drive axle (power oversteer!)
      const maxRearTotal = muRear * fzRear;
      const usedRatio = Math.min(0.94, Math.abs(fxRear) / Math.max(100, maxRearTotal));
      const lateralAvailable = Math.sqrt(Math.max(0.08, 1 - usedRatio * usedRatio));

      const fyFront = -muFront * fzFront * pacejkaNormalized(alphaF, p.pacejkaStiffness);
      const fyRear =
        -muRear * fzRear * lateralAvailable * pacejkaNormalized(alphaR, p.pacejkaStiffness * 0.95);

      rearGripLimitNorm = muRear * lateralAvailable;
      rearLateralForceNorm = Math.abs(fyRear) / staticRear;

      // Aerodynamic + rolling resistance
      const dragFx = -0.45 * vxBody * Math.abs(vxBody) - 180 * Math.sign(vxBody) * Math.min(1, Math.abs(vxBody));

      // Net forces in body frame
      const fxTotal = fxRear + fxFront * Math.cos(car.steerAngle) - fyFront * Math.sin(car.steerAngle) + dragFx;
      const fyTotal = fyRear + fyFront * Math.cos(car.steerAngle) + fxFront * Math.sin(car.steerAngle);

      // Yaw torque around CG
      const yawTorque = Lf * (fyFront * Math.cos(car.steerAngle)) - Lr * fyRear;

      const axBody = fxTotal / mass;
      const ayBody = fyTotal / mass;
      this.lastAx = axBody;

      // Integrate in body frame (including centripetal term: dvx/dt = ax + vy*omega, dvy/dt = ay - vx*omega)
      const nextVxBody = vxBody + (axBody + vyBody * car.angularVel) * dt;
      const nextVyBody = vyBody + (ayBody - vxBody * car.angularVel) * dt;

      // Subtle aerodynamic yaw damping at very low speeds so car comes to clean stop
      const yawDamping = speed < 1.5 ? 4.5 * car.angularVel : 0.35 * car.angularVel;
      car.angularVel += (yawTorque / Iz - yawDamping) * dt;
      car.heading = normalizeAngle(car.heading + car.angularVel * dt);

      const newCos = Math.cos(car.heading);
      const newSin = Math.sin(car.heading);
      car.vx = nextVxBody * newCos - nextVyBody * newSin;
      car.vy = nextVxBody * newSin + nextVyBody * newCos;

      isDrifting = speed > 3.5 && (Math.abs(rearSlipDeg) > 10 || (input.handbrake && speed > 4.5));
    }

    // Integrate world position
    car.x += car.vx * dt;
    car.y += car.vy * dt;

    // Soft arena boundary bounce/slide
    const margin = 4;
    if (car.x < margin) {
      car.x = margin;
      car.vx = Math.abs(car.vx) * 0.55;
    } else if (car.x > WORLD_WIDTH - margin) {
      car.x = WORLD_WIDTH - margin;
      car.vx = -Math.abs(car.vx) * 0.55;
    }
    if (car.y < margin) {
      car.y = margin;
      car.vy = Math.abs(car.vy) * 0.55;
    } else if (car.y > WORLD_HEIGHT - margin) {
      car.y = WORLD_HEIGHT - margin;
      car.vy = -Math.abs(car.vy) * 0.55;
    }

    // Compute drift angle (angle between heading and velocity vector)
    let driftAngleDeg = 0;
    if (speed > 1.2) {
      const velAngle = Math.atan2(car.vy, car.vx);
      driftAngleDeg = (normalizeAngle(car.heading - velAngle) * 180) / Math.PI;
    }

    const absDriftDeg = Math.abs(driftAngleDeg);
    const isSpinout = speed > 2.5 && absDriftDeg > 98;

    // Counter-steering detection: steering opposite to the sideways slide
    // If car nose is rotated clockwise relative to velocity (driftAngle > 0, sliding left),
    // counter-steering means turning left (steer < 0) or vice versa.
    const isCounterSteering =
      isDrifting &&
      Math.abs(car.steerAngle) > 0.06 &&
      Math.sign(car.steerAngle) !== Math.sign(vSideways);

    // State classification & Drift Scoring
    let state: DriftState = 'GRIP';
    if (isSpinout) {
      state = 'SPINOUT';
      this.currentDriftScore = 0;
      this.driftDuration = 0;
      this.spinoutCooldown = 0.6;
    } else if (this.spinoutCooldown > 0) {
      this.spinoutCooldown = Math.max(0, this.spinoutCooldown - dt);
      state = 'GRIP';
    } else if (isDrifting && absDriftDeg > 8) {
      state = 'DRIFTING';
      this.driftDuration += dt;
      const angleFactor = Math.min(65, absDriftDeg) / 45;
      const speedFactor = Math.min(2.2, speed / 14);
      this.currentDriftScore += angleFactor * speedFactor * 140 * dt;
    } else {
      // Bank score cleanly if finished drifting
      if (this.currentDriftScore > 25) {
        this.totalScore += Math.round(this.currentDriftScore);
        this.bestDriftScore = Math.max(this.bestDriftScore, Math.round(this.currentDriftScore));
      }
      this.currentDriftScore = 0;
      this.driftDuration = 0;
    }

    // Visual effects: skid marks + smoke from rear tires
    if (emitEffects) {
      this.emitWheelEffects(isDrifting || isSpinout || input.handbrake, speed, absDriftDeg, frameDt);
    }

    // Build dynamic educational coaching tip
    let coachingTip = 'Accelerate into a turn and tap Space (Handbrake) or apply sharp throttle to break rear grip.';
    if (state === 'SPINOUT') {
      coachingTip =
        'Spinout: Drift angle exceeded ~95°. Reduce throttle earlier and steer opposite to the slide (counter-steer).';
    } else if (state === 'DRIFTING') {
      if (isCounterSteering) {
        coachingTip =
          'Counter-steering active: Front wheels point into the direction of travel while rear tires slide — modulate throttle to hold angle.';
      } else if (input.handbrake) {
        coachingTip =
          'Handbrake initiation: Rear tire grip dropped instantly, rotating the tail out.';
      } else {
        coachingTip =
          'Rear grip exceeded: Car is sliding. Steer opposite the slide (A/D) to counter-steer and prevent a spinout.';
      }
    } else if (speed > 12) {
      coachingTip =
        'High speed grip: Turn sharply or hold Space + Throttle to push sideways velocity past the grip limit.';
    }

    const rpmNorm = Math.min(1, 0.18 + (speed / 34) * 0.65 + (input.throttle * (isDrifting ? 0.25 : 0.12)));

    return {
      speedKmh: speed * 3.6,
      speedMs: speed,
      forwardSpeed: vForward,
      sidewaysSpeed: vSideways,
      driftAngleDeg,
      frontSlipDeg,
      rearSlipDeg,
      rearLateralForceNorm,
      rearGripLimitNorm,
      frontLoadPct,
      rearLoadPct,
      state,
      isCounterSteering,
      isHandbraking: input.handbrake,
      rpmNorm,
      currentDriftScore: Math.round(this.currentDriftScore),
      totalScore: this.totalScore,
      bestDriftScore: this.bestDriftScore,
      driftDuration: this.driftDuration,
      coachingTip,
    };
  }

  private emitWheelEffects(
    sliding: boolean,
    speed: number,
    absDriftDeg: number,
    _dt: number
  ) {
    const { car } = this;
    const cosH = Math.cos(car.heading);
    const sinH = Math.sin(car.heading);

    // Rear wheel world positions (offset -1.35m back, +/- 0.82m wide)
    const rearOffset = -1.38;
    const halfTrack = 0.84;

    const rlX = car.x + cosH * rearOffset - sinH * -halfTrack;
    const rlY = car.y + sinH * rearOffset + cosH * -halfTrack;
    const rrX = car.x + cosH * rearOffset - sinH * halfTrack;
    const rrY = car.y + sinH * rearOffset + cosH * halfTrack;

    if (car.hasPrevWheels && sliding && speed > 2.2) {
      const intensity = Math.min(0.85, 0.25 + (absDriftDeg / 55) * 0.6);
      this.skidMarks.push(
        { x1: car.prevRearLeftX, y1: car.prevRearLeftY, x2: rlX, y2: rlY, alpha: intensity, width: 0.34 },
        { x1: car.prevRearRightX, y1: car.prevRearRightY, x2: rrX, y2: rrY, alpha: intensity, width: 0.34 }
      );

      // Keep skid buffer bounded for 60fps performance
      if (this.skidMarks.length > 1400) {
        this.skidMarks.splice(0, this.skidMarks.length - 1400);
      }

      // Emit smoke particles
      if (speed > 4.5 && Math.random() < 0.85) {
        const spawnSmoke = (wx: number, wy: number) => {
          const maxLife = 0.65 + Math.random() * 0.55;
          this.smokeParticles.push({
            x: wx + (Math.random() - 0.5) * 0.35,
            y: wy + (Math.random() - 0.5) * 0.35,
            vx: (Math.random() - 0.5) * 1.8 - car.vx * 0.08,
            vy: (Math.random() - 0.5) * 1.8 - car.vy * 0.08,
            radius: 0.45 + Math.random() * 0.35,
            alpha: Math.min(0.45, 0.18 + (absDriftDeg / 70) * 0.28),
            life: 0,
            maxLife,
          });
        };
        spawnSmoke(rlX, rlY);
        spawnSmoke(rrX, rrY);

        if (this.smokeParticles.length > 260) {
          this.smokeParticles.splice(0, this.smokeParticles.length - 260);
        }
      }
    }

    car.prevRearLeftX = rlX;
    car.prevRearLeftY = rlY;
    car.prevRearRightX = rrX;
    car.prevRearRightY = rrY;
    car.hasPrevWheels = true;
  }

  private updateParticles(dt: number) {
    for (let i = this.smokeParticles.length - 1; i >= 0; i--) {
      const p = this.smokeParticles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.smokeParticles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.radius += 1.65 * dt;
    }
  }
}
