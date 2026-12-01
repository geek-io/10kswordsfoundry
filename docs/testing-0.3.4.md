# 0.3.4 testing and validation

Scope: Rules 2.2 step 4 (Advanced Jobs and License Boards, 2.2 pp.106, 115–195, 198) and one table note (Scorch from Temp Flame rolls the Deviation Check).

## Tests

`node --test`: **352 pass / 0 fail**.

- `sects21-catalog.test.mjs` (rewritten for 2.2): 149 Yantras in 20 Jobs, 43 Magicks; every Board has 9 tiles A1–C3, one ★ tile, a catalog entry behind every tile, a price that follows the Stars and a known Meridian (Gear: none); 31 Gear tiles; sources are "Rules 2.2, p.117–195" except the 15 Gear pieces kept from 2.1; spot checks of Flame costs, Meridians, timing, Samadhi, Mantra and Mudra, casting Core and Cultivation, kept ids, and that no decorative page text is left in a description.
- `licenses22.test.mjs` (new): neighbours of a tile; the ★ tile is the only one available on a closed Board (all 20 Jobs); states after one and two Licenses; 10 XP, 5 with a Manual; the refusals (no XP, locked, already Licensed, Barang not ingested); items on the sheet counting as Licensed; the sheet's Board view for a character with one Barang and one recorded Board.

## Checked by hand against the book

Asuri, Mendicant, Fangshi, Immanent, Luciferian and Nezha entries were compared with the PDF pages. The Nezha Board is a picture and was typed in from the rendered page.

## Not tested here

Nothing below has been run inside Foundry yet. The compendium packs were rebuilt on the test server from the new catalogs.

## Checklist for Foundry

1. Compendiums: **2.2 Job Yantras** has 20 Job folders with Cultivation ✦ sub-folders; open *Black Red Demon Thews* (Asuri): 2.2 text, "Install [Act] · Liver", a Samadhi line, source p.117.
2. Open a 2.2 character with an ingested Barang. Overview → **Job License Boards** shows that Job's Board; only the ★ tile is gold.
3. Yantras the character already has show as green "Licensed · on the sheet" tiles.
4. **Take License** on the ★ tile with the buy box ticked: 10 XP and the Macca are taken, the Yantra appears under Technicks or Magicks, a chat card is posted, and the four tiles next to it turn gold.
5. Take a second License with the buy box clear: only XP is taken; the tile shows **Get Technick**; press it and pay.
6. Tick "Yantra Manual": the cost is 5 XP.
7. As a player, a grey tile has no button. As Intercessor it shows **GM: grant**; ✕ removes a recorded License.
8. Eject the Barang: the Board warns, and Take License is refused for a player.
9. **Show Board** adds another Job; **Hide** removes an empty one.
10. Combat tab: the new Yantra sits in its Meridian without pressing Meridian…; its row shows the timing and the Samadhi line.
11. With 3 Temp Flame, press +1 Temp Flame: Scorch rises by 1 and the Deviation Check is rolled in chat.
12. A character holding a 2.1-only Technick (one that 2.2 dropped) still shows it and can activate it.
13. Rules 2.0.3 world: nothing changed.
