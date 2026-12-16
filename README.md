# Ghayma live: phone camera + AI fog detector -> Arduino fan

```
 PHONE (camera + AI)  --wss-->  RENDER server  --wss-->  LAPTOP bridge page --USB--> Arduino Uno --> relay --> 12V fan
 reads red/white/black patches   relays messages       Chrome or Edge, Web Serial      reports the fan state back
```

![QR code to this repository](docs/qr-github.png)

Scan the QR code to open this repository (github.com/CopperTPA/ghayma).

The phone does the seeing and the thinking. The laptop only passes the decision to the Uno over USB, because the Uno has no Wi-Fi and phones can't use Web Serial.

## 1. Arduino
1. Wire it: relay S -> pin 7, relay + -> 5V, relay - -> GND. The 12V fan goes through the relay's COM and NO terminals as before.
2. Open `arduino/ghayma_fan/ghayma_fan.ino`, choose Board = Arduino Uno and the right Port, and Upload. No libraries are needed.
3. If the fan is ON when it should be OFF, change `ON_LEVEL` to `LOW` and upload again.
4. Close the Serial Monitor afterwards, because it blocks the port.

Failsafe: if the Uno hears nothing for 10 seconds, it switches the fan off by itself.

## 2. Deploy on Render
1. Put this folder in a GitHub repository (all files, including `package.json`).
2. On render.com: New -> Web Service -> connect the repo.
3. Runtime: Node. Build command: `npm install`. Start command: `npm start`.
4. After it deploys you get an https address like `https://your-app.onrender.com`. HTTPS is required for the phone camera.
5. On the free plan, the service sleeps after inactivity, so open the page a minute before you need it. The pages reconnect by themselves.
6. The site asks for a password, which you choose. Add an environment variable on Render (Environment tab): `APP_PASSWORD` with the password, or `APP_PASSWORD_HASH` with a hash made by `makeHash` in `server.js`. A hash can also go in a file `password-hash.txt` next to `server.js`. Without one of these the server will not start. Changing it logs every device out.

To test on your own computer first: `npm install`, then set a password and start it (PowerShell: `$env:APP_PASSWORD='choose-one'; npm start`), then open `http://localhost:3000`. The phone camera needs HTTPS, so use Render for the phone.

## 3. Use it
1. Open your Render address and log in with the password, on the laptop and on the phone. Each device stays logged in for 30 days. The home page shows two links.
2. **Laptop** (Chrome or Edge, Uno plugged in): open the bridge link, press "Connect Uno", pick the Uno's port. Set Fan mode to "AI (phone decides)".
3. **Phone**: open the camera link, allow the camera.
   - "Start camera", then "Lock exposure" if it works on your phone.
   - **Light**: "Light: off/ON" switches the phone's flashlight (Chrome on Android, back camera; iPhone browsers don't allow it). The phone remembers the choice. Use the light the same way when training and when watching, because it changes the colours.
   - **Target**: with the red, white and black target in view (in clear air), the page finds it by itself when the camera starts and after a zoom change. "Find target" looks again. It picks the most red, most white and most black patches that sit together in one area made mostly of those colours, so a white window or dark corner elsewhere is not picked. It shows how well each colour matched; if the boxes are on the wrong spots, press "Clear marks" and tap red, white, black yourself.
   - Teach the AI: with clear air, press "Record: clear air" (4 s). Make light fog (humidifier or steam) and record "light fog". Make thick fog and record "dense fog". Record each one 2-3 times, and in more than one lighting condition if you can.
   - **Optional, if water condenses** on the target or the lens: record "condensation (no fog)" with droplets but clear air, and "condensation + fog" with droplets and fog. The fan stays off for condensation alone and turns on for condensation + fog. Skip these if you never get condensation.
   - Press "Train AI". It shows its accuracy and which situations turn the fan on.
   - Press **"Save AI permanently"**. The trained AI and the target marks are kept on the phone and load by themselves every time you open the page, so you only train once. "Forget saved AI" removes them.
   - Press **"Download AI file"** to keep a copy. If the phone's browser data is cleared, or to use the AI on another phone, press "Load AI file" and pick that file.
   - Tick "AI controls the fan".
