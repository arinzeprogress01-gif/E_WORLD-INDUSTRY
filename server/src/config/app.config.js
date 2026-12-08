
import { environment } from "./environment.js";

export const config = {
  port: environment.PORT,
  nodeEnv: environment.NODE_ENV,
  isProduction: environment.NODE_ENV === "production",
  clientUrl: environment.CLIENT_URL,

  clientOrigins: environment.CLIENT_URL
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),

  mongoUri: environment.MONGODB_URI,
  mongoTestUri: environment.MONGODB_TEST_URI,
};