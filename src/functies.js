// Flex-functies die in versie 1.7 zijn toegevoegd (vervanging van FRStack).
// Elke functie heeft een tekst (tekst17) en een druk-actie (druk17).
// De opdrachten volgen de openbare SmartSDR TCP/IP API van FlexRadio.

// naam in de opdracht -> naam in de statusregels van de radio, als die verschillen
export const EIGENVELD = {
    "transmit mon": "sb_monitor", "transmit miclevel": "mic_level", "transmit am_carrier": "am_carrier_level",
    "transmit filter_low": "lo", "transmit filter_high": "hi",
    "cw wpm": "speed", "cw mode": "iambic_mode", "cw swap": "swap_paddles",
    "mic input": "mic_selection", "mic boost": "mic_boost", "mic bias": "mic_bias", "mic acc": "mic_acc",
    "slice lms_nr": "nrl", "slice speex_nr": "nrs", "slice lms_anf": "anfl", "slice rnnoise": "rnn",
    "slice lms_nr_level": "nrl_level", "slice speex_nr_level": "nrs_level", "slice lms_anf_level": "anfl_level",
};

const isAan = v => v === "1" || v === "on";
const bit = v => (isAan(v) ? 0 : 1);
const grens = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// ---------------------------------------------------------------- aan/uit
// per slice: functie -> [statusveld, veld in de opdracht, tekst]
const SLICEAAN = {
    nrl: ["nrl", "lms_nr", "NRL"], nrs: ["nrs", "speex_nr", "NRS"], nrf: ["nrf", "nrf", "NRF"], rnn: ["rnn", "rnnoise", "RNN"],
    anfl: ["anfl", "lms_anf", "ANFL"], anft: ["anft", "anft", "ANFT"], esc: ["esc", "esc", "ESC"],
    opnemen: ["record", "record", "Opnemen"], afspelen: ["play", "play", "Afspelen"],
};
// hele radio: functie -> [object, statusveld, opdracht, tekst, rood bij aan]
const RADIOAAN = {
    lijnmute: ["radio", "lineout_mute", "mixer lineout mute ", "Speaker\nmute", 1],
    hoofdmute: ["radio", "headphone_mute", "mixer headphone mute ", "Koptel.\nmute", 1],
    fdx: ["radio", "full_duplex_enabled", "radio set full_duplex_enabled=", "FDX"],
    binaural: ["radio", "binaural_rx", "radio set binaural_rx=", "Binaural"],
    autosave: ["radio", "auto_save", "profile autosave ", "Profiel\nautosave"],
    inhibit: ["tx", "inhibit", "transmit set inhibit=", "TX\nblokkeren", 1],
    daxtx: ["tx", "dax", "transmit set dax=", "TX\nDAX"],
    dexp: ["tx", "compander", "transmit set compander=", "TX\nDEXP"],
    sidetone: ["tx", "sidetone", "cw sidetone ", "CW\nSidetone"],
    iambic: ["tx", "iambic", "cw iambic ", "CW\nIambic"],
    paddles: ["tx", "swap_paddles", "cw swap ", "Paddles\nomdraaien"],
    micboost: ["tx", "mic_boost", "mic boost ", "Mic\nBoost"],
    micbias: ["tx", "mic_bias", "mic bias ", "Mic\nBias"],
    micacc: ["tx", "mic_acc", "mic acc ", "Mic\nACC"],
    atumem: ["atu", "memories_enabled", "atu set memories_enabled=", "ATU\ngeheugen"],
    apd: ["apd", "enable", "apd enable=", "APD"],
};

