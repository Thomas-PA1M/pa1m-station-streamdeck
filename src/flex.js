// Verbinding met de FlexRadio (SmartSDR API, TCP 4992).
// Volgt de slices live ("sub slice all") en stuurt "slice set"-opdrachten.
// Zenden (MOX, TUNE, ATU, CW-tekst) kan alleen als "Zendknoppen toestaan" aan staat
// (globale instelling, standaard uit). MOX en TUNE stoppen vanzelf na een ingestelde tijd.

import { Socket } from "node:net";
import { tekst17, druk17, EIGENVELD } from "./functies.js";

export const STANDAARD_FLEX = "192.168.178.210";

const SLICEVELD = ["RF_frequency", "mode", "tx", "active", "audio_mute", "diversity", "in_use", "rxant", "txant", "ant_list", "tx_ant_list",
    "nb", "nr", "anf", "apf", "wnb", "squelch", "agc_mode", "rit_on", "rit_freq", "xit_on", "xit_freq", "lock",
    // sinds 1.7
    "pan", "client_handle", "filter_lo", "filter_hi", "step", "step_list", "audio_level", "audio_pan", "agc_threshold", "nb_level", "nr_level",
    "anf_level", "apf_level", "wnb_level", "squelch_level", "nrl", "nrl_level", "nrs", "nrs_level", "nrf", "rnn", "anfl", "anfl_level", "anft",
    "lms_nr_level", "lms_anf_level", "speex_nr_level", "esc", "esc_gain", "esc_phase_shift", "dax", "record", "play", "digu_offset", "digl_offset"];

function kv(tekst, doel) {
    String(tekst).split(" ").forEach(x => { const i = x.indexOf("="); if (i > 0) doel[x.slice(0, i)] = x.slice(i + 1); });
}

// aan/uit-functies per slice: functie -> [statusveld, tekst]
const SLICEAAN = { nb: ["nb", "NB"], nr: ["nr", "NR"], anf: ["anf", "ANF"], apf: ["apf", "APF"],
    wnb: ["wnb", "WNB"], squelch: ["squelch", "SQL"], rit: ["rit_on", "RIT"], xit: ["xit_on", "XIT"] };
// aan/uit-functies van het zenddeel: functie -> [statusveld, opdracht, tekst]
const TXAAN = { mon: ["sb_monitor", "transmit set mon=", "MON"], proc: ["speech_processor_enable", "transmit set speech_processor_enable=", "PROC"],
    vox: ["vox_enable", "transmit set vox_enable=", "VOX"], breakin: ["break_in", "cw break_in ", "Break-in"] };
export const RADIOFUNCTIE = Object.keys(TXAAN).concat(["pgxl", "profiel"]);

export class Flex {
    constructor(log, opWijziging) {
        this.log = log;
        this.opWijziging = opWijziging;
        this.host = STANDAARD_FLEX;
        this.sock = null;
        this.verbonden = false;
        this.wil = false;
        this.buf = "";
        this.seq = 1;
        this.slices = {};       // index -> { letter, RF_frequency, mode, tx, active, audio_mute, diversity, in_use, nb, nr, ... }
        this.tx = {};           // transmit: sb_monitor, speech_processor_enable, vox_enable, break_in
        this.amp = null;        // PGXL: { handle, model, operate, state }
        this.profielen = { global: { list: [], current: "" }, tx: { list: [], current: "" }, mic: { list: [], current: "" } };
        this.timer = null;
        this.waakhond = null;   // controleert of er nog gegevens van de Flex binnenkomen
        this.laatsteData = 0;
        this.logF = {};         // laatste gelogde frequentie per slice
        this.open = {};         // volgnummer -> eigen opdracht die nog op antwoord wacht
        this.zenden = false;    // globale instelling: mogen de zendknoppen zenden?
        this.eigenTx = null;    // door ons aangezet: { soort: "mox" | "tune", tot: tijdstip }
        this.stopT = null;
        this.verversT = [];
        this.leeg();
    }

    // alles wat bij een nieuwe verbinding opnieuw van de radio komt
    leeg() {
        this.slices = {}; this.tx = {}; this.amp = null;
        this.radio = {};        // lijnuitgang, hoofdtelefoon, full duplex, binaural, auto_save
        this.scherpte = {};     // filterscherpte: voice, cw, digital
        this.atu = {}; this.apd = {}; this.interlock = {};
        this.pans = {};         // panadapters: id -> { rfgain, rfgainbereik }
        this.geheugens = {};    // geheugens in de radio: index -> { name, freq, mode }
        this.clients = {};      // GUI-programma's: handle -> { client_id, local_ptt, program }
        this.gebonden = "";
        this.antwoord = {};     // volgnummer -> functie(code, tekst)
    }

