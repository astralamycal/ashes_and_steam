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
/*Cette configuration règle le routage du WebSocket en développement :

- Le navigateur demande ws://localhost:5173/ws.
- Le proxy Vite reconnaît /ws et transmet la négociation WebSocket au backend sur le port 3000.
- ws: true active le transfert des connexions WebSocket ; le backend vérifie ensuite APP_ORIGIN.

La règle /api transmet séparément les requêtes HTTP au backend*/