// ---------------------------------------------------------------- niveaus (omhoog, omlaag, vaste waarde, tonen)
// per slice: functie -> { veld, cmd, n: naam, lo, hi, stap, e: eenheid }
const SLICENIV = {
    volume: { veld: "audio_level", n: "Volume", lo: 0, hi: 100, stap: 5 },
    balans: { veld: "audio_pan", n: "Balans", lo: 0, hi: 100, stap: 5 },
    agct: { veld: "agc_threshold", n: "AGC-T", lo: 0, hi: 100, stap: 5 },
    nbniv: { veld: "nb_level", n: "NB", lo: 0, hi: 100, stap: 5 },
    nrniv: { veld: "nr_level", n: "NR", lo: 0, hi: 100, stap: 5 },
    anfniv: { veld: "anf_level", n: "ANF", lo: 0, hi: 100, stap: 5 },
    apfniv: { veld: "apf_level", n: "APF", lo: 0, hi: 100, stap: 5 },
    wnbniv: { veld: "wnb_level", n: "WNB", lo: 0, hi: 100, stap: 5 },
    sqlniv: { veld: "squelch_level", n: "Squelch", lo: 0, hi: 100, stap: 5 },
    nrlniv: { veld: "nrl_level", alt: "lms_nr_level", cmd: "lms_nr_level", n: "NRL", lo: 0, hi: 100, stap: 5 },
    nrsniv: { veld: "nrs_level", alt: "speex_nr_level", cmd: "speex_nr_level", n: "NRS", lo: 0, hi: 50, stap: 5 },
    anflniv: { veld: "anfl_level", alt: "lms_anf_level", cmd: "lms_anf_level", n: "ANFL", lo: 0, hi: 100, stap: 5 },
    ritniv: { veld: "rit_freq", n: "RIT", lo: -99999, hi: 99999, stap: 10, e: " Hz", aan: "rit_on" },
    xitniv: { veld: "xit_freq", n: "XIT", lo: -99999, hi: 99999, stap: 10, e: " Hz", aan: "xit_on" },
    escgain: { veld: "esc_gain", n: "ESC gain", lo: 0, hi: 2, stap: 0.05, dec: 2 },
    escfase: { veld: "esc_phase_shift", n: "ESC fase", lo: 0, hi: 6.283, stap: 0.1, dec: 2, rond: true },
};
// hele radio: functie -> { obj, veld, cmd, ... }
const RADIONIV = {
    rfpower: { obj: "tx", veld: "rfpower", cmd: "transmit set rfpower=", n: "Vermogen", lo: 0, hi: 100, stap: 5 },
    tunepower: { obj: "tx", veld: "tunepower", cmd: "transmit set tunepower=", n: "Tune-\nvermogen", lo: 0, hi: 100, stap: 1 },
    lijngain: { obj: "radio", veld: "lineout_gain", cmd: "mixer lineout gain ", n: "Speaker", lo: 0, hi: 100, stap: 5 },
    hoofdgain: { obj: "radio", veld: "headphone_gain", cmd: "mixer headphone gain ", n: "Koptel.", lo: 0, hi: 100, stap: 5 },
    cwspeed: { obj: "tx", veld: "speed", cmd: "cw wpm ", n: "CW-snelheid", lo: 5, hi: 100, stap: 1, e: " wpm" },
    cwpitch: { obj: "tx", veld: "pitch", cmd: "cw pitch ", n: "CW pitch", lo: 100, hi: 6000, stap: 10, e: " Hz" },
    cwdelay: { obj: "tx", veld: "break_in_delay", cmd: "cw break_in_delay ", n: "CW delay", lo: 0, hi: 2000, stap: 50, e: " ms" },
    moncw: { obj: "tx", veld: "mon_gain_cw", cmd: "transmit set mon_gain_cw=", n: "MON CW", lo: 0, hi: 100, stap: 5 },
    monsb: { obj: "tx", veld: "mon_gain_sb", cmd: "transmit set mon_gain_sb=", n: "MON fonie", lo: 0, hi: 100, stap: 5 },
    micniv: { obj: "tx", veld: "mic_level", cmd: "transmit set miclevel=", n: "Mic", lo: 0, hi: 100, stap: 5 },
    voxniv: { obj: "tx", veld: "vox_level", cmd: "transmit set vox_level=", n: "VOX", lo: 0, hi: 100, stap: 5 },
    voxdelay: { obj: "tx", veld: "vox_delay", cmd: "transmit set vox_delay=", n: "VOX delay", lo: 0, hi: 100, stap: 5 },
    dexpniv: { obj: "tx", veld: "compander_level", cmd: "transmit set compander_level=", n: "DEXP", lo: 0, hi: 100, stap: 5 },
    amcarrier: { obj: "tx", veld: "am_carrier_level", cmd: "transmit set am_carrier=", n: "AM carrier", lo: 0, hi: 100, stap: 5 },
    txlaag: { obj: "tx", veld: "lo", n: "TX-filter\nlaag", lo: 0, hi: 9950, stap: 50, e: " Hz" },
    txhoog: { obj: "tx", veld: "hi", n: "TX-filter\nhoog", lo: 50, hi: 10000, stap: 50, e: " Hz" },
};