    zetAdres(a) {
        a = String(a || "").trim().replace(/^https?:\/\//i, "").replace(/[:/].*$/, "") || STANDAARD_FLEX;
        if (a === this.host) return;
        this.host = a;
        this.stop();
        if (this.wil) this.start();
    }

    nodig(ja) {
        this.wil = ja;
        if (ja && !this.sock) this.start();
        // tijdens zenden blijft de verbinding open, anders kunnen we de zender niet meer uitzetten
        if (!ja && !this.eigenTx) this.stop();
    }

    start() {
        clearTimeout(this.timer);
        const sock = new Socket();
        this.sock = sock;
        sock.setEncoding("utf8");
        sock.setTimeout(15000);
        sock.on("connect", () => {
            this.verbonden = true; this.buf = ""; this.leeg();
            this.laatsteData = Date.now(); this.logF = {}; this.open = {};
            this.log("Flex verbonden", this.host);
            // elke 5 s een ping; komt er 20 s niets terug, dan is de verbinding dood: opnieuw verbinden
            clearInterval(this.waakhond);
            this.waakhond = setInterval(() => {
                if (this.sock !== sock) { clearInterval(this.waakhond); return; }
                if (Date.now() - this.laatsteData > 20000) { this.log("Flex stil, opnieuw verbinden"); this.opnieuw(); return; }
                this.stuur("ping");
            }, 5000);
            ["sub slice all", "sub tx all", "sub amplifier all", "sub radio all",
             "sub pan all", "sub atu all", "sub apd all", "sub client all", "sub memories all",
             "profile global info", "profile tx info", "profile mic info"].forEach(c => this.stuur(c));
            this.opWijziging();
        });
        sock.on("data", d => {
            if (this.sock !== sock) return;
            this.laatsteData = Date.now();
            this.buf += d;
            let i;
            while ((i = this.buf.indexOf("\n")) >= 0) { this.regel(this.buf.slice(0, i)); this.buf = this.buf.slice(i + 1); }
        });
        sock.on("timeout", () => { if (!this.verbonden) sock.destroy(); });
        sock.on("error", e => this.log("Flex fout:", e.message));
        sock.on("close", () => {
            if (this.sock !== sock) return;
            clearInterval(this.waakhond);
            this.log("Flex verbinding gesloten");
            this.sock = null; this.verbonden = false; this.leeg(); this.eigenTxKlaar();
            this.opWijziging();
            if (this.wil) this.timer = setTimeout(() => this.start(), 5000);
        });
        sock.connect(4992, this.host);
    }

    // verbinding verbreken en direct opnieuw opbouwen (verse status)
    opnieuw() {
        this.stop();
        if (this.wil) this.start();
    }

    stop() {
        this.zendStop("verbinding sluit");
        this.eigenTxKlaar();
        clearTimeout(this.timer);
        clearInterval(this.waakhond);
        this.verversT.forEach(clearTimeout);
        const s = this.sock;
        this.sock = null; this.verbonden = false; this.leeg();
        if (s) { s.end(); setTimeout(() => s.destroy(), 300); }     // eerst laatste opdracht wegsturen
    }

    // ------------------------------------------------------------ zenden
    zendt() {
        return this.tx.mox === "1" || this.tx.tune === "1" || /^(TRANSMITTING|PTT_REQUESTED)$/.test(this.interlock.state || "")
            || /IN_PROGRESS/.test(this.atu.status || "");
    }
    // MOX of TUNE aan, met automatische stop na sec seconden
    zendStart(soort, sec) {
        if (!this.zenden || !this.verbonden || this.eigenTx || this.zendt() || this.tx.inhibit === "1") return false;
        if (!Object.values(this.slices).some(x => x.tx === "1")) return false;
        const cmd = soort === "tune" ? "transmit tune 1" : "xmit 1";
        this.eigenTx = { soort, tot: Date.now() + sec * 1000 };
        this.stopT = setTimeout(() => this.zendStop("tijd om"), sec * 1000);
        this.log("zenden aan:", cmd, "max", sec, "s");
        // weigert de radio, dan is er niets om te stoppen
        return this.stuur(cmd, code => { if (code !== 0) { this.eigenTxKlaar(); this.opWijziging(); } });
    }
    // zet uit wat wij zelf aanzetten; geeft true als er iets uit te zetten was
    zendStop(reden) {
        const e = this.eigenTx;
        if (!e) return false;
        this.log("zenden uit:", e.soort, reden || "");
        this.zendUit(e.soort);
        this.eigenTxKlaar();
        return true;
    }
    zendUit(soort) {
        const cmd = soort === "tune" ? "transmit tune 0" : "xmit 0";
        let n = 0;
        // de radio moet het bevestigen; anders nog een paar keer proberen
        const zeg = () => {
            let klaar = false;
            this.stuur(cmd, code => { if (code === 0) klaar = true; });
            if (++n < 5) setTimeout(() => { if (!klaar && this.verbonden && !this.eigenTx) zeg(); }, 500);
        };
        zeg();
        return true;
    }
    eigenTxKlaar() {
        clearTimeout(this.stopT);
        this.eigenTx = null;
        if (!this.wil && this.sock) setTimeout(() => { if (!this.wil && !this.eigenTx) this.stop(); }, 1000);
    }

    // volledige stand opnieuw opvragen: na band, profiel, geheugen enz. veranderen dingen
    // die de radio niet vanzelf aan ons terugmeldt
    ververs() {
        this.verversT.forEach(clearTimeout);
        this.verversT = [400, 1500].map(ms => setTimeout(() => { this.stuur("sub slice all"); this.stuur("sub tx all"); }, ms));
    }

    // een GUI-programma (SmartSDR, AetherSDR) volgen, zoals de API het aanraadt
    bind() {
        const h = Object.keys(this.clients).filter(x => this.clients[x].client_id);
        if (this.gebonden && h.some(x => this.clients[x].client_id === this.gebonden)) return;
        const kies = h.find(x => this.clients[x].local_ptt === "1") || h[0];
        this.gebonden = kies ? this.clients[kies].client_id : "";
        if (kies) this.stuur("client bind client_id=" + this.gebonden);
    }

    // klaar: optioneel, krijgt (code, tekst) van het antwoord
    stuur(cmd, klaar) {
        if (!this.sock || !this.verbonden) return false;
        if (klaar) this.antwoord[this.seq] = klaar;
        if (cmd !== "ping") this.open[this.seq] = cmd;
        this.sock.write("C" + (this.seq++) + "|" + cmd + "\n");
        return true;
    }

    regel(line) {
        line = line.replace(/\r$/, "");
        if (line[0] === "R") {
            const m = /^R(\d+)\|([0-9A-Fa-f]+)\|?(.*)$/.exec(line);
            if (!m) return;
            const cmd = this.open[m[1]]; delete this.open[m[1]];
            const code = parseInt(m[2], 16);
            if (code !== 0) this.log("Flex weigert opdracht", cmd || m[1], m[2], m[3]);
            else if (cmd) this.eigen(cmd);
            const klaar = this.antwoord[m[1]]; delete this.antwoord[m[1]];
            if (klaar) klaar(code, m[3]);
            return;
        }
        if (line[0] !== "S") return;
        const s = line.slice(line.indexOf("|") + 1);
        // profielen: "profile global list=Default^AM^..." of "profile tx current=Contest" (waarden met spaties)
        const pr = /^profile\s+(global|tx|mic)\s+(list|current)=(.*)$/.exec(s);
        if (pr) {
            const p = this.profielen[pr[1]];
            if (pr[2] === "list") p.list = pr[3].split("^").map(x => x.trim()).filter(Boolean);
            else p.current = pr[3].trim();
            this.opWijziging();
            return;
        }
        if (this.regel17(s)) { this.opWijziging(); return; }
        const tr = /^transmit\s+(?!band )(.*)$/.exec(s);
        if (tr) { kv(tr[1], this.tx); this.opWijziging(); return; }
        const am = /^amplifier\s+(\S+)\s*(.*)$/.exec(s);
        if (am) {
            if (/\bremoved\b/.test(am[2])) { if (this.amp && this.amp.handle === am[1]) this.amp = null; this.opWijziging(); return; }
            const d = {}; kv(am[2], d);
            if (d.model === "TunerGeniusXL") return;                       // alleen de eindtrap
            if (!this.amp || this.amp.handle !== am[1]) { if (!d.model && this.amp) return; this.amp = { handle: am[1] }; }
            Object.assign(this.amp, d);
            this.opWijziging();
            return;
        }
        const r = /^slice\s+(\d+)\s+(.*)$/.exec(s);
        if (!r) return;
        const sl = this.slices[r[1]] = this.slices[r[1]] || { letter: "ABCDEFGH".charAt(Number(r[1])) };
        r[2].split(" ").forEach(kv => {
            const i = kv.indexOf("=");
            if (i <= 0) return;
            const k = kv.slice(0, i), v = kv.slice(i + 1);
            if (k === "index_letter") sl.letter = v;
            else if (SLICEVELD.indexOf(k) !== -1) sl[k] = v;
        });
        if (sl.RF_frequency && this.logF[r[1]] !== sl.RF_frequency && !this.logT) {   // ten hoogste 1 regel per seconde
            this.logF[r[1]] = sl.RF_frequency;
            this.log("slice", r[1], sl.letter, sl.RF_frequency, sl.mode || "");
            this.logT = setTimeout(() => { this.logT = null; }, 1000);
        }
        if (sl.in_use === "0") delete this.slices[r[1]];
        this.opWijziging();
    }

    // statusregels die sinds 1.7 gevolgd worden
    regel17(s) {
        let m;
        if ((m = /^interlock\s+(?!band )(.*)$/.exec(s))) {
            const was = /^(PTT_REQUESTED|TRANSMITTING|UNKEY_REQUESTED)$/.test(this.interlock.state || "");
            kv(m[1], this.interlock);
            // radio is zelf gestopt (bijvoorbeeld door de maximale zendtijd van de Flex)
            if (was && this.eigenTx && /^(READY|RECEIVE|NOT_READY|TIMEOUT|TX_FAULT)$/.test(this.interlock.state || "")) {
                this.tx.mox = "0"; this.tx.tune = "0"; this.eigenTxKlaar();
            }
            return true;
        }
        if ((m = /^radio filter_sharpness\s+(\w+)\s+(.*)$/i.exec(s))) {
            kv(m[2], this.scherpte[m[1].toLowerCase()] = this.scherpte[m[1].toLowerCase()] || {});
            return true;
        }
        if ((m = /^radio\s+(\w+=.*)$/.exec(s))) { kv(m[1], this.radio); return true; }
        if ((m = /^atu\s+(.*)$/.exec(s))) { kv(m[1], this.atu); return true; }
        if ((m = /^apd\s+(\w+=.*)$/.exec(s))) { kv(m[1], this.apd); return true; }
        if ((m = /^display pan\s+(0x[0-9a-f]+)\s*(.*)$/i.exec(s))) {
            const id = m[1].toLowerCase();
            if (/^removed\b/.test(m[2])) { delete this.pans[id]; return true; }
            const nieuw = !this.pans[id];
            kv(m[2], this.pans[id] = this.pans[id] || {});
            // bereik van de RF-gain verschilt per model: aan de radio vragen
            if (nieuw) this.stuur("display pan rfgain_info " + id, (code, t) => {
                const w = String(t || "").split(",").map(Number);
                if (code === 0 && w.length >= 3 && w.every(Number.isFinite) && this.pans[id]) this.pans[id].rfgainbereik = w.slice(0, 3);
            });
            return true;
        }
        if ((m = /^memory\s+(\d+)\s*(.*)$/.exec(s))) {
            if (/^removed\b/.test(m[2])) { delete this.geheugens[m[1]]; return true; }
            const g = this.geheugens[m[1]] = this.geheugens[m[1]] || {};
            kv(m[2], g);
            for (const k of ["name", "group", "owner"]) if (g[k]) g[k] = g[k].replace(/\x7f/g, " ").trim();
            return true;
        }
        if ((m = /^client\s+(0x[0-9a-f]+)\s+(\w+)\s*(.*)$/i.exec(s))) {
            if (m[2] === "disconnected") delete this.clients[m[1]];
            else kv(m[3], this.clients[m[1]] = this.clients[m[1]] || {});
            this.bind();
            return true;
        }
        return false;
    }

    // De Flex stuurt geen statusmelding terug naar de client die de wijziging zelf deed.
    // Na een geslaagde eigen opdracht passen we de status daarom zelf aan.
    eigen(cmd) {
        let m;
        if ((m = /^slice tune (\d+) ([\d.]+)/.exec(cmd)) && this.slices[m[1]]) {
            this.slices[m[1]].RF_frequency = Number(m[2]).toFixed(6);
        } else if ((m = /^slice set (\d+) (.*)$/.exec(cmd)) && this.slices[m[1]]) {
            const d = {}; kv(m[2], d);
            for (const k of Object.keys(d)) {
                const veld = EIGENVELD["slice " + k] || k;
                if (SLICEVELD.indexOf(veld) !== -1) this.slices[m[1]][veld] = d[k];
                // er is altijd maar een zendslice
                if (k === "tx" && d[k] === "1") for (const j of Object.keys(this.slices)) if (j !== m[1]) this.slices[j].tx = "0";
            }
        } else if ((m = /^slice (lock|unlock) (\d+)/.exec(cmd)) && this.slices[m[2]]) {
            this.slices[m[2]].lock = m[1] === "lock" ? "1" : "0";
        } else if ((m = /^cw break_in ([01])/.exec(cmd))) {
            this.tx.break_in = m[1];
        } else if ((m = /^profile (global|tx|mic) load "(.*)"$/.exec(cmd))) {
            this.profielen[m[1]].current = m[2];
        } else if ((m = /^transmit set (.*)$/.exec(cmd))) {
            const d = {}; kv(m[1], d);
            for (const k of Object.keys(d)) this.tx[EIGENVELD["transmit " + k] || k] = d[k];
        } else if ((m = /^(xmit|transmit tune) ([01])$/.exec(cmd))) {
            this.tx[m[1] === "xmit" ? "mox" : "tune"] = m[2];
        } else if ((m = /^(cw|mic) (\w+) (\S+)$/.exec(cmd))) {
            this.tx[EIGENVELD[m[1] + " " + m[2]] || m[2]] = m[3];
        } else if ((m = /^mixer (lineout|headphone) (gain|mute) (\d+)$/.exec(cmd))) {
            this.radio[m[1] + "_" + m[2]] = m[3];
        } else if ((m = /^radio set (.*)$/.exec(cmd))) {
            kv(m[1], this.radio);
        } else if ((m = /^radio filter_sharpness (\w+) (.*)$/.exec(cmd))) {
            kv(m[2], this.scherpte[m[1]] = this.scherpte[m[1]] || {});
        } else if ((m = /^profile autosave (on|off)$/.exec(cmd))) {
            this.radio.auto_save = m[1] === "on" ? "1" : "0";
        } else if ((m = /^atu set (.*)$/.exec(cmd))) {
            kv(m[1], this.atu);
        } else if (cmd === "atu bypass") {
            this.atu.status = "TUNE_BYPASS";
        } else if ((m = /^apd (enable=.*)$/.exec(cmd))) {
            kv(m[1], this.apd);
        } else if ((m = /^filt (\d+) (-?\d+) (-?\d+)$/.exec(cmd)) && this.slices[m[1]]) {
            this.slices[m[1]].filter_lo = m[2]; this.slices[m[1]].filter_hi = m[3];
        } else if ((m = /^display pan set (\S+) (.*)$/.exec(cmd)) && this.pans[m[1]]) {
            kv(m[2], this.pans[m[1]]);
        } else if ((m = /^amplifier set (\S+) (.*)$/.exec(cmd)) && this.amp && this.amp.handle === m[1]) {
            kv(m[2], this.amp);
        } else return;
        this.opWijziging();
    }

    // slice zoeken op letter (A, B, ...)
    slice(letter) {
        letter = String(letter || "A").toUpperCase();
        for (const i of Object.keys(this.slices)) {
            if (this.slices[i].letter === letter) return { i, sl: this.slices[i] };
        }
        return null;
    }
}

// ---------------------------------------------------------------------
// Wat een Flex-knop toont: { t: tekst, s: stand }
// instellingen: functie (freq|tx|actief|mute|diversity|mode|afstemmen), slice (A/B), mode (CW, USB, ...)
//               afstemmen: khz (frequentie in kHz), mode (leeg = mode laten staan), naam (tekst op de knop)
// ---------------------------------------------------------------------
const NAAM = { freq: "", tx: "TX", actief: "Actief", mute: "Mute", diversity: "DIV", mode: "" };

export function flexTekst(flex, inst) {
    const f = inst.functie || "freq";
    const L = String(inst.slice || "A").toUpperCase();
    const nieuw = tekst17(flex, inst);
    if (nieuw) return nieuw;
    if (!flex.verbonden) return { t: (RADIOFUNCTIE.indexOf(f) !== -1 ? "Flex" : "Slice " + L) + "\ngeen\nFlex", s: "fout" };
    if (TXAAN[f]) {
        const [veld, , naam] = TXAAN[f];
        return { t: "TX\n" + naam, s: flex.tx[veld] === "1" ? "aan" : flex.tx[veld] === undefined ? "nvt" : "uit" };
    }
    if (f === "pgxl") {
        const a = flex.amp;
        if (!a) return { t: "PGXL\nniet\ngevonden", s: "nvt" };
        const st = String(a.state || "").toUpperCase();
        const fout = /FAULT|ERROR|PROTECT/.test(st);
        const woord = a.operate === "1" ? "OPERATE" : "STANDBY";
        return { t: "PGXL\n" + woord + (st && st !== woord ? "\n" + st.replace("TRANSMIT_", "TX ") : ""),
                 s: fout ? "bezet" : a.operate === "1" ? "aan" : "uit" };
    }
    if (f === "profiel") {
        const type = inst.ptype || "global";
        const p = flex.profielen[type] || { list: [], current: "" };
        const naam = String(inst.profiel || "");
        if (!naam) return { t: "Profiel\nnaam?", s: "fout" };
        const bestaat = !p.list.length || p.list.indexOf(naam) !== -1;
        return { t: (type === "global" ? "" : type.toUpperCase() + "\n") + naam, s: !bestaat ? "nvt" : p.current === naam ? "aan" : "uit" };
    }
    const x = flex.slice(L);
    if (!x) return { t: "Slice " + L + "\nniet open", s: "nvt" };
    const sl = x.sl;
    switch (f) {
        case "freq": {
            const mhz = Number(sl.RF_frequency || 0);
            const txt = mhz ? mhz.toFixed(3) : "—";
            return { t: "Slice " + L + (sl.tx === "1" ? " TX" : "") + "\n" + txt + "\n" + (sl.mode || ""),
                     s: sl.active === "1" ? "focus" : "info" };
        }
        case "tx":        return { t: "Slice " + L + "\nTX", s: sl.tx === "1" ? "aan" : "uit" };
        case "actief":    return { t: "Slice " + L + "\nActief", s: sl.active === "1" ? "aan" : "uit" };
        case "mute":      return { t: "Slice " + L + "\nMute", s: sl.audio_mute === "1" ? "bezet" : "uit" };
        case "diversity": return { t: "Slice " + L + "\nDIV", s: sl.diversity === "1" ? "aan" : "uit" };
        case "mode": {
            const m = String(inst.mode || "CW").toUpperCase();
            return { t: "Slice " + L + "\n" + m, s: String(sl.mode || "").toUpperCase() === m ? "aan" : "uit" };
        }
        case "agc": {
            const m = String(inst.agc || "fast").toLowerCase();
            return { t: "Slice " + L + "\nAGC " + m.toUpperCase(), s: String(sl.agc_mode || "").toLowerCase() === m ? "aan" : "uit" };
        }
        case "lock":    return { t: "Slice " + L + "\nLock", s: sl.lock === "1" ? "bezet" : "uit" };
        case "ritwis":  return { t: "Slice " + L + "\nRIT/XIT\nwissen", s: (sl.rit_on === "1" || sl.xit_on === "1" || Number(sl.rit_freq || 0) || Number(sl.xit_freq || 0)) ? "aan" : "uit" };
        case "rxant":
        case "txant": {
            const a = String(inst.ant || "ANT1").toUpperCase();
            const lijst = String((f === "rxant" ? sl.ant_list : sl.tx_ant_list) || "");
            const kan = !lijst || lijst.split(",").indexOf(a) !== -1;
            return { t: "Slice " + L + "\n" + (f === "rxant" ? "RX " : "TX ") + (inst.naam ? String(inst.naam) : a),
                     s: !kan ? "nvt" : sl[f] === a ? "aan" : "uit" };
        }
        case "afstemmen": {
            const khz = Number(String(inst.khz || "").replace(",", "."));
            if (!khz) return { t: "Slice " + L + "\nkHz?", s: "fout" };
            const nu = Number(sl.RF_frequency || 0) * 1000;
            const aan = Math.abs(nu - khz) < 0.5;
            const kop = inst.naam ? String(inst.naam) : "Slice " + L;
            return { t: kop + "\n" + fmtKhz(khz) + (inst.mode ? "\n" + String(inst.mode).toUpperCase() : ""), s: aan ? "aan" : "uit" };
        }
    }
    if (SLICEAAN[f]) return { t: "Slice " + L + "\n" + SLICEAAN[f][1], s: sl[SLICEAAN[f][0]] === "1" ? "aan" : "uit" };
    return { t: "functie?\n" + f, s: "fout" };
}

// Drukken: de bijbehorende opdracht sturen. Geeft false als het niet kan.
export function flexDruk(flex, inst) {
    const f = inst.functie || "freq";
    if (!flex.verbonden) return false;
    const nieuw = druk17(flex, inst);
    if (nieuw !== undefined) return nieuw;
    // tijdens zenden geen antenne, zendslice of heel profiel wisselen: externe relais schakelen dan onder vermogen
    if (["txant", "rxant", "tx", "profiel", "afstemmen"].indexOf(f) !== -1 && flex.zendt()) return false;
    if (TXAAN[f]) { const [veld, cmd] = TXAAN[f]; return flex.stuur(cmd + (flex.tx[veld] === "1" ? 0 : 1)); }
    if (f === "pgxl") return !!flex.amp && flex.stuur("amplifier set " + flex.amp.handle + " operate=" + (flex.amp.operate === "1" ? 0 : 1));
    if (f === "profiel") {
        const naam = String(inst.profiel || "").replace(/"/g, "");
        return !!naam && flex.stuur("profile " + (inst.ptype || "global") + " load \"" + naam + "\"", () => flex.ververs());
    }
    const x = flex.slice(inst.slice || "A");
    if (!flex.verbonden || !x) return false;
    const i = x.i, sl = x.sl;
    switch (f) {
        case "freq":
        case "actief":    return flex.stuur("slice set " + i + " active=1");
        case "tx":        return flex.stuur("slice set " + i + " tx=1");
        case "mute":      return flex.stuur("slice set " + i + " audio_mute=" + (sl.audio_mute === "1" ? 0 : 1));
        case "diversity": return flex.stuur("slice set " + i + " diversity=" + (sl.diversity === "1" ? 0 : 1));
        case "mode":      return flex.stuur("slice set " + i + " mode=" + String(inst.mode || "CW").toUpperCase());
        case "rxant":
        case "txant": {
            const a = String(inst.ant || "ANT1").toUpperCase();
            const lijst = String((f === "rxant" ? sl.ant_list : sl.tx_ant_list) || "");
            if (lijst && lijst.split(",").indexOf(a) === -1) return false;     // poort bestaat niet op deze Flex
            // nogmaals drukken: terug naar de gewone antenne (bijvoorbeeld beverage -> ANT1)
            const terug = String(inst.terug || "").toUpperCase();
            const doel = f === "rxant" && terug && sl.rxant === a ? terug : a;
            return flex.stuur("slice set " + i + " " + f + "=" + doel);
        }
        case "agc":       return flex.stuur("slice set " + i + " agc_mode=" + String(inst.agc || "fast").toLowerCase());
        case "lock":      return flex.stuur("slice " + (sl.lock === "1" ? "unlock " : "lock ") + i);
        case "ritwis":    return flex.stuur("slice set " + i + " rit_on=0 rit_freq=0 xit_on=0 xit_freq=0");
        case "afstemmen": {
            const khz = Number(String(inst.khz || "").replace(",", "."));
            if (!(khz >= 30 && khz <= 54000)) return false;           // bereik van de Flex: 30 kHz - 54 MHz
            const ok = flex.stuur("slice tune " + i + " " + (khz / 1000).toFixed(6));
            if (ok && inst.mode) flex.stuur("slice set " + i + " mode=" + String(inst.mode).toUpperCase());
            return ok;
        }
    }
    if (SLICEAAN[f]) { const veld = SLICEAAN[f][0]; return flex.stuur("slice set " + i + " " + veld + "=" + (sl[veld] === "1" ? 0 : 1)); }
    return false;
}

// 1008 -> "1008 kHz", 14025.5 -> "14025.5 kHz"
function fmtKhz(k) { return (Math.round(k * 10) / 10).toString() + " kHz"; }

export { NAAM };
