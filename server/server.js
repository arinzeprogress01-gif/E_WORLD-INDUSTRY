import app from "./src/app.js";
import { config } from "./src/config/app.config.js";

app.listen(config.port, () => {
  console.log(`E-World API running on port ${config.port}`);
});