// ---------------------------------------------------------------- keuzes
const BANDEN = { 2200: [0.1357, 0.1378], 630: [0.472, 0.479], 160: [1.8, 2], 80: [3.5, 4], 60: [5.25, 5.45], 40: [7, 7.3], 30: [10.1, 10.15],
    20: [14, 14.35], 17: [18.068, 18.168], 15: [21, 21.45], 12: [24.89, 24.99], 10: [28, 29.7], 6: [50, 54] };
const PROC = ["NOR", "DX", "DX+"];
const KEYER = { a: ["0", "A"], b: ["1", "B"] };
const TUNEMODE = { single_tone: "1 toon", two_tone: "2 tonen" };

const SLICEOVERIG = ["band", "stapop", "stap", "filter", "filterniv", "rfgain", "daxkan", "split", "wissel", "kopie", "sluit"];
const RADIOOVERIG = ["mox", "tune", "atu", "atubypass", "allesmute", "nieuwslice", "cwtekst", "cwmacro", "cwstop",
    "procstand", "micin", "keyer", "tunemode", "scherpte", "geheugen", "geheugenop", "profielop"];

const heeft = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
export function isRadioFunctie(f) { return heeft(RADIOAAN, f) || heeft(RADIONIV, f) || RADIOOVERIG.indexOf(f) !== -1; }
const isSliceFunctie = f => heeft(SLICEAAN, f) || heeft(SLICENIV, f) || SLICEOVERIG.indexOf(f) !== -1;
const metRichting = f => heeft(SLICENIV, f) || heeft(RADIONIV, f) || ["stapop", "stap", "filterniv", "rfgain"].indexOf(f) !== -1;

// herhalen bij vasthouden: alleen omhoog/omlaag, en nooit het zendvermogen
export function herhaalt(inst) {
    const f = inst.functie;
    return metRichting(f) && (inst.actie || "op") !== "vast" && inst.actie !== "toon"
        && ["rfpower", "tunepower", "stap", "rfgain"].indexOf(f) === -1;
}
// eerst 0,8 s vasthouden: sluit een slice of overschrijft een profiel
export function vasthouden(inst) { return ["sluit", "profielop", "geheugenop"].indexOf(inst.functie) !== -1; }

// gegevens voor het instellingenscherm
export function flexGegevens(flex) {
    return { zenden: flex.zenden, geheugens: Object.keys(flex.geheugens).map(i => ({ i, naam: geheugenNaam(flex.geheugens[i], i) })) };
}
const geheugenNaam = (g, i) => (g && (g.name || (g.freq ? Number(g.freq).toFixed(3) : ""))) || "M" + i;

// ---------------------------------------------------------------- hulp
const getal = v => { const n = Number(String(v === undefined ? "" : v).replace(",", ".")); return String(v || "").trim() !== "" && Number.isFinite(n) ? n : null; };
function toonGetal(v, d) { return (d.dec ? v.toFixed(d.dec) : String(Math.round(v))) + (d.e || ""); }
const pijl = inst => (inst.actie === "neer" ? " ▼" : (inst.actie || "op") === "op" ? " ▲" : "");

// nieuwe waarde: op/neer met stap, of een vaste waarde; null = niets doen
function nieuweWaarde(inst, nu, d) {
    const a = inst.actie || "op", w = getal(inst.waarde);
    let v;
    if (a === "vast") { if (w === null) return null; v = w; }
    else if (a === "toon" || nu === null) return null;
    else v = nu + (a === "neer" ? -1 : 1) * (w ? Math.abs(w) : d.stap);
    if (d.rond) { if (v < d.lo) v += d.hi; if (v > d.hi) v -= d.hi; }
    v = grens(v, d.lo, d.hi);
    return d.dec ? Number(v.toFixed(3)) : Math.round(v);
}
// tekst van een niveauknop. Vaste waarde: groen als de radio op die waarde staat
function niveauTekst(kop, inst, nu, d) {
    if (inst.actie === "vast") {
        const w = getal(inst.waarde);
        if (w === null) return { t: kop + "\nwaarde?", s: "fout" };
        return { t: kop + "\n" + toonGetal(w, d), s: nu !== null && Math.abs(nu - w) < (d.dec ? 0.006 : 0.5) ? "aan" : "uit" };
    }
    return { t: kop + pijl(inst) + "\n" + (nu === null ? "—" : toonGetal(nu, d)), s: nu === null ? "nvt" : d.aan ? (d.aan.is ? "aan" : "uit") : "uit" };
}
const lees = (o, d) => getal(o[d.veld] !== undefined ? o[d.veld] : d.alt ? o[d.alt] : undefined);

