// Demo or database, decided once when the app opens.
import { useDemoData, type Actions, type Data } from "./store";
import { client, useServerData } from "./server";

export const useData: (me: string) => { data: Data | null; today: string; actions: Actions; offline?: boolean } = client ? useServerData : useDemoData;
