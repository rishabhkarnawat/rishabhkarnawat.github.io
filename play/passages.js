/* Passages for the typing game.
   POSTS: full posts from X, one paragraph per round.
   LEARN: hard ideas explained simply, one per round.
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
    topic: "How does attention work inside an AI model?",
    text: "Modern AI models are built on a design called the transformer, and its key idea is attention. When the model reads a sentence, it turns each word into a long list of numbers. Then, for every word, it asks which other words in the passage matter most for understanding it. In the sentence \"the trophy didn't fit in the suitcase because it was too big\", attention lets \"it\" look back and weigh \"trophy\" more heavily than \"suitcase\". The model works out these weights for every pair of words at once, across many layers. Stack enough layers and it can follow meaning across thousands of words, which is what lets it write, translate and reason.",
  },
  {
    topic: "How does an AI language model learn?",
    text: "A large language model learns by reading an enormous amount of text and playing a guessing game: given the words so far, predict the next one. At first its guesses are random. Every time it guesses wrong, a method called gradient descent nudges billions of internal numbers, called weights, so that the right answer becomes slightly more likely next time. Repeat this trillions of times and the model picks up grammar, facts and patterns of reasoning, because all of them help it predict the next word. It does not keep a copy of what it read. It keeps a compressed sense of how words and ideas fit together, which is also why it can sound confident and still be wrong.",
  },
  {
    topic: "Why does AI run on graphics chips?",
    text: "A CPU is built to do a few complicated things very quickly, one after another. A GPU was built to draw video game graphics, which means doing the same simple maths on millions of pixels at the same time. Training an AI model turns out to look a lot like that. Almost all of the work is multiplying huge grids of numbers together, and the small multiplications can all happen in parallel. A modern GPU has thousands of small cores and very fast memory, so it does this far faster than a CPU. That is why Nvidia, a company that started out making graphics cards for gamers, became one of the most valuable companies in the world when AI took off.",
  },
  {
    topic: "How does an AI image generator draw a picture?",
    text: "Image generators like Stable Diffusion work through a process called diffusion. During training, the model is shown millions of images being slowly destroyed, step by step, by adding random noise until nothing is left but static. Its job is to learn the reverse: given a noisy image, predict the noise so it can be removed. To create a new picture, it starts from pure static and removes a little noise at a time, over many steps. Your text prompt guides each step, nudging the emerging shapes toward a cat, a city or a sunset. The picture is not pulled from a database. It is sculpted out of noise, one small cleanup at a time.",
  },
  {
    topic: "How does the internet keep your card number secret?",
    text: "When you send your card number to a website, the data passes through many machines on the way. Public-key encryption protects it with a pair of keys. The website publishes a public key that anyone can use to lock a message, but only its private key, which never leaves the company's servers, can unlock it. The two keys are linked by maths that is easy in one direction and extremely hard in the other. In RSA, the most famous version, the keys come from two huge prime numbers. Multiplying them takes an instant. Working backwards from the product to the two primes would take ordinary computers longer than the age of the universe. That one-way difficulty keeps your data safe.",
  },
  {
    topic: "Why could quantum computers break encryption?",
    text: "An ordinary computer stores information in bits that are either 0 or 1. A quantum computer uses qubits, which can hold a blend of 0 and 1 at once, and qubits can be linked so that their states depend on each other. For most tasks this does not help. But for a few special problems, a clever quantum algorithm can make wrong answers cancel each other out and let the right one stand out. In 1994 Peter Shor showed that a large enough quantum computer could find the prime factors of huge numbers quickly, which would break RSA encryption. Today's machines are far too small and error-prone to do it, but governments are already switching to new methods designed to resist quantum attacks.",
  },
  {
    topic: "Why do smart people misread test results?",
    text: "Imagine a disease that affects 1 in 1,000 people, and a test that is 99 percent accurate. You test positive. What are the chances you are actually sick? Most people say 99 percent. The real answer is about 9 percent. Out of 100,000 people, about 100 are sick, and the test catches 99 of them. But of the 99,900 healthy people, 1 percent, about 999, also test positive by mistake. So of roughly 1,100 positive results, only 99 are real. This is Bayes' theorem: how likely something is depends not only on the new evidence, but on how common it was to begin with. Ignoring that starting point, the base rate, is one of the most common mistakes in medicine, law and investing.",
  },
  {
    topic: "How does CRISPR edit genes?",
    text: "CRISPR started as a defence system in bacteria. When a virus attacks, bacteria save a snippet of its DNA so they can recognise it next time, and a protein called Cas9 uses that snippet like a search term to find and cut the virus's DNA. In 2012, Jennifer Doudna and Emmanuelle Charpentier showed that scientists could give Cas9 any search term they wanted. Write a short guide that matches a gene, and Cas9 will find that exact spot among billions of letters of DNA and cut it. The cell then repairs the cut, and scientists can use that moment to switch a gene off or correct it. In 2023 the first CRISPR treatment was approved, for sickle cell disease.",
  },
  {
    topic: "How do mRNA vaccines work?",
    text: "Your cells make proteins by reading short-lived instructions called messenger RNA, or mRNA. An mRNA vaccine delivers a set of these instructions wrapped in a tiny bubble of fat, so it can slip into your cells. The instructions describe one harmless piece of a virus, such as the spike protein on the outside of the coronavirus. Your cells read the message, build that piece and display it. Your immune system sees the unfamiliar protein, learns to recognise it, and builds antibodies and memory cells against it. The mRNA breaks down within days and never enters the nucleus where your DNA is kept. The big advantage is speed: once scientists know a virus's genetic code, they can design a vaccine in days.",
  },
  {
    topic: "How are the most advanced chips made?",
    text: "Computer chips are made by printing patterns of transistors onto silicon with light, a bit like a stencil. The smaller the pattern, the more transistors fit on a chip. The problem is that light cannot draw features much smaller than its own wavelength. So the industry moved to extreme ultraviolet light, with a wavelength of just 13.5 nanometres. It is made by firing a laser at tiny droplets of molten tin, around fifty thousand times a second, creating a plasma far hotter than the surface of the Sun. The light is absorbed by almost everything, so it travels in a vacuum and bounces off the smoothest mirrors ever made. Only one company, ASML in the Netherlands, builds these machines, and each costs well over 150 million dollars.",
  },
  {
    topic: "Why does every market watch interest rates?",
    text: "When a central bank like the Federal Reserve raises interest rates, it is changing the price of money. The Fed sets the rate at which banks lend to each other overnight, and that ripples outward into mortgages, car loans, credit cards and business loans. Borrowing gets more expensive, so people and companies spend and invest a little less, which cools demand and slowly brings inflation down. Higher rates also change what investors will pay for things. A dollar of profit ten years from now is worth less today when you can earn more, safely, in the meantime. So the prices of growth stocks and long-term bonds tend to fall. When rates are cut, all of this runs in reverse.",
  },
  {
    topic: "Does time really run at different speeds?",
    text: "Einstein showed that time does not tick at the same rate for everyone. A clock that moves fast runs slower than one at rest, and a clock close to a heavy object runs slower than one farther away. In daily life the effect is tiny, but it is real. GPS satellites move at about 14,000 kilometres per hour, which slows their clocks a little, and they sit high above Earth's gravity, which speeds them up by more. The net result is that their clocks gain about 38 microseconds a day. If engineers did not correct for it, GPS positions would drift by around ten kilometres every day. Your phone's map works because relativity is built into it.",
  },
  {
    topic: "Why do rational people end up worse off together?",
    text: "Two partners in crime are questioned separately. If both stay silent, both get a short sentence. If one confesses and the other does not, the one who confesses walks free and the other gets a long sentence. If both confess, both get a medium sentence. Whatever the other does, confessing is better for you, so two rational people both confess and end up worse off than if they had trusted each other. This is the prisoner's dilemma, and it shows up in price wars, arms races and climate deals. In the 1980s, Robert Axelrod ran tournaments where programs played this game over and over. The winner was the simplest: cooperate first, then copy what the other player did last.",
  },
];