// filterbreedte -> laag en hoog, volgens de mode
function filterVoor(sl, b) {
    const m = String(sl.mode || "").toUpperCase(), lo = Number(sl.filter_lo || 0), hi = Number(sl.filter_hi || 0);
    b = Math.round(b);
    if (m === "FM" || m === "NFM" || m === "DFM") return null;                  // breedte ligt vast
    if (m === "USB") { const l = lo > 0 && lo < 1000 ? lo : 100; return [l, l + b]; }
    if (m === "LSB") { const l = hi < 0 && hi > -1000 ? hi : -100; return [l - b, l]; }
    if (m === "CW" || m === "AM" || m === "SAM") return [-Math.round(b / 2), Math.round(b / 2)];
    // DIGU, DIGL, RTTY: midden laten staan, maar niet over de draaggolf heen
    let l = Math.round((lo + hi) / 2 - b / 2), h = l + b;
    if (m === "DIGU" && l < 0) { h -= l; l = 0; }
    if (m === "DIGL" && h > 0) { l -= h; h = 0; }
    return [l, h];
}
const breedte = sl => (sl.filter_lo === undefined || sl.filter_hi === undefined ? null : Math.abs(Number(sl.filter_hi) - Number(sl.filter_lo)));
const FILTERNIV = { lo: 50, hi: 12000, stap: 100, e: " Hz" };

function panVan(flex, sl) { return sl.pan ? flex.pans[String(sl.pan).toLowerCase()] || null : null; }
function rfgainD(pan) { const b = (pan && pan.rfgainbereik) || [-8, 32, 8]; return { lo: b[0], hi: b[1], stap: b[2] || 8, e: " dB" }; }

function stapLijst(sl) {
    const l = String(sl.step_list || "").split(",").map(Number).filter(x => x > 0);
    return l.length ? l : [1, 10, 50, 100, 500, 1000];
}
// actieve slice en de (eventuele) andere slice op hetzelfde panadapter; de nieuwste telt als de extra
function tweedeSlice(flex) {
    const alle = Object.keys(flex.slices).map(i => ({ i, sl: flex.slices[i] }));
    const a = alle.find(x => x.sl.active === "1") || alle[0];
    if (!a || !a.sl.pan) return null;
    const anderen = alle.filter(x => x.i !== a.i && x.sl.pan === a.sl.pan).sort((x, y) => Number(y.i) - Number(x.i));
    return { a, extra: anderen[0] || null };
}
const txSlice = flex => Object.keys(flex.slices).map(i => ({ i, sl: flex.slices[i] })).find(x => x.sl.tx === "1") || null;
const mhz = v => Number(v).toFixed(6);
const zendKnop = f => ["mox", "tune", "atu", "cwtekst", "cwmacro"].indexOf(f) !== -1;

// maximale zendtijd in seconden
function zendTijd(inst, soort) {
    const w = getal(inst.sec);
    return soort === "tune" ? grens(w || 10, 1, 60) : grens(w || 60, 1, 300);
}

