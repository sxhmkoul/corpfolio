import { randomBytes } from "node:crypto";

/** A 16-character URL-safe token: about 96 bits, unguessable. */
export function newToken() {
  return randomBytes(12).toString("base64url");
}
