export const shows = [
  {
    title: "The Architecture of Trust",
    alt: "An ochre bridge joins two rocky shores",
    match: /trust|compliance|governance|grc/i,
    chapters: [
      [
        "A bridge without a witness",
        "You cross a bridge without asking who tightened the last bolt. Somewhere between blind faith and personal inspection sits a chain of delegated judgement. Which link do you rely on most?",
      ],
      [
        "A signature in the margin",
        "A signed inspection turns an invisible act into a public commitment. The signature travels better than the inspector’s doubt. Imagine a ledger that records every pass and erases every near miss.",
      ],
      [
        "The right to close",
        "A credible promise includes a way to withdraw it. Give the person who sees a crack the authority to close the bridge. Then ask who will pay for the detour.",
      ],
    ],
    question: "Who can challenge a reassuring report?",
    debate: "Does compliance improve cybersecurity?",
    cases: [
      [
        "Shared requirements make omissions visible.",
        "An assessor can compare a sample of terminated accounts with a revocation rule.",
        "The rule covers the relevant systems and exceptions trigger action.",
      ],
      [
        "A passing sample can conceal exposure.",
        "A newly acquired directory can sit outside an otherwise accurate review.",
        "An incomplete scope is plausible, but one gap cannot invalidate the entire review.",
      ],
    ],
    limit:
      "A framework organises questions. Estimating harm prevented would require comparable incidents and exposure data.",
    source: "NIST Cybersecurity Framework 2.0",
    doi: "10.6028/NIST.CSWP.29",
    philosophy: "trust",
  },
  {
    title: "The Paradox of Artificial Intelligence",
    alt: "A marble profile fragments into geometric particles",
    match: /artificial|machine|ai\b|intelligence/i,
    chapters: [
      [
        "The confident label",
        "Two alerts carry the same score. One comes from a familiar environment, the other from a newly connected system. A dashboard gives them equal weight. Should its operator?",
      ],
      [
        "The absent example",
        "An error that nobody labels vanishes from a training set. The model can appear to improve precisely because its mistakes receive less attention. Try changing the error labels in the Observatory.",
      ],
      [
        "The cost of refusal",
        "Abstaining can protect a person from an uncertain automated decision. It can also consign them to a queue no one has funded. Draw the service that takes over after the model says it cannot tell.",
      ],
    ],
    question: "When should a machine decline to decide?",
    debate: "Can artificial intelligence be trusted?",
    cases: [
      [
        "A bounded task can support conditional reliance.",
        "A held-out sample gives a count of errors at a specified threshold. Reproduce this in the Observatory.",
        "Future cases resemble the evaluation population.",
      ],
      [
        "A reliable test can fail to describe deployment.",
        "Changing only the positive population in the experiment can change recall while the model stays fixed.",
        "The simulated shift illustrates a possibility. Its magnitude is chosen.",
      ],
    ],
    limit:
      "Predictive performance alone cannot settle accountability, fairness or the consequences of an error.",
    source: "NIST AI Risk Management Framework 1.0",
    doi: "10.6028/NIST.AI.100-1",
    philosophy: "ethics-ai",
  },
  {
    title: "The Future of Human Intelligence",
    alt: "A staircase climbs through the outline of a human head",
    match: /human|creativ|learn|knowledge/i,
    chapters: [
      [
        "An apprentice watches",
        "A novice once learned by doing the routine cases. Now an assistant resolves them in seconds. The first task left for the novice is the exception that puzzled the machine.",
      ],
      [
        "Practice in reverse",
        "Give a team an answer and ask it to reconstruct the question. Which facts would have been necessary? Which alternatives were ruled out? Reasoning backwards makes a fluent answer easier to interrogate.",
      ],
      [
        "A reserve of skill",
        "An organisation pays for two kinds of time. One produces today’s result. The other keeps tomorrow’s difficult judgement possible. Imagine an annual exercise carried out entirely without recommendations.",
      ],
    ],
    question: "What should people practise even when software is faster?",
    debate: "Will AI replace human expertise?",
    cases: [
      [
        "A repeatable decision may need fewer human steps.",
        "Compare a fixed threshold with individual review of every row in the Observatory. The rule assigns every label.",
        "The decision is well specified and mistakes are affordable.",
      ],
      [
        "Expertise may move to supervision and exception handling.",
        "Parasuraman and Riley describe misuse and disuse of automation, both of which call for judgement about reliance.",
        "Earlier automation studies cannot directly estimate future employment.",
      ],
    ],
    limit: "Task substitution and the disappearance of an occupation require different evidence.",
    source: "Parasuraman & Riley · Humans and Automation",
    doi: "10.1518/001872097778543886",
    philosophy: "bounded-rationality",
  },
  {
    title: "The Invisible Infrastructure of Society",
    alt: "A city cut away to reveal the networks beneath its streets",
    match: /infrastructure|society|resilien|risk/i,
    chapters: [
      [
        "A single receipt",
        "A receipt is evidence of a small agreement among strangers. A clock ordered the events, a network moved the message and a ledger accepted the balance. Lose one and a simple sale becomes a disputed history.",
      ],
      [
        "The second line",
        "Two cables leave a building through different doors. A block away they enter the same conduit. Count routes on a map and you see redundancy. Walk the street and you see a single point of loss.",
      ],
      [
        "After the lights return",
        "Restoring a system starts the harder work of reconciling promises made during the outage. Someone must decide whose request comes first. A recovery queue is a statement of values.",
      ],
    ],
    question: "Which shared dependency would you inspect first?",
    debate: "What makes a connected society resilient?",
    cases: [
      [
        "Independent alternatives preserve service.",
        "Compare both routes in Industry Digital Twins. A working alternate reduces the queue in the payment model.",
        "Capacity must be real and independent of the failed component.",
      ],
      [
        "Safe adaptation can matter more than speed.",
        "Interrupt a safety monitor in the industrial twin. The safety hold removes the alternate’s throughput advantage.",
        "This exercise imposes a safety constraint. Actual decisions need qualified local judgement.",
      ],
    ],
    limit:
      "Engineering guidance supports design choices. The exercise cannot value human harm or resolve competing social priorities.",
    source: "NIST SP 800-160 Vol. 2 Rev. 1",
    doi: "10.6028/NIST.SP.800-160v2r1",
    philosophy: "collective-responsibility",
  },
  {
    title: "The Philosophy of Cybersecurity",
    alt: "A dark keyhole opens into a sunlit labyrinth",
    match: /privacy|philosoph|freedom|security/i,
    chapters: [
      [
        "A key is a question",
        "A door accepts a key. It cannot tell whether the visitor has a good reason to enter. The difference between possession and legitimacy is where a security decision begins.",
      ],
      [
        "The observer’s ledger",
        "A precise access log can defend an innocent visitor. Kept indefinitely, it can also expose a pattern of private meetings. Who is allowed to read the history of the people they protect?",
      ],
      [
        "The forgotten key",
        "Deleting a record removes a future possibility of abuse and a future possibility of redress. Design a retention limit you could defend to both a complainant and the person they accuse.",
      ],
    ],
    question: "What should a system deliberately forget?",
    debate: "Is privacy disappearing?",
    cases: [
      [
        "Combining ordinary records can expose intimate patterns.",
        "Join repeated time stamps with a location roster. A rare shift can identify a visitor without a name.",
        "The observer has access to both records and a distinctive pattern.",
      ],
      [
        "Design choices can narrow the observer’s reach.",
        "This reflection editor can save on the current device without submitting the note to a server.",
        "Local storage still leaves exposure to shared-device access and scripts on the same origin.",
      ],
    ],
    limit: "These mechanisms demonstrate opposing pressures. They do not establish a historical trend.",
    source: "NIST Privacy Framework 1.0",
    doi: "10.6028/NIST.CSWP.01162020",
    philosophy: "privacy",
  },
  {
    title: "The Psychology of Decision-Making",
    alt: "Two winding roads diverge in a landscape of layered hills",
    match: /decision|behavio|psycholog|bias/i,
    chapters: [
      [
        "The first number",
        "Before a forecast appears, write your own estimate. Now reveal the estimate of a trusted colleague. What would persuade you to move halfway towards it?",
      ],
      [
        "A dissenting view",
        "A team can ask for objections after a decision or collect independent answers beforehand. In the first meeting dissent has a social cost. In the second it has a place on the agenda.",
      ],
      [
        "A record before hindsight",
        "Seal the reasons for a decision before its consequences become obvious. When you reopen the record, ask which uncertainty disappeared and which warning you chose to ignore.",
      ],
    ],
    question: "What evidence would change your first estimate?",
    debate: "Can technology improve human judgement?",
    cases: [
      [
        "A visible calculation can expose inconsistent assumptions.",
        "Changing one effectiveness assumption in Boardroom lets two allocations be compared on the same basis.",
        "The chosen model captures the differences that matter.",
      ],
      [
        "A precise number can become an anchor.",
        "Tversky and Kahneman describe how initial values can influence subsequent estimates.",
        "An experimental effect does not establish that every dashboard biases its users.",
      ],
    ],
    limit:
      "Test decision quality against independent outcomes and consider asking for estimates before displaying forecasts.",
    source: "Tversky & Kahneman · Judgement under Uncertainty",
    doi: "10.1126/science.185.4157.1124",
    philosophy: "bounded-rationality",
  },
];
