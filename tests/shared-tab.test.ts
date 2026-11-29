import assert from "node:assert/strict";
import { mkdtempSync, rmSync, rmdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { NextRequest } from "next/server";
import { GET, POST } from "../src/app/api/ztratil/route";
import { sharedRepository } from "../src/lib/shared-server";
import { sharedTabHeader } from "../src/lib/shared-tab";

test("přihlášení a odhlášení rozlišují dvě karty se společnými cookies", async (t) => {
  const directory = mkdtempSync(join(tmpdir(), "zn-tab-test-"));
  const database = join(directory, "reports.sqlite");
  const frantaPassword = "test-password-franta";
  const honzaPassword = "test-password-honza";
  const originalEnv = process.env;
  process.env = {
    ...originalEnv,
    ZN_DATABASE_PATH: database,
    ZN_FRANTA_PASSWORD: frantaPassword,
    ZN_HONZA_PASSWORD: honzaPassword,
  };
  t.after(() => {
    sharedRepository().close();
    process.env = originalEnv;
    rmSync(database, { force: true });
    rmdirSync(directory);
  });

  const origin = "http://localhost:3107";
  const url = `${origin}/api/ztratil`;
  const honzaTab = "a".repeat(32);
  const frantaTab = "b".repeat(32);
  const freshTab = "c".repeat(32);
  const cookies = new Map<string, string>();

  function request(tab?: string, body?: unknown, path = "") {
    const headers = new Headers({ origin, host: "localhost:3107" });
    if (tab) headers.set(sharedTabHeader, tab);
    headers.set(
      "cookie",
      Array.from(cookies, ([name, value]) => `${name}=${value}`).join("; "),
    );
    if (body) headers.set("content-type", "application/json");
    return new NextRequest(url + path, {
      headers,
      ...(body ? { method: "POST", body: JSON.stringify(body) } : {}),
    });
  }

  async function update(tab: string, body: unknown) {
    const response = await POST(request(tab, body));
    assert.equal(response.status, 200);
    for (const cookie of response.cookies.getAll()) {
      assert.equal(cookie.httpOnly, true);
      assert.equal(cookie.path, "/api/ztratil");
      if (cookie.maxAge === 0) cookies.delete(cookie.name);
      else cookies.set(cookie.name, cookie.value);
    }
  }

  async function account(tab?: string) {
    const response = GET(request(tab));
    assert.equal(response.status, 200);
    return (await response.json()).account;
  }

  await update(honzaTab, {
    action: "login",
    username: "honza",
    password: honzaPassword,
  });
  assert.equal(await account(frantaTab), null);
  await update(frantaTab, {
    action: "login",
    username: "franta",
    password: frantaPassword,
  });
  assert.equal((await account(honzaTab)).id, "honza");
  assert.equal((await account(frantaTab)).id, "franta");
  assert.equal(await account(freshTab), null);
  assert.equal(await account(), null);
  assert.equal(GET(request(freshTab, undefined, "?chat=example")).status, 401);
  assert.equal(
    (await POST(request(undefined, { action: "logout" }))).status,
    422,
  );

  await update(frantaTab, { action: "logout" });
  assert.equal(await account(frantaTab), null);
  assert.equal((await account(honzaTab)).id, "honza");
});
