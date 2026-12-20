import path from "path";
import fs from "fs";
import { fileURLToPath, pathToFileURL } from "url";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function mountDevApiRoute(server, routePath, modulePath, env, method = "POST") {
    server.middlewares.use(routePath, async (req, res, next) => {
        if (req.method !== method) {
            res.statusCode = 405;
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify({ error: "Method not allowed" }));
            return;
        }

        if (env.GEMINI_API_KEY) process.env.GEMINI_API_KEY = env.GEMINI_API_KEY;
        if (env.GEMINI_MODEL) process.env.GEMINI_MODEL = env.GEMINI_MODEL;
        if (env.BAN_HASH_SALT) process.env.BAN_HASH_SALT = env.BAN_HASH_SALT;
        if (env.VITE_FIREBASE_PROJECT_ID) process.env.VITE_FIREBASE_PROJECT_ID = env.VITE_FIREBASE_PROJECT_ID;

        try {
            if (method === "POST") {
                const chunks = [];
                let total = 0;
                for await (const chunk of req) {
                    total += chunk.length;
                    if (total > 12_000_000) {
                        res.statusCode = 413;
                        res.setHeader("Content-Type", "application/json");
                        res.end(JSON.stringify({ status: "error", message: "Request too large." }));
                        return;
                    }
                    chunks.push(chunk);
                }
                const rawBody = Buffer.concat(chunks).toString("utf8");
                req.body = rawBody ? JSON.parse(rawBody) : {};
            }

            const mockRes = {
                status(code) {
                    res.statusCode = code;
                    return this;
                },
                json(data) {
                    res.setHeader("Content-Type", "application/json");
                    res.end(JSON.stringify(data));
                },
            };

            const resolvedPath = path.resolve(__dirname, modulePath);
            const mtime = fs.statSync(resolvedPath).mtimeMs;
            const resolvedUrl = `${pathToFileURL(resolvedPath).href}?v=${mtime}`;
            const { default: handler } = await import(resolvedUrl);
            await handler(req, mockRes);
        } catch (err) {
            console.error(`Dev ${routePath} error:`, err);
            if (!res.headersSent) {
                res.statusCode = 500;
                res.setHeader("Content-Type", "application/json");
                res.end(JSON.stringify({ error: "Dev API error", code: "dev_error" }));
            } else {
                next(err);
            }
        }
    });
}

function geminiDevMiddleware(env) {
    return {
        name: "gemini-dev-api",
        apply: "serve",
        configureServer(server) {
            mountDevApiRoute(server, "/api/ask", "./api/ask.js", env, "POST");
            mountDevApiRoute(server, "/api/palm", "./api/palm.js", env, "POST");
            mountDevApiRoute(server, "/api/ban-status", "./api/ban-status.js", env, "GET");
            mountDevApiRoute(server, "/api/locations", "./api/locations.js", env, "GET");
        },
    };
}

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

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, process.cwd(), "");
    return {
        plugins: [react(), tailwindcss(), geminiDevMiddleware(env), productionCsp],
        resolve: {
            alias: {
                "@": path.resolve(__dirname, "./src"),
            },
        },
    };
});
