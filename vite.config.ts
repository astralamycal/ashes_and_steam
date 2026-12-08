import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
    plugins: [react()],
    server: {
        // En dev, Express ne sert que l'API ; Vite lui transmet tout /api.
        proxy: {
            "/api": `http://localhost:${process.env.PORT ?? 3000}`,
            "/ws": {
                target: `ws://localhost:${process.env.PORT ?? 3000}`,
                ws: true,
            },
        },
    },
});

