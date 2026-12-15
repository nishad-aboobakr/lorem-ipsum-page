import { config } from "./src/config.js";
import { createApp } from "./src/app.js";
import { connectDb } from "./src/db.js";

// HOST lets the AWS server listen only on 127.0.0.1 behind Caddy; unset, it listens on every address (Render).
const host = process.env.HOST || undefined;
createApp().listen(config.port, host, () => console.log(`Server listening on ${host ? host + ":" : ""}${config.port}`));
connectDb();
