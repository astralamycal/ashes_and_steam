import { registerHooks } from "node:module";
import { fileURLToPath } from "node:url";
import { register } from "tsx/esm/api";

register({
    tsconfig: fileURLToPath(new URL("./tsconfig.app.json", import.meta.url)),
});

registerHooks({
    load(url, context, nextLoad) {
        if (url.endsWith(".css")) {
            return { format: "module", source: "", shortCircuit: true };
        }

        return nextLoad(url, context);
    },
});
