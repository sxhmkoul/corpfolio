import { notFound } from "next/navigation";

/**
 * proxy.ts rewrites missing profiles and private links here. Calling notFound()
 * at build time makes this a prerendered 404, so the response carries a real
 * 404 status instead of the 200 a streamed notFound() would send.
 */
export default function MissingProfile(): never {
  notFound();
}
