import type {MatchedMeaning} from './dreamMeanings.js';

// Original evidence-linked thematic lenses. Match groups are distinct; counts are not probabilities.
const RULES=[
  {
    "id": "agency",
    "title": "Choice, agency and boundaries",
    "groups": [
      [
        "coercion",
        "confinement",
        "paralysis",
        "locked-out"
      ],
      [
        "guide",
        "cliff",
        "falling",
        "door",
        "locked-door",
        "house",
        "jumping",
        "rescue"
      ]
    ],
    "symbolic": "The images of limited movement or access alongside a figure, boundary or action may invite reflection on the difference between choosing a direction and having it chosen for you. Consider what actually changed your options in the dream.",
    "spiritual": "These images may be contemplated as a tension between surrender and personal sovereignty. A spiritual reading need not require giving up your own discernment.",
    "question": "Where did you have a choice, and where did that choice change?"
  },
  {
    "id": "passage",
    "title": "Passage and changing direction",
    "groups": [
      [
        "bridge",
        "bridge-broken",
        "cliff",
        "door",
        "locked-door",
        "open-door",
        "beach",
        "canyon"
      ],
      [
        "crossing",
        "ocean-crossing",
        "journey",
        "jumping",
        "falling",
        "return",
        "searching",
        "key",
        "lost",
        "tide"
      ]
    ],
    "symbolic": "A boundary and an action or changing condition appear together. Their relationship can invite reflection on moving between circumstances, pausing, or seeking another route. The outcome matters as much as the boundary.",
    "spiritual": "The passage may be contemplated as an image of transition and discernment, rather than a requirement to cross a threshold or follow a particular path.",
    "question": "Did the boundary open a possibility, interrupt movement or invite you to remain?"
  },
  {
    "id": "connection",
    "title": "Connection and remembered relationships",
    "groups": [
      [
        "family",
        "friend",
        "ancestor",
        "ex",
        "stranger"
      ],
      [
        "gift",
        "phone",
        "letter",
        "house",
        "childhood",
        "return",
        "rescue",
        "water",
        "wedding"
      ]
    ],
    "symbolic": "A relationship image appears alongside a setting, exchange or act of connection. The pairing may invite reflection on what that person means to you, how the interaction unfolded, or how a familiar bond appears in a different setting.",
    "spiritual": "Connection and memory can be contemplated as images of belonging and continuity. The meaning of a particular person belongs to your own experience and cultural or spiritual framework.",
    "question": "What did the relationship contribute to the scene, beyond the presence of the person alone?"
  },
  {
    "id": "orientation",
    "title": "Finding orientation",
    "groups": [
      [
        "lost",
        "searching",
        "blindness",
        "late",
        "locked-out"
      ],
      [
        "maze",
        "map",
        "road",
        "forest",
        "station",
        "train",
        "key",
        "fog",
        "impossible-space",
        "door"
      ]
    ],
    "symbolic": "Difficulty finding a route or gaining access appears beside imagery of navigation or place. One possible focus is the difference between knowing a destination and knowing how to reach it. The dream need not correspond to a specific waking problem.",
    "spiritual": "Finding direction may be contemplated as a process of inquiry, including moments of uncertainty or a change in approach. It need not be interpreted as a hidden instruction.",
    "question": "What were you trying to locate, and what helped or interrupted your progress?"
  },
  {
    "id": "identity",
    "title": "Recognition and changing identity",
    "groups": [
      [
        "mirror",
        "broken-mirror",
        "mask",
        "double",
        "name",
        "clothing"
      ],
      [
        "transformation",
        "childhood",
        "familiar-unfamiliar",
        "stranger",
        "shadow",
        "return",
        "house"
      ]
    ],
    "symbolic": "Images of recognition or appearance sit beside images of difference, memory or change. This can invite reflection on what you recognised and what was unfamiliar, without assigning a hidden identity or personality trait.",
    "spiritual": "Recognition and changing form may serve as metaphors for self-observation and impermanence. Treat the images as invitations to reflect, not revelations of a separate self.",
    "question": "What did you recognise in the dream, and what no longer matched your expectations?"
  },
  {
    "id": "restoration",
    "title": "Refuge and renewal",
    "groups": [
      [
        "desert",
        "storm",
        "fire",
        "volcano",
        "flood",
        "drowning",
        "snow",
        "pursuit"
      ],
      [
        "oasis",
        "garden",
        "rescue",
        "house",
        "cave",
        "clear-water",
        "rainbow",
        "flowers"
      ]
    ],
    "symbolic": "Potentially demanding surroundings appear alongside images that might offer refuge, care or renewal. Notice whether the second image actually provided relief or was simply present; their coexistence can carry several meanings.",
    "spiritual": "The contrast may be contemplated as a rhythm of effort and restoration. It need not imply that distress is a necessary step towards spiritual growth.",
    "question": "Did you find relief in the scene, or were the two conditions present at the same time?"
  },
  {
    "id": "expression",
    "title": "Expression and being understood",
    "groups": [
      [
        "voice",
        "music",
        "music-performance",
        "phone",
        "letter",
        "book",
        "teeth-loss"
      ],
      [
        "friend",
        "family",
        "stranger",
        "school",
        "mask",
        "hands",
        "name"
      ]
    ],
    "symbolic": "Communication or expression appears alongside people, roles or identity. Consider whether you were heard, understood, observing, or simply expressing something for yourself.",
    "spiritual": "Expression can be contemplated as a relationship between inner experience and what is shared. The imagery is not proof of communication outside the dream.",
    "question": "What were you expressing or receiving, and was the communication successful?"
  },
  {
    "id": "awareness",
    "title": "Awareness and unusual experience",
    "groups": [
      [
        "lucidity",
        "false-awakening",
        "paralysis"
      ],
      [
        "flight",
        "space",
        "double",
        "transformation",
        "breathing-underwater",
        "impossible-space"
      ]
    ],
    "symbolic": "Awareness or an unusual sleep experience appears alongside imagery that departs from ordinary waking conditions. The distinction between observing the dream and influencing it may be useful.",
    "spiritual": "These images can invite contemplation of awareness itself. They do not establish a separate realm, external presence or unusual physical ability.",
    "question": "Did noticing the unusual experience change your relationship to the scene?"
  }
];
const SPECIFIC=new Set(["clear-water","dirty-water","ocean-depth","flood","drowning","breathing-underwater","ocean-crossing","crossing","teeth-loss","broken-mirror","window-broken","locked-door","open-door","locked-out","bridge-broken","exam-unprepared","familiar-unfamiliar","lost-object","clock-broken","impossible-space","false-awakening","lucidity","paralysis","transformation","time-travel","coercion","confinement","guide","rescue","recurrence"]);

export function focusedThemes(matches:readonly MatchedMeaning[]){
 const byId=new Map(matches.map(m=>[m.entry.id,m]));
 const themes=RULES.flatMap(rule=>{
  const groups=rule.groups.map(group=>group.flatMap(id=>{const match=byId.get(id);return match?[match]:[];}));
  if(groups.some(group=>!group.length))return [];
  const evidence=[...new Map(groups.flat().map(m=>[m.entry.id,m])).values()].sort((a,b)=>a.index-b.index).map(m=>({id:m.entry.id,title:m.entry.title,wording:m.evidence[0]??m.entry.title}));
  if(evidence.length<2)return [];
  return [{id:rule.id,title:rule.title,symbolic:rule.symbolic,spiritual:rule.spiritual,question:rule.question,evidence}];
 });
 return themes.sort((a,b)=>b.evidence.length-a.evidence.length||a.id.localeCompare(b.id)).slice(0,3);
}

export function prioritizeMeanings(matches:readonly MatchedMeaning[]){
 return matches.slice().sort((a,b)=>Number(SPECIFIC.has(b.entry.id))-Number(SPECIFIC.has(a.entry.id))||a.index-b.index||a.entry.id.localeCompare(b.entry.id));
}
