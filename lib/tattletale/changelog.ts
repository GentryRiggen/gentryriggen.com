import type { GameRelease } from "@/components/game-kit/menu/GameVersions";

/**
 * What changed in each Tattletale release, newest first. Shown on the
 * Versions page. Every bump of TATTLETALE_VERSION needs an entry at the top
 * (a test enforces it), in plain words a young player or their parent would
 * follow.
 */
export const CHANGELOG: readonly GameRelease[] = [
  {
    version: "0.20.0",
    date: "2027-01-02",
    title: "Just so",
    highlights: [
      "Go into a room, put your finger on yourself and drag. You can stand further back, come forward, or get half behind something",
      "Turn yourself with the little wheel. Stand in line with the other one and face the same way, and Gran may walk right past!",
      "Hold the door sign to see the room from the door, just as Gran will",
      "Gran's things don't all face straight ahead any more. Look how they stand, and do the same",
    ],
  },
  {
    version: "0.19.0",
    date: "2027-01-02",
    title: "Somebody good is hiding",
    highlights: [
      "Seeking in the living room got a lot better. Whoever is hiding picks clever spots now: in with things like them, and tucked in the corners. Find them, and they hide even better next time",
      "Poke the wrong thing and it tells you so, out loud. Big things talk low, little things talk high",
      "Tap the room to go in, and the little house to see the whole house again, here too. Hide or seek, in or out",
      "When a round is over, pick: seek again, or your turn to hide",
      "Fixed: you could end up standing inside a lamp, things you walked up to were blurry, and sometimes you couldn't poke what was right in front of you. You can reach every corner now, even behind the table",
    ],
  },
  {
    version: "0.18.0",
    date: "2027-01-02",
    title: "One big album",
    highlights: [
      "There's one album for the whole game now. Look for it at the top of the first screen",
      "Everything you can be has its own page, in every place. Fool Gran and its page gets your photo, with up to five stars",
      "Dark shapes are things you haven't been yet. Tap one to find out what it is",
      "The photo after a round is much sharper",
      "If you sign in, your stars come with you. Your photos stay on your iPad",
    ],
  },
  {
    version: "0.17.0",
    date: "2027-01-02",
    title: "Say cheese!",
    highlights: [
      "Every round ends with one big photo now. Gran circles where you were, and your flames are right on it",
      "Tap the photo to watch the whole thing again",
      "Hints are short now, and somebody reads them to you",
      "The place you pick stays picked, even when you go and play Seek in the living room",
    ],
  },
  {
    version: "0.16.1",
    date: "2027-01-02",
    title: "Gran looks harder",
    highlights: [
      "Gran is much better at looking in her living room. She goes to the oddest thing first, and she looks in every corner, by the door too",
      "Staying where you start, out in the middle of the rug, doesn't fool her any more. Find a good spot!",
      "Really clever places are as good as ever: near something like you, turned the same way, and not out on your own",
      "Every round is a bit different, so she may miss you once and spot you the next time",
    ],
  },
  {
    version: "0.16.0",
    date: "2027-01-02",
    title: "Tap in, tap out",
    highlights: [
      "Go right into the house! Tap the room you are in, or tap yourself, and you're in there. Drag to look all the way round",
      "Hide from in there, and watch Gran come in through the door",
      "Want to see the whole house again? Tap the little house, or pinch. You can go in and out as often as you like, even while she's looking for you",
      "It works in every room of Gran's house and all over the boat",
      "Listen! In a room you hear that room up close, and the rest of the house through the walls",
      "You get a photo after every round now, when you just hide too",
    ],
  },
  {
    version: "0.15.0",
    date: "2027-01-02",
    title: "Hide, Seek, or With a friend",
    highlights: [
      "A new start screen! Pick a place, then tap Hide, Seek or With a friend. That's it, you're playing",
      "Now you can be the one who looks: tap Seek and find who is hiding in Gran's living room",
      "Every night is a lantern now. Win all three flames!",
    ],
  },
  {
    version: "0.14.2",
    date: "2027-01-02",
    title: "Play together",
    highlights: [
      "Two, three or four of you can play in Gran's living room now, each on your own iPad",
      "One of you makes a game and gets a number. The others type it in, and you're all in the same room. Nobody has to sign in",
      "One looks and the rest hide. You get 45 seconds to be one of ten things and fit in, and then they come looking for you",
      "If you look, you can only see what's in front of you. Everything else stays dark",
      "After every round, somebody else gets to look",
    ],
  },
  {
    version: "0.14.1",
    date: "2027-01-02",
    title: "Room for one more",
    highlights: [
      "Inside, there's room on the shelves now. Be a teapot next to the teapot, a clock next to the clock, or a teddy next to the teddy, and see if Gran can tell",
      "The mirror over the fire is smooth, with no more jagged bits",
      "The room is a smaller download, so it opens sooner",
    ],
  },
  {
    version: "0.14.0",
    date: "2027-01-02",
    title: "Go inside",
    highlights: [
      "Tap Go inside! on the title and you're in Gran's living room, as real as can be: a fire, fairy lights, and a rug with every thread",
      "Be one of ten things and fit yourself in. One finger moves you, two fingers look around and zoom in close, and the arrows move you just a tiny bit",
      "Click! and Gran's camera takes a photo. It gives you stars and shows what gives you away, so you can try again until you blend right in",
      "Then she comes looking. See the room through your own eyes or see all of it, and watch what Gran sees in the corner",
      "Your best photos stay in an album",
    ],
  },
  {
    version: "0.13.1",
    date: "2027-01-01",
    title: "Out of the corner",
    highlights: [
      "When you look close up, Gran's counting doesn't land on top of Leave anymore",
    ],
  },
  {
    version: "0.13.0",
    date: "2027-01-01",
    title: "Just what it looks like",
    highlights: [
      "Where you stand counts, right down to a tiny shuffle. Get in line with the other chairs, stand by something you go with, or tuck in close",
      "Tap an arrow to scoot over just a little. The picture comes in close, so you can see how you fit in",
      "Gran gives things a good, long look now. If you fit right in, she looks straight at you and walks away. If you almost do, she turns around and looks again. She might even poke the thing next to you!",
      "After the round, a photo shows your spot, and a few words say why it worked or what gave you away",
    ],
  },
  {
    version: "0.12.0",
    date: "2027-01-01",
    title: "Pick a picture",
    highlights: [
      "Gran's house and Gran's boat are pictures on the title now. Tap the one you want to play in",
      "Leave is always at the top left, in a round and after it. In the middle of a round it asks first, so a slip of the thumb ends nothing",
      "Leaving takes you back to the same house and the same night",
      "Leave this game is the first thing in the menu, too",
    ],
  },
  {
    version: "0.11.0",
    date: "2027-01-01",
    title: "Watch this",
    highlights: [
      "The keep-quiet games show you how first: the house stops, and a hand plays the game for you, nice and big, before it is your turn",
      "You see the whole thing the first two times. After that, just start playing and it gets out of your way",
      "While you are still learning, one word tells you what your finger should do: hold, let go, slide, tap, wait, now!",
    ],
  },
  {
    version: "0.10.1",
    date: "2027-01-01",
    title: "No sure things",
    highlights: [
      "Gran gives the attic a proper look on the later nights, so the puppet theatre isn't a sure thing any more. The first three nights are as kind as ever",
      "On a phone, words stay under the house and off the floors",
      "The keep-quiet games have moved out of the way on a phone, too",
    ],
  },
  {
    version: "0.10.0",
    date: "2027-01-01",
    title: "All aboard",
    highlights: [
      "Gran has a boat! Pick it on the title: three decks, a slide down to the sun deck, a loose panel, and a ship's bell to run home to",
      "The boat rolls. When it creaks and leans, loose things slide a little, and so do you, unless you stand against a wall or next to something",
      "So move when the sea does. Gran can't always tell which one it was",
      "Eight new things to be: a life ring, a lantern, some rope, a deck chair, the captain's hat, a pelican, a telescope and an accordion",
      "New places to hide as yourself: under a bunk, and behind the snack counter, the flags or a sail",
      "Six nights aboard, each with a trick of its own. On night 3 the curtains swing, so watch your feet",
      "Every night is open from the start, and each house keeps its own lights. The ones you have are safe",
    ],
  },
  {
    version: "0.9.0",
    date: "2027-01-01",
    title: "Gran has a new voice",
    highlights: [
      "Gran sounds like somebody's real gran now: warm, a bit sly, and stern when something isn't where she left it",
      "She is kinder in what she says, too. You may even get a dear or a sweetie",
      "When she is looking for you she calls: come out, come out, wherever you are!",
      "The house has a new voice as well, a storyteller who has seen it all",
    ],
  },
  {
    version: "0.8.0",
    date: "2027-01-01",
    title: "Lamplight",
    highlights: [
      "Every lamp throws real shadows now: behind the chairs, under the tables and down the side of the slide",
      "Look at the floors. The tiles and the polished boards have the room in them, upside down",
      "Lamplight hangs in the air, with a little dust going round in it",
      "Gran has a small brass lantern on her apron string, for under the stairs",
      "The garden goes softly out of focus, the way it does in a film of a very small house, and the snow glitters",
      "When Gran catches you, she tickles you properly",
      "The picture sets itself to suit your iPad or phone, and gets lighter while you drag it about, so it stays under your finger",
      "On a phone held upright, everything Gran has counted fits on the screen",
      "The things Gran thinks of stand on her thought cloud now, and don't sink into it",
    ],
  },
  {
    version: "0.7.1",
    date: "2027-01-01",
    title: "A proper sneeze",
    highlights: [
      "The sneeze has a face now, so you can see it coming",
      "The place under the blanket is called what it is: a blanket fort",
    ],
  },
  {
    version: "0.7.0",
    date: "2027-01-01",
    title: "Don't laugh!",
    highlights: [
      "Keeping quiet is a game now. When Gran comes close, breathe with the ring, keep a cup of tea level, catch the giggles before they pop, or put a finger under your nose just before a sneeze",
      "Get one wrong and only a small giggle gets out. She stops and wonders, but she hasn't found you yet",
      "Just hiding: a new way to play, beside Play. No things to be tonight, only good places to hide",
      "Four new places: a blanket fort, behind the puppet theatre, behind the big armchair and behind the flour sacks",
      "Gran looks behind more things than she used to. No place is safe every time",
    ],
  },
  {
    version: "0.6.0",
    date: "2027-01-01",
    title: "The house, done up",
    highlights: [
      "Weather! Every night has its own, from a few quiet flakes to the northern lights and a far-off storm, and the snow gets deeper while Gran looks for you",
      "A front garden, with a path, a fence, lamps and somebody you may know, made of snow",
      "Proper stairs, a slide with sides, and a house that is brick and plywood where it was cut open",
      "New pictures on every wall: Gran's old cases, Biscuit as a puppy, a duck in a top hat. One of them is somebody hiding",
      "The attic has its lights on. Look for the kite, the paper star and, downstairs, the smallest front door in the house",
      "When the house tells on you, the lights go out and a torch shows what gave you away",
      "Buttons and words are all drawn the same way now, and keep to the edge, off the house and off Gran's face",
    ],
  },
  {
    version: "0.5.1",
    date: "2027-01-01",
    title: "Gran counts nicely",
    highlights: [
      "Gran counts every single number and never skips one. They go by over her head while the clock ticks",
      "She doesn't read them all out any more. She has a kind word as she starts, another now and then, and says the last five: five, four, three, two, one",
      "Her counts are shorter: 30 on the first night, and 20 on the last",
      "Can't wait? Touch Fast forward and she counts faster, still every number. Touch it again and she slows down. She only ever hurries if you ask",
    ],
  },
  {
    version: "0.5.0",
    date: "2027-01-01",
    title: "Ten things in your pocket",
    highlights: [
      "Prop hunt! Every night you get ten things to be, and next time they are different ones. Tap one to be it right where you stand, or drag it into the house and put it just where you want it",
      "Nothing shows you where to go any more. Look round, and find the place where your thing looks as if it has always been there",
      "Gran has rules, and you can work them out. Does it live in this room? Is it standing in the way? Is a teapot on the floor? Is it all alone in the middle?",
      "No thing you like tonight? Just hide. There are eleven places to tuck yourself into: curtains, coats, under tables, behind the sofa",
      "Being found isn't the end. That thing is used up, so run, and be another or hide again. The hats by the kettle show how many chances you have",
      "Some nights Gran has counted a few of her things. Look in the corner to see which, and how many she owns",
      "She remembers the places you go back to",
    ],
  },
  {
    version: "0.4.0",
    date: "2027-01-01",
    title: "Keep your marks anywhere",
    highlights: [
      "Sign in from the menu, with a grown-up's email and no password, and your marks, your nights and Gran's notebook are on every iPad you play on. You never have to",
      "Played on two iPads already? Every mark from both is kept",
      "Tattletale is on the games page now, with all the others",
      "When there is a new version, the card that says so stays off the nights and the Play button, and waits until your round is over",
    ],
  },
  {
    version: "0.3.0",
    date: "2027-01-01",
    title: "The band moves in",
    highlights: [
      "Real music, with a tune of its own: a sneaky band with a plucked bass, finger snaps, brushes, a clarinet and a trumpet",
      "The band plays what Gran is up to. Far away it tiptoes, next door it starts to hurry, and when she leans over you it can hardly stand it",
      "When she pokes you, everybody stops. If she is wrong the trumpet laughs at her; if she is right, run",
      "The tall clock ticks in time, and her slippers are easier to hear over the music",
      "On an iPhone or iPad the game now plays even when the device is on silent. You can turn that off in the menu",
    ],
  },
  {
    version: "0.2.0",
    date: "2027-01-01",
    title: "Look first, then hide",
    highlights: [
      "Look round the house for as long as you like before anybody counts. Press Ready when you have a plan",
      "A drag always looks round and never moves you. Two fingers go closer. Find me brings you back",
      "Tap any floor and you find your own way there, stairs and all. The stairs are much easier to tap, and quicker to climb",
      "No more pushing. Pick a thing up and carry it, upstairs too, and put it down where you tap. So the real chair really can go in the pantry",
      "When you are a thing, what you can do is at your feet, and Shh is always in the same place by your thumb",
      "You can see what Gran is about to touch, and where she is when she is out of sight",
    ],
  },
  {
    version: "0.1.0",
    date: "2027-01-01",
    title: "Ready or not",
    highlights: [
      "The first try of a hide and seek game. Gran counts, and you turn into something in her house: a lamp, a chair, a teapot. There are 24 things to be",
      "Gran never cheats. She knows her own house, and she reads what it tells her: an open door, a muddy footprint, one chair too many",
      "So make the house lie for you. Push the real chair somewhere silly, and be the chair",
      "She uses her things. She may sit on you, water you or hang her hat on you. Press and hold to keep the giggle in",
      "Afterwards the house tells you what gave you away, and how you fooled her",
      "Six nights, all open from the start, and a new trick of Gran's on each",
    ],
  },
];
