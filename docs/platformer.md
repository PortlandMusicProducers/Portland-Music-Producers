# Visitor characters (experiment)

Every visitor to the homepage gets a little person in chunky headphones. After they introduce themselves with a name tag, it stands somewhere on screen and is theirs to steer: arrow keys or WASD to run, Space or up to jump (again in the air for a double jump), and down to drop through to what's below. On touch screens, tapping the character brings up buttons.

Everyone on the page at the same time sees one another's characters, with names above them, live.

## Name tags

Introducing yourself is part of coming in, like putting on a name tag at a meetup. On a first visit, a "Hello, my name is" tag appears over the page (`welcome.ts`), with a preview of the visitor's character and a greeting picked at random from `greetings.ts`, a plain list of headings and their lines that's easy to edit. One field, Enter or the button to go. The name and look are remembered on the device in local storage (`app/visitors/identity.ts`), so returning visitors go straight in. Clicking your own name tag, above your character, changes it. The first name tag is required: Escape and clicks behind it don't close it (and if a browser closes it anyway, it opens again), but it is a normal modal dialog, so the field and button are reachable by keyboard and announced by screen readers. When changing a name later, Escape keeps the old one.

Names are display names only, never verified: anyone can type anything, and anyone can send anything on the public channel. Names are tidied (no control or direction-changing characters, 24 characters at most) on entry and again when received. `Identity` has a `verified` field so a signed-in member profile can later supply the same shape.

## Presence

- **Where it appears:** a random spot in view, on something it can stand on, with room for both feet and nothing solid in the way.
- **Scrolling:** whenever a visitor scrolls the page themselves, their character comes along. Once the scrolling settles, it drops into the newly visible part of the page if it is out of view. This holds even after they have steered it: scrolling hands it back to the page until they press a steering key again.
- **The camera:** while a visitor steers, the page scrolls to keep the character in view. It never scrolls back to a character after the visitor has scrolled somewhere else.
- **Size:** about twice the height of a line of body text on large screens, scaled with the screen width (`mountPlatformer.ts`). It moves through the page at the same speed and jump height whatever its size (`tuning(scale, size)` in `physics.ts`).
- **Looks:** shirt, trousers, headphones and cushions are chosen at random from the site palette, with skin and hair from small fixed sets, and remembered with the name (`appearance.ts`, `app/visitors/identity.ts`). They are plain data, so they can later be saved to an account, chosen by the visitor, or shared with other visitors.
- **Poses:** standing, it turns three-quarters toward you. Moving, it turns side-on the way it goes. Its right arm and leg are nearer the camera, so facing right they sit toward screen-left, in front of the body, and the far ones toward screen-right, behind it. Mirrored facing left. The headphones are placed in 3D and turned with the head: a ribbon following the crown between two cups, hidden where it passes behind the head.
- **Personality:** it blinks and glances around, leans into runs, squashes on landing, flips on a double jump and winces when it bumps into something. Click it and it waves. Left alone, it dances. Then it looks around for somewhere to rest (`rest.ts`): it leans back against anything solid beside it, sits on an edge with its legs dangling, lies down where there's room, or just sits. After a while it dozes off.

## Staying out of the way

- The character never takes clicks. A link or button under it works as usual.
- Until a visitor presses a left, right, A, D, W or S key, Space and the up and down arrows still scroll the page. Visitors who never play lose nothing.
- Keys go to the page, not the character, while typing in a form field, using a widget that takes arrow keys, pressing Space on a focused link or button, or when the character is off screen.
- With reduced motion on, it appears without dropping in and leaves out particles and flips.

## The world

Nothing is placed by hand. Whenever the page loads or changes size, surfaces are read from the page as it is laid out, following rules about kinds of things in `worlds/home.ts`:

