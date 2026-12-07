/* Passages for the typing game.
   POSTS: full posts from X, one paragraph per round.
   LEARN: short explainers, one idea each.
   Essays are read straight from /writings/posts.json, so new essays
   show up in the game on their own. */
window.PLAY_POSTS = [
  {
    title: 'The Riemann Hypothesis',
    url: 'https://x.com/rishabhkio/status/2123804433985200190',
    paragraphs: [
      'Guys, this is very serious and you have to read this right now. The Riemann Hypothesis may have just been solved, and if the claim holds, it\'s an insane achievement.',
      'In mathematics there is a famous problem called the Riemann Hypothesis, and it\'s about prime numbers. Primes are numbers like 2, 3, 5 and 7 that can only be divided by 1 and themselves. Every other number is built by multiplying them together, so they\'re the building blocks of all numbers. You can never tell exactly where the next prime will show up, but if you step back, there\'s a pattern.',
      'Around 1,000, about 1 in 7 numbers is prime. Around a million, about 1 in 14. Around a billion, about 1 in 21. Primes get rarer at a steady, predictable pace.',
      'Because of that pattern, mathematicians can estimate how many primes there are below any number. But the estimate is never exactly right. It\'s always a little off, and the big question is how far off it can get. Think of flipping a coin 1,000 times. You expect 500 heads, but you\'ll get something like 480 or 520. It\'s a little off, but never wildly, and you can predict how far off it will be.',
      'In 1859 a mathematician named Bernhard Riemann found that the prime estimate\'s error isn\'t random. It\'s controlled by a hidden set of special numbers. Where those numbers sit decides how big the error gets. Riemann guessed that every single one of them sits on one straight line. If he\'s right, the error always stays small, just like the coin, and primes are as orderly as they could possibly be. If even one of those numbers is off the line, the error can grow much bigger, and primes are far messier than we think.',
      'So far computers have found trillions of these special numbers, and every single one is on the line. But there are infinitely many, so checking will never be enough. You need a proof that covers all of them at once. For 167 years nobody has found one. It\'s one of the seven hardest unsolved problems in mathematics, with a million dollar prize attached.',
      'Now a mathematician has posted a note saying that, working with Claude, he believes he has that proof. He says a computer has already checked every step, and that Claude raced ahead of him near the end. Experts still need to confirm it, but this isn\'t a random internet claim.',
      'If it holds, it doesn\'t mean we can predict every prime. It means we finally know the pattern can never go wildly wrong. Thousands of math papers that begin "assuming the Riemann Hypothesis is true" become proven fact overnight. We\'d also get firm limits on how far apart primes can be, and a guarantee that a fast method for testing whether a huge number is prime always works. And no, your bank account isn\'t in danger. Online security depends on how hard it is to break a huge number into its prime factors, and this proof doesn\'t make that any easier. If anything, it gives the math behind encryption a stronger foundation.',
      'If it holds, this is bigger than one math problem. A question that beat the greatest minds in history for 167 years would have been cracked by a human and an AI in a matter of weeks. If AI can find answers and computers can check them, the limit on science is no longer how smart we are. It\'s how many good questions we can ask.',
    ],
  },
  {
    title: '3-SAT and the Exponential Time Hypothesis',
    url: 'https://x.com/rishabhkio/status/2114892366586823133',
    paragraphs: [
      'In computer science there is a famous kind of puzzle called 3-SAT. You are given a long list of yes-or-no switches and a set of rules about how they must be arranged, and you have to find a combination that satisfies every rule. The obvious way to solve it is to try every combination, but each new switch doubles the number of possibilities, so a puzzle with a few hundred switches would take longer than the age of the universe to brute force.',
      'For decades, the smartest people in the field found clever tricks that made this a little faster, but every trick still hit the same wall: the time required kept exploding as the puzzle grew. About 25 years ago, two computer scientists, Russell Impagliazzo and Ramamohan Paturi, working with Francis Zane, turned that wall into a formal idea.',
      'They proposed the Exponential Time Hypothesis, which says this explosion is not a failure of human cleverness but a law of nature. No algorithm, however brilliant, will ever solve 3-SAT without the time blowing up exponentially. Nobody could prove it, but almost everyone believed it, and it became one of the foundations of modern computer science.',
      'Researchers used it as a measuring stick. If you could show that solving some other problem quickly would also crack 3-SAT quickly, you had shown that problem was hopelessly hard too. Hundreds of papers, across scheduling, graphs, logic and much more, rest on this one assumption.',
      'Now an internal AI model at OpenAI claims to have broken it. It says it found an algorithm that solves these puzzles meaningfully faster than the hypothesis allows, and it has checked the proof in a computer verification system called Lean.',
      'And here is the remarkable part: the very people who proposed the hypothesis, Impagliazzo and Paturi, along with MIT\'s Ryan Williams, are now leading the public review of whether a machine has disproved their own idea.',
      'So what happens next? If the disproof holds, a large part of theoretical computer science has to be revisited.',
      'Every result that said "this problem cannot be solved faster, assuming ETH" loses its foundation, and researchers will have to work out which of those walls were real and which were simply where we stopped looking. It does not mean everything becomes easy. The new algorithm is still slow in absolute terms and this is not the famous P versus NP problem being solved.',
      'But it means our map of what is possible was wrong in a place we were very confident about, and it was an AI that redrew it. If the disproof fails, the hypothesis survives and the field breathes out, but we will still have watched an AI produce serious, checkable work on one of the deepest questions in the discipline, closely enough that the founders of the idea had to take it seriously. Either way, something has shifted.',
    ],
  },
  {
    title: 'Why nobody can quit Instagram',
    url: 'https://x.com/rishabhkio/status/2126432214699196927',
    paragraphs: [
      'Holy shit, I finally understand why nobody can quit Instagram. I\'ve watched so many people delete it, swear they\'re done, and download it again a week later, me included. I always assumed it was a willpower problem. So I went down a rabbit hole to figure out what\'s actually going on inside the app, and I high key wasn\'t ready for what I found.',
      'I came across a developer who took the Instagram app apart and went through its code. There are 40 AI models running directly on your phone, and a system that tracks 642 different things about you and your device.',
      'It knows your battery percentage and whether you\'re charging, which tells it whether you\'re settled in bed for the night or about to put your phone away. It checks whether your phone is running hot or in low power mode, so videos stay smooth, because a laggy video is one of the few natural reasons to close the app.',
      'It even knows your font size, whether you\'re in dark mode, whether you\'re wearing headphones and how loud your volume is, which is enough to tell if you\'re somewhere private, lying in the dark, or next to someone who\'s already asleep.',
      'It watches how you scroll too. It counts every time you scroll back up to look at something again, which shows what really grabs you even when you never like the post. It counts every screenshot you take, because a screenshot means something mattered enough to keep.',
      'There\'s a timer for how long it\'s been since you last touched the app, and it keeps counting while your phone is asleep in your pocket, so it knows how long you can stay away and exactly what to show you the moment you come back.',
      'There\'s even a counter the code calls ad repetitive fatigue, which tracks how sick you are of an ad so it can be swapped out before you get annoyed enough to leave.',
      'Then, when your phone asks for an ad in Reels, the request goes to something in the code called intent awareness ads, with all of these signals attached. So Instagram doesn\'t just know what you like.',
      'It knows the moment you\'re in. Low battery, lights off, headphones in, scrolling past midnight. An ad you\'d skip without a thought at 2pm can land perfectly at 1am when you\'re tired and half asleep, and the app is built to tell those two moments apart.',
      'We think Instagram is free because it has never asked us for money. But we pay with our time. The advertisers are the customers, our attention is what they\'re buying, and we are the product. So if you\'ve ever been hard on yourself for not being able to put it down, go a little easier. It was never a willpower problem.',
    ],
  },
  {
    title: 'Dinner with a founder',
    url: 'https://x.com/rishabhkio/status/2114494249613799511',
    paragraphs: [
      'This summer, I had dinner in San Francisco with a founder who runs a $13 billion company. At one point I asked him how he got through the early days, when it felt as though the company might die, when there seemed to be no future and everything felt impossible. His answer has stayed with me ever since.',
      'He said that the problem in front of you will be solved regardless. Either you solve it and carry the company forward, or someone else will come along and solve it. But one way or another, it gets solved. The only question is whether it will be you.',
    ],
  },
  {
    title: 'Your best possible self',
    url: 'https://x.com/rishabhkio/status/2115141391756259631',
    paragraphs: [
      'Guys, I beg you to start being the person you wish to be. This study found that just 5 minutes a day of imagining your best possible self, for two weeks, made people noticeably more optimistic about their future. Picture who you want to be, then go act like them today.',
    ],
  },
];

