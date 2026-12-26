import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import "./home.css";
import { HomePage } from "./home_page";


navigator.sendBeacon(`/api/home_viewed${location.search}`, document.referrer);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <HomePage />
  </StrictMode>,
);
