import assert from "node:assert/strict";
import test from "node:test";
import {readFileSync} from "node:fs";
import {transform} from "esbuild";
import Database from "better-sqlite3";

const csvSource=readFileSync("src/lib/campaigns/csv.ts","utf8");
const {code}=await transform(csvSource,{loader:"ts",format:"esm"});
const mod=await import("data:text/javascript;base64,"+Buffer.from(code).toString("base64"));
test("CSV reads BOM, quoted commas and escaped quotes, deduplicates and renders independent links",()=>{
  const parsed=mod.parseCampaignCsv('\uFEFFname,email,pass_url,event_name\r\n"Patel, A",A@example.com,https://example.com/pass/a,"Tech ""Day"""\r\nB,b@example.com,https://example.com/pass/b,Tech\r\nDuplicate,a@example.com,https://example.com/pass/c,Tech\r\n');
  assert.equal(parsed.duplicates,1);
  assert.equal(parsed.recipients.length,2);
  assert.equal(parsed.recipients[0].name,"Patel, A");
  assert.equal(parsed.recipients[0].event_name,'Tech "Day"');
  assert.equal(mod.renderCampaignTemplate("Hello {{name}}",parsed.recipients[1]),"Hello B");
  assert.match(mod.campaignHtml("{{name}}\n{{pass_url}}",parsed.recipients[0]),/https:\/\/example\.com\/pass\/a/);
  assert.doesNotMatch(mod.campaignHtml("{{name}}\n{{pass_url}}",parsed.recipients[0]),/pass\/b/);
});
test("invalid CSV, malformed email, unsafe link and unknown placeholders are refused",()=>{
  for(const csv of [
    "name,email\nA,a@example.com",
    "name,email,pass_url\nA,invalid,https://example.com/a",
    "name,email,pass_url\nA,a@example.com,javascript:alert(1)",
    'name,email,pass_url\n"A,a@example.com,https://example.com/a',
    "name,email,pass_url\nA,a@example.com,http://example.com/a",
    "name,email,pass_url\nA,a@example.com,https://user:pass@example.com/a"
  ])assert.throws(()=>mod.parseCampaignCsv(csv));
  const {recipients}=mod.parseCampaignCsv("name,email,pass_url\n<script>,a@example.com,https://example.com/a?x=1&y=2");
  assert.throws(()=>mod.validateCampaignTemplates("{{missing}}","{{pass_url}}",recipients));
  assert.throws(()=>mod.validateCampaignTemplates("Event","No link",recipients));
  assert.match(mod.campaignHtml("{{name}}\n{{pass_url}}",recipients[0]),/&lt;script&gt;/);
  assert.match(mod.campaignHtml("{{pass_url}}",recipients[0]),/x=1&amp;y=2/);
});
test("D1 schema and actual atomic claim SQL enforce one in-flight recipient and global budget",()=>{
  const db=new Database(":memory:");
  try{
    db.exec("PRAGMA foreign_keys=ON; CREATE TABLE users(id TEXT PRIMARY KEY); INSERT INTO users VALUES('u');");
    db.exec(readFileSync("drizzle/migrations/0110_mail_campaigns.sql","utf8"));
    db.prepare("INSERT INTO mail_campaigns(id,user_id,mailbox_id,sender,name,subject,body,created_at) VALUES(?,?,?,?,?,?,?,?)").run("c","u","m","from@example.com","Event","Event","{{pass_url}}",1);
    const data=mod.parseCampaignCsv("name,email,pass_url\nA,a@example.com,https://example.com/a\nB,b@example.com,https://example.com/b");
    const service=readFileSync("src/lib/campaigns/service.ts","utf8");
    const insert=service.match(/db\.prepare\("(INSERT INTO mail_campaign_recipients[^"]+)"\)/)?.[1];
    const claim=service.match(/db\.prepare\("(UPDATE mail_campaign_recipients SET status='sending'[^"]+RETURNING \*)"\)/)?.[1];
    assert.ok(insert);assert.ok(claim);
    db.prepare(insert).run("c","c",JSON.stringify(data.recipients));
    assert.equal(db.prepare(claim).get(1000,"c",0,1).email,"a@example.com");
    assert.equal(db.prepare(claim).get(1000,"c",0,1000),undefined);
    assert.equal(db.prepare(claim).get(1000,"other",0,1000),undefined);
    db.exec("UPDATE mail_campaign_recipients SET status='accepted' WHERE status='sending'");
    assert.equal(db.prepare(claim).get(2000,"c",0,1),undefined);
    assert.equal(db.prepare(claim).get(2000,"c",0,2).email,"b@example.com");
    db.exec("UPDATE mail_campaign_recipients SET status='review' WHERE status='sending'");
    assert.equal(db.prepare(claim).get(3000,"c",0,1000),undefined);
  }finally{db.close();}
});