// ---------------------------------------------------------------- tekst op de knop; null = geen 1.7-functie
export function tekst17(flex, inst) {
    const f = inst.functie || "freq";
    const radio = isRadioFunctie(f);
    if (!radio && !isSliceFunctie(f)) return null;
    const L = String(inst.slice || "A").toUpperCase();
    if (!flex.verbonden) return { t: (radio ? "Flex" : "Slice " + L) + "\ngeen\nFlex", s: "fout" };
    if (radio) return radioTekst(flex, inst, f);

    const x = flex.slice(L);
    const kop = "Slice " + L;
    if (!x) return { t: kop + "\nniet open", s: "nvt" };
    const sl = x.sl;
    if (SLICEAAN[f]) {
        const [veld, , naam] = SLICEAAN[f];
        return { t: kop + "\n" + naam, s: f === "opnemen" && isAan(sl[veld]) ? "bezet" : isAan(sl[veld]) ? "aan" : sl[veld] === undefined ? "nvt" : "uit" };
    }
    if (SLICENIV[f]) {
        const d = SLICENIV[f];
        return niveauTekst(kop + "\n" + d.n, inst, lees(sl, d), d.aan ? Object.assign({}, d, { aan: { is: isAan(sl[d.aan]) } }) : d);
    }
    switch (f) {
        case "band": {
            const b = String(inst.band || "20"), r = BANDEN[b], nu = Number(sl.RF_frequency || 0);
            return { t: kop + "\n" + b + " m", s: r && nu >= r[0] && nu <= r[1] ? "aan" : "uit" };
        }
        case "stapop": {
            const st = getal(inst.waarde) || Number(sl.step || 100);
            return { t: kop + "\n" + (inst.actie === "neer" ? "−" : "+") + (st >= 1000 ? st / 1000 + " kHz" : st + " Hz"), s: "uit" };
        }
        case "stap": {
            const nu = getal(sl.step);
            return niveauTekst(kop + "\nStap", inst, nu, { e: " Hz" });
        }
        case "filter": {
            const w = getal(inst.waarde);
            if (!w) return { t: kop + "\nfilter?", s: "fout" };
            const nu = breedte(sl);
            return { t: kop + "\n" + (w >= 1000 ? w / 1000 + " kHz" : w + " Hz"), s: nu !== null && Math.abs(nu - w) <= 1 ? "aan" : "uit" };
        }
        case "filterniv": return niveauTekst(kop + "\nFilter", inst, breedte(sl), FILTERNIV);
        case "rfgain": {
            const pan = panVan(flex, sl);
            return niveauTekst(kop + "\nRF-gain", inst, pan ? getal(pan.rfgain) : null, rfgainD(pan));
        }
        case "daxkan": {
            const k = String(inst.kanaal || "1");
            return { t: kop + "\nDAX " + (k === "0" ? "uit" : k), s: String(sl.dax || "0") === k ? "aan" : "uit" };
        }
        case "split": {
            const t = txSlice(flex);
            return { t: kop + "\nSplit" + (t && t.i !== x.i ? "\nTX " + t.sl.letter : ""), s: t && t.i !== x.i ? "aan" : "uit" };
        }
        case "wissel": return { t: L + " ⇄ " + (inst.slice2 || "B") + "\nWisselen", s: flex.slice(inst.slice2 || "B") ? "uit" : "nvt" };
        case "kopie":  return { t: L + " → " + (inst.slice2 || "B") + "\nKopiëren", s: flex.slice(inst.slice2 || "B") ? "uit" : "nvt" };
        case "sluit":  return { t: kop + "\nSluiten\n(vasthouden)", s: "uit" };
    }
    return null;
}

