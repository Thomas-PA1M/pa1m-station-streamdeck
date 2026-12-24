# PA1M Station – Stream Deck plugin for FlexRadio and the Antenna Manager

A Stream Deck plugin (Stream Deck SDK 2, Node 20) for a FlexRadio station, with live status on the keys. It has two actions:

- **Flex button** – talks straight to the FlexRadio (TCP 4992). Works on its own, with SmartSDR or AetherSDR.
- **Antenna Manager button** – controls the [Antenna Manager for Node-RED](https://github.com/Thomas-PA1M/antenna-manager) (antenna per band and per radio, SO2R).

Developed and used at PA1M with a FLEX-6600 and a Stream Deck XL. The settings screens and the documentation are in Dutch.

<img src="test-images/h5.png" width="600" alt="Flex buttons before and after pressing, tested against a simulated Flex">

## Flex button

Per key you choose a function. Version 1.7.1 has 111 of them, grouped by subject and in alphabetical order (all listed in appendix A of the [user manual](docs/PA1M-Station-StreamDeck-Plugin-Gebruikershandleiding-v1.7.1.pdf), in Dutch):

- **Antennas**: RX and TX antenna port per slice, with an optional name such as "Beverage" and press-again-to-return; diversity, ESC.
- **Audio**: volume, balance and mute per slice, mute all, line-out, headphones, DAX channel, record and play.
- **CW**: speed, pitch, sidetone, break-in, iambic mode, CW texts and CWX macros.
- **Amplifier and tuner**: PGXL operate/standby, ATU, APD.
- **Filters and noise reduction**: filter width and sharpness, RF gain, AGC, NB, NR, ANF, APF, WNB, squelch and their levels, NRL, NRF, ANFL, ANFT, and NRS and RNN (FLEX-8000 and Aurora only). A function your radio does not report shows as dark and sends nothing.
- **Phone**: microphone, PROC, VOX, DEXP, MON, TX filter.
- **Frequency, band and mode**: presets, band, tuning steps, RIT, XIT, lock.
- **Profiles and memories**: load and save.
- **Slices**: second slice on the same band on/off (at most one extra per band), close, copy, swap, split, active and TX slice.
- **Transmit**: MOX, TUNE, power, TX inhibit.

**Keys that transmit** (MOX, TUNE, ATU, CW texts) do nothing until you tick "Zendknoppen toestaan" in the settings of a Flex button; it is off by default. MOX stops by itself after 60 s and TUNE after 10 s (adjustable). If the PC or the network fails while transmitting, only the transmit timeout of the radio itself stops it, so set that too.

Colours for "on" and "off" can be set per key or for all keys (since 1.6). Version 1.7.1 has been tested at PA1M with a FLEX-6600 (SmartSDR 4.3) and against a simulated Flex; test the transmit keys at low power first.

The plugin connects to the Flex only while a Flex button is visible, and reconnects after 5 s.

## Antenna Manager button

Any address of the Antenna Manager's `/am/...` endpoint, for example `/R1/3` (radio 1, antenna 3), `/R2/band`, `/auto` or `/profiel/contest`. The key shows the real antenna name for the current band and its colour shows the state: green = active, red = in use by the other radio, dark = not available. All requests go through the Antenna Manager, so the same rules apply as on its dashboard. Needs Antenna Manager v3.0 or newer.

## Installation

1. Download the `.streamDeckPlugin` file from the [latest release](../../releases/latest) and double-click it.
2. Optional: download `PA1M-Station.streamDeckProfile` and double-click it, for a ready-made layout with ten pages: a menu, antennas, Flex, filters and transmit, medium wave, AetherSDR, audio and CW, band and filters, and transmit and slices.
3. Set the addresses in the settings of one key; they apply to all keys:
   - Antenna Manager button: Node-RED address (default `http://192.168.178.234:1880`)
   - Flex button: FlexRadio address (default `192.168.178.210`)

The defaults are the addresses at PA1M.

## Source

| Path | Contents |
|---|---|
| `src/plugin.js` | Main program: Stream Deck connection, Antenna Manager buttons, drawing the keys |
| `src/flex.js` | FlexRadio connection (TCP 4992) and the Flex buttons |
| `src/functies.js` | The functions added in 1.7 |
| `com.pa1m.station.sdPlugin/` | The plugin itself: manifest, settings screens (`pi.html`, `pi_flex.html`), icons, and the built `bin/plugin.js` |
| `test17.mjs`, `harness*.mjs`, `fakeflex*.mjs` | Tests with a simulated Stream Deck and FlexRadio |
| `profile/` | Example Stream Deck profile |
| `aethersdr/` | Python scripts for the AetherSDR page of the profile (Kiwi receivers, mute), see its README |

`LEESMIJ.md` (Dutch) explains how to build the plugin: `npm install`, then bundle `src/plugin.js` with esbuild into `com.pa1m.station.sdPlugin/bin/plugin.js`, and zip the `com.pa1m.station.sdPlugin` folder as `PA1M_Station.streamDeckPlugin`.

The plugin writes a log `pa1m-station.log` in its folder (`%APPDATA%\Elgato\StreamDeck\Plugins\com.pa1m.station.sdPlugin`).

## Documentation

Manuals in Dutch, as Word and PDF, in [`docs/`](docs):

- [User manual](docs/PA1M-Station-StreamDeck-Plugin-Gebruikershandleiding-v1.7.1.pdf) – installing, how the keys work, colours, transmit keys, the profile, troubleshooting, and every function in appendix A.
- [Technical manual](docs/PA1M-Station-StreamDeck-Plugin-Technische-Handleiding-v1.7.1.pdf) – how the plugin talks to the Stream Deck, Node-RED and the FlexRadio, commands per kind of function, transmitting, log, building and testing.

The Antenna Manager side is described in chapter 5.2 of its [user manual](https://github.com/Thomas-PA1M/antenna-manager/blob/main/docs/Antenna-Manager-Gebruikershandleiding-v3.0.pdf) and chapter 9.1 of its [technical manual](https://github.com/Thomas-PA1M/antenna-manager/blob/main/docs/Antenna-Manager-Technische-Handleiding-v3.0.pdf).

## License

MIT, see [LICENSE](LICENSE).
