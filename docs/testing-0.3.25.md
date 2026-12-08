# 0.3.25 testing and validation

Scope: Rules 2.2 dialogs taller than the window (reported on Start Week).

## Tests

`node --test`: **427 pass / 0 fail** (`dialogs22.test.mjs` new: every Rules 2.2 dialog carries a class that caps it at the window and scrolls its content). Templates precompile. The layout itself can only be seen in Foundry.

## Checklist for Foundry

1. Downtime → **Start Week** on a short browser window: the title bar is on screen, the content scrolls from "1 — Pay the Basket" to the Rupture line, and the **Start Week** button stays in view at the bottom.
2. **Settlement** and **Craft…** behave the same way.
3. A short dialog (Rest 8 hours, Sidhi Progression) looks as before and is not stretched.
4. A Check from the sheet, Take License and Change God's Mind still open, submit and cancel as before.
