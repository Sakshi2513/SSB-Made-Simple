import { auth } from "@/lib/firebase";

// Asks the server for a download link, then lets the browser save the file with its own progress bar.
export async function startDownload(path: string) {
  const res = await fetch(path, { method: "POST", headers: { Authorization: `Bearer ${await auth?.currentUser?.getIdToken()}` } });
  const data = (await res.json().catch(() => null)) as { url?: string; error?: string } | null;
  if (!res.ok || !data?.url) throw new Error(data?.error ?? "Could not download this file. Please try again.");
  const a = document.createElement("a");
  a.href = data.url;
  a.download = "";
  document.body.appendChild(a);
  a.click();
  a.remove();
}
