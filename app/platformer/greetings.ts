/**
 * Openers for the welcome name tag: a heading and the line under it. One is picked at random
 * each time the tag opens. Add, remove or reword freely; each line belongs with its heading.
 */
export type Greeting = { heading: string; line: string };

const greetings: Record<string, string[]> = {
  "Hey, stranger!": [
    "We haven't met yet. The audacity.",
    "Let's be slightly less strange to each other.",
    "Let's get the stranger part out of the way.",
    "Future bandmates probably shouldn't be strangers.",
    "Let's skip the whole mysterious internet person thing.",
    "Consider this the beginning of a beautiful and potentially noisy friendship.",
    "Well, we can't keep calling you that.",
    "We might make a song together someday. Wouldn't that be something?",
  ],
  "Hey, neighbor!": [
    "Come on over. We're making music.",
    "Fancy making a little noise together?",
    "There's a good chance we've been to the same show.",
    "We live in a pretty musical corner of the universe.",
    "We've got some music to make and some people to meet.",
  ],
};

/** Every heading and line, paired. */
export const allGreetings: Greeting[] = Object.entries(greetings).flatMap(([heading, lines]) => lines.map((line) => ({ heading, line })));

/** One greeting, chosen at random. */
export function pickGreeting(random = Math.random): Greeting {
  return allGreetings[Math.floor(random() * allGreetings.length)]!;
}
