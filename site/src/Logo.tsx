import React from "react";
import { logoWidth, mark, word } from "./logo";

export const Logo = () => (
  <svg className="logo-art" viewBox={`0 0 ${logoWidth} 34`} role="img" aria-label="i-Solar">
    <path fill="currentColor" d={mark + word} />
  </svg>
);
export const Mark = () => (
  <svg viewBox="-1 0 41 33" aria-hidden="true">
    <path fill="currentColor" d={mark} />
  </svg>
);
