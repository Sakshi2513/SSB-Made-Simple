import { getDriveTree, streamDriveFile } from "@/lib/drive";

// Free files only. An id that is not in "Free Downloads" is refused.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const tree = await getDriveTree();
  const file = tree.free.find((f) => f.id === id);
  if (!file) return Response.json({ error: "File not found." }, { status: 404 });
  return streamDriveFile(file, true);
}
