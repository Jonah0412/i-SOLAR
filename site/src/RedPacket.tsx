import React from "react";

/** A red packet, drawn. */
export function RedPacket({ size = 34 }: { size?: number }) {
  return (
    <svg className="red-packet" width={size} height={(size * 44) / 34} viewBox="0 0 34 44" aria-hidden="true">
      <rect x="1" y="1" width="32" height="42" rx="5" fill="#c6282f" />
      <path d="M1 6a5 5 0 0 1 5-5h22a5 5 0 0 1 5 5v7c-5 5-10 7-16 7S6 18 1 13z" fill="#a81f27" />
      <circle cx="17" cy="20" r="6" fill="#f2b84b" />
      <circle cx="17" cy="20" r="2.6" fill="none" stroke="#a81f27" strokeWidth="1.4" />
    </svg>
  );
}
