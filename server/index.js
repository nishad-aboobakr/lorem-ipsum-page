import { config } from "./src/config.js";
import { createApp } from "./src/app.js";
import { connectDb } from "./src/db.js";

createApp().listen(config.port, () => console.log(`Server listening on ${config.port}`));
connectDb();
