import "dotenv/config";
import { createApp } from "./src/app.ts";

const port = process.env.PORT || 3000;

const app = createApp();

app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}/`);
});
