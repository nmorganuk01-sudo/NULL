# Night janitor

A first-person SCP-style horror game for VR headsets, computers and phones. Clean ten rooms, survive what lives in them, and take the elevator to the next floor.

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

## The anomalies

Floor 1 goes from easy to hard as you walk down the hallway. From floor 2 they swap rooms and get faster, rooms get dirtier and the power fails.

1. The Lantern: do not let it touch you.
2. The Sitter: do not stare at the painting.
3. The Lodger: it is asleep, work quietly.
4. The Hourkeeper: when the bell rings, leave the room.
5. The Seep: do not stand in it.
6. The Bloom: when it opens, freeze.
7. The Understudies: they move when you are not looking.
8. The Mender: keep furniture between you and it.
9. The Hush: keep your headlamp on it.
10. The Weaver: when it rattles above you, move.

You have three suits per floor. Rooms you have cleaned stay clean when you die.

## Made with

Creatures, hazmat suit, tools and cobwebs were sculpted and baked in Blender by script. The building's light was calculated in Blender Cycles. Furniture, surfaces and reflections are CC0 assets from https://polyhaven.com. The suit's walk uses the Mixamo X Bot rig from the three.js examples. Engine: three.js (MIT).
