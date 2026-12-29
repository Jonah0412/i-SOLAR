import React from "react";
import Hero from "./Hero";
import Day from "./Day";
import Calc from "./Calc";
import { End, Irec, Kinds, People, Plant, Products, Questions, Rebate, Say, Steps } from "./Sections";
import Reviews from "./Reviews";

export default function Home() {
  return (
    <>
      <Hero />
      <Irec />
      <Day />
      <Calc />
      <Say />
      <Kinds />
      <Plant />
      <Steps />
      <Rebate />
      <Products />
      <People />
      <Reviews />
      <Questions />
      <End />
    </>
  );
}
