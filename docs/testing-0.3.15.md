# 0.3.15 testing and validation

Scope: the page numbers shown by the 2.2 sheet, dialogs, chat cards and Cultivator Discovery, checked against the revised Rules 2.2 rulebook (December 2026 printing).

## Method

- Every page reference outside code comments in the 2.2 scripts and templates was listed (243) with its sentence and looked up in the text of the revised PDF. Printed page numbers match PDF page numbers.
- Page tables were checked by name on the cited page: 36 Assets, 9 Classes, 36 Basic Jobs, 20 Boards, 24 ingredients, 767 catalog items. All match.
- Rules 2.0.3 files were not touched.

## Tests

`node --test`: **396 pass / 0 fail**. Templates precompile with Handlebars.

## Checklist for Foundry

1. 2.2 Cultivator, Overview: hover a Cultivation (Beast Shrine): the tooltip ends "(2.2 p.30)".
2. Identity tab, Attachments: the hint cites 2.2 p.298 and p.306.
3. Morale panel: "Maximum = 1 + Heart + Stillness … (2.2 pp.296–297)".
4. Combat tab, Conditions: Bleeding "(2.2 p.232)", Stunned "(2.2 p.238)", Juggled "(2.1 draft p.35)".
5. Overview, Movement: the hint describes Step, Casting and Flurry movement and cites 2.2 pp.24, 281, 231.
6. Change God's Mind: tick "The leveraged Attachment is shaky (+4, 2.2 p.309)"; the card shows +4.
7. KILL THE BUDDHA dialog (Strikes engine): "Ranged (Firefight, 2.2 p.233)", "Situation (2.2 pp.236–238)", Ambush "2.2 p.238".
8. Cultivator Discovery: Class and Asset pages read "2.2 p.N"; the Market hint says the rulebook, not the 2.1 rulebook; Attachments step cites 2.2 p.298.
9. Open a weapon in a 2.2 world: the damage and MORPH hints cite 2.2 pp.326–329.
