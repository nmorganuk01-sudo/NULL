# Night janitor

A first-person SCP horror game for VR headsets, computers and phones. Clean ten rooms, survive what lives in them, and take the elevator to the next floor.

## Play in VR

The game must be served over https for a headset to enter VR. GitHub Pages does this for free:

1. In this repository on GitHub, open Settings, then Pages.
2. Under Branch choose `main` and `/ (root)`, then Save.
3. When the page shows a link, open it in your headset's browser and press Enter VR.

## Play on a computer from this folder

Run this here, then open http://localhost:8000

    python3 -m http.server 8000

## Controls

| | VR | Computer | Phone |
|---|---|---|---|
| Move | Push off floors and walls with your hands | WASD, Shift to run, C to creep, Space to jump | Left thumb |
| Look | Head, right stick snaps | Mouse | Right thumb |
| Dust, mop, scrub | Hold trigger and sweep | Hold click on the mess | Hold a finger on the mess |
| Litter | Squeeze grip, let go over the bin | Click to pick up, click to throw | Tap, then tap to throw |
| Fallen chair | Hold trigger or grip near it | Hold click | Hold a finger on it |

## The hallway

Odd rooms are on the left and even rooms are opposite: 1 faces 2, 3 faces 4, up to 9 and 10. Rooms are different sizes. The sign by each door gives one rule and a danger level from 1 to 10, which rises by one on each floor.

**Warning:** gore, sudden loud jumpscares and flashing lights. If your device is set to reduce motion, the flashing and shaking are toned down.

## What lives there

Floor 1, in room order:

1. The Lantern: do not let it touch you.
2. The Sitter: do not stare at the painting.
3. The Hourkeeper: when the bell rings, leave the room.
4. SCP-049: its touch kills, keep away from it.
5. The Bloom: when it opens, freeze.
6. SCP-173: do not look away from it. You blink every few seconds.
7. The Understudies: they move when you are not looking.
8. SCP-939: it is blind, creep and make no noise.
9. SCP-096: never look at its face.
10. The Weaver: when it rattles above you, move.

Floor 2 adds five more, and from floor 3 the rooms are random:

- The Lodger: it is asleep, work quietly.
- The Seep: do not stand in it. It leaves a trail wherever it goes.
- The Mender: keep furniture between you and it.
- The Hush: it hates light, keep your headlamp on it.
- SCP-106: when the floor rots under you, run.

You have three suits per floor. Rooms you have cleaned stay clean when you die.

## Credits and licence

This game is released under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/), because it is based on these articles from the SCP Foundation wiki, which use the same licence:

- [SCP-173](https://scp-wiki.wikidot.com/scp-173) by Moto42
- [SCP-096](https://scp-wiki.wikidot.com/scp-096) by Dr Dan
- [SCP-049](https://scp-wiki.wikidot.com/scp-049) by Gabriel Jade and djkaktus
- [SCP-939](https://scp-wiki.wikidot.com/scp-939) by Adam Smascher and EchoFourDelta
- [SCP-106](https://scp-wiki.wikidot.com/scp-106) by Dr Gears

The 3D designs are this game's own, and SCP-173 does not copy the sculpture from its original photo. The other ten creatures were made for this game.

Bodies were built from the CC0 MakeHuman base mesh and shapes, then sculpted, painted and baked in Blender by script. The building's light was calculated in Blender Cycles. Furniture, surfaces and reflections are CC0 assets from https://polyhaven.com. Walking uses the Mixamo X Bot rig from the three.js examples. Engine: three.js (MIT).
