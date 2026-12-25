import React from "react";
export default function Campus() {
  let seed = 531;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const many = (n, f) =>
    Array.from({ length: n }, (_, i) => <g key={i}>{f(i)}</g>);
  return (
    <svg
      className="campus"
      viewBox="0 0 420 147"
      aria-hidden="true"
      stroke="color-mix(in srgb,var(--green) 95%,var(--bg))"
      strokeWidth=".9"
      fill="var(--bg)"
      strokeLinejoin="round"
    >
      <circle cx="247" cy="65" r="45" fill="var(--sun)" stroke="none" />
      {many(24, (i) => (
        <path
          stroke="color-mix(in srgb,var(--green) 30%,var(--bg))"
          strokeWidth=".6"
          d={
            "M" +
            (i % 2 ? 65 + r() * 73 : 260 + r() * 76) +
            " " +
            (40 + r() * 80) +
            "h" +
            (10 + r() * 40)
          }
        />
      ))}
      <path
        fill="none"
        strokeWidth="1.5"
        d="M117 38q5 -2 9 4q2 -6 8 -7M144 25q6 -1 8 4q1 -5 7 -6M303 43q4 -1 7 4q3 -5 7 -5"
      />
      {many(2, (i) => (
        <g transform={i ? "translate(420 0) scale(-1 1)" : ""}>
          <path
            d="M75 131V89l16 -15h83v57Z"
            fill="color-mix(in srgb,var(--green) 12%,var(--bg))"
          />
          <path d="M76 89h92v4H76zM75 109h93v3H75z" />
          {many(7, (j) => (
            <path
              d={"M" + (81 + 12 * j) + " 97h5v9h-5z m0 18h5v12h-5z"}
              fill="color-mix(in srgb,var(--green) 67%,var(--bg))"
            />
          ))}
          {many(6, (j) => (
            <g
              transform={
                "translate(" +
                (31 + j * 17) +
                " 132) scale(" +
                (0.45 + r() * 0.48) +
                ")"
              }
            >
              {many(95, (k) => {
                let a = r() * 6.28,
                  b = r() * 25;
                return (
                  <circle
                    cx={Math.cos(a) * b * 0.8}
                    cy={-37 + Math.sin(a) * b}
                    r={2 + r() * 6}
                    fill={
                      k % 3
                        ? "color-mix(in srgb,var(--green) 26%,var(--bg))"
                        : "color-mix(in srgb,var(--green) 47%,var(--bg))"
                    }
                    strokeWidth=".55"
                  />
                );
              })}
              <path
                d="M-1 0L0 -46L2 0M0 -12l-13 -24M0 -22l11 -18"
                fill="color-mix(in srgb,var(--green) 90%,var(--bg))"
                strokeWidth="1.4"
              />
            </g>
          ))}
        </g>
      ))}
      <path
        d="M210 4v17m0-16l16 4-16 5"
        fill="color-mix(in srgb,var(--green) 90%,var(--bg))"
      />
      <path
        d="M181 66v-9h58v9M185 57q0-22 25-32q25 10 25 32Z"
        fill="color-mix(in srgb,var(--green) 32%,var(--bg))"
      />
      {many(11, (i) => (
        <path
          d={"M210 25Q" + (188 + i * 4.4) + " 35 " + (187 + i * 4.6) + " 57"}
          fill="none"
          strokeWidth=".7"
        />
      ))}
      <path d="M204 26v-6h12v6zM178 56h64v3h-64zM182 59h56v18h-56z" />
      {many(8, (i) => (
        <path d={"M" + (185 + i * 6.5) + " 71v-7q2-5 4 0v7Z"} fill="#4a7b6a" />
      ))}
      <path
        d="M152 90L210 64L268 90v5H152Z M161 88l49-20 49 20Z"
        fill="color-mix(in srgb,var(--green) 8%,var(--bg))"
      />
      <circle cx="210" cy="80" r="6" />
      <path d="M210 76v4l3 2" />
      <path
        d="M156 95h108v34H156Z"
        fill="color-mix(in srgb,var(--green) 71%,var(--bg))"
      />
      {many(6, (i) => (
        <g transform={"translate(" + (159 + 19 * i) + " 95)"}>
          <path d="M-2 0h11v3H7v28h2v3H-2v-3H0V3H-2Z" />
          <path d="M2 4v23M5 4v23" strokeWidth=".6" />
        </g>
      ))}
      <path d="M153 129h114v3h4v3h5v3H144v-3h5v-3h4Z M149 135h122M153 132h114" />
      {many(43, (i) => (
        <path
          strokeWidth=".6"
          d={"M" + (r() * 344 + 12) + " " + (132 + r() * 10) + "h" + r() * 57}
        />
      ))}
    </svg>
  );
}
