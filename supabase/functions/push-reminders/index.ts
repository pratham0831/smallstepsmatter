import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

Deno.serve(async (req) => {
  const env = (k: string) => Deno.env.get(k)!;
  if (req.headers.get("x-cron-secret") !== env("CRON_SECRET")) return new Response("no", { status: 401 });
  webpush.setVapidDetails("mailto:" + env("VAPID_EMAIL"), env("VAPID_PUBLIC"), env("VAPID_PRIVATE"));
  const db = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"));
  const { data, error } = await db.from("shelf_push").select("*");
  if (error) return new Response(error.message, { status: 500 });
  let sent = 0;
  await Promise.all(data!.map(async (row) => {
    let p: Record<string, string>;
    try {
      p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: row.tz, weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date()).map((x) => [x.type, x.value]));
    } catch { return; }
    const now = `${p.hour}:${p.minute}`, day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday);
    for (const r of row.reminders) {
      const today = r.days === "daily" || (r.days === "week" ? day > 0 && day < 6 : Number(r.days) === day);
      if (r.time !== now || !today) continue;
      try { await webpush.sendNotification(row.sub, JSON.stringify({ title: r.title })); sent++; }
      catch (e) { if ([404, 410].includes((e as { statusCode: number }).statusCode)) await db.from("shelf_push").delete().eq("endpoint", row.endpoint); }
    }
  }));
  return new Response(String(sent));
});
