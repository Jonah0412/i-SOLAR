import React from "react";
import Hero from "./Hero";
import Day from "./Day";
import Calc from "./Calc";
import { End, Kinds, People, Products, Questions, Rebate, Say, Steps } from "./Sections";

export default function Home() {
  return (
    <>
      <Hero />
      <Day />
      <Calc />
      <Say />
      <Kinds />
      <Steps />
      <Rebate />
      <Products />
      <People />
      <Questions />
      <End />
    </>
  );
}
