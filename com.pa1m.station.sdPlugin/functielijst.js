// Keuzelijst van de Flex-knop: onderwerp -> [functie, naam, velden]. Het scherm sorteert op alfabet.
// velden: s slice, 2 tweede slice, a actie+waarde, w alleen waarde, r richting, overige = id van het veld
const FUNCTIES = {
    "Antennes": [
        ["rxant", "RX-antenne kiezen", "s ant naam terug"], ["txant", "TX-antenne kiezen", "s ant naam"], ["diversity", "Diversity aan/uit", "s"],
        ["esc", "ESC aan/uit (bij diversity)", "s"], ["escfase", "ESC-fase", "s a"], ["escgain", "ESC-gain", "s a"] ],
    "Audio": [
        ["allesmute", "Alle slices mute", ""], ["balans", "Balans links/rechts", "s a"], ["binaural", "Binaural aan/uit", ""],
        ["daxkan", "DAX-kanaal van slice", "s kanaal"], ["hoofdmute", "Hoofdtelefoon mute", ""], ["hoofdgain", "Hoofdtelefoon volume", "a"],
        ["lijnmute", "Luidspreker (line-out) mute", ""], ["lijngain", "Luidspreker (line-out) volume", "a"], ["mute", "Mute van slice", "s"],
        ["opnemen", "Opnemen aan/uit", "s"], ["afspelen", "Afspelen van opname aan/uit", "s"], ["volume", "Volume van slice", "s a"] ],
    "CW": [
        ["breakin", "Break-in aan/uit", ""], ["cwdelay", "Break-in delay", "a"], ["cwspeed", "CW-snelheid", "a"], ["cwstop", "CW-tekst stoppen", ""],
        ["cwtekst", "CW-tekst zenden ⚡", "tekst naam"], ["cwmacro", "CWX-macro zenden ⚡", "macro naam"], ["iambic", "Iambic aan/uit", ""],
        ["keyer", "Iambic-mode A of B", "keyer"], ["paddles", "Paddles omdraaien", ""], ["cwpitch", "Pitch", "a"], ["sidetone", "Sidetone aan/uit", ""],
        ["moncw", "Sidetone volume (MON CW)", "a"] ],
    "Eindtrap en tuner": [
        ["apd", "APD aan/uit", ""], ["atubypass", "ATU bypass", ""], ["atumem", "ATU-geheugen aan/uit", ""], ["atu", "ATU tunen ⚡", ""], ["pgxl", "PGXL operate/standby", ""] ],
    "Filters en ruisonderdrukking": [
        ["agc", "AGC-stand kiezen", "s agc"], ["agct", "AGC-T niveau", "s a"], ["anf", "ANF aan/uit", "s"], ["anfniv", "ANF-niveau", "s a"],
        ["anfl", "ANFL aan/uit", "s"], ["anflniv", "ANFL-niveau", "s a"], ["anft", "ANFT aan/uit", "s"], ["apf", "APF aan/uit (CW)", "s"], ["apfniv", "APF-niveau", "s a"],
        ["filter", "Filterbreedte kiezen", "s w"], ["filterniv", "Filterbreedte op/neer", "s a"], ["scherpte", "Filterscherpte", "smode sniveau"],
        ["nb", "NB aan/uit", "s"], ["nbniv", "NB-niveau", "s a"], ["nr", "NR aan/uit", "s"], ["nrniv", "NR-niveau", "s a"], ["nrf", "NRF aan/uit", "s"],
        ["nrl", "NRL aan/uit", "s"], ["nrlniv", "NRL-niveau", "s a"], ["nrs", "NRS aan/uit (8000-serie)", "s"], ["nrsniv", "NRS-niveau (8000-serie)", "s a"], ["rfgain", "RF-gain", "s a"],
        ["rnn", "RNN aan/uit (8000-serie)", "s"], ["squelch", "Squelch aan/uit", "s"], ["sqlniv", "Squelch-niveau", "s a"], ["wnb", "WNB aan/uit", "s"], ["wnbniv", "WNB-niveau", "s a"] ],
    "Fonie en microfoon": [
        ["amcarrier", "AM-carrierniveau", "a"], ["dexp", "DEXP aan/uit", ""], ["dexpniv", "DEXP-niveau", "a"], ["micacc", "Mic ACC aan/uit", ""], ["micbias", "Mic bias aan/uit", ""],
        ["micboost", "Mic boost aan/uit", ""], ["micin", "Mic-ingang kiezen", "micin"], ["micniv", "Mic-niveau", "a"], ["mon", "MON aan/uit", ""], ["monsb", "MON-volume fonie", "a"],
        ["proc", "PROC aan/uit", ""], ["procstand", "PROC-stand (NOR, DX, DX+)", "proc"], ["txhoog", "TX-filter hoog", "a"], ["txlaag", "TX-filter laag", "a"],
        ["vox", "VOX aan/uit", ""], ["voxdelay", "VOX delay", "a"], ["voxniv", "VOX-niveau", "a"] ],
    "Frequentie, band en mode": [
        ["stap", "Afstemstap", "s a"], ["band", "Band kiezen", "s band"], ["afstemmen", "Frequentie afstemmen (voorkeur)", "s khz naam mode"], ["stapop", "Frequentie op/neer", "s r w"],
        ["freq", "Frequentie tonen (drukken = actief)", "s"], ["lock", "Lock aan/uit", "s"], ["mode", "Mode kiezen", "s mode"],
        ["rit", "RIT aan/uit", "s"], ["ritniv", "RIT op/neer", "s a"], ["ritwis", "RIT/XIT wissen", "s"], ["xit", "XIT aan/uit", "s"], ["xitniv", "XIT op/neer", "s a"] ],
    "Profielen en geheugens": [
        ["geheugen", "Geheugen kiezen", "geheugen naam"], ["geheugenop", "Geheugen opslaan (vasthouden)", ""], ["autosave", "Profiel autosave aan/uit", ""],
        ["profiel", "Profiel laden", "ptype profiel"], ["profielop", "Profiel opslaan (vasthouden)", "ptype profiel"] ],
    "Slices": [
        ["actief", "Actieve slice kiezen", "s"], ["nieuwslice", "Tweede slice op deze band aan/uit", ""], ["sluit", "Slice sluiten (vasthouden)", "s"], ["kopie", "Slices kopiëren", "s 2"],
        ["wissel", "Slices wisselen", "s 2"], ["split", "Split aan/uit", "s w"], ["tx", "TX-slice kiezen", "s"] ],
    "Zenden": [
        ["fdx", "FDX (full duplex) aan/uit", ""], ["mox", "MOX aan/uit ⚡", "sec"], ["tune", "TUNE aan/uit ⚡", "sec"], ["tunemode", "Tune met 1 of 2 tonen", "tunemode"],
        ["tunepower", "Tunevermogen", "a"], ["rfpower", "Zendvermogen", "a"], ["inhibit", "Zenden blokkeren (TX inhibit)", ""], ["daxtx", "Zenden via DAX aan/uit", ""] ],
};