window.PLAY_LEARN = [
  {
    topic: 'What does E = mc² actually mean?',
    text: 'E = mc² is Einstein\'s way of saying that mass and energy are two forms of the same thing. E is energy, m is mass, and c is the speed of light, about 300,000 kilometres per second. Because c is squared, the number is enormous, so a tiny amount of mass holds a huge amount of energy. One gram of matter, fully converted, would release about as much energy as twenty thousand tonnes of TNT. This is what powers the Sun. In its core, hydrogen fuses into helium, and the helium weighs very slightly less than the hydrogen that made it. That missing mass becomes the light and heat that reach us.',
  },
  {
    topic: 'What is a black hole?',
    text: 'A black hole forms when a huge amount of mass is squeezed into a very small space, usually when a massive star runs out of fuel and its core collapses under its own weight. Gravity there becomes so strong that beyond a certain boundary, called the event horizon, nothing can escape, not even light. That is why it looks black. The event horizon is not a solid surface. It is a point of no return. Black holes come in many sizes. Some weigh a few times as much as our Sun. The one at the centre of our galaxy, Sagittarius A*, weighs about four million Suns. In 2019 astronomers took the first image of a black hole\'s shadow, in the galaxy M87.',
  },
  {
    topic: 'Why is the sky blue, and why are sunsets orange?',
    text: 'Sunlight looks white, but it is a mix of every colour, each with a different wavelength. When it enters the atmosphere, it hits tiny molecules of nitrogen and oxygen that scatter some of it in all directions. Short wavelengths scatter far more than long ones. Blue light is scattered several times more strongly than red, so it bounces around the whole sky and reaches your eyes from every direction. That is why the sky looks blue. At sunset, sunlight has to pass through much more air before it reaches you. By then most of the blue has been scattered away along the path, and what is left is the reds, oranges and pinks.',
  },
  {
    topic: 'How fast is light, and why are we looking at the past?',
    text: 'Light is the fastest thing in the universe. It travels at about 300,000 kilometres per second, fast enough to circle the Earth seven and a half times in one second. Even so, space is so big that light takes time to cross it. Light from the Moon takes a little over a second to reach us. Light from the Sun takes about eight minutes, so if the Sun vanished, we would not know for eight minutes. Light from Proxima Centauri, the nearest star beyond the Sun, takes about four years. So when you look at the night sky, you are looking into the past. You see each star as it was when its light set out.',
  },
  {
    topic: 'Does time really run at different speeds?',
    text: 'Einstein showed that time does not tick at the same rate for everyone. A clock that moves fast runs slower than one at rest, and a clock close to a heavy object runs slower than one farther away. In daily life the effect is tiny, but it is real. GPS satellites move at about 14,000 kilometres per hour, which slows their clocks a little, and they sit high above Earth\'s gravity, which speeds them up by more. The net result is that their clocks gain about 38 microseconds a day. If engineers did not correct for it, GPS positions would drift by around ten kilometres every day. Your phone\'s map works because relativity is built into it.',
  },
  {
    topic: 'What is entropy?',
    text: 'Entropy is a measure of how many ways the parts of a system can be arranged while still looking the same from the outside. A tidy room has few arrangements that count as tidy, and a messy room has a huge number that count as messy. The second law of thermodynamics says that in an isolated system, entropy tends to increase. That is not because nature likes mess, but because disordered states are far more likely. Heat flows from hot to cold, ice melts in a warm room, and a dropped glass shatters but never puts itself back together. Some physicists think this is why time seems to move in one direction at all.',
  },
  {
    topic: 'Why does compounding matter so much?',
    text: 'Compounding means earning returns on your past returns, not just on what you first put in. Put 1,000 dollars into something that grows 10 percent a year. After one year you have 1,100. In the second year you earn 10 percent on 1,100, not on 1,000, so you end with 1,210. The gains start earning gains of their own. Over short periods the difference looks small. Over long periods it becomes enormous. At 10 percent a year, 1,000 dollars becomes about 17,000 after thirty years. A quick way to estimate this is the rule of 72: divide 72 by the yearly rate and you get roughly the number of years it takes your money to double.',
  },
  {
    topic: 'What is opportunity cost?',
    text: 'Opportunity cost is the value of the best option you give up when you make a choice. If you spend a Saturday studying instead of working a shift that pays 120 dollars, studying did not cost you nothing. It cost you the 120 dollars you did not earn. Every decision has an opportunity cost, even when no money changes hands, because your time and attention are limited. Good investors think this way all the time. The real question is never just whether something is good, but whether it is better than the next best thing you could do with the same money or hours. Most people only count what they pay. Opportunity cost asks you to count what you could have had instead.',
  },
  {
    topic: 'What is DNA, and how much of it do you have?',
    text: 'DNA is the instruction manual for building and running a living thing. It is written in a code of just four chemical letters, A, T, C and G, arranged in very long sequences. A stretch of DNA that carries the instructions for making a protein is called a gene, and humans have roughly 20,000 of them. Almost every cell in your body carries a full copy of your DNA, about three billion letter pairs. Stretched out, the DNA in a single cell would be about two metres long, yet it is folded so tightly that it fits inside a nucleus far too small to see. Laid end to end, all the DNA in your body would reach the Sun and back many times over.',
  },
  {
    topic: 'How does a rocket move in empty space?',
    text: 'Newton\'s third law says that for every action there is an equal and opposite reaction. When you push on something, it pushes back on you just as hard. When you walk, your foot pushes the ground backwards, and the ground pushes you forwards. A rocket works the same way. It throws hot gas out of its engines at very high speed, and the gas pushes the rocket in the opposite direction. That is why rockets work in space, where there is no air at all. They are not pushing against the air. They are pushing against their own exhaust. A balloon zipping around the room when you let it go is the same law at work.',
  },
  {
    topic: 'How does an AI language model learn?',
    text: 'A large language model learns by reading an enormous amount of text and playing a guessing game: given the words so far, predict the next one. At first its guesses are random. Every time it guesses wrong, a method called gradient descent nudges billions of internal numbers, called weights, so that the right answer becomes slightly more likely next time. Repeat this trillions of times and the model picks up grammar, facts and patterns of reasoning, because all of them help it predict the next word. It does not keep a copy of what it read. It keeps a compressed sense of how words and ideas fit together, which is also why it can sound confident and still be wrong.',
  },
];
