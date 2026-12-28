// The departments of a semiconductor test-and-assembly factory, in the order a
// chip passes through them, then the two that serve the whole building.
// `slots` are the equipment slots in data.ts that each department owns.
export type Department = {
  name: string;
  short: string;
  // Place on the production line, or 0 for a support department.
  step: number;
  slots: number[];
  does: string;
  check: string;
};

export const departments: Department[] = [
  {
    name: "Wafer preparation",
    short: "Wafer prep",
    step: 1,
    slots: [12],
    does: "Thins each silicon wafer and saws it into single chips.",
    check: "Is the saw and its cooling water left on between lots?",
  },
  {
    name: "Die attach",
    short: "Die attach",
    step: 2,
    slots: [13],
    does: "Picks up each good chip and fixes it onto a metal frame.",
    check: "Are curing ovens held hot with nothing inside?",
  },
  {
    name: "Wire bonding",
    short: "Wire bond",
    step: 3,
    slots: [14],
    does: "Joins the chip to the frame with wires thinner than hair.",
    check: "Do idle bonders drop to standby, or stay fully heated?",
  },
  {
    name: "Moulding",
    short: "Moulding",
    step: 4,
    slots: [15],
    does: "Seals the chip and wires inside a black plastic body.",
    check: "Can press heaters start later, or in turns, to avoid one tall peak?",
  },
  {
    name: "Trim and form",
    short: "Trim & form",
    step: 5,
    slots: [16],
    does: "Cuts each part off the frame and bends its legs to shape.",
    check: "Do the press and conveyor stop when no frames are loaded?",
  },
  {
    name: "Final test",
    short: "Final test",
    step: 6,
    slots: [8, 9, 10],
    does: "Tests every finished chip on three kinds of handler.",
    check: "Are test heads powered while a handler waits for work?",
  },
  {
    name: "Tape, reel and packing",
    short: "Packing",
    step: 7,
    slots: [17],
    does: "Loads good parts onto reels, labels them and packs them.",
    check: "Is the heat sealer switched off at the end of a shift?",
  },
  {
    name: "Cooling, air and lights",
    short: "Cooling & air",
    step: 0,
    slots: [1, 3, 4, 5, 6, 0, 2],
    does: "Keeps the cleanroom cool and clean, and supplies water, compressed air and light.",
    check: "Fix air leaks and faulty pumps first; they waste power all day.",
  },
  {
    name: "Power, solar and ESS",
    short: "Power & ESS",
    step: 0,
    slots: [7, 11],
    does: "Brings power in, adds rooftop solar, and stores energy for the dearer hours.",
    check: "Is the ESS charging at the cheapest time for your tariff?",
  },
];

// The department of an equipment slot.
export const deptOf = (slot: number) =>
  departments.findIndex((d) => d.slots.includes(slot));
export const production = departments.filter((d) => d.step);
