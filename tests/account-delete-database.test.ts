import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const owner = "00000000-0000-4000-8000-000000000001";
const other = "00000000-0000-4000-8000-000000000002";
let db: PGlite;
const schema = readFileSync("supabase/schema.sql", "utf8");
const baseTables = ["profiles", "plans", "plan_workouts", "plan_meals", "check_ins", "exports", "reminder_preferences", "members", "gym_admins"];

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; grant usage on schema auth to authenticated;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    insert into auth.users values ('${owner}'), ('${other}');`);
  // Execute the repository's actual table definitions, including every FK action.
  for (const table of baseTables) {
    const ddl = schema.match(new RegExp(`create table if not exists public\\.${table} \\([\\s\\S]*?\\r?\\n\\);`))?.[0];
    if (!ddl) throw new Error(`Missing table definition: ${table}`);
    await db.exec(ddl);
  }
  await db.exec(readFileSync("supabase/migrations/20261023043606_public_signup_and_workout_security.sql", "utf8"));
  await db.exec(readFileSync("supabase/migrations/20261023085028_consumer_program_and_calendar.sql", "utf8"));
  for (const id of [owner, other]) {
    const planId = crypto.randomUUID();
    await db.query("insert into profiles(id,user_id) values ($1,$1)", [id]);
    await db.query("insert into plans(id,user_id,goal,calories,protein,carbs,fat,training_days) values ($1,$2,'strength',2200,100,250,70,3)", [planId, id]);
    await db.query("insert into plan_workouts(plan_id,day,title) values ($1,'Monday','Training')", [planId]);
    await db.query("insert into plan_meals(plan_id,meal_type) values ($1,'breakfast')", [planId]);
    await db.query("insert into check_ins(user_id,plan_id,weight_kg) values ($1,$2,70)", [id, planId]);
    await db.query("insert into exports(user_id,plan_id,type) values ($1,$2,'pdf')", [id, planId]);
    await db.query("insert into reminder_preferences(user_id) values ($1)", [id]);
    await db.query("insert into gym_admins(user_id) values ($1)", [id]);
    await db.query("insert into training_programs(id,user_id,revision,snapshot) values ($1,$2,1,'{}')", [crypto.randomUUID(), id]);
    await db.query("insert into training_day_overrides(user_id,day,status) values ($1,'2026-11-04','skipped')", [id]);
    await db.query("insert into workout_sessions(id,user_id,status,snapshot,last_mutation_id,started_at) values ($1,$2,'active','{}',$3,now())", [crypto.randomUUID(), id, crypto.randomUUID()]);
  }
  await db.query("insert into members(member_id,full_name,phone,pin_hash,created_by) values ('gym-record','Gym member','0000000000','test-only',$1)", [owner]);
}, 60000);
afterAll(async () => { await db.close(); });

describe("account deletion cascade", () => {
  it("removes only the deleted owner's rows, retains separate gym records, and blocks stale-token writes", async () => {
    await db.query("delete from auth.users where id=$1", [owner]);
    for (const table of [...baseTables.filter((name) => name !== "members"), "training_programs", "training_day_overrides", "workout_sessions"]) {
      expect((await db.query(`select count(*)::int as count from public.${table}`)).rows[0], table).toEqual({ count: 1 });
    }
    expect((await db.query("select user_id from training_programs")).rows).toEqual([{ user_id: other }]);
    expect((await db.query("select created_by from members")).rows).toEqual([{ created_by: null }]);
    // A previously issued JWT subject cannot recreate owned rows after FK owner deletion.
    await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub','${owner}',false)`);
    await expect(db.query("insert into training_programs(id,user_id,revision,snapshot) values ($1,$2,2,'{}')", [crypto.randomUUID(), owner])).rejects.toThrow(/foreign key/);
    await db.exec("reset role");
  });
});
