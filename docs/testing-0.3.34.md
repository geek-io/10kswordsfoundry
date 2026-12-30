# 0.3.34 testing and validation

Scope: the World Being creator for GMs (Rules 2.2 and 2.1).

## Tests

`node --test`: **622 pass / 0 fail**. Every Bestiary entry of both rulebooks is used as a starting point and keeps its HP, Soak, Morale, Move, Flame and Items. Tried in a private copy with Foundry 14.369's client code, 2.2 and 2.1, dark and light, wide and narrow: search, starting from an entry, naming, both tables, HP and Soak for the body and for one Part, Cores, Cultivations, a rolled Basic Job, finding and adding a weapon, a Trait, dropping an Item and an Actor, the question before replacing, Create with and without a name, closing and reopening. A player cannot open it. Not tried: the picture chooser, tokens on a scene, or anything on the live server.

## Checklist for Foundry

1. As the GM, press **World Being** at the top of the Actors tab. As a player the button is not there.
2. Start from a Bestiary entry with several Sidhi versions. Name it, change HP and one Part's Soak, and press **Create**. Compare the sheet with "It, so far".
3. Change a little and press **Create another**.
4. Start from nobody; roll a Basic Job and check its Barang, Yantra and extra Star on the sheet.
5. Roll what it is doing and what it wants; read them in the notes of the new sheet.
6. Drop an Item from a sidebar, and a World Being from the Actors tab.
7. Choose a picture, tick "There is only one of it", make it, and drag it onto a scene: picture, name, colour, and damage kept between two tokens.
8. Fight with one: roll its weapon and use a Yantra.
9. Importer: "World Being · By hand" opens this window; "World Being · Text" still reads a pasted block.
