/**
 * Dev seed — populates the local SQLite stories table with sample data.
 * Called on first launch when no Supabase credentials are configured.
 * Safe to call multiple times (uses ON CONFLICT DO NOTHING pattern via upsert).
 */

import * as SQLite from "expo-sqlite";

interface SeedStory {
  id: string;
  title: string;
  mood: string;
  age_band: string;
  duration_seconds: number;
  cover_url: string;
  status: string;
  /** Full narrative text. Use {{childName}} as a placeholder for the child's name. */
  body?: string;
}

const SEED_STORIES: SeedStory[] = [
  // Dreamer (1–3 yrs)
  {
    id: "dev-story-001",
    title: "The Sleepy Little Cloud",
    mood: "dreamy_sleepy",
    age_band: "dreamer",
    duration_seconds: 480,
    cover_url:
      "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400",
    status: "published",
  },
  {
    id: "dev-story-002",
    title: "Bunny's Cozy Burrow",
    mood: "cozy_calm",
    age_band: "dreamer",
    duration_seconds: 420,
    cover_url:
      "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400",
    status: "published",
  },
  {
    id: "dev-story-003",
    title: "Moonbeam the Firefly",
    mood: "magical_dreams",
    age_band: "dreamer",
    duration_seconds: 540,
    cover_url:
      "https://images.unsplash.com/photo-1419242902214-272b3f66ee7a?w=400",
    status: "published",
  },
  // Explorer (4–6 yrs)
  {
    id: "dev-story-004",
    title: "Captain Fox and the Map of Stars",
    mood: "magical_dreams",
    age_band: "explorer",
    duration_seconds: 720,
    cover_url:
      "https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?w=400",
    status: "published",
  },
  {
    id: "dev-story-005",
    title: "The Giggling Garden",
    mood: "giggles",
    age_band: "explorer",
    duration_seconds: 600,
    cover_url:
      "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=400",
    status: "published",
  },
  {
    id: "dev-story-006",
    title: "Whisper the Kind Wolf",
    mood: "brave_kind",
    age_band: "explorer",
    duration_seconds: 660,
    cover_url:
      "https://images.unsplash.com/photo-1474511320723-9a56873867b5?w=400",
    status: "published",
  },
  {
    id: "dev-story-007",
    title: "Owl's Nature Walk",
    mood: "nature_animals",
    age_band: "explorer",
    duration_seconds: 690,
    cover_url:
      "https://images.unsplash.com/photo-1509021436665-8f07dbf5bf1d?w=400",
    status: "published",
  },
  {
    id: "dev-story-008",
    title: "Dreams of the Deep Ocean",
    mood: "dreamy_sleepy",
    age_band: "explorer",
    duration_seconds: 750,
    cover_url:
      "https://images.unsplash.com/photo-1559825481-12a05cc00344?w=400",
    status: "published",
  },
  // Adventurer (7–10 yrs)
  {
    id: "dev-story-009",
    title: "The Dragon Who Learned to Listen",
    mood: "brave_kind",
    age_band: "adventurer",
    duration_seconds: 900,
    cover_url:
      "https://images.unsplash.com/photo-1520095972714-909e91b038e5?w=400",
    status: "published",
  },
  {
    id: "dev-story-010",
    title: "The Lost Kingdom Under the Mountain",
    mood: "magical_dreams",
    age_band: "adventurer",
    duration_seconds: 1080,
    cover_url:
      "https://images.unsplash.com/photo-1530103862676-de8c9debad1d?w=400",
    status: "published",
  },
  {
    id: "dev-story-011",
    title: "The Forest's Sleepy Secret",
    mood: "nature_animals",
    age_band: "adventurer",
    duration_seconds: 840,
    cover_url:
      "https://images.unsplash.com/photo-1448375240586-882707db888b?w=400",
    status: "published",
  },
  {
    id: "dev-story-012",
    title: "Laughter at the End of the Universe",
    mood: "giggles",
    age_band: "adventurer",
    duration_seconds: 780,
    cover_url:
      "https://images.unsplash.com/photo-1464802686167-b939a6910659?w=400",
    status: "published",
  },

  // ── Featured story with full body text ────────────────────────────────────
  {
    id: "dev-story-featured",
    title: "The Moon's Secret Garden",
    mood: "magical_dreams",
    age_band: "explorer",
    duration_seconds: 600,
    cover_url:
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400",
    status: "published",
    body: `Once upon a time, high above the sleeping world, the Moon kept a secret.

On its soft silver surface — where craters dipped like cozy bowls — there was a garden that only appeared after the last child on Earth had closed their eyes.

Tonight, that child was {{childName}}.

The moment {{childName}}'s eyelids grew heavy and their breathing slowed to a gentle tide, a tiny door no bigger than a teacup swung open in the side of the Moon. Out stepped Luma — a little fox made entirely of moonlight, her tail a streak of pale gold, her eyes two soft amber stars.

"The garden is ready," Luma whispered to the night.

The Moon's garden was unlike any garden you have ever seen. Flowers bloomed in colours that don't have names in any language — somewhere between silver and a feeling of warmth. Trees grew upside down, their roots stretching toward the stars like fingers reaching for fireflies. And at the very centre of it all sat a pool so still and clear that you could see all the way down to tomorrow.

Luma padded softly through the garden, leaving tiny glowing paw prints in the moon-dust. She had one job every night: to choose a dream and send it gently down to a sleeping child.

She passed the Dream-of-Flying bush, where little soap-bubble dreams floated in clusters, each one holding a child soaring over purple mountains. She sniffed curiously at the Laughing-Until-Your-Tummy-Hurts vine, which was always tangled and ticklish. She paused by the deep blue Dream-of-the-Ocean pool, where whale-song drifted up like smoke.

Then she stopped.

There, growing in a quiet corner she had never noticed before, was a single flower. It was small and simple — a little like a daisy, but its petals were the colour of a story just beginning. It had no label. No name. It was brand new.

Luma leaned close and breathed it in.

And she felt it at once: this dream belonged to {{childName}}.

It was a dream of a forest where every tree was a different shade of green — lime and sage and the deep green of deep water. Where mushrooms wore tiny hats and greeted you politely. Where a river sang a song that was somehow also your favourite song, even though you'd never heard it before.

And in the middle of that forest, sitting on a root as broad as a bench, was someone who loved {{childName}} very much, holding out their hand and saying, "I've been waiting for you."

Luma carefully lifted the dream between her moonlit paws — it weighed less than a breath — and carried it to the edge of the Moon. She could see the Earth below, wrapped in a blanket of clouds and city lights, turning slowly like a sleepy wheel.

She found the light that was {{childName}}'s window.

And with the gentlest of blows — softer than a dandelion seed, softer than the space between two heartbeats — she sent the dream drifting down.

It fell so slowly.

Past the stars, past the clouds, past the quiet trees outside, through the window, under the covers...

...and into the warm, waiting mind of {{childName}}, who smiled in their sleep without knowing why.

Up on the Moon, Luma watched and wagged her golden tail once.

"Good night, {{childName}}," she said softly.

Then she turned back to the garden, ready to find the next dream for the next sleeping child — because the Moon's garden never ran out. Every night, new flowers bloomed.

And every night, every sleeping child got exactly the dream they needed most.

Sleep tight, {{childName}}.
The Moon is watching over you.`,
  },

  // ── Classic tales retold ───────────────────────────────────────────────────

  {
    id: "classic-midsummer",
    title: "A Midsummer Night's Dream",
    mood: "magical_dreams",
    age_band: "explorer",
    duration_seconds: 660,
    cover_url:
      "https://images.unsplash.com/photo-1444703686981-a3abbc4d4fe3?w=400",
    status: "published",
    body: `Long ago, in a forest where the trees grew so tall they tickled the stars, there lived a fairy king named Oberon and a fairy queen named Titania. Their kingdom was made of moonbeams and flower petals, and every creature in the forest danced to music that only they could hear.

One warm summer night, four young friends — Hermia, Lysander, Helena, and Demetrius — ran into this enchanted forest. They were all in a muddle about love, each one's heart pointing in the wrong direction, like a compass spinning in circles.

Oberon's mischievous helper, Puck — the cleverest, most troublesome little sprite you ever heard of — was given a magical flower whose juice could make anyone fall in love with the very first creature they saw upon waking.

Puck, being Puck, mixed everything up splendidly.

Lysander woke and fell in love with Helena. Demetrius was enchanted too. Poor Hermia couldn't understand why everyone had gone topsy-turvy. And in the middle of it all, Titania the fairy queen woke up and fell head-over-heels in love with a man whose head had been magically turned into the head of a donkey.

"Oh dear," said Puck, covering his mouth with his hands. "Oh dear, oh dear."

{{childName}}, can you imagine the chaos? The forest rang with tears and laughter and very confused declarations of love.

But Oberon, seeing the muddle, felt sorry. He guided Puck to fix everything gently — like untangling a ball of wool — restoring each heart to where it truly belonged.

By morning, when the four friends woke in the golden light, they felt only a warm, happy sleepiness, as if they'd had the most wonderful dream.

"Did we dream it?" asked Hermia softly.

"Perhaps," said Lysander, smiling. "But it was a beautiful dream."

And that, dear {{childName}}, is the thing about midsummer nights. The magic is real — but it is soft magic, dream magic, the kind that leaves you waking up with a smile you can't quite explain.

Close your eyes now, and see if the forest finds you too.`,
  },

  {
    id: "classic-ugly-duckling",
    title: "The Ugly Duckling",
    mood: "brave_kind",
    age_band: "dreamer",
    duration_seconds: 540,
    cover_url:
      "https://images.unsplash.com/photo-1510414842594-a61c69b5ae57?w=400",
    status: "published",
    body: `Once, beside a quiet pond edged with bulrushes, a mother duck sat on her nest waiting for her eggs to hatch.

One by one, the shells cracked open — peep, peep, peep! — and little yellow ducklings tumbled out, blinking at the bright world.

But the last egg was bigger than the rest. When it finally cracked open, out came a duckling quite unlike the others. He was grey and clumsy and gangly, and all the other animals at the pond had unkind things to say about it.

"What a strange-looking creature," clucked the hens.
"He's not like us at all," quacked the ducks.

{{childName}}, have you ever felt like you didn't quite fit in? Like you were somehow the wrong shape for the space you were in?

That's exactly how the poor duckling felt. He was lonely and sad, and so he swam away from the pond to search for somewhere he belonged.

He wandered through autumn and then through winter, cold and alone, while snow fell softly around him and the world grew still and quiet.

But then spring came.

The ice melted. Flowers pushed up through the mud. And when the duckling stretched his wings — which had grown long and wide and strong while he wasn't looking — and flew over a pond, he looked down into the still water.

He saw, looking back up at him, the most beautiful white swan he had ever seen.

It was himself.

He had never been an ugly duckling at all. He had simply been a swan who needed time to grow.

The other swans glided over to greet him, necks arched gracefully, and he understood at last: he had not been wrong. He had just been early.

Sleep well, {{childName}}. You are exactly who you are meant to be. You are always growing into yourself.`,
  },

  {
    id: "classic-alice",
    title: "Alice in Wonderland",
    mood: "giggles",
    age_band: "explorer",
    duration_seconds: 720,
    cover_url:
      "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=400",
    status: "published",
    body: `Alice was beginning to feel very sleepy, sitting beside her sister on the riverbank, when she saw a White Rabbit run past.

Nothing odd about a rabbit. Except — this one was wearing a waistcoat and peering at a pocket watch, muttering, "Oh dear, oh dear! I shall be too late!"

Naturally, Alice followed it. And just as naturally, she tumbled straight down the rabbit hole.

Down, down, down she fell — past shelves of marmalade jars and maps and umbrellas — until she landed with a gentle thump in the most peculiar place she had ever seen.

There was a door no bigger than a keyhole. There was a bottle that said DRINK ME and a cake that said EAT ME. There was a pool of her own tears, wide as a lake. There was a Caterpillar sitting on a mushroom, blowing rings of smoke and asking, "Who are you?" in a very bored voice.

{{childName}}, what would you say? Do you know who you are?

Alice wasn't quite sure herself. She kept growing bigger and smaller at the most inconvenient moments.

She met the March Hare and the Mad Hatter at a tea party where no one had any idea what time it was. She played croquet with a flamingo for a mallet and a hedgehog for a ball, which — as you can imagine — was not a success.

She met the Cheshire Cat, who could disappear until only his grin was left floating in the air.

"We're all mad here," the Cat told her cheerfully.

"Am I mad?" asked Alice.

"You must be," said the Cat. "Otherwise you wouldn't have come here."

But Alice, for all the nonsense, was never frightened for long. She was curious. And curiosity, she found, was stronger than fear.

When she finally woke — because it had all been a dream, of course — she shook her head and smiled. What a peculiar, wonderful, inside-out sort of place.

Good night, {{childName}}. May your dreams be just as wonderfully strange — and may you wake from them smiling.`,
  },

  {
    id: "classic-little-prince",
    title: "The Little Prince",
    mood: "dreamy_sleepy",
    age_band: "adventurer",
    duration_seconds: 780,
    cover_url:
      "https://images.unsplash.com/photo-1462331940025-496dfbfc7564?w=400",
    status: "published",
    body: `On a very small planet — so small you could watch the sunset forty-four times in a single day just by moving your chair — there lived a little prince.

He had one rose. Just one, but she was his rose, and he loved her, and she was proud and sometimes difficult and demanded that he put a glass dome over her at night to keep out the cold.

But the prince grew lonely, and one day he decided to travel.

He visited many small planets, each one with a single grown-up on it. There was a king who commanded the stars — even though the stars paid him no attention. There was a vain man who wanted only to be admired. There was a businessman who spent all his time counting stars so he could own them, though of course you cannot own a star.

"Grown-ups are very strange," the little prince thought.

At last he came to Earth. It was much larger than anywhere he had been before. He landed in a desert, where he met a fox.

"Tame me," said the fox.

{{childName}}, do you know what it means to tame someone? The fox explained it like this: to tame is to create ties. To make someone unique in all the world to you, and you to them.

"You become responsible, forever, for what you have tamed," the fox said.

The little prince thought of his rose — prickly and proud and all his own. He hadn't understood before, but he understood now. She was the most important rose in the universe. Not because she was the most beautiful. But because she was his.

When it was time to go home, the little prince looked up at the night sky and smiled.

"Look at the stars," he told his new friend. "On one of them — I don't know which one — I live. And when you look at the sky at night, you'll know I'm there, laughing on my little planet."

{{childName}}, the stars are laughing tonight.

Look up. Can you hear them?`,
  },

  {
    id: "classic-odyssey",
    title: "The Long Way Home — A Tale of Odysseus",
    mood: "brave_kind",
    age_band: "adventurer",
    duration_seconds: 900,
    cover_url:
      "https://images.unsplash.com/photo-1505118380757-91f5f5632de0?w=400",
    status: "published",
    body: `The war was over at last.

Ten long years the Greek warriors had fought at the walls of Troy, and now it was time to go home. Odysseus — the cleverest of all the Greeks, king of the rocky island of Ithaca — set sail with his men, his heart full of longing for his wife Penelope and his son Telemachus.

But the sea gods had other plans.

The journey home took ten more years.

Odysseus sailed into the cave of the Cyclops — a giant with one enormous eye — and escaped by hiding under the belly of a great sheep. He was blown off course by a bag of winds accidentally opened by his curious crew. He sailed past the Sirens, creatures whose singing was so beautiful it lured sailors to crash upon the rocks — but Odysseus had himself tied to the mast so he could hear the song and survive.

He resisted the enchantress Circe who turned men into pigs. He walked through the land of the dead to ask for directions home. He sailed between Scylla — a six-headed monster — and Charybdis — a whirlpool so powerful it swallowed ships whole.

"Courage," Odysseus told his men each time, though his heart was as heavy as an anchor. "Home is on the other side."

{{childName}}, have you ever felt very far from home?

At last, alone, Odysseus washed ashore on Ithaca. His kingdom had nearly forgotten him. His house was full of men eating his food and demanding his wife marry one of them.

But Penelope had waited. Every night she unravelled what she had woven that day, stalling, believing.

And Odysseus, clever to the last, disguised himself as a beggar and entered his own hall.

He drew his great bow — which no other man had been able to even bend — and let fly a single arrow.

And just like that, he was home.

The sea is wide, {{childName}}, and the way home is sometimes long and full of monsters. But those who are brave and clever and who keep the people they love in their hearts —

They always find their way back.

Sleep now. Tomorrow is another stretch of ocean, and you're ready for it.`,
  },
];

