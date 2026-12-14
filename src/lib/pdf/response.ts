import "server-only";

export function pdfResponse(buffer: Buffer, name: string, username: string) {
  const file = `${(name || username).replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "resume"}-resume.pdf`;
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${file.replace(/[^\x20-\x7e]|"/g, "") || "resume.pdf"}"; filename*=UTF-8''${encodeURIComponent(file)}`,
      "Cache-Control": "private, no-store",
    },
  });
}
