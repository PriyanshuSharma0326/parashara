import path from "path";
import { fileURLToPath } from "url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const productionCsp = {
    name: "production-csp",
    apply: "build",
    transformIndexHtml(html) {
        return html.replace(
            "</head>",
            `    <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' https://apis.google.com https://www.gstatic.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://lh3.googleusercontent.com https://*.googleusercontent.com; font-src 'self' data:; frame-src 'self' https://*.firebaseapp.com https://accounts.google.com; connect-src 'self' https://geocoding-api.open-meteo.com https://api.open-meteo.com https://photon.komoot.io https://*.googleapis.com https://*.firebaseio.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firestore.googleapis.com; base-uri 'self'; form-action 'self';" />\n    </head>`
        );
    },
};

export default defineConfig({
    plugins: [react(), tailwindcss(), productionCsp],
    resolve: {
        alias: {
            "@": path.resolve(__dirname, "./src"),
        },
    },
});
