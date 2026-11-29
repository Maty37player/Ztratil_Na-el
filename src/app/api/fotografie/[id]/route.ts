import {
  decodePhoto,
  sharedEnabled,
  sharedRepository,
} from "@/lib/shared-server";

export const runtime = "nodejs";

export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const raw =
    sharedEnabled() && /^[0-9a-f-]{36}$/i.test(id)
      ? sharedRepository().getPhoto(id)
      : null;
  const image = raw ? decodePhoto(raw) : null;
  if (!image) return new Response(null, { status: 404 });
  return new Response(Uint8Array.from(image.bytes), {
    headers: {
      "Content-Type": image.mime,
      "Cache-Control": "no-cache",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
