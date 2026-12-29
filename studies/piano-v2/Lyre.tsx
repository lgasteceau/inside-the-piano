import { useId } from "react";

export function Lyre({
  down,
  pedal,
}: {
  down: boolean;
  pedal: "left" | "middle";
}) {
  const active = pedal === "left" ? 25 : 56;
  const id = useId();
  return (
    <svg viewBox="0 0 112 58" aria-hidden="true">
      <defs>
        <linearGradient id={id} x2="1" y2="0">
          <stop stopColor="#9b6929" />
          <stop offset=".25" stopColor="#fbe8ab" />
          <stop offset=".65" stopColor="#c89b51" />
          <stop offset=".96" stopColor="#86602d" />
        </linearGradient>
      </defs>
      <path d="M7 3H105L108 5V26H4V5Z" fill="#31251f" />
      <path d="M6 7H106" stroke="#7b7066" />
      {[25, 56, 87].map((x) => (
        <g
          key={x}
          transform={`translate(${x} ${x === active && down ? 6 : 0})`}
          opacity={x === active ? 1 : 0.62}
        >
          <rect x="-11" y="12" width="22" height="9" rx="3" fill="#130f0a" />
          <path
            d="M-5 16H5L10 37Q10 46 0 46Q-10 46-10 37Z"
            stroke="#70471d"
            fill={`url(#${id})`}
          />
          <path d="M-7 39Q0 44 7 39" stroke="#f4d184" fill="none" />
          {x === active && (
            <circle
              r="4"
              cy="33"
              fill="#962720"
              stroke="#fff9e2"
              strokeWidth="1.3"
            />
          )}
        </g>
      ))}
    </svg>
  );
}