function radioTekst(flex, inst, f) {
    if (RADIOAAN[f]) {
        const [obj, veld, , naam, rood] = RADIOAAN[f];
        const v = flex[obj][veld];
        return { t: naam, s: isAan(v) ? (rood ? "bezet" : "aan") : (v === undefined && f !== "inhibit") ? "nvt" : "uit" };
    }
    if (RADIONIV[f]) { const d = RADIONIV[f]; return niveauTekst(d.n, inst, lees(flex[d.obj], d), d); }
    if (zendKnop(f) && !flex.zenden) return { t: { mox: "MOX", tune: "TUNE", atu: "ATU", cwtekst: "CW", cwmacro: "CW" }[f] + "\nniet vrij-\ngegeven", s: "nvt" };
    switch (f) {
        case "mox": return { t: "MOX", s: flex.tx.mox === "1" || (flex.zendt() && flex.tx.tune !== "1") ? "bezet" : "uit" };
        case "tune": return { t: "TUNE" + (flex.tx.tunepower ? "\n" + flex.tx.tunepower : ""), s: flex.tx.tune === "1" ? "bezet" : "uit" };
        case "atu": {
            const st = String(flex.atu.status || "");
            const w = /IN_PROGRESS/.test(st) ? ["bezig", "bezet"] : /SUCCESS|_OK/.test(st) ? ["OK", "aan"] : /FAIL|ABORT/.test(st) ? ["mislukt", "bezet"]
                : /BYPASS/.test(st) ? ["bypass", "uit"] : ["", "uit"];
            return { t: "ATU" + (w[0] ? "\n" + w[0] : ""), s: w[1] };
        }
        case "atubypass": return { t: "ATU\nbypass", s: /BYPASS/.test(flex.atu.status || "") ? "aan" : "uit" };
        case "allesmute": {
            const l = Object.values(flex.slices);
            return { t: "Alles\nMute", s: !l.length ? "nvt" : l.every(z => z.audio_mute === "1") ? "bezet" : "uit" };
        }
        case "nieuwslice": {
            const t = tweedeSlice(flex);
            if (!t) return { t: "2e slice", s: "nvt" };
            return { t: "2e slice\n" + (t.extra ? "aan" : "uit"), s: t.extra ? "aan" : "uit" };
        }
        case "cwtekst": return { t: inst.naam ? "CW\n" + inst.naam : "CW\n" + (inst.tekst ? String(inst.tekst).slice(0, 10) : "tekst?"), s: inst.tekst ? "uit" : "fout" };
        case "cwmacro": return { t: "CWX\n" + (inst.naam || "F" + (inst.macro || "1")), s: "uit" };
        case "cwstop": return { t: "CW\nStop", s: "uit" };
        case "procstand": { const w = String(inst.proc || "0"); return { t: "PROC\n" + PROC[w], s: String(flex.tx.speech_processor_level) === w ? "aan" : "uit" }; }
        case "micin": { const w = String(inst.micin || "MIC"); return { t: "Mic\n" + w, s: String(flex.tx.mic_selection || "").toUpperCase() === w ? "aan" : "uit" }; }
        case "keyer": { const w = KEYER[inst.keyer || "b"]; return { t: "Iambic\n" + w[1], s: flex.tx.iambic_mode === w[0] ? "aan" : "uit" }; }
        case "tunemode": { const w = inst.tunemode || "single_tone"; return { t: "Tune\n" + TUNEMODE[w], s: flex.tx.tune_mode === w ? "aan" : "uit" }; }
        case "scherpte": {
            const s = inst.smode || "cw", n = String(inst.sniveau || "2"), o = flex.scherpte[s] || {};
            const naam = { voice: "Fonie", cw: "CW", digital: "Digi" }[s];
            const zelf = o.auto_level === "1";
            return { t: "Scherpte\n" + naam + " " + (n === "auto" ? "auto" : n), s: (n === "auto" ? zelf : !zelf && o.level === n) ? "aan" : "uit" };
        }
        case "geheugen": {
            const g = flex.geheugens[inst.geheugen];
            if (inst.geheugen === undefined || inst.geheugen === "") return { t: "Geheugen\nkiezen?", s: "fout" };
            if (!g) return { t: "Geheugen\n" + inst.geheugen + "\nleeg", s: "nvt" };
            const a = Object.values(flex.slices).find(z => z.active === "1");
            return { t: (inst.naam || geheugenNaam(g, inst.geheugen)) + (g.freq ? "\n" + Number(g.freq).toFixed(3) : ""),
                     s: a && g.freq && Math.abs(Number(a.RF_frequency) - Number(g.freq)) < 0.0005 ? "aan" : "uit" };
        }
        case "geheugenop": return { t: "Geheugen\nopslaan\n(vasthouden)", s: "uit" };
        case "profielop": return { t: "Opslaan\n" + (inst.profiel || "naam?") + "\n(vasthouden)", s: inst.profiel ? "uit" : "fout" };
    }
    return null;
}

