import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const read = path => readFile(new URL("../"+path, import.meta.url), "utf8");
test("wishlist requires workspace authorization and prevents workspace reassignment", async () => {
  const sql = await read("supabase/migrations/20261209143352_destination_wishlist.sql");
  assert.match(sql,/force row level security/i);
  assert.match(sql,/revoke all on public\.destination_wishlist from public, anon, authenticated/i);
  for (const operation of ["select","insert","update","delete"]) {
    const policy = sql.split("\n").find(line=>line.includes("create policy destination_"+operation+" "));
    assert.ok(policy);
    assert.match(policy,/private\.has_workspace_role\(workspace_id\)/);
    if(operation==="update") assert.match(policy,/using.*with check/);
  }
  assert.doesNotMatch(sql,/grant update\([^)]*workspace_id/i);
});
test("wishlist and trip prefill queries are workspace scoped", async () => {
  for (const path of ["app/(app)/destinations/page.tsx","app/(app)/trips/new/page.tsx"]) {
    const source=await read(path);
    assert.match(source,/requireCurrentMember\(\)/);
    assert.match(source,/\.eq\("workspace_id",\s*member\.workspaceId\)/);
  }
});
