/**
 * What a character says at the locked guildhall door, one line per attempt, getting more
 * desperate the longer they keep at it. Edit freely: spelling, punctuation and capitals are
 * shown exactly as written.
 *
 * Each level starts at the attempt number in `from` and lasts until the next level starts. A
 * level with one line always says it. Otherwise the lines come in a random order, none repeated
 * until the level's lines run out, and the last level reshuffles and starts again. Lines with ♪
 * in them are sung, and the character dances while singing.
 *
 * Other visitors are told which line by its position in this file, so a deploy that reorders
 * the lines only mixes them up for people mid-visit.
 */
export const knockLevels: readonly { from: number; lines: readonly string[] }[] = [
  {
    from: 1,
    lines: ["Nobody's given you the key. How rude."],
  },
  {
    from: 2,
    lines: [
      "You hear the faint sound of music.",
      "You can just about make out a bassline.",
      "Someone in there has excellent taste.",
      "Was that laughter?",
      "You press your ear against the door.",
    ],
  },
  {
    from: 5,
    lines: [
      "What if I told you I'm a very important producer?",
      "Uh, yeah, we know Joh-James-John and James?",
      "I'll give you an overly complicated chord?",
      "♪ Keep on knockin', keep on knockin' on the door ♪",
      "♪ You can ring my bell-ell-ell ♪",
      "♪ Doorman, talking bout da doorman ♪",
      "I'm beginning to develop feelings for this door.",
    ],
  },
  {
    from: 9,
    lines: [
      "Please. Please! Puh-LEEZ.",
      "Whyyy?!?!?!?!!?!?!?!",
      "I will break this door down, so help me God.",
      "I am related to QUINCY JONES!",
      "Fine. I'll start my own secret society. Hey EVERYONE. I'm STARTING MY OWN THING.",
      "What if I... became the door?",
      "♪ bREAK on through TO the OthERSIDE ♪ — Oh hello there... — ♪ break on through to the other side, yeah ♪",
      "♪ I was CRYING when I met you, now I'm DYING cuz I... let you... ♪",
      "♪ Ohm maca do maca bey macarena, tahm taca moo, maca hey macarena, om maca who maca me macarena Heyyy — OPEN THIS FUCKING DOOOR ♪",
      "♪ So whatcha want, whatcha whatcha want ♪",
      "♪ I CHIMED In with a haven't you people ever heard of OPENING THIS DAMN DOOR ♪",
      "♪ So darling, DARLING STAND, by me, oh oh oh stand, by me, yeah baby, stand, yeah, come on stand by me ♪",
      "♪ And IIIIIIIIIIIIIIIIII ee IIIIII will always loveeeee youuuu ooh-ooh-ooh-oo-ooo, AND I — ♪",
      "♪ I came in like a wrecking balll! ♪",
      "I am the teriyaki boy!",
      "Honey?? Time for dinner!",
      "Who me? Oh no officer. I would NEVE—GO GO GGO!",
    ],
  },
];