4. Test: create fog in front of the target. The fan works in a cycle:
   - **Fog seen**: the fan runs for **10 minutes**. It keeps running even though its airflow thins the mist and washes out the colours.
   - **Pause, 5 seconds**: the fan turns off and the AI's reading is ignored while the mist settles and builds up again.
   - **Look again**: if there is fog, the fan runs another 10 minutes, and the cycle repeats. If the air is clear, the fan stays off and the AI keeps watching.
   - Both times can be changed on the phone page: run 1 to 120 minutes, pause 0 to 600 seconds. A number you type is kept on that phone and used every time until you change it.
   - **Check again**: fan off, and the AI looks at the air right now (skipping the rest of the run or pause).
   - **Stop**: fan off, and the AI stops controlling the fan.
   - If the phone goes quiet (screen locked) during a run, the laptop finishes that run and then turns the fan off; the next run needs the phone to look again. Set Fan mode to "Always off" on the laptop to stop it there.

## Hackathon mode (laptop)
On the bridge page press **Hackathon mode** (or open `/bridge.html?mode=hackathon`). It is the same bridge, shown as a full-screen panel, and the laptop remembers the choice. "Default mode" goes back. It shows:
- the phone camera **live** (about 5 pictures a second), with the target boxes and the AI's strongest reading;
- a gauge of the fog the AI sees, with the 60% mark where the fan starts;
- the fan, spinning while it runs, with a ring counting down the run or the pause;
- what the AI sees (blue bars start the fan, grey ones don't), a 3-minute fog timeline with the runs shaded, and an events log;
- buttons for the fan mode (AI / On / Off), connecting the Uno, and full screen;
- the QR code to this repository, for the judges.

The phone sends pictures only while someone is watching (the laptop in Hackathon mode, or the judges' link), and says so on its screen.

## Judges' link (watch only)
`/watch/<token>` shows the same panel to anyone with the link, with no password, but **watch only**: the live camera, the fog gauge, the fan, the AI bars, the timeline and the events. A "View only" badge is shown and the fan-mode buttons do nothing.
- The server itself enforces it: a watch-link connection can only ask the phone for pictures, and everything else it sends is dropped, so the fan cannot be controlled even by editing the page. A logged-in browser that opens the link is watch-only too.
- The token comes from the `WATCH_TOKEN` environment variable or a file `watch-token.txt` next to `server.js` (20 to 100 letters, digits, `-` or `_`). Without one, the link is off. To cut off everyone who has the link, change the token.
- The laptop sends its fan mode and fan state once a second so the link can show them. If the laptop is closed, the link shows "Laptop offline" and the fan off (the Uno switches it off by itself).
- At most 25 people can watch at once.

## Language
Every page has an **عربي / English** button. Arabic pages are laid out right to left. Each device remembers its own choice.

## 4. Test for the hackathon (the comparison)
Same fog source, same cup under the mesh, 30 minutes each, three runs: fan always on / simple colour threshold / AI. Record water collected and fan on-time (Wh = watts x hours). Then change the room lighting halfway through and repeat the threshold run, to show where hard-coding fails.

## Files
- `server.js` password login and relay server: passes messages between the logged-in devices
- `public/camera.html` phone page: camera, marking, recording, training, live prediction
- `public/ai.js` the classifier (softmax regression) and the on/off controller with hysteresis
- `public/bridge.html` laptop page: Web Serial link to the Uno, and Hackathon mode
- `public/i18n.js` English and Arabic text for all pages
- `public/qr-github.svg`, `docs/qr-github.png` QR code to this repository
- `watch-token.txt` (private deployments only, never in the public copy) the judges' link token
- `arduino/ghayma_fan/ghayma_fan.ino` Uno sketch with failsafe
- `test/test.js` automated tests (`npm test`)

## Notes and limits
- Anyone who knows the password can control the fan. Keep it private, and use "Always off" when you leave the laptop alone. After 10 wrong tries an address is blocked for 15 minutes.
- The AI uses the camera only, with six inputs: four colour features from the red, white and black patches (saturation, contrast, relative red, black level) and two texture features (speckle inside the patches, edge sharpness around them). Fog washes the colours out evenly; condensation also makes blotches and blurs edges, which is how the AI tells them apart. An AI trained or saved before this change uses colour only and keeps working; train again to get the condensation check.
- In the bridge's port list, pick the Arduino (USB), not a Bluetooth port.
- The tests use synthetic data. Real accuracy depends on your target, lighting and fog, so check the "held-out check" figure after training and record more samples if it is low.
- Keep water away from the Uno, relay and laptop.
