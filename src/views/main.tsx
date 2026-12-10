import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./assets/styles/global.css";
import "./assets/styles/scrollbars.css";

const root = document.getElementById("root");
if (!root) {
    throw new Error("Root element #root is missing");
}

createRoot(root).render(<App />);
