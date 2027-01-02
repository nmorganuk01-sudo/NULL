# Night janitor

A first-person SCP horror game for VR headsets, computers and phones. Clean ten rooms, survive what lives in them, and take the elevator to the next floor. Play alone, with friends, or in the public VR lobby, up to eight together. Or switch sides and be the SCP.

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
| Dust, mop, scrub | Grab the tool from your body and sweep | Hold click on the mess | Hold a finger on the mess |
| Soap | Grab the bottle, aim, pull the trigger | F or right click | Hold Soap |
| Litter and notes | Squeeze grip, let go over the bin | Click to pick up, click to throw | Tap, then tap to throw |
| Choose a card | Touch it, or point and pull the trigger | Number keys or click | Tap |
| Fallen chair | Hold trigger or grip near it with an empty hand | Hold click | Hold a finger on it |

### Your tools in VR

Reach to the spot and squeeze the grip to take the tool. Let go and it clips back on. Either hand works, and you can hold two at once.

| Tool | Where it is | What it cleans |
|---|---|---|
| Duster | Over your right shoulder | Cobwebs. The handle slides out when you point it at a ceiling corner |
| Mop | Over your left shoulder | Blood and spills on the floor |
| Soap bottle | Left side of your waist | Cover blood and dirty walls first and they come off more than twice as fast |
| Scrubbing brush | Right side of your waist | Dirty walls |

Your hands, and whatever they hold, stop at walls and furniture. In VR the right stick, pushed up or down, makes your arms longer or shorter.

## Be the SCP

Choose it on the lobby wall in VR, or with the red button on the menu. You pick one of five, then have five minutes to catch six janitors.

| You are | Catching someone | Power |
|---|---|---|
| SCP-096 | Pulls them in half. In VR take hold with both hands and pull them apart yourself | Rage: run far faster for six seconds |
| SCP-173 | Snaps their neck | Blink: everyone blinks, and you are beside the nearest one |
| SCP-106 | Drags them through the floor | Sink: rise behind the nearest janitor |
| SCP-049 | One touch, then it operates | Blackout: the lights go out for nine seconds |
| SCP-939 | Shakes them to pieces | Hunt: hear everyone through the walls for eight seconds |

| | VR | Computer | Phone |
|---|---|---|---|
| Move | Left stick, right stick turns | WASD, Shift to run | Left thumb |
| Catch | Grab or hit them with your hands | Click | Grab |
| Power | A or X | F or right click | The button with its name |

- Other players are the janitors. Two people can be SCPs at once. If nobody else is on the floor, six computer-controlled night staff fill in until a player joins.
- Nobody dies from looking at a player SCP-096. Only its hands are dangerous.
- Janitors can fight back: a squirt of soap in the face slows an SCP down. They are safe near the start of the hallway, and rooms do not lock while an SCP player is hunting.

## Three maps

Everyone in the room has a vote: press a picture on the screen in the lobby, or on the menu. The most votes wins, and a tie is settled at random.

- **Site-19**, the long corridor.
- **Flooded tunnels**, with loops behind the rooms to run around.
- **Ward 13**, an abandoned hospital with a big waiting hall in the middle.

## The VR lobby

Enter VR puts you straight into a public lobby: a big break room where you meet other players.

- **The NIGHT SHIFT wall** has two gamemodes, each with an ENTER button at the bottom. Night shift is on the left and Be the SCP is on the right. Push ENTER with your hand, or point at it and pull the trigger. If a shift is already running, ENTER puts you in it.
- **The map screen** is on the left. Press the map you want.
- **The computer** is on the right. It has keys you press with your fingers, and three pages. Name changes the name other players see. Room makes a private room with a code, joins a friend's code, goes back to the public lobby, or starts a night shift alone. Settings has turning, arm length, sound, less flashing and shaking, hiding your IP address, and whether you start in the public lobby.
- Hold Y for two seconds during a shift to come back to the lobby.
- If the person hosting leaves, you are moved to another lobby.

The public lobby is open to anyone. Players connect directly to each other, so someone with the right tools could find your IP address. To avoid that, untick "Start in the public lobby" on the menu before you enter VR. You can then turn on "Hide my IP address" on the computer, which sends everything through a relay from the next time you join. It may fail to connect. Names are filtered for swearing, and there is no voice or text chat.

## Play with friends

Up to eight people can clean the same floor. Headsets, computers and phones can play together.

1. Everyone opens the game from the same web address.
2. One person presses Host a game and reads out the five-letter code.
3. The others type the code, press Join, and then play. In a headset, you can also type the code on the lobby computer.

- You all see the same rooms, creatures and blood, and a mess one person cleans is clean for everyone.
- When a teammate finishes a mess in your room you get its base pay, and your chain is topped up.
- Run out of suits and you watch a teammate until somebody finishes a room. Then you come back with one suit. If everybody is out, the night is over.
- The elevator leaves when everyone is inside, or 25 seconds after the first person gets in.
- Friends can join in the middle of a floor. If the host leaves, the shift ends for everyone.

There is no voice or text chat, so use a call. The free public PeerJS server introduces players by code. After that your devices connect directly, or through a PeerJS relay when they cannot, so the others can see your IP address. Only share a code with people you know.

## Pay and upgrades

- Every mess you clean pays. Cleaning quickly builds a chain that multiplies the pay, up to x4. The chain waits for you while you are in the hallway.
- Working while your heart is pounding earns hazard pay, which is double.
- The door locks behind you when you go in. It opens when the whole room is clean. If you die you wake up in the hallway, and what you cleaned stays clean.
- Money is only yours once you walk out of the room alive. Die and you lose what you were carrying.
- Each room gets a grade from S to C for speed. Every death in it costs a grade.
- You choose one of three upgrades at the start of each floor and again when half of it is clean. They last until you start again from floor 1.
- Your total earnings raise your rank, which changes the colour of your duster and soap.
- Earlier cleaners left 12 notes. There is one to find on each floor.

Progress is saved in your browser.

## The hallway

Odd rooms are on the left and even rooms are opposite: 1 faces 2, 3 faces 4, up to 9 and 10. Rooms are different sizes. The sign by each door gives one rule and a danger level from 1 to 10, which rises by one on each floor.

**Warning:** gore, sudden loud jumpscares and flashing lights. If your device is set to reduce motion, the flashing and shaking are toned down.

## What lives there

Floor 1, in room order:

1. The Lantern: do not let it touch you.
2. The Sitter: do not stare at the painting.
3. The Hourkeeper: when the bell rings, get back to the door.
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
- The SCP Foundation emblem in the VR lobby is redrawn from the one by far2

The 3D designs are this game's own, and SCP-173 does not copy the sculpture from its original photo. The other ten creatures were made for this game.

Bodies were built from the CC0 MakeHuman base mesh and shapes, then sculpted, painted and baked in Blender by script. The building's light, on all three maps, was calculated in Blender Cycles. Furniture, surfaces and reflections are CC0 assets from https://polyhaven.com. Walking uses the Mixamo X Bot rig from the three.js examples. Engine: three.js (MIT). Multiplayer connections: PeerJS (MIT).
