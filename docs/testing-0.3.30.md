# 0.3.30 testing and validation

Scope: the Importer, Cultivator Discovery and Compendium Browser buttons above the sidebar's search bar.

## Checklist for Foundry

1. Actors tab: Create buttons, then Importer and Cultivator Discovery, then the search bar. Both open their window.
2. Items tab: Importer above the search bar.
3. Compendium tab: Importer and Compendium Browser above the search bar.
4. In a 2.2 world the Compendium tab lists only "2.2" compendiums (2.1 only in a 2.1 world), also after typing in the search bar and clearing it.
5. Type in the search bar and create a folder: the buttons stay in place and appear once.
6. As a player: Cultivator Discovery is there; Importer only with permission to create Actors or Items.

## Tests

`node --test`: **598 pass / 0 fail**. Tried in a private copy with Foundry 14.369's client code: the order in all three tabs, both windows opening, a player's view, and the hidden compendiums after redraws and searches in 2.2 and 2.1. Not tried on the live server.
