import path from "node:path";
import express from "express";
import morgan from "morgan";
import { fileURLToPath } from "node:url";
import { appConfig, loadDotEnv } from "./env.js";
import { createRouter, errorHandler, notFoundHandler } from "./routes.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "..");

loadDotEnv(path.join(projectRoot, ".env"));

const config = appConfig();
const app = express();

app.disable("x-powered-by");
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan(process.env.NODE_ENV === "test" ? "tiny" : "dev"));
app.use(express.static(path.join(projectRoot, "public"), {
  extensions: ["html"]
}));
app.use(createRouter(config));
app.use(notFoundHandler);
app.use(errorHandler);

if (process.env.NODE_ENV !== "test") {
  app.listen(config.port, config.host, () => {
    console.log(`wechat-cli-webui listening on http://${config.host}:${config.port}`);
  });
}

export { app };
