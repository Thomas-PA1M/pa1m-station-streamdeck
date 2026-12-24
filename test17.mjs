// Test van 1.7 met een nagebootste Flex en Stream Deck. Gebruik: node test17.mjs
import net from "node:net"; import { WebSocketServer } from "ws"; import { spawn } from "node:child_process"; import { readFileSync } from "node:fs";
const L = new Function(readFileSync("com.pa1m.station.sdPlugin/functielijst.js", "utf8") + ";return FUNCTIES")();
const sl = { 0: { in_use: 1, index_letter: "A", RF_frequency: "14.025000", mode: "CW", tx: 1, active: 1, pan: "0x40000000", filter_lo: -250, filter_hi: 250, step: 50, step_list: "1,10,50,100", rxant: "ANT1", txant: "ANT1", ant_list: "ANT1,ANT2,RX_A,RX_B", tx_ant_list: "ANT1,ANT2", audio_level: 50, audio_pan: 50, agc_threshold: 60, nb_level: 50, nr_level: 50, anf_level: 50, apf_level: 50, wnb_level: 50, squelch_level: 20, nrl: 0, nrl_level: 50, nrs: 0, nrs_level: 20, nrf: 0, rnn: 0, anfl: 0, anfl_level: 50, anft: 0, esc: 0, esc_gain: 1, esc_phase_shift: 6.25, dax: 0, record: 0, play: 0, lock: 0, audio_mute: 0, rit_freq: 0, rit_on: 0, xit_freq: 0, xit_on: 0 },
    1: { in_use: 1, index_letter: "B", RF_frequency: "7.100000", mode: "LSB", tx: 0, active: 0, pan: "0x40000001", filter_lo: -2800, filter_hi: -100, step: 100, rxant: "ANT2", txant: "ANT2", ant_list: "ANT1,ANT2,RX_A,RX_B", audio_mute: 0, lock: 0 } };
