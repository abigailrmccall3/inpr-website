// Cloudflare Pages Function. Save in the repository as: functions/api/data.js
// Reads the map table and the Members table from Airtable and sends the website ONLY the fields listed below.
// Contact names, emails, phone numbers and notes are never sent.
const BASE = "app3kn6mcsWiy8MDI";
const TABLE = "For website - directory and map";
const MEMBERS_TABLE = "Members";

async function getRecords(env, table) {
  const records = [];
  let offset = "";
  do {
    const url = new URL("https://api.airtable.com/v0/" + (env.AIRTABLE_BASE || BASE) + "/" + encodeURIComponent(table));
    url.searchParams.set("pageSize", "100");
    if (offset) url.searchParams.set("offset", offset);
    const res = await fetch(url, { headers: { Authorization: "Bearer " + env.AIRTABLE_TOKEN } });
    if (!res.ok) throw new Error("Airtable returned " + res.status + " for table " + table);
    const data = await res.json();
    records.push(...data.records);
    offset = data.offset || "";
  } while (offset);
  return records;
}

export async function onRequestGet({ env }) {
  if (!env.AIRTABLE_TOKEN) return reply({ error: "AIRTABLE_TOKEN is not set" }, 500);
  let records;
  try { records = await getRecords(env, env.AIRTABLE_TABLE || TABLE); }
  catch (e) { return reply({ error: String(e.message) }, 502); }

  // Members come from a separate table. If it cannot be read, the map and partners still work.
  let members = null;
  try {
    const m = await getRecords(env, env.AIRTABLE_MEMBERS_TABLE || MEMBERS_TABLE);
    members = m.filter(({ fields: f }) => f["Member"] === true && f["Organization"])
      .map(({ fields: f }) => ({ name: f["Organization"], area: f["Area"], category: f["Stakeholder Category"] }));
  } catch (e) { members = null; }

  const rows = records.map(({ fields: f }) => ({
    name: f["Name"],
    place: f["Place"] ?? f["Gov Level"],
    country: f["Country"],
    number: f["Number"],
    summary: f["Summary"],
    status: f["Status"] ?? f["Select"],
    level: f["Level"],
    coords: f["Coordinates"],
    photo: f["Photo"],
    partner: f["Partners"] === true,
    partnerName: f["Partner name"],
    partnerDetails: f["Partner details"],
  }));
  return reply({ rows, members }, 200);
}

function reply(body, status) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "public, max-age=300" },
  });
}
