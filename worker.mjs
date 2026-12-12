import { httpServerHandler } from "cloudflare:node";
import serverModule from "./server.js";

const { app, initializeDatabase } = serverModule;

// Workers memproses permintaan melalui server HTTP Express yang dijembatani runtime Cloudflare.
await initializeDatabase();
app.listen(3000);

export default httpServerHandler({ port: 3000 });
