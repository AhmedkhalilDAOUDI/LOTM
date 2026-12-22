// The words of The Ninth Bell and of the people of Lundback.
export const LEADS = {
  "rail": {
    "name": "The railway",
    "ids": [
      "counterfoil",
      "porter"
    ],
    "riddle": "What platform was cut into the unaltered counterfoil?",
    "options": [
      "Platform VIII",
      "Platform IX",
      "Platform XI"
    ],
    "answer": 1
  },
  "ink": {
    "name": "The manuscript",
    "ids": [
      "page",
      "proof"
    ],
    "riddle": "Set the returned address the same way the bindery press did.",
    "options": [
      "Low Veil Stairs",
      "Vale Lower Station",
      "Low Vail Street"
    ],
    "answer": 0
  },
  "tide": {
    "name": "The harbor",
    "ids": [
      "salvage",
      "sounding"
    ],
    "riddle": "Which water do you cross on?",
    "options": [
      "Rising water, with the flood",
      "Still water, at the turn",
      "Falling water, against the chain"
    ],
    "answer": 2
  }
};
export const WIRE = "K17";
export const TIMES = [
  "8.14",
  "8.21",
  "8.35"
];
export const CARBONS = [
  {
    "wire": "K71",
    "at": [
      "8.14",
      "8.21",
      "8.35"
    ],
    "reason": "The last two digits are transposed. That circuit records when the lamps went out."
  },
  {
    "wire": "K17",
    "at": [
      "8.14",
      "8.21",
      "8.35"
    ]
  },
  {
    "wire": "K17",
    "at": [
      "8.14",
      "8.27",
      "8.35"
    ],
    "reason": "The middle group is six minutes late. This is the later test sheet."
  }
];
export const EVIDENCE = {
  "counterfoil": [
    "Original counterfoil",
    "Ink says VIII. The punch went through the card first, an I followed by an X. A different hand has initialled every correction with a little square."
  ],
  "porter": [
    "The porter’s coat",
    "The left pocket is soaked, the right one dry. Inside the dry one lies a luggage check for a green case, stamped PLATFORM IX. Its return half is still attached."
  ],
  "page": [
    "Fors’s missing line",
    "“No street above it. Two lamps below. Walk down, not across.” Fors has underlined two words she says she never wrote. Low Veil."
  ],
  "proof": [
    "The bindery proof",
    "A square replaces the author’s initials. The loose type reads SRIATS LIEV WOL. On the back someone has tried to buy the entire edition."
  ],
  "salvage": [
    "Alger’s sounding sheet",
    "Eight strokes for height. At the ninth, the chain pulls away from the quay. “The landing only holds on the ebb. Check the weed before you put your weight on it.”"
  ],
  "sounding": [
    "The wet chain",
    "The upper links have dried. Below the ninth notch the weeds lean out to open water. The river is falling away from the landing."
  ],
  "ticket": [
    "The green case · seal 41",
    "M. Vale, East Lamp. The only coupling fork for handwheel 6B lies under unbroken red wax, sealed at 7.40 pm by the transfer clerk. A school exercise in the lining reads “The last group was twice the first.”"
  ],
  "station": [
    "The flood station · 6B",
    "“Handwheel 6B cannot engage without its fork. Wire control independent.” Three groups of teeth run from shortest to longest. The pen has stopped. Someone scratched “One pull for the living, two for the ferryman” into the enamel."
  ],
  "archive": [
    "The register · 8.14 to 8.35 pm",
    "“Nine lifts by hand. H. Rill, ferryman. Nine shillings.” Rill’s thumbprint is in the pay column. A square stamp covers the order number. Nine addresses have been struck through as vacant, Mara Vale’s among them."
  ],
  "pin": [
    "The impossible entry",
    "The only fork for handwheel 6B was under seal by 7.40. Rill could not have cranked it at 8.14. The thumbprint proves he took payment. What did he actually do?"
  ],
  "trace": [
    "The recorder strip",
    "Two, three, four. The pen writes WIRE • K17 at 8.14, 8.21 and 8.35. Nine lifts. Whose line was K17?"
  ],
  "order": [
    "Carbon order K17",
    "Cinderwater Estates ordered the nine lifts by wire. A vacant lot passes to the company at dawn. Each tenant can stop a sale with a signed claim, but the company receives a copy with their forwarding address."
  ],
  "ferryman": [
    "A fare paid backwards",
    "Rill’s fare roll lists nine trips out of Low Veil, one shilling each. “I only took money so they would have to enter the passengers in a book.” He offers to carry a second copy of the report."
  ],
  "consent": [
    "A letter behind the atlas",
    "“Print my name. They took my house.” Below, another hand has written “Please don’t print ours. We have moved twice already.” Enclosed are instructions for a sealed claim at the night court."
  ],
  "xio": [
    "Xio’s deposition",
    "Xio has a cast of the clerk’s seal. Its tiny chipped square matches the wax in the transfer office. She offers to lodge a sworn copy before the morning sale."
  ],
  "fors": [
    "Fors’s offcut",
    "Holding the proof to the lamp reveals the square seal of Cinderwater Estates. Fors kept a second impression. She knows another printer who will take it."
  ],
  "alger": [
    "Alger’s watch log",
    "The tender took on nine people, one at a time. Alger has already found berths for anyone who needs to leave before the first edition."
  ],
  "resolved": [
    "The morning edition",
    "The press has accepted your account. Read the published edition in your casebook."
  ]
};
export const ENDINGS = {
  "public": [
    "The missing names returned",
    "The Evening Post prints the sluice ledger and names the people it erased. Mara signs the proof herself. By the next tide, the claim window has nine new names and someone waiting at each one."
  ],
  "protected": [
    "The stairs stay unmarked",
    "The Evening Post prints the paid sluice openings without the tenants’ names. Mara keeps the original ledger. Now the porter leaves one seat blank and the quay light on, for those who mean to come home quietly."
  ]
};
export const PAGES = {
  "rail": {
    "title": "Railway",
    "source": "Xio Derecha · Railway Arch",
    "mark": "I",
    "text": "The porter says no one got off. Start with the station’s paperwork.",
    "hint": "Look by the west pillar, then check where the porter left his coat."
  },
  "ink": {
    "title": "Manuscript",
    "source": "Fors Wall · Café Wren",
    "mark": "II",
    "text": "Something found its way into Fors’s draft. Compare what she wrote with what the bindery printed.",
    "hint": "Find Fors’s page at Café Wren and the blue proof inside Cinderwater Bindery."
  },
  "tide": {
    "title": "Waterfront",
    "source": "Alger Wilson · Cinderwater Quay",
    "mark": "III",
    "text": "Alger’s tender drew more water than it should have. The quay has its own record of what happened.",
    "hint": "Start at the tide gauge, then walk out along the dock to the wet chain."
  },
  "below": {
    "title": "Low Veil",
    "source": "Below Cinderwater Quay",
    "mark": "IV",
    "text": "Someone wanted this street left off the map. Find the people the city stopped counting.",
    "hint": "The Transfer Office, Flood Station and Municipal Archive each hold a piece of the story."
  }
};
export const WITNESS = {
  "xio": [
    "Xio Derecha",
    "The witness inquiry",
    "“The porter swears he’s had no passenger since eight. Ask him about the green case, not the woman. People are less inclined to lie about luggage.”",
    "“I’ve marked the time in the margin. The clerk’s original counterfoil is beside the west pillar; check the cut, not the fresh ink.”",
    "“The porter has gone for tea. His coat’s at the east pillar; he left a claim ticket in the pocket. I’ll come back once he’s had a chance to be frightened in private.”"
  ],
  "fors": [
    "Fors Wall",
    "The missing line",
    "“I was writing about a woman with a green case. Then I looked up, and she was standing in the rain. Please read the page before I decide it’s a good ending.”",
    "“I left the draft at Café Wren. If you want to know what the address actually says, take a look at the blue proof at the bindery.”",
    "“No, I didn’t invent the stairs. I tried to take them out and the page turned itself over. The bindery still has the clean impression.”"
  ],
  "alger": [
    "Alger Wilson",
    "Soundings at Cinderwater",
    "“Nobody booked a crossing. Something still made my tender sit lower in the water. Check the sounding sheet by the quay gauge, then the chain out on the dock.”",
    "“The marks on the sheet are what I thought I’d find. The river weeds on the chain are what I actually found. If they point out, not in, try the stone wall on the north side of the dock.”",
    "“I’ve left the sounding sheet by the gauge. If you come after I’ve gone, check the chain first. The water owes no one an explanation.”"
  ]
};
export const FILMS = {
  "arrival": [
    [
      0,
      "Cinderwater station   ·   Last train"
    ],
    [
      2.5,
      "“Has my sister come down yet? She had the other half.”"
    ],
    [
      6,
      "Porter   /   “Miss? Your luggage check…”"
    ]
  ],
  "public": [
    [
      0,
      "Mara   /   “Leave a little room after my name.”"
    ],
    [
      3.3,
      "“My sister might yet put hers there.”"
    ]
  ],
  "protected": [
    [
      0,
      "Mara   /   “Leave the lamp burning at the quay.”"
    ],
    [
      3.3,
      "“She’ll know which way to come.”"
    ]
  ]
};
export const CHATS = {
  "anselm": [
    "Father Anselm",
    "Saint Vey’s nave",
    "There’s a place in the front pew if you need to get out of the rain.",
    [
      "Ask when the bells stop.",
      "The last rope is pulled before the clock marks nine. Anything after that is not part of our service.",
      "End of the evening service"
    ],
    [
      "Leave him to his prayers.",
      "Of course. The side aisle stays open.",
      "A candle beside the altar"
    ]
  ],
  "cassian": [
    "Brother Cassian",
    "Saint Vey’s nave",
    "I’m putting away the service books. The gentleman on the right likes the quiet.",
    [
      "Ask about the gentleman.",
      "He visits without giving a name to the verger. He always leaves the pew as he found it.",
      "An unmarked place"
    ],
    [
      "Ask to sit.",
      "Take any empty pew from the central aisle.",
      "The open pew"
    ]
  ],
  "dunn": [
    "Dunn Smith",
    "Nighthawks captain",
    "When a witness tells you a strange story, write down their exact words before you decide what they meant.",
    [
      "Ask about the patrol.",
      "They take the long way back. It’s easier to notice an extra light if you’ve counted every one on the way out.",
      "The captain’s patrol rule"
    ],
    [
      "Ask about the music.",
      "That would be Daly’s doing. I’m told I’m not quite as hopeless as I used to be.",
      "A dance after rounds"
    ]
  ],
  "daly": [
    "Daly Simone",
    "Spirit medium",
    "I can hear the feet on the other side of the chapel door. One pair has been standing there considerably longer than the rest.",
    [
      "Offer to check the door.",
      "Don’t disturb whoever’s waiting yet. Open it when the steps stop, not when they start.",
      "Footsteps at the chapel"
    ],
    [
      "Ask for a dance.",
      "I think the captain still owes me this one. Catch us after the next round; the rain won’t stop us.",
      "A promise after rounds"
    ]
  ],
  "audrey": [
    "Audrey Hall",
    "Brassmarket",
    "That young man has let three trams go by. What did you notice about him?",
    [
      "He keeps counting his fare.",
      "You counted too, or you couldn’t have known. Perhaps we could ask him to change a coin. That would give him a reason to speak.",
      "A way of asking for help"
    ],
    [
      "He never looks at the tracks.",
      "Exactly. He watches the reflection in the florist’s window. Let’s leave these roses here and give him a little privacy.",
      "The florist’s window"
    ]
  ],
  "alger": [
    "Alger Wilson",
    "Cinderwater pilot",
    "Before I tell you when the river turns, tell me what you heard when the bell stopped.",
    [
      "A chain dragging.",
      "Then the barge has swung round. Look under the brass plate. That fresh notch was dry ten minutes ago.",
      "Tide turning on the ninth notch"
    ],
    [
      "Only running water.",
      "From the drain or the river? If you can still hear the drain from here, you have time to cross.",
      "The sound of the outfall"
    ]
  ],
  "klein": [
    "Klein Moretti",
    "Saint Vey’s square",
    "My hat has collected a ticket and a halfpenny. I was rather hoping for a little more in the way of supper.",
    [
      "Examine the ticket.",
      "The punch has cut out a tiny staircase. He tips the hat. For an instant the steps continue down inside it.",
      "A stair-shaped ticket punch"
    ],
    [
      "Offer to toss the coin.",
      "“Heads, we split a bun.” The coin lands on its edge. He sighs. “Two buns, then.”",
      "A standing halfpenny"
    ]
  ],
  "xio": [
    "Xio Derecha",
    "Witness inquiry",
    "The driver says he crossed at eight. The porter swears he heard nine. What can we check now?",
    [
      "The fresh wheel track.",
      "Good. It cuts across the chalk line the lampman lays at eight. Now find out who paid for a crossing last night.",
      "White chalk on the rim"
    ],
    [
      "Which man looks nervous.",
      "You’d arrest half the city. Come here. See how the chalk sticks to the wet rim? That’s something I can put in a report.",
      "A correction in the margin"
    ]
  ],
  "fors": [
    "Fors Wall",
    "Field notes",
    "I’ve written myself into a corner again. If you had to leave this street in one sentence, how would you do it?",
    [
      "Turn the last page.",
      "“Oh, that’s economical.” She folds the cover shut. From the brickwork behind her comes the scratch of another pen.",
      "A room between sentences"
    ],
    [
      "Wait for the rain to stop.",
      "“A serial, then. That could keep me in rent for years.” She makes a note on the flyleaf.",
      "An inexhaustible serial"
    ]
  ],
  "derrick": [
    "Derrick Berg",
    "Lantern Row",
    "There are marks on the stones. Where should I hold the light?",
    [
      "Low, across the ground.",
      "There. Three steps for a pair of boots. Someone carried a third shoe all the way to the lamp.",
      "Three wet soles"
    ],
    [
      "High, so others can see.",
      "I’ll keep it here a little longer. It is easier to come home when you can see the person waiting.",
      "A light held high"
    ]
  ],
  "leonard": [
    "Leonard Mitchell",
    "Under the railway",
    "[A bell sounds. A fainter note follows.] I had a perfectly good ending for that verse until the railway interrupted.",
    [
      "The echo came first.",
      "“Tomorrow knocks on yesterday’s door.” There, you’ve earned half the royalties. Listen again under the arch.",
      "An echo before the stroke"
    ],
    [
      "I only heard a train.",
      "Probably for the best. The last man who encouraged me had to listen to fourteen stanzas.",
      "An unfinished sonnet"
    ]
  ],
  "emlyn": [
    "Emlyn White",
    "Morrow Terrace",
    "A shop assistant had the nerve to call this dress a factory piece. Tell me what you see at the cuff.",
    [
      "Two rows of hand stitching.",
      "Finally. Look at the lining. Silk laid over tissue, so the porcelain never rubs against a seam. I replaced it myself.",
      "A silk-lined collar"
    ],
    [
      "A rather expensive sleeve.",
      "That was the inexpensive part. The correct thread took six weeks to find. Kindly keep your umbrella away from her.",
      "Six weeks for one thread"
    ]
  ],
  "cattleya": [
    "Cattleya",
    "Harbor survey",
    "Two bearings, one lamp. Which mark would you trust on this chart?",
    [
      "The fixed light on the bridge.",
      "Use that as your origin. Now turn the disc. The mark beyond it lies on dry land, although the lamp is moving with the tide.",
      "A bearing on dry land"
    ],
    [
      "The reflection in the water.",
      "You’ve measured the current. Useful, but the chart is still wrong. Watch the point that stays still when the water turns.",
      "A drift in the chart"
    ]
  ],
  "merlin": [
    "Merlin Hermes",
    "Evening Post",
    "One tooth left on the brass wheel. Enough for a small wish, if you’re quick.",
    [
      "A dry walk to the corner",
      "There. Seven seconds. Mind the water already in your boots.",
      "A dry scrap of the Evening Post"
    ],
    [
      "Let the little bird sing again",
      "I can lend it a few notes. Hold the lid open.",
      "The wren’s refrain"
    ]
  ],
  "gehrman": [
    "Gehrman Sparrow",
    "Café Wren",
    "He lowers his cup just enough to look over its rim. “Which way to the last boat?”",
    [
      "Trace the river bend",
      "He marks a second landing on a folded napkin. “That one. Don’t wait at the lights.”",
      "The vanished landing"
    ],
    [
      "Tell him the time",
      "“Then there’s still time for coffee.” He makes a mark on the misted glass without taking his gloves off.",
      "A departure scratched in glass"
    ]
  ],
  "dwayne": [
    "Dwayne Dantès",
    "Cathedral steps",
    "My ticket is dated tomorrow. The canon says the bell has already counted that day. May I leave it with you?",
    [
      "Take the ticket",
      "He inclines his head and slips a piece of blue card into your notebook. It is still warm.",
      "Blue ticket for tomorrow"
    ],
    [
      "Ask him to ring for a porter",
      "He lifts two fingers. A small bell answers from behind the iron doors.",
      "A porter’s double call"
    ]
  ],
  "tess": [
    "Tess Finch",
    "Evening Post",
    "I was setting the births column when a whole line of type fell out. Look at the letters on the back.",
    [
      "Read them backwards",
      "“Stairs below the black tide.” Strange address for a newborn. Keep the proof.",
      "Reversed printer’s proof"
    ],
    [
      "Ask about the child",
      "A girl. Both parents put down the same address, and the surveyor says they’re both lying.",
      "Notice of birth"
    ]
  ],
  "bram": [
    "Bram Vale",
    "Coffee roaster",
    "A night shift in a cup. What are we keeping you awake for?",
    [
      "The early train",
      "Chicory, then. Your ticket says platform eight, but ask the porter which one he remembers.",
      "A punched tram ticket"
    ],
    [
      "The last bell",
      "Here. Leave a spoon in it. The coffee ripples once for each stroke you can’t hear.",
      "A bent silver spoon"
    ]
  ],
  "marr": [
    "Canon Marr",
    "Saint Vey’s",
    "I have a blank bar of music between the eighth stroke and the silence. What would you put there?",
    [
      "A rest",
      "Then we shall let the river take that bar. See how the ink runs towards it.",
      "A bar of silent music"
    ],
    [
      "A second voice",
      "Sing this low note against the bell. The answer comes from behind the doors.",
      "Bass part in brown ink"
    ]
  ],
  "eda": [
    "Eda Rill",
    "Night watch",
    "I counted every lamp from here to the quay. Thirteen out, fourteen home. Which goes in the book?",
    [
      "Write down both walks",
      "A witness at last. Put your initials here, beside mine.",
      "Countersigned patrol log"
    ],
    [
      "Check the side lane",
      "Mind the wall behind me. If you see a lit room, don’t step through. I’ve only one key.",
      "A rubbing of a key"
    ]
  ],
  "hester": [
    "Hester Grew",
    "Seamstress",
    "I had enough lining left for one more pocket. When I finished sewing, there was something in it.",
    [
      "Ask for the lining",
      "Hold it to the light. Those stitches make a river bend, just as it was before the flood.",
      "Silk map of the old bank"
    ],
    [
      "Ask for the contents",
      "My own thimble, with my mother’s name under the rim. She never took up sewing.",
      "A warm pewter thimble"
    ]
  ],
  "ivo": [
    "Ivo Pike",
    "Letter carrier",
    "An envelope with no stamp and a perfectly good postmark. Do I send it on?",
    [
      "Deliver it",
      "Then I’ll try the box by the square. Take the counterfoil. I’d rather someone else had the date.",
      "Tomorrow’s postmark"
    ],
    [
      "Return it",
      "That will save me a journey. It’s addressed in my own hand.",
      "A red return slip"
    ]
  ],
  "nell": [
    "Nell Wick",
    "Dispensing chemist",
    "The flood took my labels. I know the violet bottles by scent, but the green ones hum. Help me sort them?",
    [
      "Group by pitch",
      "A whole octave. And this little green stopper gives us the missing note.",
      "Humming bottle stopper"
    ],
    [
      "Group by glassmaker",
      "All from the same furnace. Except that one. It bears the stamp of a works that burned down.",
      "Glassmaker’s seal"
    ]
  ],
  "garr": [
    "Garr Denne",
    "Foundry foreman",
    "Someone ordered a casting the exact weight of a bell, then asked us to leave out the clapper.",
    [
      "Check the weight",
      "Eight hundredweight going in. Nine coming out. I watched the scale myself.",
      "A smudged weighbridge chit"
    ],
    [
      "Check the pattern",
      "No seam, no place for a rope. Maybe it’s a mould for a very large silence.",
      "A wax impression"
    ]
  ],
  "sela": [
    "Sela Reed",
    "Municipal lamplighter",
    "One mantle burns cold to the touch. Shall I turn it up or shade it?",
    [
      "Turn it up",
      "There. A double shadow under every pot on the sill. I’ll put it out before morning.",
      "A sliver of mica"
    ],
    [
      "Shade it",
      "Better. In a dim street a lit window tells you who is still waiting.",
      "A square of lampblack"
    ]
  ],
  // what people say in a particular place, or once something has been looked into
  "audrey:shelter": ["Audrey Hall", "Night shelter", "The blanket on the end is still damp. Would you help me decide which one to hang by the stove?", ["Put the wettest one nearest the heat.", "Let’s leave a little room around it. We only have the one dry corner.", "The shelter blanket"], ["Leave the dry one by the door.", "For the next person through, yes. I’ll fold it so they know it’s for them.", "A blanket left for a stranger"]],
  "emlyn:dispensary": ["Emlyn White", "St Hilda’s Infirmary", "“It’s a standing order. I pay for the bottles the ward can’t afford, and the matron leaves me this one parcel.”", ["Ask what’s in it.", "“Something you’d call medicine and I’d call a perfectly adequate supper. Leave the string tied, would you?”", "A discreet collection"], ["Ask about the ward.", "“Three beds, and a fourth they keep empty until the rain starts. Tell the matron it’s paid for.”", "The fourth bed"]],
  "dwayne:nave": ["Dwayne Dantès", "Saint Vey’s nave", "Please sit, if you like. It is surprisingly difficult to find a quiet room in this city.", ["Ask what brought him here.", "The last bell. I wanted to hear how it sounded from the other side of the doors.", "Dwayne in the second pew"], ["Sit without asking.", "He sets the hat across his knees. For a moment neither of you speaks.", "A quiet minute at Saint Vey’s"]],
  "xio:ingots": ["Xio Derecha", "A / INGOTS", "Six casts on the ledger, seven on the receipt, and the scale checks out. I’ll ask who countersigned the receipt.", ["Compare the manifest and the receipt.", "Use the number on the original ledger. The receipt may have been changed after loading.", "The seventh cast"], ["Check the scale first.", "Exactly. Leave the test weight in the middle of the plate. If it balances, the discrepancy is on paper.", "The balance test"]],
  "xio:post": ["Xio Derecha", "Dispatch inquiry", "You found nine seal numbers for eight bags. Let me see the original tally.", ["Show her the dispatch mark.", "Good. I’ll reinterview the porter before I change the report. It’s evidence of a ninth seal, not a ninth bag.", "Nine seals, eight bags"], ["Suggest there was a ninth bag.", "Possibly. But let’s not write a conclusion before we find a receipt for it.", "Request for the original receipt"]]
};
// Things that can be looked at outside the case: place, title, what is seen; then, where something can be done, the label, what follows, and the label that undoes it.
export const SIGHTS = {
  slate: ['St Hilda’s Infirmary', 'Ward slate', 'Three names, three beds. The matron keeps the fourth free for people brought in from the viaduct.'],
  dispensary: ['St Hilda’s Infirmary', 'Dispensary ledger', 'Bottles for the fever ward and one sealed parcel, collected by Mr White. No address is written beneath his name.'],
  tenants: ['Morrow Terrace · No. 12', 'Landlady’s ledger', 'Two tenants signed in before the storm. Someone has entered a third name in the rain-smudged margin.'],
  basket: ['Morrow Terrace · No. 6', 'Mending basket', 'Three lengths of black thread. One is knotted around an ironworks pay token. On the back, someone has scratched the letter A.'],
  vent: ['St Orla’s Night Shelter', 'Iron stove', 'The old iron stove draws through a narrow vent. Someone has left dry kindling beside it.', 'Open the air vent', 'The coals catch. Warm light spreads over the benches.', 'Close the air vent'],
  press: ['Cinderwater Bindery', 'Bindery press', 'A loose blue waybill lies between the brass plates. The bottom line has not taken the ink.', 'Pull the press lever', 'You press the sheet. The new impression reads: “Return to sender, Low Veil Stairs.”', 'Raise the press'],
  hatch: ['Post Office', 'Dispatch hatch', 'The afternoon bags have gone. There is a little brass bell under the dispatch slot.', 'Ring for dispatch', 'A shutter opens. The outgoing tally shows eight bags, but nine seal numbers.', 'Reset the hatch'],
  receipts: ['A / INGOTS', 'Receiving ledger', 'Yesterday’s marks are still chalked on the desk beside the receiving ledger.', 'Read the manifest', 'Six casts came in. The final receipt was stamped for seven. Xio may want the ledger and the scale reading together.'],
  balance: ['A / INGOTS', 'Ingot balance', 'A certified test weight is sitting beside the loading scale.', 'Check the balance', 'The test weight balances exactly. A zero error doesn’t explain the seventh cast.'],
};
