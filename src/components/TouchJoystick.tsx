import React, { useEffect, useRef, useState } from 'react';

interface TouchJoystickProps {
  onMove: (x: number, y: number) => void;
}

const JOYSTICK_DEADZONE = 0.08;

export function TouchJoystick({ onMove }: TouchJoystickProps) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const onMoveRef = useRef(onMove);
  onMoveRef.current = onMove;
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [active, setActive] = useState(false);

  const resetStick = () => {
    if (pointerIdRef.current !== null) {
      pointerIdRef.current = null;
    }
    setActive(false);
    setKnob({ x: 0, y: 0 });
    onMoveRef.current(0, 0);
  };

  useEffect(() => {
    const handleGlobalReset = () => {
      if (pointerIdRef.current !== null) {
        resetStick();
      }
    };
    const handleVisibility = () => {
      if (document.hidden && pointerIdRef.current !== null) {
        resetStick();
      }
    };
    window.addEventListener('blur', handleGlobalReset);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('blur', handleGlobalReset);
      document.removeEventListener('visibilitychange', handleVisibility);
      onMoveRef.current(0, 0);
    };
  }, []);

  const updateFromClientPoint = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;

    const maxRadius = rect.width * 0.33 || 34;

    const rawDx = clientX - cx;
    const rawDy = clientY - cy;
    const dist = Math.hypot(rawDx, rawDy);

    if (dist === 0) {
      setKnob({ x: 0, y: 0 });
      onMove(0, 0);
      return;
    }

    const ux = rawDx / dist;
    const uy = rawDy / dist;
    const clampedDist = Math.min(dist, maxRadius);
    setKnob({ x: ux * clampedDist, y: uy * clampedDist });

    const normMag = clampedDist / maxRadius;
    if (normMag < JOYSTICK_DEADZONE) {
      onMove(0, 0);
      return;
    }
    const rescaled = (normMag - JOYSTICK_DEADZONE) / (1 - JOYSTICK_DEADZONE);
    onMove(ux * rescaled, uy * rescaled);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (e.pointerType === 'touch' || e.pointerType === 'pen') {
      e.preventDefault();
    }
    if (pointerIdRef.current !== null) return;
    pointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture is unavailable
    }
    setActive(true);
    updateFromClientPoint(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (pointerIdRef.current !== e.pointerId) return;
    updateFromClientPoint(e.clientX, e.clientY);
  };

  const releaseStick = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (pointerIdRef.current !== e.pointerId) return;
    resetStick();
  };

  return (
    <div
      ref={baseRef}
      role="application"
      aria-label="Move joystick"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={releaseStick}
      onPointerCancel={releaseStick}
      onLostPointerCapture={releaseStick}
      className="relative flex items-center justify-center w-[96px] h-[96px] sm:w-[116px] sm:h-[116px] rounded-full bg-[#1f1610]/72 border border-amber-100/25 shadow-lg touch-none select-none cursor-grab active:cursor-grabbing"
    >
      {/* Subtle directional guides */}
      <span className="pointer-events-none absolute top-2 text-[9px] sm:text-[10px] font-semibold text-amber-100/45">
        W
      </span>
      <span className="pointer-events-none absolute bottom-2 text-[9px] sm:text-[10px] font-semibold text-amber-100/45">
        S
      </span>
      <span className="pointer-events-none absolute left-2.5 text-[9px] sm:text-[10px] font-semibold text-amber-100/45">
        A
      </span>
      <span className="pointer-events-none absolute right-2.5 text-[9px] sm:text-[10px] font-semibold text-amber-100/45">
        D
      </span>

      {/* Thumb knob */}
      <div
        className={`pointer-events-none w-10 h-10 sm:w-12 sm:h-12 rounded-full border transition-colors duration-150 ${
          active
            ? 'bg-amber-400 border-amber-100 shadow-md'
            : 'bg-amber-100/85 border-amber-50/60'
        }`}
        style={{
          transform: `translate3d(${knob.x}px, ${knob.y}px, 0)`,
        }}
      />
    </div>
  );
}
