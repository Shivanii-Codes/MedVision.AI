import React from 'react';
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";
import { AppWrapper } from "./components/common/PageMeta.tsx";
import { ThemeProvider } from "./components/common/ThemeProvider.tsx";

createRoot(document.getElementById("root")!).render(
  <ThemeProvider defaultTheme="light" storageKey="medanalyze-theme">
    <AppWrapper>
      <App />
    </AppWrapper>
  </ThemeProvider>
);
