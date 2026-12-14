// Supabase Edge Function: push-notify passengers when a new report is created.
// Deploy:  supabase functions deploy notify-report
// Hook:    Database → Webhooks → "reports" table, INSERT → this function.
import { createClient } from 'npm:@supabase/supabase-js@2';

const LABELS: Record<string, string> = {
  breakdown: '🚧 Panne',
  accident: '⚠️ Accident',
  crowded: '👥 Bus plein',
  delay: '⏱️ Gros retard',
  comfort: '❄️ Clim / propreté',
  other: 'ℹ️ Signalement',
};
const URGENT = new Set(['breakdown', 'accident']);

Deno.serve(async (req) => {
  const { record } = await req.json();
  if (!record) return new Response('no record', { status: 400 });

  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const [{ data: line }, { data: station }] = await Promise.all([
    record.line_id ? sb.from('lines').select('code').eq('id', record.line_id).single() : Promise.resolve({ data: null }),
    record.station_id ? sb.from('stations').select('name').eq('id', record.station_id).single() : Promise.resolve({ data: null }),
  ]);

  // Who gets it: passengers following that line; for urgent problems also passengers who follow no line yet.
  let query = sb.from('profiles').select('push_token, followed_lines').eq('role', 'passenger').not('push_token', 'is', null);
  if (record.author_id) query = query.neq('id', record.author_id);
  const { data: users } = await query;
  const tokens = (users ?? [])
    .filter((u) =>
      !record.line_id ||
      (u.followed_lines ?? []).includes(record.line_id) ||
      (URGENT.has(record.type) && (u.followed_lines ?? []).length === 0))
    .map((u) => u.push_token as string);

  const title = `${LABELS[record.type] ?? 'Wassalni'}${line ? ` · Ligne ${line.code}` : ''}`;
  const body = [station ? `Près de ${station.name}` : null, record.comment, record.by_driver ? 'Signalé par le chauffeur' : null]
    .filter(Boolean).join(' — ') || 'Ouvre Wassalni pour voir les alternatives.';

  for (let i = 0; i < tokens.length; i += 100) {
    await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(tokens.slice(i, i + 100).map((to) => ({
        to, title, body, sound: 'default', channelId: 'alerts', data: { reportId: record.id, lineId: record.line_id },
      }))),
    });
  }
  return new Response(JSON.stringify({ sent: tokens.length }), { headers: { 'content-type': 'application/json' } });
});
