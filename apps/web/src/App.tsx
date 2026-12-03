import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { getWebConfig } from "./config/env";
import { PlatformStatusPage } from "./pages/PlatformStatusPage";

export function App() {
  const config = getWebConfig();

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={
            <PlatformStatusPage apiBaseUrl={config.apiBaseUrl} appName={config.appName} />
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
