export const CODE_SNIPPETS = {
  simple: {
    javascript: `// 1. Simple Game Physics (Velocity Projection + Grip Threshold)
function updateSimpleDriftCar(car, input, dt) {
  const forward = { x: Math.cos(car.heading), y: Math.sin(car.heading) };
  const right   = { x: -Math.sin(car.heading), y: Math.cos(car.heading) };

  // Split world velocity into forward & sideways components
  const vForward  = car.vx * forward.x + car.vy * forward.y;
  const vSideways = car.vx * right.x   + car.vy * right.y;

  // Trigger drift when sideways velocity exceeds grip threshold or handbrake is pulled
  const speed = Math.hypot(car.vx, car.vy);
  const isDrifting = speed > 2.5 && (
    Math.abs(vSideways) > car.gripThreshold || input.handbrake
  );

  // Reduce lateral grip during drift so the rear slides
  const lateralGrip = input.handbrake
    ? car.driftGrip * 0.25
    : isDrifting ? car.driftGrip : 7.5;

  // Apply throttle, drag, and lateral friction
  const accel = input.throttle * car.enginePower - input.brake * 18.0;
  const nextForward  = vForward + (accel - vForward * 0.16) * dt;
  const nextSideways = vSideways * Math.exp(-lateralGrip * dt);

  // Steering + extra oversteer rotation while drifting
  const turnRate = input.steer * 2.6 * Math.min(1, speed / 5.0);
  const driftAssist = isDrifting ? Math.sign(vSideways) * 0.65 : 0;
  car.heading += (turnRate - driftAssist) * dt;

  // Reconstruct world velocity
  car.vx = nextForward * Math.cos(car.heading) - nextSideways * Math.sin(car.heading);
  car.vy = nextForward * Math.sin(car.heading) + nextSideways * Math.cos(car.heading);
  car.x += car.vx * dt;
  car.y += car.vy * dt;

  // Drift angle (degrees) for scoring, tire smoke, and skid marks
  const driftAngle = (car.heading - Math.atan2(car.vy, car.vx)) * (180 / Math.PI);
  return { isDrifting, driftAngle };
}`,
    python: `# 1. Simple Game Physics (Velocity Projection + Grip Threshold)
import math

def update_simple_drift_car(car, throttle, brake, steer, handbrake, dt):
    fx, fy = math.cos(car.heading), math.sin(car.heading)
    rx, ry = -math.sin(car.heading), math.cos(car.heading)

    # Project velocity onto forward and sideways axes
    v_forward  = car.vx * fx + car.vy * fy
    v_sideways = car.vx * rx + car.vy * ry
    speed = math.hypot(car.vx, car.vy)

    # Oversteer / Drift state check
    is_drifting = speed > 2.5 and (
        abs(v_sideways) > car.grip_threshold or handbrake
    )

    # Lower lateral friction allows sustained sideways slide
    lateral_grip = (
        car.drift_grip * 0.25 if handbrake
        else car.drift_grip if is_drifting
        else 7.5
    )

    accel = throttle * car.engine_power - brake * 18.0
    next_forward  = v_forward + (accel - v_forward * 0.16) * dt
    next_sideways = v_sideways * math.exp(-lateral_grip * dt)

    turn_rate = steer * 2.6 * min(1.0, speed / 5.0)
    drift_assist = math.copysign(0.65, v_sideways) if is_drifting else 0.0
    car.heading += (turn_rate - drift_assist) * dt

    car.vx = next_forward * math.cos(car.heading) - next_sideways * math.sin(car.heading)
    car.vy = next_forward * math.sin(car.heading) + next_sideways * math.cos(car.heading)
    car.x += car.vx * dt
    car.y += car.vy * dt

    drift_angle_deg = math.degrees(car.heading - math.atan2(car.vy, car.vx))
    return is_drifting, drift_angle_deg`,
  },
  realistic: {
    javascript: `// 2. Realistic Bicycle + Pacejka Magic Formula Tire Model
function pacejkaLateralForce(alphaRad, normalLoadFz, mu, B = 8.5) {
  const C = 1.45, D = 1.0, E = 0.25;
  const x = B * alphaRad;
  return -mu * normalLoadFz * D * Math.sin(C * Math.atan(x - E * (x - Math.atan(x))));
}

function updateRealisticDriftCar(car, input, dt) {
  const { mass, Iz, Lf, Lr, hCg, mu } = car;
  const L = Lf + Lr;

  // Dynamic longitudinal weight transfer (accel shifts load to rear; braking to front)
  const transfer = (mass * car.lastAx * hCg) / L;
  const fzFront = Math.max(1800, (mass * 9.81 * Lr) / L - transfer);
  const fzRear  = Math.max(1500, (mass * 9.81 * Lf) / L + transfer);

  // Transform velocity into car body frame
  const cosH = Math.cos(car.heading), sinH = Math.sin(car.heading);
  const vx = car.vx * cosH + car.vy * sinH;
  const vy = car.vx * -sinH + car.vy * cosH;
  const vxEff = Math.max(1.2, Math.abs(vx));

  // Front & rear tire slip angles (radians)
  const alphaF = Math.atan2(vy + Lf * car.omega, vxEff) - input.steerAngle;
  const alphaR = Math.atan2(vy - Lr * car.omega, vxEff);

  // Rear drive force reduces available lateral grip via the Friction Circle
  const fxRear = input.throttle * 8200 - (input.handbrake ? 5000 : 0);
  const muRear = input.handbrake ? mu * 0.22 : mu;
  const usedRatio = Math.min(0.94, Math.abs(fxRear) / (muRear * fzRear));
  const lateralAvailable = Math.sqrt(Math.max(0.08, 1 - usedRatio * usedRatio));

  // Pacejka lateral tire forces
  const fyFront = pacejkaLateralForce(alphaF, fzFront, mu * 1.04);
  const fyRear  = pacejkaLateralForce(alphaR, fzRear, muRear) * lateralAvailable;

  // Net body forces & yaw torque (Lf * Fy_front - Lr * Fy_rear)
  const fxTotal = fxRear - fyFront * Math.sin(input.steerAngle);
  const fyTotal = fyRear + fyFront * Math.cos(input.steerAngle);
  const yawTorque = Lf * (fyFront * Math.cos(input.steerAngle)) - Lr * fyRear;

  const nextVx = vx + (fxTotal / mass + vy * car.omega) * dt;
  const nextVy = vy + (fyTotal / mass - vx * car.omega) * dt;
  car.omega += (yawTorque / Iz) * dt;
  car.heading += car.omega * dt;

  car.vx = nextVx * Math.cos(car.heading) - nextVy * Math.sin(car.heading);
  car.vy = nextVx * Math.sin(car.heading) + nextVy * Math.cos(car.heading);
}`,
    python: `# 2. Realistic Bicycle + Pacejka Magic Formula Tire Model
import math

def pacejka_lateral_force(alpha_rad, fz, mu, B=8.5):
    C, D, E = 1.45, 1.0, 0.25
    x = B * alpha_rad
    return -mu * fz * D * math.sin(C * math.atan(x - E * (x - math.atan(x))))

def update_realistic_drift_car(car, throttle, steer_angle, handbrake, dt):
    L = car.lf + car.lr
    # Weight transfer between front and rear axles
    transfer = (car.mass * car.last_ax * car.h_cg) / L
    fz_front = max(1800.0, (car.mass * 9.81 * car.lr) / L - transfer)
    fz_rear  = max(1500.0, (car.mass * 9.81 * car.lf) / L + transfer)

    cos_h, sin_h = math.cos(car.heading), math.sin(car.heading)
    vx = car.vx * cos_h + car.vy * sin_h
    vy = car.vx * -sin_h + car.vy * cos_h
    vx_eff = max(1.2, abs(vx))

    # Front & rear tire slip angles
    alpha_f = math.atan2(vy + car.lf * car.omega, vx_eff) - steer_angle
    alpha_r = math.atan2(vy - car.lr * car.omega, vx_eff)

    # Friction circle: heavy rear throttle leaves less grip for cornering
    fx_rear = throttle * 8200.0 - (5000.0 if handbrake else 0.0)
    mu_rear = car.mu * 0.22 if handbrake else car.mu
    used_ratio = min(0.94, abs(fx_rear) / (mu_rear * fz_rear))
    lateral_avail = math.sqrt(max(0.08, 1.0 - used_ratio * used_ratio))

    fy_front = pacejka_lateral_force(alpha_f, fz_front, car.mu * 1.04)
    fy_rear  = pacejka_lateral_force(alpha_r, fz_rear, mu_rear) * lateral_avail

    fx_total = fx_rear - fy_front * math.sin(steer_angle)
    fy_total = fy_rear + fy_front * math.cos(steer_angle)
    yaw_torque = car.lf * (fy_front * math.cos(steer_angle)) - car.lr * fy_rear

    next_vx = vx + (fx_total / car.mass + vy * car.omega) * dt
    next_vy = vy + (fy_total / car.mass - vx * car.omega) * dt
    car.omega += (yaw_torque / car.iz) * dt
    car.heading += car.omega * dt

    car.vx = next_vx * math.cos(car.heading) - next_vy * math.sin(car.heading)
    car.vy = next_vx * math.sin(car.heading) + next_vy * math.cos(car.heading)`,
  },
} as const;
