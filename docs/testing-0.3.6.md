# 0.3.6 testing and validation

Scope: three fixes from the 0.3.5 table test.

## Tests

`node --test`: **359 pass / 0 fail**. New in `licenses22.test.mjs`: no Board without the Barang even with Licenses recorded and Yantras held; the Job is offered again under Show Board; `jobItems22` returns only that Job's Yantras and Gear; a Basic Job row leaves with its Barang; the Esoteric name is no longer a field.

## Not tested here

Nothing below has been run inside Foundry yet.

## Checklist for Foundry

1. A character with the Asuri Barang and some Asuri Licenses: press **Remove** on the Barang, leave the box clear, confirm. The Board is gone; the Yantras are still under Technicks.
2. Drag the Asuri Barang back in: the Board returns with the same tiles green.
3. Remove it again with the box ticked: the Asuri Yantras and Gear leave the sheet. Drag the Barang back: the Board is closed, only the ★ tile gold.
4. **Show Board** for a Job with no Barang shows it; **Hide** puts it away, also when it has Licenses.
5. Remove a Basic Job's Barang: its Job & Wage row goes; with the box ticked its Yantra goes too.
6. Esoteric Cultivations: the name is text. **Add Esoteric Cultivation** asks for a name; a blank or repeated name is refused. Stars, Core, Roll, + XP and Remove work as before.
7. Change Stars on an Esoteric Cultivation and close the sheet: the name is still there on reopening.
