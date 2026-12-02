
import app from "./src/app.js";
import { config } from "./src/config/app.config.js";

const PORT = Number(config.port);

app.listen(PORT, "0.0.0.0", () => {
  console.log(`E-World API running on 0.0.0.0:${PORT}`);
});
