import { getDriveTree } from "@/lib/drive";

// The free file list for the app. Titles only; opening a file still needs a login (/api/files/[id]).
export async function GET() {
  const { free } = await getDriveTree();
  return Response.json({ files: free.map(({ id, title, topic }) => ({ id, title, topic })) });
}