test("campaign queue wakes on creation and resume, with scheduled recovery",()=>{
  const service=readFileSync("src/lib/campaigns/service.ts","utf8");
  const worker=readFileSync("worker.ts","utf8");
  assert.match(service,/await wakeCampaign\(env, input\.id\)/);
  assert.match(service,/if\(action==="resume"\) await wakeCampaign\(env, id\)/);
  assert.match(service,/if\(next\) await wakeCampaign\(env,c\.id\)/);
  assert.match(worker,/await processCampaignQueue\(env,/);
});

test("premium attendee email includes personalized entry CTA and accessible ticket details",()=>{
  const [recipient]=mod.parseCampaignCsv("name,email,pass_url,event_name,event_date,event_time,venue,organizer_name\nDhairya,dhairya@example.com,https://entrygo.live/p/abc123,Demo Hackathon,2026-12-30,10:00 AM,Anand Hall,Event Team").recipients;
  const html=mod.campaignHtml(mod.DEFAULT_BODY,recipient);
  assert.match(html,/<html lang="en">/);
  assert.match(html,/ENTRY<span style="color:#2563eb">GO/);
  assert.match(html,/Demo Hackathon/);
  assert.match(html,/Anand Hall/);
  assert.match(html,/2026-12-30/);
  assert.match(html,/View my entry pass/);
  assert.match(html,/href="https:\/\/entrygo\.live\/p\/abc123"/);
  assert.equal(html.split('href="https://entrygo.live/p/abc123"').length-1,1);
  assert.match(html,/Event Technology managed by/);
  assert.match(html,/role="presentation"/);
  assert.doesNotMatch(html,/<script|<img/i);
});
test("email HTML escapes custom fields and preserves custom copy without duplicating the private link",()=>{
  const [recipient]=mod.parseCampaignCsv('name,email,pass_url,event_name,venue,organizer_name\n"<Guest>",guest@example.com,https://entrygo.live/pass/a?x=1&y=2,"Event <Beta>","<Hall>","Team & Co"').recipients;
  const html=mod.campaignHtml("Hello {{name}} <script>alert(1)</script>\nPass: {{pass_url}}",recipient);
  assert.match(html,/&lt;Guest&gt;/);
  assert.match(html,/&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.match(html,/Event &lt;Beta&gt;/);
  assert.match(html,/Team &amp; Co/);
  assert.match(html,/&lt;Hall&gt;/);
  assert.match(html,/href="https:\/\/entrygo\.live\/pass\/a\?x=1&amp;y=2"/);
  assert.equal(html.split("https://entrygo.live/pass/a").length-1,1);
  assert.doesNotMatch(html,/<script>/);
});

test("EntryGo official footer appears in HTML and plain-text emails",()=>{
  const [recipient]=mod.parseCampaignCsv("name,email,pass_url,event_name\nDhairya,dhairya@example.com,https://entrygo.live/pass/a,Demo Event").recipients;
  const html=mod.campaignHtml(mod.DEFAULT_BODY,recipient);
  const text=mod.campaignText(mod.DEFAULT_BODY,recipient);
  assert.match(html,/EntryGo <span[^>]*>\|<\/span> Smarter Access\. Seamless Experiences\./);
  assert.match(html,/Digital Pass System powered by/);
  assert.match(html,/href="https:\/\/entrygo\.live"/);
  assert.match(html,/Event Technology managed by/);
  assert.match(html,/href="https:\/\/shahdhairyah\.in"/);
  assert.match(html,/This is an automated registration confirmation email\. Please retain it for future reference\./);
  assert.match(text,/EntryGo \| Smarter Access\. Seamless Experiences\./);
  assert.match(text,/Digital Pass System powered by entrygo\.live/);
  assert.match(text,/Event Technology managed by shahdhairyah\.in/);
  assert.match(text,/This is an automated registration confirmation email\. Please retain it for future reference\./);
  assert.equal(text.split("https://entrygo.live/pass/a").length-1,1);
});

test("EntryGo digital access design keeps clear registration and check-in journey",()=>{
  const [recipient]=mod.parseCampaignCsv("name,email,pass_url,event_name\nExample,example@example.com,https://entrygo.live/p/unique-001,Launch Day").recipients;
  const html=mod.campaignHtml(mod.DEFAULT_BODY,recipient);
  assert.match(html,/ACCESS GRANTED · ENTRYGO/);
  assert.match(html,/01<\/span> REGISTERED/);
  assert.match(html,/02<\/span> PASS READY/);
  assert.match(html,/03<\/span> CHECK IN/);
  assert.match(html,/ENTRYGO · YOUR DIGITAL PASS/);
  assert.match(html,/href="https:\/\/entrygo\.live"/);
  assert.match(html,/href="https:\/\/entrygo\.live\/p\/unique-001"/);
  assert.equal(html.split('href="https://entrygo.live/p/unique-001"').length-1,1);
  assert.doesNotMatch(html,/<script/i);
});

test("campaign deletion preserves the 24-hour quota and rejects active campaigns",()=>{
  const service=readFileSync("src/lib/campaigns/service.ts","utf8");
  const route=readFileSync("src/app/api/campaigns/route.ts","utf8");
  const sql=service.match(/db\.prepare\("(DELETE FROM mail_campaigns[^"]+)"\)/)?.[1];
  assert.ok(sql,"guarded deletion query must be present");
  assert.match(route,/export async function DELETE\(/);
  assert.match(route,/await deleteCampaign\(env,user\.id,parsed\.data\)/);
  const db=new Database(":memory:");
  try{
    db.exec("PRAGMA foreign_keys=ON; CREATE TABLE users(id TEXT PRIMARY KEY); INSERT INTO users VALUES('u'); INSERT INTO users VALUES('other');");
    db.exec(readFileSync("drizzle/migrations/0110_mail_campaigns.sql","utf8"));
    const add=(id,status,attempted=null)=>{
      db.prepare("INSERT INTO mail_campaigns(id,user_id,mailbox_id,sender,name,subject,body,status,created_at) VALUES(?,'u','m','from@example.com','Event','Event','{{pass_url}}',?,1)").run(id,status);
      db.prepare("INSERT INTO mail_campaign_recipients(id,campaign_id,email,fields,status,attempted_at) VALUES(?,?,?,'{}','accepted',?)").run(id+":1",id,id+"@example.com",attempted);
    };
    const now=Date.now(), cutoff=now-86400000;
    add("active","active",null);
    add("recent","completed",now-1000);
    add("old","completed",now-86400001);
    add("cancelled","cancelled",null);
    assert.equal(db.prepare(sql).run("active","u","active",cutoff).changes,0);
    assert.equal(db.prepare(sql).run("recent","u","recent",cutoff).changes,0);
    assert.equal(db.prepare(sql).run("old","other","old",cutoff).changes,0);
    assert.equal(db.prepare(sql).run("old","u","old",cutoff).changes,1);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM mail_campaign_recipients WHERE campaign_id='old'").get().n,0);
    assert.equal(db.prepare(sql).run("cancelled","u","cancelled",cutoff).changes,1);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM mail_campaign_recipients WHERE campaign_id='recent'").get().n,1);
  }finally{db.close();}
});

test("campaign workspace includes filters, deletion confirmation and recipient export",()=>{
  const page=readFileSync("src/app/(dashboard)/campaigns/page.tsx","utf8");
  assert.match(page,/visibleCampaigns\.map\(c=>/);
  assert.match(page,/window\.confirm\("Permanently delete campaign/);
  assert.match(page,/method:"DELETE"/);
  assert.match(page,/Export all recipients CSV/);
});

test("recipient search is owner-scoped, parameterized, filtered and paginated",()=>{
  const service=readFileSync("src/lib/campaigns/service.ts","utf8");
  const route=readFileSync("src/app/api/campaigns/route.ts","utf8");
  const page=readFileSync("src/app/(dashboard)/campaigns/page.tsx","utf8");
  assert.match(service,/WHERE id=\? AND user_id=\?/);
  assert.match(service,/LOWER\(email\) LIKE \?/);
  assert.match(service,/LOWER\(COALESCE\(error,''\)\) LIKE \?/);
  assert.match(service,/bind\(\.\.\.args,page\*100\)/);
  assert.match(route,/campaignDetails\(env,user\.id,id,page,search,status\)/);
  assert.match(page,/debouncedRecipientQuery/);
  assert.match(page,/setRecipientTotal\(data\.total\)/);
  const db=new Database(":memory:");
  try{
    db.exec("PRAGMA foreign_keys=ON; CREATE TABLE users(id TEXT PRIMARY KEY); INSERT INTO users VALUES('u');");
    db.exec(readFileSync("drizzle/migrations/0110_mail_campaigns.sql","utf8"));
    db.prepare("INSERT INTO mail_campaigns(id,user_id,mailbox_id,sender,name,subject,body,created_at) VALUES('test','u','m','s@example.com','test','subject','body',1)").run();
    db.prepare("INSERT INTO mail_campaign_recipients(id,campaign_id,email,fields,status,error) VALUES('1','test','alice@example.com','{}','accepted',NULL),('2','test','bob@example.com','{}','review','Temporary provider error')").run();
    const match=db.prepare("SELECT email FROM mail_campaign_recipients WHERE campaign_id=? AND (LOWER(email) LIKE ? ESCAPE '\\' OR LOWER(COALESCE(error,'')) LIKE ? ESCAPE '\\') AND status=? ORDER BY id LIMIT 100 OFFSET ?");
    assert.deepEqual(match.all("test","%provider%","%provider%","review",0).map(r=>r.email),["bob@example.com"]);
    assert.deepEqual(match.all("test","%alice%","%alice%","accepted",0).map(r=>r.email),["alice@example.com"]);
  }finally{db.close();}
});

test("full campaign reports remain owner-scoped and exclude private pass data",()=>{
  const service=readFileSync("src/lib/campaigns/service.ts","utf8");
  const route=readFileSync("src/app/api/campaigns/route.ts","utf8");
  assert.match(service,/export async function campaignReportCsv/);
  assert.match(service,/FROM mail_campaigns WHERE id=\? AND user_id=\?/);
  assert.match(service,/SELECT email,status,attempted_at,error FROM mail_campaign_recipients/);
  assert.doesNotMatch(service.slice(service.indexOf("export async function campaignReportCsv"),service.indexOf("export async function createCampaign")),/SELECT[^\n]*pass_url/);
  assert.match(route,/campaignReportCsv\(env,user\.id,id\)/);
  assert.match(route,/Content-Disposition/);
  assert.match(route,/nosniff/);
});
