import { createContext, useContext } from "react";
import type { Key } from "../ctx";
import type { Segment } from "../../../../src/savings";
import type { Actions, Data, Staff } from "./store";

/** `run` carries out an action and shows why if it cannot be done. */
export type StaffApp = { me: Staff; data: Data; today: string; actions: Actions; run: <T>(work: () => Promise<T>) => Promise<T | undefined> };
export const StaffContext = createContext<StaffApp>(null!);
export const useStaff = () => useContext(StaffContext);

export const segmentKey: Record<Segment, Key> = { Home: "li.home", Business: "li.company", Factory: "li.factory" };
export const staffName = (data: Data, id?: string) => data.team.find((s) => s.id === id)?.name ?? "";
export const customerName = (data: Data, id: string) => data.customers.find((c) => c.id === id)?.name ?? id;
