// Next.js calls this for any error a page or API route did not handle itself.
export async function onRequestError(error: unknown, request: { path: string; method: string }) {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { logError } = await import("@/lib/errorLog");
  await logError(`${request.method} ${request.path.split("?")[0]}`, error);
}