// ---------------------------------------------------------------- drukken; undefined = geen 1.7-functie, false = kan niet
export function druk17(flex, inst) {
    const f = inst.functie || "freq";
    if (isRadioFunctie(f)) return radioDruk(flex, inst, f);
    if (!isSliceFunctie(f)) return undefined;
    const x = flex.slice(inst.slice || "A");
    if (!x) return false;
    const i = x.i, sl = x.sl;
    const zet = (k, v) => flex.stuur("slice set " + i + " " + k + "=" + v);
    if (SLICEAAN[f]) {
        const [veld, cmd] = SLICEAAN[f];
        if (sl[veld] === undefined) return false;            // deze radio heeft de functie niet (bv. RNN/NRS op de 6000-serie)
        return zet(cmd, bit(sl[veld]));
    }
    if (SLICENIV[f]) {
        const d = SLICENIV[f], v = nieuweWaarde(inst, lees(sl, d), d);
        if (v === null) return inst.actie === "toon";
        return zet(d.cmd || d.veld, v);
    }
    // tijdens zenden niets doen wat antennes of filters buiten kan omschakelen
    if (["band", "stapop", "split", "wissel", "kopie", "sluit"].indexOf(f) !== -1 && flex.zendt()) return false;
    const vast = sl.lock === "1";
    switch (f) {
        case "band": {
            const b = String(inst.band || "20");
            if (!BANDEN[b] || !sl.pan || vast) return false;
            const ok = flex.stuur("display pan set " + sl.pan + " band=" + b);
            if (ok) flex.ververs();
            return ok;
        }
        case "stapop": {
            const st = Math.abs(getal(inst.waarde) || Number(sl.step || 100)), nu = Number(sl.RF_frequency || 0);
            if (!nu || vast) return false;
            const n = nu + (inst.actie === "neer" ? -st : st) / 1e6;
            return n >= 0.03 && n <= 54 && flex.stuur("slice tune " + i + " " + mhz(n));
        }
        case "stap": {
            if (inst.actie === "toon") return true;
            if (inst.actie === "vast") { const w = getal(inst.waarde); return !!w && w >= 1 && zet("step", Math.round(w)); }
            const l = stapLijst(sl), nu = Number(sl.step || 0);
            const w = inst.actie === "neer" ? l.filter(z => z < nu).pop() : l.find(z => z > nu);
            return w ? zet("step", w) : false;
        }
        case "filter":
        case "filterniv": {
            const w = f === "filter" ? getal(inst.waarde) : nieuweWaarde(inst, breedte(sl), FILTERNIV);
            if (!w) return f === "filterniv" && inst.actie === "toon";
            const r = filterVoor(sl, grens(w, FILTERNIV.lo, FILTERNIV.hi));
            return !!r && flex.stuur("filt " + i + " " + r[0] + " " + r[1]);
        }
        case "rfgain": {
            const pan = panVan(flex, sl);
            if (!pan) return false;
            const v = nieuweWaarde(inst, getal(pan.rfgain), rfgainD(pan));
            if (v === null) return inst.actie === "toon";
            return flex.stuur("display pan set " + String(sl.pan).toLowerCase() + " rfgain=" + v);
        }
        case "daxkan": return zet("dax", String(inst.kanaal || "1"));
        case "split":  return split(flex, inst, x);
        case "wissel":
        case "kopie": {
            const y = flex.slice(inst.slice2 || "B");
            if (!y || y.i === i || y.sl.lock === "1" || (f === "wissel" && vast)) return false;
            const a = Object.assign({}, sl), b = Object.assign({}, y.sl);
            const naar = (j, o) => {
                flex.stuur("slice tune " + j + " " + mhz(o.RF_frequency));
                flex.stuur("slice set " + j + " mode=" + o.mode);
                if (o.filter_lo !== undefined && o.filter_hi !== undefined) flex.stuur("filt " + j + " " + o.filter_lo + " " + o.filter_hi);
            };
            if (f === "wissel") naar(i, b);
            naar(y.i, a);
            flex.ververs();
            return true;
        }
        case "sluit": { const ok = flex.stuur("slice remove " + i); if (ok) flex.ververs(); return ok; }
    }
    return false;
}

// Split: een extra slice op hetzelfde panadapter wordt zendslice. Nogmaals drukken: terug.
const splitSlices = new Set();
function split(flex, inst, x) {
    const t = txSlice(flex);
    if (t && t.i !== x.i) {                                   // split uit
        const eigen = splitSlices.has(t.i);
        return flex.stuur("slice set " + x.i + " tx=1", code => {
            if (code !== 0) return;
            if (eigen) { splitSlices.delete(t.i); flex.stuur("slice remove " + t.i); }
            flex.ververs();
        });
    }
    const sl = x.sl;
    if (!t || !sl.pan) return false;
    const op = getal(inst.waarde);
    const khz = op !== null ? op : /^CW/.test(sl.mode || "") ? 1 : 5;
    const fr = mhz(Number(sl.RF_frequency) + khz / 1000);
    return flex.stuur("slice create pan=" + sl.pan + " freq=" + fr + " mode=" + sl.mode, (code, tekst) => {
        const j = (/^\s*(\d+)/.exec(tekst || "") || [])[1];
        if (code !== 0 || j === undefined) return;
        splitSlices.add(j);
        // de radio kan oude instellingen van deze band terugzetten: daarna nog eens goed zetten
        flex.stuur("slice tune " + j + " " + fr);
        flex.stuur("slice set " + j + " mode=" + sl.mode);
        if (sl.txant) flex.stuur("slice set " + j + " txant=" + sl.txant, c2 => {
            // pas zendslice maken als de zendantenne klopt
            if (c2 === 0) flex.stuur("slice set " + j + " tx=1");
        });
        flex.ververs();
    });
}