const SEEDED_KEY = "dev:storiesSeeded";

export async function seedLocalStoriesIfNeeded(): Promise<void> {
  // The in-memory SQLite stub is always empty on page reload, so we must
  // always seed — we cannot rely on a localStorage flag across reloads.
  // We still set the flag so callers that run multiple times in a single
  // session only insert once (the ON CONFLICT clause handles duplicates anyway).
  try {
    const db = await SQLite.openDatabaseAsync("lunaby.db");

    // Ensure stories table exists
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS stories (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        mood TEXT NOT NULL,
        age_band TEXT NOT NULL,
        duration_seconds INTEGER NOT NULL,
        cover_url TEXT,
        body TEXT,
        status TEXT NOT NULL DEFAULT 'published',
        is_downloaded INTEGER NOT NULL DEFAULT 0,
        last_listened_at TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
    `);

    const now = new Date().toISOString();
    for (const story of SEED_STORIES) {
      await db.runAsync(
        `INSERT INTO stories (id, title, mood, age_band, duration_seconds, cover_url, body, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           title = excluded.title,
           mood = excluded.mood,
           age_band = excluded.age_band,
           duration_seconds = excluded.duration_seconds,
           cover_url = excluded.cover_url,
           body = excluded.body,
           status = excluded.status`,
        [
          story.id,
          story.title,
          story.mood,
          story.age_band,
          story.duration_seconds,
          story.cover_url,
          story.body ?? null,
          story.status,
          now,
        ],
      );
    }

    if (typeof localStorage !== "undefined") {
      localStorage.setItem(SEEDED_KEY, "1");
    }
  } catch {
    // Non-fatal — seed failure shouldn't crash the app
  }
}
