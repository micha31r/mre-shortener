import { AuthProvider, RequireAuth } from "mre-core/auth";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import "./admin.css";
import { AdminPage } from "./admin_page";


createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AuthProvider appName="Shortener" basePath="/admin">
      <RequireAuth>
        <AdminPage />
      </RequireAuth>
    </AuthProvider>
  </StrictMode>,
);