function radioDruk(flex, inst, f) {
    if (RADIOAAN[f]) {
        const [obj, veld, cmd] = RADIOAAN[f], n = bit(flex[obj][veld]);
        if (f === "inhibit" && n && flex.eigenTx) flex.zendStop("TX geblokkeerd");
        return flex.stuur(cmd + (f === "autosave" ? (n ? "on" : "off") : n));
    }
    if (RADIONIV[f]) {
        const d = RADIONIV[f], v = nieuweWaarde(inst, lees(flex[d.obj], d), d);
        if (v === null) return inst.actie === "toon";
        if (f === "txlaag" || f === "txhoog") {
            const lo = f === "txlaag" ? v : Number(flex.tx.lo), hi = f === "txhoog" ? v : Number(flex.tx.hi);
            return lo < hi && flex.stuur("transmit set filter_low=" + lo + " filter_high=" + hi);
        }
        return flex.stuur(d.cmd + v);
    }
    // uitzetten mag altijd, ook als de zendknoppen niet zijn vrijgegeven
    if (f === "mox" && (flex.tx.mox === "1" || (flex.zendt() && flex.tx.tune !== "1"))) return flex.zendStop("knop") || flex.zendUit("mox");
    if (f === "tune" && flex.tx.tune === "1") return flex.zendStop("knop") || flex.zendUit("tune");
    if (zendKnop(f) && !flex.zenden) return false;
    const cwKlaar = () => { const t = txSlice(flex); return !!t && /^CW/.test(t.sl.mode || "") && flex.tx.inhibit !== "1"; };
    switch (f) {
        case "mox":
        case "tune": return flex.zendStart(f, zendTijd(inst, f));
        case "atu": return !flex.zendt() && flex.tx.inhibit !== "1" && !!txSlice(flex) && flex.stuur("atu start");
        case "atubypass": return !flex.zendt() && flex.stuur("atu bypass");
        case "allesmute": {
            const l = Object.keys(flex.slices);
            const v = l.every(i => flex.slices[i].audio_mute === "1") ? 0 : 1;
            return l.length > 0 && l.every(i => flex.stuur("slice set " + i + " audio_mute=" + v));
        }
        case "nieuwslice": {
            // ten hoogste één extra slice per panadapter (band): drukken = openen, nogmaals = sluiten
            const t = tweedeSlice(flex);
            if (!t) return false;
            if (t.extra) {
                if (t.extra.sl.tx === "1" || flex.zendt()) return false;      // zendslice niet weghalen
                return flex.stuur("slice remove " + t.extra.i, () => flex.ververs());
            }
            return flex.stuur("slice create pan=" + t.a.sl.pan + " freq=" + mhz(Number(t.a.sl.RF_frequency) + 0.001) + " mode=" + t.a.sl.mode, () => flex.ververs());
        }
        case "cwtekst": {
            // alleen tekens die de keyer kent; spaties gaan als 0x7f over de lijn
            const t = String(inst.tekst || "").toUpperCase().replace(/[^A-Z0-9 .,?/=+\-:()@'!&;_$]/g, "").trim();
            return !!t && cwKlaar() && flex.stuur("cwx send \"" + t.replace(/ /g, "\x7f") + "\"");
        }
        case "cwmacro": return cwKlaar() && flex.stuur("cwx macro send " + grens(parseInt(inst.macro || "1", 10) || 1, 1, 12));
        case "cwstop": return flex.stuur("cwx clear");
        case "procstand": return flex.stuur("transmit set speech_processor_level=" + (inst.proc || "0"));
        case "micin": return flex.stuur("mic input " + (inst.micin || "MIC"));
        case "keyer": return flex.stuur("cw mode " + KEYER[inst.keyer || "b"][0]);
        case "tunemode": return flex.stuur("transmit set tune_mode=" + (inst.tunemode || "single_tone"));
        case "scherpte": {
            const s = inst.smode || "cw", n = String(inst.sniveau || "2");
            return flex.stuur("radio filter_sharpness " + s + (n === "auto" ? " auto_level=1" : " auto_level=0")) &&
                   (n === "auto" || flex.stuur("radio filter_sharpness " + s + " level=" + n));
        }
        case "geheugen": {
            if (!flex.geheugens[inst.geheugen] || flex.zendt()) return false;
            const ok = flex.stuur("memory apply " + inst.geheugen);
            if (ok) flex.ververs();
            return ok;
        }
        case "geheugenop": return flex.stuur("memory create");
        case "profielop": {
            const n = String(inst.profiel || "").replace(/["*]/g, "").trim(), t = inst.ptype || "global";
            return !!n && flex.stuur("profile " + (t === "tx" ? "transmit" : t) + " save \"" + n + "\"");
        }
    }
    return false;
}
