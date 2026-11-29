import { NextRequest, NextResponse } from "next/server";
import {
  field,
  object,
  parseReport,
  reportId,
  sharedEnabled,
  sharedRepository,
  signIn,
} from "@/lib/shared-server";
import { sessionLifetime, WorkflowError } from "@/lib/shared-repository";
import { sharedTabCookieName, sharedTabHeader } from "@/lib/shared-tab";

export const runtime = "nodejs";
const headers = { "Cache-Control": "private, no-store" };
const json = (data: unknown, status = 200) =>
  NextResponse.json(data, { status, headers });

function handleError(error: unknown) {
  if (error instanceof WorkflowError)
    return json({ error: error.message }, error.status);
  console.error(
    "Ztratil–Našel: chyba sdíleného úložiště",
    error instanceof Error ? error.name : typeof error,
  );
  return json(
    { error: "Sdílené úložiště je nedostupné. Zkuste to znovu." },
    503,
  );
}

export function GET(request: NextRequest) {
  try {
    if (!sharedEnabled()) return json({ mode: "demo" });
    const repository = sharedRepository();
    const cookieName = sharedTabCookieName(request.headers.get(sharedTabHeader));
    const account = repository.getAccount(
      cookieName ? request.cookies.get(cookieName)?.value : undefined,
    );
    const chat = request.nextUrl.searchParams.get("chat");
    const edit = request.nextUrl.searchParams.get("edit");
    if (chat !== null || edit !== null) {
      if (!account) throw new WorkflowError(401, "Přihlaste se.");
      return json(
        chat !== null
          ? repository.getChat(account.id, reportId(chat))
          : repository.getEditor(account.id, reportId(edit)),
      );
    }
    return json(repository.snapshot(account));
  } catch (error) {
    return handleError(error);
  }
}

async function readBody(request: NextRequest) {
  if (
    !request.headers.get("content-type")?.startsWith("application/json") ||
    !request.body
  )
    throw new WorkflowError(
      415,
      "Požadavek musí obsahovat data ve formátu JSON.",
    );
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let text = "";
  let bytes = 0;
  while (true) {
    const part = await reader.read();
    if (part.done) break;
    bytes += part.value.byteLength;
    if (bytes > 2_050_000) {
      await reader.cancel();
      throw new WorkflowError(413, "Požadavek je příliš velký.");
    }
    text += decoder.decode(part.value, { stream: true });
  }
  try {
    return object(JSON.parse(text + decoder.decode()));
  } catch {
    throw new WorkflowError(422, "Požadavek obsahuje neplatná data.");
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!sharedEnabled())
      throw new WorkflowError(404, "Sdílený režim je vypnutý.");
    const origin = request.headers.get("origin");
    const host = request.headers.get("host");
    if (
      !origin ||
      !host ||
      ![`http://${host}`, `https://${host}`].includes(origin)
    )
      throw new WorkflowError(403, "Požadavek musí pocházet z této aplikace.");
    const cookieName = sharedTabCookieName(request.headers.get(sharedTabHeader));
    if (!cookieName)
      throw new WorkflowError(422, "Obnovte kartu aplikace a zkuste to znovu.");
    const body = await readBody(request);
    const repository = sharedRepository();
    const token = request.cookies.get(cookieName)?.value;
    const cookie = {
      httpOnly: true,
      sameSite: "lax" as const,
      secure: process.env.ZN_SECURE_COOKIES === "1",
      path: "/api/ztratil",
    };
    if (body.action === "login") {
      const password = body.password;
      if (typeof password !== "string" || !password || password.length > 256)
        throw new WorkflowError(422, "Zadejte platné heslo.");
      const newToken = signIn(
        field(body.username, "Přihlašovací jméno", 1, 64),
        password,
      );
      if (token) repository.revokeSession(token);
      const response = json({ ok: true });
      response.cookies.set(cookieName, newToken, {
        ...cookie,
        maxAge: sessionLifetime,
      });
      return response;
    }
    if (body.action === "logout") {
      if (token) repository.revokeSession(token);
      const response = json({ ok: true });
      response.cookies.set(cookieName, "", { ...cookie, maxAge: 0 });
      return response;
    }
    const account = repository.getAccount(token);
    if (!account) throw new WorkflowError(401, "Přihlaste se.");
    const actor = account.id;
    switch (body.action) {
      case "report":
        return json({
          item: repository.saveReport(
            actor,
            parseReport(body.input),
            body.reportId === undefined ? undefined : reportId(body.reportId),
          ),
        });
      case "request":
        return json({
          id: repository.requestClaim(
            actor,
            reportId(body.foundId),
            body.lostId === undefined ? "" : reportId(body.lostId),
            field(body.answer, "Poznávací znak", 0, 500),
          ),
        });
      case "decide":
        if (typeof body.accept !== "boolean")
          throw new WorkflowError(422, "Vyberte přijmout nebo zamítnout.");
        repository.decide(actor, reportId(body.id), body.accept);
        break;
      case "decline":
        repository.decline(actor, reportId(body.id));
        break;
      case "message":
        repository.sendMessage(
          actor,
          reportId(body.id),
          field(body.text, "Zpráva", 1, 2000),
        );
        break;
      case "confirm":
        repository.confirm(actor, reportId(body.id));
        break;
      case "read":
        if (
          typeof body.id !== "number" ||
          !Number.isSafeInteger(body.id) ||
          body.id < 1
        )
          throw new WorkflowError(422, "Neplatné upozornění.");
        repository.markRead(actor, body.id);
        break;
      default:
        throw new WorkflowError(422, "Tato akce není dostupná.");
    }
    return json({ ok: true });
  } catch (error) {
    return handleError(error);
  }
}
