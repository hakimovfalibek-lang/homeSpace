// HomeSpace — all application code now lives in the `homespace/` monorepo
// folder (homespace/client). This file is a thin entry shim for the build.
// @ts-ignore — JS workspace module
import HomeSpace from "../homespace/client/src/bootstrap.jsx";

export default function App() {
  return <HomeSpace />;
}
