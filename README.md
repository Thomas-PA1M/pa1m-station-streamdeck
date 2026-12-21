# PA1M Station – Stream Deck plugin for FlexRadio and the Antenna Manager

A Stream Deck plugin (Stream Deck SDK 2, Node 20) for a FlexRadio station, with live status on the keys. It has two actions:

- **Flex button** – talks straight to the FlexRadio (TCP 4992). Works on its own, with SmartSDR or AetherSDR.
- **Antenna Manager button** – controls the [Antenna Manager for Node-RED](https://github.com/Thomas-PA1M/antenna-manager) (antenna per band and per radio, SO2R).

Developed and used at PA1M with a FLEX-6600 and a Stream Deck XL. The settings screens and the documentation are in Dutch.

<img src="test-images/h5.png" width="600" alt="Flex buttons before and after pressing, tested against a simulated Flex">

## Flex button

Per key you choose a slice and a function:

- **Slice**: show frequency (press = make it the active slice), preset frequency with mode and name (for example 1224 kHz AM), TX slice, active slice, mute, mode, diversity, RX antenna and TX antenna (ANT1, ANT2, RX_A, RX_B, XVTA; with an optional name such as "Beverage").
- **Receive**: NB, NR, ANF, APF, WNB, squelch, AGC mode, RIT, XIT, clear RIT/XIT, lock.
- **Transmit**: MON, PROC, VOX, CW break-in. The plugin never keys the transmitter: there is no MOX or TUNE.
- **Amplifier**: PGXL operate/standby (grey = standby, green = operate, red = fault).
- **Profiles**: load a Global, TX or Mic profile of the Flex; the key is green while that profile is loaded. A Global profile also resets slices, antennas and panadapters.

The plugin connects to the Flex only while a Flex button is visible, and reconnects after 5 s.

## Antenna Manager button

Any address of the Antenna Manager's `/am/...` endpoint, for example `/R1/3` (radio 1, antenna 3), `/R2/band`, `/auto` or `/profiel/contest`. The key shows the real antenna name for the current band and its colour shows the state: green = active, red = in use by the other radio, dark = not available. All requests go through the Antenna Manager, so the same rules apply as on its dashboard. Needs Antenna Manager v3.0 or newer.

## Installation

1. Download the `.streamDeckPlugin` file from the [latest release](../../releases/latest) and double-click it.
2. Optional: download `PA1M-Station.streamDeckProfile` and double-click it, for a ready-made layout with a menu and pages for antennas, Flex, filters and transmit, and medium wave.
3. Set the addresses in the settings of one key; they apply to all keys:
   - Antenna Manager button: Node-RED address (default `http://192.168.178.234:1880`)
   - Flex button: FlexRadio address (default `192.168.178.210`)

The defaults are the addresses at PA1M.

## Source

| Path | Contents |
|---|---|
| `src/plugin.js` | Main program: Stream Deck connection, Antenna Manager buttons, drawing the keys |
| `src/flex.js` | FlexRadio connection (TCP 4992) and the Flex buttons |
| `com.pa1m.station.sdPlugin/` | The plugin itself: manifest, settings screens (`pi.html`, `pi_flex.html`), icons, and the built `bin/plugin.js` |
| `harness*.mjs`, `fakeflex*.mjs` | Tests with a simulated Stream Deck and FlexRadio |
| `profile/` | Example Stream Deck profile |
| `aethersdr/` | Python scripts for the AetherSDR page of the profile (Kiwi receivers, mute), see its README |

`LEESMIJ.md` (Dutch) explains how to build the plugin: `npm install`, then bundle `src/plugin.js` with esbuild into `com.pa1m.station.sdPlugin/bin/plugin.js`, and zip the `com.pa1m.station.sdPlugin` folder as `PA1M_Station.streamDeckPlugin`.

The plugin writes a log `pa1m-station.log` in its folder (`%APPDATA%\Elgato\StreamDeck\Plugins\com.pa1m.station.sdPlugin`).

## Documentation

Manuals in Dutch, as Word and PDF, in [`docs/`](docs):

- [User manual](docs/PA1M-Station-StreamDeck-Plugin-Gebruikershandleiding-v1.5.1.pdf) – installing, every function of the Flex button and the Antenna Manager button, colours, the profile, troubleshooting.
- [Technical manual](docs/PA1M-Station-StreamDeck-Plugin-Technische-Handleiding-v1.5.1.pdf) – how the plugin talks to the Stream Deck, Node-RED and the FlexRadio, commands per function, log, building and testing.

The Antenna Manager side is described in chapter 5.2 of its [user manual](https://github.com/Thomas-PA1M/antenna-manager/blob/main/docs/Antenna-Manager-Gebruikershandleiding-v3.0.pdf) and chapter 9.1 of its [technical manual](https://github.com/Thomas-PA1M/antenna-manager/blob/main/docs/Antenna-Manager-Technische-Handleiding-v3.0.pdf).

## License

MIT, see [LICENSE](LICENSE).