| Kind of thing | Becomes |
| --- | --- |
| Small text | One edge per line, at the top of the capitals |
| Large text (capitals at least 45% of the character's height) | The shapes of the letters themselves: their tops, gaps between letters to fall through, and sides that block like a wall when taller than a step |
| Photos and video | Their top edge and their bottom edge, following rounded corners |
| Anything with a background or border | Its top edge, where it can be seen: bands, buttons, cards. Parts of an edge the same color as what is painted just above are left out, so a section the same color as the header above it, a layout container blending into its band, or a band edge under artwork painted the same color (like the blue stairs), isn't a platform |
| Composition artwork with gaps through it, like the arches | One-way platforms, one per band: walk through and under them, jump onto each curve |
| Other composition artwork | Solid blocks, read from where the shapes are actually painted. Shapes with gaps, such as arcs, give one layer per band. Discs are springy. Painted pieces inside a button, such as the tone bars, are pressed by landing on them, every time, though not again within a quarter second |

Walking only steps up onto another surface where it isn't too steep, so the steep legs of an arch are walked under, not climbed. The top of the page is open sky. Nothing there is a surface: edges lying along the very top of the page are left out, so nothing can be stood on up there. A jump can carry the character partly or wholly above the page, and while the window is scrolled to the top it still counts as in view (`sky.ts`), so it keeps being drawn and steered, moves sideways and falls back under gravity. The page's layout and scrolling don't change. Every surface follows the same rules. Anything can be landed on from above and jumped up through from below, and down drops through everything that meets at that height. Down drops through anything but the bottom of the page. Solid surfaces also have sides and an underside, so they can't be jumped up through. Letters are in between: they have sides but no underside, so they can be jumped up through. So new sections, text, photos and artwork become part of the world with no changes here.

Letter shapes come from the page's real font (`letters.ts`). Each letter is drawn once to a small canvas to find the top of its ink, and the result is cached by font and letter. Each letter's rendered position on the page then scales that profile into place. Nothing is measured per frame. A test makes sure the rules never name particular content.

Add `?platforms` to the address to see every surface outlined, one-way in blue and solid in pink.

## Seeing one another

Visitors share a room per page (the homepage is `space:home`) over Supabase Realtime, on an explicitly public channel. No sign-in, no database tables, nothing stored.

- **Presence** says who is here: each open tab tracks its visitor's id, name and look. Joining, leaving, refreshing and dropped connections all come from presence, so characters appear and disappear on their own. A tab hidden for more than 30 seconds steps out until it's shown again.
- **Broadcast** carries where characters are and what they're doing: position, speed, facing, on the ground or not, mood (awake, dancing, resting, sleeping), how they rest, waves, arrivals (dropping into view after scrolling), tries at the locked door, and whether they're playing or just browsing.
- **Layout-relative positions** (`anchors.ts`): a position is sent relative to the element the character stands on, named by its place in the document, which is the same for everyone. Each visitor places it on their own layout, whatever their screen size or zoom, and a character on the ground stands on whatever is there on their screen. A fraction of the whole page is sent too, for elements hidden at some sizes.
- **Smooth movement** (`remotes.ts`): others are shown 120 ms behind real time and moved smoothly between updates, coasting briefly on their last speed if one is late. Jumps of more than a few character heights, such as after scrolling, fade in at the new place rather than sliding across.
- **Where people are:** someone playing has a dark name tag, someone browsing a light one. Anyone off screen gets a marker at the top or bottom edge of the window.
- **Keeping it light:** a state is sent only when it changes, at most 10 times a second, rounded so tiny wobbles don't count, plus once every 15 seconds and whenever someone arrives. A character standing still costs nothing.
- **Checking what arrives** (`app/multiplayer/protocol.ts`): every message and presence entry is validated, numbers clamped, names tidied, and each sender is limited to 20 messages a second. At most 40 others are shown.
- **Without Supabase:** if it isn't configured, is blocked or is down, the site and the visitor's own character work as before.

The network side (`app/multiplayer/`) knows nothing about characters, and the characters know nothing about Supabase: `mountPlatformer` takes any `JoinRoom`. The same room and character code can serve the guildhall or a personal studio later.

### Configuring Supabase

The project needs two values from Supabase (Project Settings → API): the project URL and the publishable key. The publishable key is meant to be public; it ends up in the site's JavaScript.

- **Locally:** put them in `.env.local` (ignored by git), as in `.env.example`, then restart `npm run dev`.
- **GitHub Actions / Pages:** in the repository's Settings → Secrets and variables → Actions → Variables, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. The workflow passes them to the build. Without them, the site builds and publishes without multiplayer.

In the Supabase dashboard, Realtime must allow public channels (the "Allow public access" setting under Realtime settings, on by default).

To try it, open the homepage in two different browsers, or one normal and one private window, at different sizes.

## Doorways

Any element with a `data-portal` attribute is a doorway, and every doorway is locked. Pressing up in front of one has the character step up and try it: it knocks, rattles the handle or puts a shoulder to it, then says something in a speech bubble over its name tag (`speech.ts`). The door gets a `portal:try` event with the kind of try and rattles in its frame, but stays shut. The guildhall door on the landing at the top of the steps (`app/composition/GuildDoor.tsx`, placed in `compositions/home.ts`) is the only one so far. Clicking the door counts as a try too. If the character is elsewhere on screen, it just says the line where it stands.

What the character says gets more desperate the longer a visitor keeps at it. The lines are in `knocks.ts`, in levels that start at set attempt numbers. Edit them freely. The first line is always the same. After that, each level's lines come in a random order without repeats, and the level moves on at its attempt number even if some lines were never said. The last level says every line once, then reshuffles, never starting a new round with the line just said. `lockedDoor.ts` does the counting and picking. It keeps them only for the page load, so reloading starts the sequence over. Each line stays up for a time that grows with its length. Lines with ♪ in them are sung, and the character dances along (unless the visitor prefers reduced motion). Its face shows how it's going too, for as long as it stays by the door. After the first try the smile goes flat. Worried brows and a frown follow, then a bead of sweat and a wobbly mouth, with the head hanging and the arms limp. Singing at that stage is a wide-open wail. Walking away lets it cheer up again, and coming back brings the mood back where it was.

Others see each try. It is shared as a counter, the kind of try and the line's place in `knocks.ts`, never as free text, so nobody can make a character say something else. Their character makes the same try, the door rattles on their screen too, and the same bubble appears when the try is done. The dancing comes with the shared mood, and the face with a shared `fret` level from 0 to 1.

## Files

| File | Does |
| --- | --- |
| `types.ts` | The world format |
| `measure.ts` | Reads surfaces and doorways from the page |
| `letters.ts` | Letter shapes from the rendered font, for large text |
| `terrain.ts`, `physics.ts`, `spawn.ts`, `rest.ts` | Movement, collisions, where to appear and how to rest. No page access, so they are unit tested |
| `appearance.ts` | A visitor's look |
| `welcome.ts`, `greetings.ts` | The name tag to fill in, and its greetings |
| `knocks.ts`, `lockedDoor.ts`, `speech.ts` | What characters say at the locked door, how it's picked, and the speech bubble |
| `anchors.ts` | Layout-relative positions |
| `remotes.ts` | Other visitors' characters |
| `../visitors/identity.ts` | Who a visitor says they are, remembered on their device |
| `../multiplayer/` | Rooms: the protocol and its checks, and the Supabase Realtime transport |
| `character.ts` | Drawing, poses and personality |
| `mountPlatformer.ts` | Keys, scrolling, the camera, doorways, particles and the loop |
| `usePlatformer.ts` | Loads all of the above once the browser is idle |

To add characters to another page, call `usePlatformer(world)` in that route. The home world's rules work on any page.

## Cost

About 1.6 KB is added to the homepage's first load, including the door. The rest, about 13 KB compressed, downloads once the browser is idle. Reading the page, letter shapes included, takes about 30 to 50 ms in Chrome on a 2019 Intel MacBook Pro, and happens only on load, on resize, and when images or fonts arrive.
