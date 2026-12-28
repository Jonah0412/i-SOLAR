// Loads the TypeScript tests through Vite, so they import the app's own source.
// Node's test runner reports the results and sets the exit code.
import { createServer } from "vite";

const server = await createServer({
  configFile: false,
  logLevel: "error",
  server: { middlewareMode: true, ws: false },
});
try {
  await server.ssrLoadModule("/tests/model.test.ts");
  await server.ssrLoadModule("/tests/prices.test.ts");
} finally {
  await server.close();
}
