# 0.3.27 testing and validation

Scope: the 2.2 compendiums hold only 2.2 entries; the 2.0.3 compendiums are a module; 2.0.3 items are hidden and inert in 2.2 worlds.

## Tests

`node --test`: **434 pass / 0 fail**. New in `rules-mode.test.mjs`: the module and system manifests, every catalog's source, hidden items, the notice in 2.0.3 worlds, the 2.2 Culture numbers. Templates precompile. All changed packs read back.

## Checklist for Foundry

In a Rules 2.2 world:

1. The Compendiums tab lists only packs that start with "2.2". The Compendium Browser finds no Truth, Phoenix Feather Cap or Rusting Machete.
2. Cultivator Discovery, Culture step: a roll of 13 is Munese, 36 Razrunan, 55 Vatuan, and the text matches pp.80–92.
3. The Devil's Centipede (2.2 Barang) shows Empty Hand, Dagger, Saber and "Illegal". Raxaxa Brew and Filling are in 2.2 Consumables. Using a Chakra Elixir asks: Burnt Flame or Temp Flame.
4. A character that already had a removed item (such as a Truth) still has it.
5. An item whose source is "Rules 2.0.3" is not in the Items tab and not on the sheet; dropping one from another window gives a warning.

In a Rules 2.0.3 world (Configure Settings → System → Rules version, then reload):

6. Without the module, the GM sees a notice saying where the compendiums went. With "10,000 Swords Against Heaven · Rules 2.0.3 Compendiums" turned on, the eight 2.0.3 compendiums are listed and items drag onto the 2.0.3 sheet.
7. 2.0.3 items hidden in step 5 are back.