const kv = o => Object.entries(o).map(([k, v]) => k + "=" + v).join(" ");
// toegestane opdrachten volgens de SmartSDR API
const OK = [/^slice set \d+ (active|tx|audio_mute|diversity|nb|nr|anf|apf|wnb|squelch|rit_on|xit_on|lms_nr|speex_nr|nrf|rnnoise|lms_anf|anft|esc|record|play)=[01]$/,
    /^slice set \d+ (audio_level|audio_pan|agc_threshold|nb_level|nr_level|anf_level|apf_level|wnb_level|squelch_level|lms_nr_level|speex_nr_level|lms_anf_level|rit_freq|xit_freq|step|dax)=-?\d+$/,
    /^slice set \d+ (esc_gain|esc_phase_shift)=[\d.]+$/, /^slice set \d+ mode=[A-Z]+$/, /^slice set \d+ agc_mode=(off|slow|med|fast)$/, /^slice set \d+ (rxant|txant)=(ANT[12]|RX_[AB])$/, /^slice set \d+ rit_on=0 rit_freq=0 xit_on=0 xit_freq=0$/,
    /^slice tune \d+ \d+\.\d{6}$/, /^slice (lock|unlock|remove) \d+$/, /^slice create pan=0x\w+ freq=[\d.]+ mode=\w+$/, /^filt \d+ -?\d+ -?\d+$/, /^display pan set 0x\w+ (band=\d+|rfgain=-?\d+)$/, /^display pan rfgain_info 0x\w+$/,
    /^transmit set (mon|speech_processor_enable|vox_enable|inhibit|dax|compander)=[01]$/, /^transmit set (rfpower|tunepower|miclevel|vox_level|vox_delay|compander_level|am_carrier|mon_gain_cw|mon_gain_sb|speech_processor_level)=\d+$/, /^transmit set filter_low=\d+ filter_high=\d+$/, /^transmit set tune_mode=(single|two)_tone$/,
    /^cw (break_in|sidetone|iambic|swap|mode) [01]$/, /^cw (wpm|pitch|break_in_delay) \d+$/, /^mic (boost|bias|acc) [01]$/, /^mic input (MIC|BAL|LINE|ACC|PC)$/, /^mixer (lineout|headphone) (gain \d+|mute [01])$/,
    /^radio set (binaural_rx|full_duplex_enabled)=[01]$/, /^radio filter_sharpness (voice|cw|digital) (auto_level=[01]|level=[0-3])$/, /^profile autosave (on|off)$/, /^profile (global|tx|mic) load "[^"]+"$/, /^profile (global|transmit|mic) save "[^"]+"$/,
    /^atu (start|bypass)$/, /^atu set memories_enabled=[01]$/, /^apd enable=[01]$/, /^amplifier set 0x9A operate=[01]$/, /^memory (create|apply \d+)$/, /^cwx (clear|macro send \d+|send "[^" ]+")$/, /^xmit [01]$/, /^transmit tune [01]$/];
let log = [], sock, weiger = null, doofVoor = null;
const ruis = /^(sub |ping|client |profile \w+ info)/;
net.createServer(c => { sock = c; let b = ""; c.write("V1.4.0.0\nH1234\n"); c.on("error", () => {});
    c.on("data", d => { b += d; let i; while ((i = b.indexOf("\n")) >= 0) { const l = b.slice(0, i); b = b.slice(i + 1); const m = /^C(\d+)\|(.*)$/.exec(l), q = m[2];
        if (!ruis.test(q)) { log.push(q); if (!OK.some(r => r.test(q))) { console.log("FOUT onbekende opdracht:", q); process.exitCode = 1; } }
        if (doofVoor && doofVoor.test(q)) { doofVoor = null; continue; }
        const nee = weiger && weiger.test(q);
        const lijf = /rfgain_info/.test(q) ? "-8,32,8" : /^slice create/.test(q) ? "2" : "";
        c.write("R" + m[1] + "|" + (nee ? "50000042" : "0") + "|" + lijf + "\n");
        if (q === "sub slice all") for (const k in sl) c.write("S1|slice " + k + " " + kv(sl[k]) + "\n");
        if (q === "sub pan all") c.write("S1|display pan 0x40000000 center=14.1 rfgain=8\nS1|display pan 0x40000001 center=7.1 rfgain=0\n");
        if (q === "sub client all") c.write("S1|client 0x11 connected local_ptt=1 client_id=AB-CD program=SmartSDR-Win station=PA1T\n");
        if (q === "sub memories all") c.write("S1|memory 3 owner=PA1T group= freq=1.840000 name=Top\x7fband mode=CW\n");
        if (q === "sub atu all") c.write("S1|atu status=TUNE_BYPASS atu_enabled=1 memories_enabled=0\n");
        if (q === "sub apd all") c.write("S1|apd enable=0 configurable=1\n");
        if (q === "sub amplifier all") c.write("S1|amplifier 0x9A model=PowerGeniusXL operate=1 state=IDLE\n");
        if (q === "sub tx all") c.write("S1|transmit rfpower=50 tunepower=10 tune=0 mox=0 inhibit=0 dax=0 compander=0 compander_level=10 sb_monitor=0 mon_gain_sb=30 mon_gain_cw=40 speech_processor_enable=0 speech_processor_level=1 vox_enable=0 vox_level=50 vox_delay=20 mic_level=40 mic_selection=MIC mic_boost=0 mic_bias=0 mic_acc=0 am_carrier_level=50 lo=100 hi=2900 speed=28 pitch=600 break_in=1 break_in_delay=30 sidetone=1 iambic=1 iambic_mode=1 swap_paddles=0 tune_mode=single_tone\nS1|transmit band 9 band_name=20 rfpower=99 tunepower=99\nS1|interlock tx_client_handle=0x11 state=READY reason= source= tx_allowed=1\n");
        if (q === "sub radio all") c.write("S1|radio slices=2 lineout_gain=50 lineout_mute=0 headphone_gain=50 headphone_mute=0 full_duplex_enabled=0 binaural_rx=0 auto_save=1\nS1|radio filter_sharpness CW level=2 auto_level=0\n");
        const p = /^profile (global|tx|mic) info/.exec(q); if (p) c.write("S1|profile " + p[1] + " list=Default^Contest CW^\nS1|profile " + p[1] + " current=Default\n");
    } });
}).listen(4992, "127.0.0.1");

const wss = new WebSocketServer({ port: 28201 }); let sd, kind; const beeld = {}, alarm = new Set();
const wacht = ms => new Promise(r => setTimeout(r, ms));
const zeg = o => sd.send(JSON.stringify(o));
const op = c => zeg({ event: "willAppear", action: "com.pa1m.station.flex", context: c.ctx, payload: { settings: c } });
const weg = c => zeg({ event: "willDisappear", action: "com.pa1m.station.flex", context: c.ctx });
const neer = c => zeg({ event: "keyDown", context: c.ctx }), los = c => zeg({ event: "keyUp", context: c.ctx });
const knop = (functie, x) => { const c = Object.assign({ functie, slice: "A", ctx: functie + JSON.stringify(x || {}) }, x); op(c); return c; };
const tekst = c => decodeURIComponent(beeld[c.ctx] || "").replace(/<\/text>/g, "/").replace(/<[^>]*>/g, "").replace(/\/$/, "");
const kleur = c => (/fill="(#\w+)"/.exec(decodeURIComponent(beeld[c.ctx] || "")) || [])[1];
let goed = 0; const zie = (naam, ok, extra) => { if (ok) goed++; else { console.log("FOUT", naam, extra === undefined ? "" : JSON.stringify(extra)); process.exitCode = 1; } };
const druk = async (c, ms) => { log = []; neer(c); await wacht(ms || 60); los(c); await wacht(40); return log.slice(); };
const start = () => { kind = spawn("node", ["com.pa1m.station.sdPlugin/bin/plugin.js", "-port", "28201", "-pluginUUID", "P", "-registerEvent", "registerPlugin", "-info", "{}"], { stdio: "inherit" }); };
let zenden = false, klaarVoor;
wss.on("connection", s => { sd = s; s.on("message", d => { const m = JSON.parse(d);
    if (m.event === "getGlobalSettings") { zeg({ event: "didReceiveGlobalSettings", payload: { settings: { flex: "127.0.0.1", adres: "127.0.0.1:1", zenden } } }); klaarVoor(); }
    if (m.event === "setImage") beeld[m.context] = m.payload.image;
    if (m.event === "showAlert") alarm.add(m.context); if (m.event === "sendToPropertyInspector") beeld.pi = m.payload; }); });
const zet = z => { zenden = z; zeg({ event: "sendToPlugin", context: "x", payload: { zenden: z } }); };

await new Promise(r => { klaarVoor = r; start(); });
const basis = knop("freq"); await wacht(700);
const alle = {}; const X = { band: { band: "40" }, filter: { waarde: "500" }, geheugen: { geheugen: "3" }, profiel: { ptype: "global", profiel: "Contest CW" }, profielop: { ptype: "tx", profiel: "SSB" }, afstemmen: { khz: "14030" }, cwtekst: { tekst: "cq test" }, rxant: { ant: "RX_A" }, txant: { ant: "ANT2" }, mode: { mode: "USB" }, stap: {}, xitniv: {} };
for (const [f] of Object.values(L).flat()) alle[f] = knop(f, X[f]);
await wacht(300);
// 1. zonder vrijgave mag niets zenden
for (const f of ["mox", "tune", "atu", "cwtekst", "cwmacro"]) zie("geblokkeerd " + f, !(await druk(alle[f])).length && /niet vrij/.test(tekst(alle[f])), tekst(alle[f]));
// 2. elke functie geeft een geldige opdracht (sluiten en opslaan: vasthouden)
const hou = ["sluit", "profielop", "geheugenop"], zendt = ["mox", "tune", "atu", "cwtekst", "cwmacro"];
for (const [f, c] of Object.entries(alle)) {
    if (zendt.includes(f) || f === "mode") continue;
    if (hou.includes(f)) zie("kort drukken doet niets " + f, !(await druk(c, 100)).length);
    const g = await druk(c, hou.includes(f) ? 900 : 60);
    zie("opdracht " + f, g.length > 0 || f === "split", g); if (process.argv[2]) console.log(f.padEnd(11), g.join(" ; "), " => ", tekst(c));
    if (["wissel", "kopie", "tx", "split", "sluit", "band", "geheugen", "profiel", "inhibit", "lock", "allesmute"].includes(f)) { if (f === "lock" || f === "inhibit") await druk(c); sock.write("S1|slice 0 " + kv(sl[0]) + "\nS1|slice 1 " + kv(sl[1]) + "\n"); await wacht(20); }
}
// 3. inhoud
zie("vermogen", /55/.test(tekst(alle.rfpower)), tekst(alle.rfpower));
const vast = knop("rfpower", { actie: "vast", waarde: "30" }); await wacht(30); zie("vast uit", kleur(vast) !== "#2e9d4a"); zie("vast", (await druk(vast))[0] === "transmit set rfpower=30"); zie("vast aan", kleur(vast) === "#2e9d4a", tekst(vast));
const vol = knop("volume"); await wacht(30); const h = await druk(vol, 1100); zie("herhalen volume", h.length >= 4, h);
const rf2 = knop("rfpower", { actie: "op", x: 1 }); await wacht(30); zie("vermogen herhaalt niet", (await druk(rf2, 1100)).length === 1);
const rl = knop("rxant", { ant: "RX_B", terug: "ANT1" }); await wacht(30); const r1 = await druk(rl), r2 = await druk(rl); zie("rxant heen en terug", /RX_B/.test(r1[0]) && /ANT1/.test(r2[0]), [r1, r2]);
const lsb = knop("filter", { slice: "B", waarde: "2100" }); await wacht(30); zie("filter LSB", (await druk(lsb))[0] === "filt 1 -2200 -100", log);
await druk(alle.mon); if (kleur(alle.mon) !== "#2e9d4a") await druk(alle.mon); zie("mon groen", kleur(alle.mon) === "#2e9d4a", tekst(alle.mon)); zie("geheugennaam", /Top band/.test(tekst(alle.geheugen)), tekst(alle.geheugen));
zeg({ event: "propertyInspectorDidAppear", context: alle.geheugen.ctx }); await wacht(50); zie("pi", beeld.pi.geheugens[0].naam === "Top band" && beeld.pi.profielen.mic.length === 2);
// 4. zenden
zet(true); await wacht(50);
const herstel = async () => { sock.write("S1|slice 0 " + kv(sl[0]) + "\nS1|slice 1 " + kv(sl[1]) + "\nS1|transmit inhibit=0 mox=0 tune=0\nS1|interlock state=READY\nS1|atu status=TUNE_BYPASS\n"); await wacht(30); };
await herstel();
zie("mox aan", (await druk(alle.mox)).join() === "xmit 1"); zie("mox rood", kleur(alle.mox) === "#9b2226", tekst(alle.mox));
for (const f of ["txant", "rxant", "tx", "band", "profiel", "geheugen", "wissel", "tune", "atu", "stapop"]) zie("tijdens zenden geblokkeerd " + f, !(await druk(alle[f])).length, log);
zie("mox uit", (await druk(alle.mox)).join() === "xmit 0"); zie("mox niet rood", kleur(alle.mox) !== "#9b2226");
const t2 = knop("tune", { sec: "1" }); await wacht(30); await herstel(); await druk(t2); await wacht(1100); zie("tune stopt vanzelf", log.join() === "transmit tune 1,transmit tune 0", log);
await herstel(); doofVoor = /tune 0/; await druk(t2); await wacht(1700); zie("stop wordt herhaald zonder antwoord", log.filter(x => x === "transmit tune 0").length === 2, log);
await herstel(); weiger = /tune 1/; await druk(t2); await wacht(1200); zie("geweigerd: geen stop nodig", log.join() === "transmit tune 1", log); weiger = null;
await herstel(); const m2 = knop("mox", { sec: "2" }); await wacht(30); await druk(m2); sock.write("S1|interlock state=TRANSMITTING\n"); await wacht(20); log = []; sock.write("S1|interlock state=READY\n"); await wacht(2100); zie("radio stopte zelf", !log.length && kleur(m2) !== "#9b2226", log);
await herstel(); await druk(m2); log = []; zet(false); await wacht(60); zie("vrijgave uit stopt zenden", log.join() === "xmit 0", log); zet(true);
await herstel(); sock.write("S1|transmit inhibit=1\n"); await wacht(20); zie("inhibit blokkeert mox", !(await druk(m2)).length); await herstel();
sock.write("S1|slice 0 mode=USB\n"); await wacht(20); zie("cw alleen in cw", !(await druk(alle.cwtekst)).length); await herstel(); zie("cw tekst", (await druk(alle.cwtekst))[0] === "cwx send \"CQ\x7fTEST\"", log);
zie("atu", (await druk(alle.atu)).join() === "atu start"); await herstel();
// andere pagina: verbinding blijft tot de zender uit is
await druk(m2); log = []; for (const c of [basis, vast, vol, rf2, rl, lsb, t2, m2, ...Object.values(alle)]) weg(c); await wacht(2300); zie("andere pagina: stopt op tijd", log.join() === "xmit 0", log); await wacht(1300); zie("daarna verbinding dicht", sock.destroyed || sock.readableEnded);
// Stream Deck sluit
op(m2); await wacht(600); await druk(m2); log = []; sd.terminate(); await wacht(700); zie("Stream Deck sluit: zender uit", log.join() === "xmit 0", log); zie("plugin gestopt", kind.exitCode === 0, kind.exitCode);
console.log("goed:", goed, process.exitCode ? "MET FOUTEN" : "alles in orde"); process.exit();
