import "./i18n";
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import "./index.css";

// Preserve old portfolio links when the domain points to this app.
const legacyPages: Record<string, string> = {
  '/resume': '#experience',
  '/projects': '#projects',
  '/case-studies': '#reports',
  '/case-studies/microfrontends-module-federation': '#article/microfrontends-module-federation',
  '/technical-notes': window.location.hash === '#todo-useeffect-to-tanstack-query'
    ? '#article/todo-useeffect-to-tanstack-query'
    : ['#react-hook-form-project-inquiry', '#tanstack-form-enterprise-project-brief'].includes(window.location.hash)
      ? '#article/react-forms-with-zod' : '#notes',
};
const destination = legacyPages[window.location.pathname.replace(/\/$/, '')];
if (destination) window.history.replaceState(null, '', '/' + window.location.search + destination);

const queryClient = new QueryClient();
ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </React.StrictMode>,
);
