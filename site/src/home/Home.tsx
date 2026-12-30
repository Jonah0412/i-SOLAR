// The front page says each thing once and briefly; the detail is one tap away.
import React from "react";
import Hero from "./Hero";
import Calc from "./Calc";
import Day from "./Day";
import { End, HowShort, Kinds } from "./Sections";
import Reviews from "./Reviews";
import { Where } from "./Where";
import { Energy, More } from "./More";

export default function Home() {
  return (
    <>
      <Hero />
      {/* Solar Solutions first and largest. */}
      <Kinds />
      {/* The same day, with and without a battery, as on the home solutions page. */}
      <Day short />
      <Calc />
      {/* Then Energy Intelligence, then everything else. */}
      <Energy />
      <More />
      <HowShort />
      <Reviews />
      <Where short />
      <End />
    </>
  );
}
