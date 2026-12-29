import React from "react";
import Hero from "./Hero";
import Day from "./Day";
import Calc from "./Calc";
import { End, Irec, Kinds, People, Plant, Questions, Rebate, Say, Steps } from "./Sections";
import Reviews from "./Reviews";
import { Customers, EnergyHead, Featured, Green, Intro, Player, ProjectsStrip } from "./More";
import { WhoDoes } from "../inner/blocks";

export default function Home() {
  return (
    <>
      <Hero />
      <Intro />
      {/* Solar Solutions first and largest. */}
      <Kinds />
      <Calc />
      <Day />
      {/* Then Energy Intelligence. */}
      <EnergyHead />
      <Irec />
      <Plant />
      {/* Then Green Building, led by partners. */}
      <Green />
      <Player />
      <Customers />
      <Featured />
      <ProjectsStrip />
      {/* Trust and delivery, then contact. */}
      <Say />
      <Steps />
      <WhoDoes />
      <Rebate />
      <People />
      <Reviews />
      <Questions />
      <End />
    </>
  );
}
