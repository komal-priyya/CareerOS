// main.jsx
import "./index.css";
import "./themes.css";
import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";

const savedTheme = localStorage.getItem("careeros:theme");
document.documentElement.dataset.theme = ["light", "dark", "colorful"].includes(savedTheme) ? savedTheme : "light";
const savedAccent = localStorage.getItem("careeros:accent");
document.documentElement.dataset.accent = ["blue", "purple", "teal", "rose", "amber"].includes(savedAccent) ? savedAccent : "blue";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
import "./responsive.css";
