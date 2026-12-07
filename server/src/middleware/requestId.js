
import { randomUUID } from "node:crypto";

export function requestId(req, res, next) {
  const requestId = randomUUID();

  req.requestId = requestId;
  res.setHeader("X-Request-ID", requestId);

  next();
}