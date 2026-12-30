import { embodiedFlight, contextualOccurrence, contextualReflections, recurringWording } from './contextualCues.js';
import { dreamNarrative } from './dreamNarrative.js';
// Original offline interpretive reference. These are possible symbolic readings,
// not universal meanings, clinical findings, predictions or quotations from books.
export interface MeaningEntry {
 id:string; title:string; terms:readonly string[]; symbolic:string; spiritual:string; question:string;
}
const entry=(id:string,title:string,terms:readonly string[],symbolic:string,spiritual:string,question:string):MeaningEntry=>({id,title,terms,symbolic,spiritual,question});
export const DREAM_MEANINGS:readonly MeaningEntry[]=[
 entry('water','Water',['water','river','ocean','sea','lake','rain','waves','wave','flood'],'Water can represent the emotional life, memories or experiences that are difficult to put into words. Still water may suggest space to reflect; turbulent water may evoke overwhelm or change.','In a spiritual reading, water may be a metaphor for renewal, cleansing or the depths of awareness.','What was your relationship with the water: observing, entering, crossing or being carried by it?'),
 entry('forest','Forest',['forest','forrest','woods','woodland','jungle'],'A forest can represent unfamiliar territory, uncertainty, growth or a journey without a clear route. The way through matters more than the setting alone.','A forest may be read as a threshold between familiar life and inner discovery.','Did the forest feel inviting, protective, confusing or threatening?'),
 entry('witch','Witch or magical figure',['witch','witches','sorceress','sorcerer','wizard'],'A magical figure can embody unfamiliar power, knowledge, authority or a relationship with someone whose intentions are uncertain. The figure is not necessarily benevolent or malevolent.','As an archetypal image, a magical figure can invite reflection on transformation, intuition or the unknown. It does not establish the presence of a supernatural being.','What did this figure do, and how much choice did you have around them?'),
 entry('cliff','Cliff or precipice',['cliff','cliffs','precipice','ledge'],'A cliff can suggest a threshold, a decision with consequences, exposure or uncertainty about what comes next. Being taken to an edge differs from choosing to approach it.','A cliff may symbolise the edge of the familiar and a transition into uncertainty.','Were you approaching the edge willingly, or did circumstances bring you there?'),
 entry('falling','Falling',['falling','fell','plunged','plunging','tumbled','dropped'],'Falling can reflect instability, surrender or a sudden change in control. An accidental fall, an intentional leap and being pushed carry different possible meanings.','Falling may be read as an image of surrender or the loosening of a familiar sense of control.','What caused the fall, and what happened when you reached the bottom?'),
 entry('confinement','Enclosure or confinement',['box','boxes','cardboard box','cage','locked room','trapped','locked inside','sealed inside','coffin'],'An enclosure can suggest boundaries, protection, limitation, secrecy or having too little room to act. Whether you chose to enter or were enclosed changes the reading.','An enclosure may serve as a metaphor for retreat or an obstacle to growth; it is not a prediction of harm.','Did the enclosure feel safe, restrictive, unfamiliar or something else?'),
 entry('guide','Being led or guided',['leading me','led me','leads me','guided me','guiding me','i followed','showed me the way'],'Following someone may reflect trust, reliance, curiosity or uncertainty about whose direction to take. The actions of the guide provide the strongest context.','A guide may be treated as an archetype of learning or inner direction, not proof of an external guide.','Did you trust the direction you were being taken?'),
 entry('coercion','Being pushed or forced',['pushed me','pushes me','forced me','shoved me'],'Being forced can evoke a loss of agency, an unwanted change or difficulty establishing a boundary. It matters that the action comes from someone else.','This image may invite reflection on reclaiming choice rather than surrendering to another person’s interpretation.','Where in the dream did your freedom to choose change?'),
 entry('family','Family or child',['son','daughter','child','children','baby','mother','father','mum','dad','brother','sister','family'],'Family figures may evoke connection, care, responsibility, memories or personal qualities associated with that person. They may also simply represent the person themselves.','Family imagery can be a metaphor for belonging and continuity across generations.','What does this person mean to you, and what were they doing in the dream?'),
 entry('blue','Blue',['blue','azure','indigo'],'Blue may evoke stillness, depth, sadness, distance or clarity. Its shade and personal associations matter.','Blue is sometimes used as a metaphor for contemplation or spacious awareness.','Was the blue comforting, cold, vivid or muted?'),
 entry('gold','Gold',['gold','golden'],'Gold may evoke value, warmth, achievement, something treasured or something difficult to attain.','Gold can serve as a metaphor for illumination, worth or a sense of sacredness.','What was golden, and what feeling did that colour carry for you?'),
 entry('night','Night or darkness',['night','darkness','dark'],'Night can suggest uncertainty, privacy, rest or things not yet understood. Darkness is not inherently negative.','Night can represent contemplation or a passage through the unknown.','Could you see where you were going, and how did the darkness affect the scene?'),
 entry('light','Light or sun',['light','sun','sunlight','glow','radiant','beam'],'Light can suggest visibility, recognition, warmth or discovery. A harsh light may feel exposing instead.','Light may be a metaphor for insight or awareness, without implying a revelation from outside yourself.','What did the light reveal or change?'),
 entry('bridge','Bridge',['bridge','bridges','walkway'],'A bridge may represent connection, transition or an attempt to move between situations. Its condition and whether you cross it matter.','A bridge may symbolise passage between states of awareness.','What was on each side, and did you reach the other?'),
 entry('door','Door or portal',['door','doors','portal','gate','entrance'],'A doorway may suggest opportunity, access, boundaries or a decision about what to enter or leave.','A doorway can be an image of initiation or passage into a new perspective.','Was it open, closed, locked or inviting?'),
 entry('house','House or room',['house','home','room','hallway','basement','attic'],'A house can represent familiar life, personal space, memories or parts of identity. Unfamiliar rooms may evoke unexplored possibilities.','A house may be a metaphor for the inner world.','Which part of the house stood out, and did it feel like yours?'),
 entry('flight','Flying',['flying','flew','soared','floating in the air','floating above','floated above','levitating','soaring'],'Flight can evoke freedom, escape, perspective or difficulty staying grounded. The ability to steer changes the meaning.','Flight may be read as a metaphor for expansion or release.','Could you control your flight, and did you want to land?'),
 entry('pursuit','Being chased',['chased','running from','hunted','pursued'],'Pursuit can evoke pressure, avoidance or a conflict that feels difficult to face. The pursuer and your response matter.','A pursuit may be a symbolic invitation to consider what remains unresolved.','What were you moving away from, and could you stop?'),
 entry('teeth','Teeth',['teeth','tooth'],'Teeth can evoke vulnerability, appearance, speech or worries about change. They can also reflect ordinary bodily sensations.','Teeth may be a metaphor for expression or personal strength.','What happened to the teeth, and how did you react?'),
 entry('death','Death or ending',['death','dead','dying','funeral','grave'],'Death imagery can evoke endings, grief, change or remembered relationships. It is not a prediction of literal death.','An ending may be a metaphor for transition or renewal.','What was ending or changing in the dream, if anything?'),
 entry('snake','Snake',['snake','snakes','serpent'],'Snakes may evoke danger, caution, fascination or renewal. The same image can carry opposite meanings depending on the encounter.','A snake can symbolise transformation through the image of shedding a skin.','Was the snake threatening, observing, escaping or simply present?'),
 entry('dog','Dog',['dog','dogs','puppy'],'Dogs may evoke loyalty, companionship, protection or unease, depending on your experience with them.','A dog may be an archetypal image of companionship or guardianship.','Was the dog familiar, and what was its behaviour?'),
 entry('bird','Bird',['bird','birds','eagle','eagles','owl','owls'],'Birds can evoke freedom, observation, distance or communication. A trapped bird differs from a bird in flight.','A bird may symbolise a wider perspective or movement between places.','What was the bird doing, and did you interact with it?'),
 entry('mirror','Mirror',['mirror','mirrors','reflection'],'A mirror can evoke self-image, recognition, difference or the way you think others see you.','A mirror may invite contemplation of identity or self-awareness.','Did you recognise what appeared in the mirror?'),
 entry('fire','Fire',['fire','flame','flames','burning','blaze'],'Fire can evoke energy, anger, warmth, destruction or change. A hearth differs from a fire that threatens a home.','Fire can be read as a metaphor for renewal or transformation.','What was burning, and did the fire help or threaten you?'),
 entry('vehicle','Vehicle',['car','van','train','bus','plane','boat'],'Vehicles may represent movement through circumstances, direction or independence. The person steering often matters.','A vehicle may symbolise a journey or the way you approach change.','Who was driving, and did you know the destination?'),
 entry('road','Road or path',['road','path','highway','trail'],'A path may evoke direction, decisions or the feeling of having a route to follow. Obstacles may change the experience.','A path may be read as a metaphor for a personal journey.','Did you choose the path, and where did it lead?'),
 entry('mountain','Mountain',['mountain','mountains','summit','peak'],'Mountains may evoke challenge, aspiration, distance or a sense of perspective. The climb and the view are distinct images.','A mountain can symbolise striving or contemplation.','Were you climbing, descending or looking at it from afar?'),
 entry('storm','Storm',['storm','thunder','lightning','cyclone'],'Storms may evoke disruption, heightened emotion or uncertainty beyond your control. Shelter may change the experience.','A storm may be a metaphor for transition or upheaval.','Were you inside the storm or watching it from safety?'),
 entry('key','Key',['key','keys'],'Keys may evoke access, possibility, responsibility or something that is difficult to reach.','A key may symbolise discovery or an opening in your understanding.','What did the key open, or what did you hope it would open?'),
 entry('stairs','Stairs',['stairs','staircase','ladder'],'Stairs may evoke effort, progress, regression or moving between situations. Direction and obstacles matter.','Stairs may symbolise movement between perspectives.','Were you going up, down or unable to move?'),
 entry('school','School or exam',['school','classroom','exam','teacher'],'School imagery may evoke learning, expectations, evaluation or memories of an earlier time.','A classroom can be an image of learning rather than a sign that you have failed a spiritual lesson.','What were you expected to do, and did you feel prepared?'),
 entry('moon','Moon and stars',['moon','stars','night sky','constellation'],'The night sky can evoke wonder, distance, cycles or orientation in uncertainty.','Celestial images can be metaphors for reflection, rhythm and a wider perspective.','Were you observing the sky or moving through it?'),
 entry('tree','Tree',['tree','trees','roots','branches'],'Trees may evoke growth, stability, family connections or changing seasons.','A tree may symbolise rootedness and renewal.','What state was the tree in, and what did it mean to you?'),
 entry('cave','Cave',['cave','cavern','grotto'],'A cave may evoke shelter, hidden material, uncertainty or exploration. Entering voluntarily differs from being trapped.','A cave may be a metaphor for inward reflection.','Did the cave feel like refuge or confinement?'),
 entry('money','Money',['money','cash','coins','wallet'],'Money may evoke resources, security, value or the way you measure what matters.','Money can symbolise personal worth or what you choose to invest attention in.','Were you gaining, losing, giving or looking for money?'),
 entry('hands','Hands',['hands','hand'],'Hands may evoke action, contact, skill, help or the ability to influence a situation.','Hands may symbolise making, receiving or letting go.','What were your hands doing, and could you use them as you intended?'),
 entry('ocean-crossing','Crossing water',['crossed the river','crossing the river','crossed the ocean','crossing the ocean','swimming across'],'Crossing water may evoke the effort of navigating change or moving through a situation with emotional significance.','A crossing can be a metaphor for passage and renewal.','Did you reach the other side, or was the crossing unfinished?'),
 entry('recurrence','Recurring dream',['recurring dream','repeated dream','kept dreaming','same dream','dream repeated'],'A repeated dream can make a particular scene, feeling or question worth revisiting. Repetition alone does not establish why it occurs.','Repetition may be considered an invitation to reflect on a recurring motif, without assuming it is a message.','What stayed the same each time, and what changed?'),
 entry("red","Red",["red","scarlet","crimson"],"Red can evoke urgency, passion, anger, warmth or vitality. A red warning differs from a red flower.","Red may symbolise life force or the intensity of an experience.","What was red, and did it attract or repel you?"),
 entry("green","Green",["green","emerald"],"Green can evoke growth, nature, recovery, envy or unfamiliarity. The object and shade help distinguish these possibilities.","Green may be read as a metaphor for renewal and connection to living things.","Did the green appear in something growing, manufactured or unexpected?"),
 entry("white","White",["white","ivory"],"White may evoke simplicity, openness, unfamiliar emptiness or personal associations with ritual and loss.","White can symbolise clarity or a new beginning, depending on personal and cultural associations.","Did the white image feel warm, stark, peaceful or something else?"),
 entry("black","Black",["black"],"Black may evoke depth, mystery, absence, elegance or concealment. It is not inherently a negative symbol.","Black can be a metaphor for the unknown or a period of inward attention.","What did the colour obscure or make more visible?"),
 entry("purple","Purple",["purple","violet","lavender"],"Purple may evoke imagination, ceremony, individuality or something unusual and valued.","Purple may symbolise contemplation or the search for meaning.","Was this colour familiar to you or unusual in the scene?"),
 entry("yellow","Yellow",["yellow"],"Yellow may evoke brightness, curiosity, caution or warmth. A yellow warning may carry a different association from sunlight.","Yellow can serve as a metaphor for illumination or attention.","What drew your attention to the yellow image?"),
 entry("spider","Spider",["spider","spiders","spiderweb","cobweb"],"A spider or web may evoke patient creation, entanglement, fear or intricate relationships. The encounter matters more than the creature alone.","A web can be an image of interconnectedness or the patterns one participates in.","Were you observing, building, avoiding or caught in a web?"),
 entry("cat","Cat",["cat","cats","kitten"],"A cat may evoke independence, companionship, watchfulness or your own memories of an animal.","A cat may symbolise autonomy or attentiveness to subtle surroundings.","Was the cat seeking contact or keeping its distance?"),
 entry("horse","Horse",["horse","horses","stallion"],"A horse may evoke movement, strength, cooperation or a powerful force that is difficult to direct.","A horse may symbolise vitality and the balance between momentum and direction.","Were you riding, following or watching the horse?"),
 entry("insect","Insects",["insect","insects","bugs","beetle","ants"],"Insects may evoke persistence, small distractions, teamwork or discomfort. A single insect differs from a swarm.","Insects can invite reflection on the significance of small recurring details.","Was the insect welcome, intrusive or simply part of the setting?"),
 entry("drowning","Drowning",["drowning","drowned","could not breathe underwater","couldn't breathe underwater"],"Drowning imagery may evoke being overwhelmed, difficulty finding relief or a loss of control. It may also reflect bodily sensations during sleep.","Drowning may be read metaphorically as immersion beyond one's usual sense of boundaries, not a warning of future harm.","Were you trying to surface, receiving help or observing someone else?"),
 entry("swimming","Swimming",["swimming","swam"],"Swimming may evoke navigating a changing situation through effort, skill or adaptation. Ease and difficulty suggest different readings.","Swimming may symbolise moving through experience rather than remaining on its edge.","Were you moving freely or struggling against the water?"),
 entry("lost","Being lost",["i was lost","got lost","lost my way","could not find my way","couldn't find my way"],"Being lost may evoke uncertainty about direction, unfamiliar expectations or a need to find orientation.","Being lost can be an image of exploration before a new perspective becomes clear.","Were you looking for a person, a destination or a way back?"),
 entry("late","Running late",["running late","was late","missed the train","missed my flight","missed the bus"],"Being late or missing transport may evoke time pressure, competing obligations or concern about an opportunity.","A missed departure can be a metaphor for differing rhythms or expectations.","What were you trying to reach, and whose timetable mattered?"),
 entry("paralysis","Unable to move",["couldn't move","could not move","unable to move","couldn't run","could not run"],"Difficulty moving can evoke frustration, vulnerability or feeling unable to act. If it happens around waking, ordinary sleep paralysis may also be relevant.","This may be read metaphorically as a tension between intention and movement, not an external force holding you.","Were you inside the dream or becoming aware of your waking body?"),
 entry("voice","Voice or silence",["voice","voices","whisper","whispered","couldn't speak","could not speak"],"Voices may evoke communication, memories or inner dialogue. Being unable to speak may evoke a difficulty expressing yourself.","A voice may be treated as a symbolic invitation to listen or reflect, not proof of an outside message.","Did you recognise the voice, and could you respond?"),
 entry("stranger","Stranger",["stranger","strangers","unknown person","unfamiliar man","unfamiliar woman"],"An unfamiliar person may evoke curiosity, uncertainty or qualities that stand out to you. They need not represent a real person.","A stranger can be an archetypal image of an unfamiliar aspect of experience.","What did you notice about the stranger's behaviour?"),
 entry("friend","Friend",["friend","friends","best mate"],"A friend may evoke trust, connection, shared history or changing relationships. The real relationship may be the most relevant association.","Friendship may symbolise companionship or support along a journey.","Did the interaction resemble your waking relationship?"),
 entry("ex","Former partner",["ex partner","ex-partner","ex boyfriend","ex-boyfriend","ex girlfriend","ex-girlfriend","former partner"],"A former partner may evoke memory, comparison, unfinished feelings or a familiar period of life. A dream does not establish that you want to reconnect.","A former relationship can be a metaphor for a previous chapter of experience.","Was the dream about this person, or about a feeling associated with that time?"),
 entry("pregnancy","Pregnancy or birth",["pregnant","pregnancy","giving birth","gave birth"],"Pregnancy or birth imagery may evoke creation, anticipation, responsibility or change. It is not evidence of an actual pregnancy.","Birth can symbolise emergence or the beginning of a new phase.","What was developing or beginning in the dream?"),
 entry("wedding","Wedding",["wedding","getting married","bride","groom"],"A wedding may evoke commitment, union, expectations or the joining of different parts of life.","A wedding can symbolise integration or a chosen bond.","Did the commitment feel freely chosen, expected or uncertain?"),
 entry("hospital","Hospital",["hospital","surgery","operating theatre"],"A hospital may evoke care, vulnerability, repair or concern about health. A dream alone does not diagnose illness.","Healing settings may be read as images of restoration or support.","Were you receiving care, giving it or waiting for someone?"),
 entry("clothing","Clothing or exposure",["naked","undressed","clothes","clothing","uniform"],"Clothing may evoke identity, roles, privacy or how visible you feel. Nakedness can suggest vulnerability or freedom, depending on context.","Changing clothing may symbolise exploring a different role or shedding an old one.","Were you comfortable with what you were wearing or not wearing?"),
 entry("phone","Phone or message",["phone","mobile phone","text message","missed call"],"A phone may evoke connection, distance, expectations or difficulty reaching someone. Receiving a message differs from failing to send one.","A communication device may symbolise attention to connection or an unanswered question.","Who were you trying to reach, and did the communication succeed?"),
 entry("earthquake","Earthquake",["earthquake","ground shaking","earth tremor"],"An earthquake may evoke instability or a change to something previously dependable. It is not a prediction of a disaster.","Shaking ground may symbolise reconsidering the foundations of a belief or situation.","What remained steady when the ground moved?"),
 entry("maze","Maze",["maze","labyrinth"],"A maze may evoke complexity, repeated choices or difficulty reaching a destination. Exploring by choice differs from feeling trapped.","A labyrinth can be a metaphor for an indirect journey of reflection.","Were you looking for an exit, a centre or something hidden?"),
 entry("ocean-depth","Deep water",["deep water","underwater","beneath the surface","under the sea"],"Deep water may evoke hidden detail, unfamiliar conditions or experiences that feel difficult to grasp. Visibility and the ability to breathe change the reading.","Depth may be a metaphor for inward discovery or what remains outside ordinary attention.","What could you see beneath the surface?"),
 entry("flood","Flood",["flood","flooded","flooding"],"Flooding may evoke a situation spreading beyond its usual boundaries or becoming difficult to contain. It can also be a memory of real events.","A flood may be a metaphor for abundance, upheaval or release, depending on the dream.","What was being flooded, and were you able to find a safe place?"),
 entry("clear-water","Clear water",["clear water","crystal clear water","transparent water"],"Clear water can suggest visibility, ease of understanding or a desire for clarity. What is visible below the surface may be especially important.","Clear water may symbolise contemplation or openness.","What could you see clearly, and what was still hidden?"),
 entry("dirty-water","Muddy or murky water",["muddy water","dirty water","murky water","cloudy water"],"Murky water may evoke uncertainty, complexity or difficulty seeing what lies ahead. It does not automatically mean something is wrong.","Murky water may symbolise a period of reflection before clarity arrives.","Did you avoid the water, move through it or try to see beneath it?"),
 entry("ancestor","Ancestors and elders",["ancestor","ancestors","grandmother","grandfather","grandparents","elder"],"An ancestral figure can evoke belonging, inherited values, grief, family history or the qualities you associate with an elder. Their actual relationship to you matters.","Ancestral imagery may invite reflection on lineage and continuity within your own beliefs. The dream alone cannot establish contact with an ancestor.","What did the figure represent to you personally, and what happened between you?"),
 entry("shadow","Shadow figure",["shadow figure","shadow figures","dark figure","silhouette","silhouettes"],"An indistinct figure can evoke uncertainty about someone's intentions, unfamiliar aspects of yourself or the experience of not being able to recognise what is present.","A shadow figure can be considered an archetype of what remains unfamiliar or unacknowledged, not proof of a hostile presence.","Was the figure approaching, observing, helping or simply present?"),
 entry("temple","Temple or sacred place",["temple","shrine","sanctuary","sacred place"],"A sacred place may evoke refuge, ceremony, values, reverence or a search for significance. Your experience of the location matters more than its label.","A temple may serve as an image of inward contemplation or sacred space within your own tradition.","What made the place feel sacred, and were you welcome there?"),
 entry("music","Music and rhythm",["music","song","singing","drums","rhythm","melody"],"Music can evoke emotional expression, memory, connection or a change in the atmosphere. A familiar song may have particular personal significance.","Rhythm may symbolise harmony, ritual or attunement to experience without implying a measurable hidden frequency.","What did the sound change about the scene or your experience of it?"),
 entry("stone","Stone and crystal",["stone","stones","crystal","crystals","gemstone","gemstones"],"A stone can evoke durability, weight, permanence, memory or something valued. Its texture and the way you encounter it may change the reading.","A stone may represent grounding, continuity or something held sacred within your own worldview.","Did you discover, receive, carry, shape or lose the stone?"),
 entry("book","Books and writing",["book","books","library","pages","manuscript"],"Books can evoke memory, learning, stories or information that is accessible or withheld. Whether you can read the words is especially relevant.","A book may symbolise a search for wisdom or the stories through which you understand experience.","Could you read the book, and did its contents seem familiar?"),
 entry("name","Names and identity",["my name","your name","called my name","forgot my name","different name"],"Names can evoke recognition, identity, belonging or the roles by which others know you. Losing or changing a name may invite a different association.","A name may be a metaphor for identity or a sense of calling, without establishing a supernatural instruction.","Who used the name, and did you recognise it as your own?"),
 entry("city","City or streets",["city","cities","street","streets","town"],"A city can evoke social life, complexity, anonymity or a familiar network of places. An empty city differs from a crowded one.","A city may be read as an image of collective life and your place within it.","Did you know your way around, and how did the people affect the scene?"),
 entry("window","Window",["window","windows"],"Windows can evoke observation, distance, perspective or access to something beyond a boundary. Looking through differs from climbing through.","A window may symbolise a shift in awareness or a glimpse of another perspective.","What could you see, and what separated you from it?"),
 entry("fish","Fish",["fish","fishes","shoal"],"Fish may evoke movement beneath the visible surface, unfamiliar surroundings, nourishment or personal experiences of water.","Fish may serve as images of life within a deeper environment, or what comes into awareness from below.","Were the fish swimming freely, caught or changing in some way?"),
 entry("locked-door","Locked door",["locked door","locked gate","door was locked","gate was locked","door wouldn't open"],"A locked entrance can evoke restricted access, privacy, protection or frustration. The reason you want to enter is as important as the barrier.","A closed threshold may invite reflection on timing, boundaries or discernment rather than imply a spiritual prohibition.","Did you want to open it, and did you know what was beyond it?"),
 entry("open-door","Open doorway",["open door","opened the door","door opened","open doorway"],"An opening may evoke access, discovery, an invitation or exposure to something unexpected. Choosing to open it differs from having it opened for you.","An open threshold may symbolise a new perspective or passage into unfamiliar experience.","What changed when the door opened?"),
 entry("breathing-underwater","Breathing underwater",["breathing underwater","breathe underwater","could breathe underwater"],"Being able to breathe underwater may evoke adapting to an unfamiliar environment or feeling comfortable where you would normally expect difficulty.","This image may symbolise remaining aware within deep experience without being overwhelmed.","Did this ability surprise you, or did it feel natural?"),
 entry("lucidity","Lucid awareness",["i knew i was dreaming","i realised i was dreaming","i realized i was dreaming","became lucid","lucid dream"],"Recognising that you are dreaming can change your relationship to the scene. Awareness and deliberate control are separate experiences, and either can occur without the other.","Lucid awareness can be explored as an experience of observing the mind while remaining within its imagery.","What changed after you recognised that you were dreaming?"),
 entry("false-awakening","False awakening",["false awakening","dreamed i woke up","dreamt i woke up","thought i had woken up"],"Dreaming that you have awakened can make the boundary between expectation and perception feel uncertain. The familiar setting may be the most striking feature.","A false awakening can be explored as a metaphor for noticing assumptions, not proof that waking reality is another dream.","What first made you realise that the apparent awakening was part of a dream?"),
 entry("transformation","Transformation",["transformed into","turned into","changed into","shape shifted","shapeshifted","morphed into"],"A transformation may evoke changing roles, instability, adaptation or a new way of seeing something familiar. What existed before and after the change matters.","Transformation may symbolise renewal or a change in perspective, without establishing a literal change outside the dream.","What changed, and what remained recognisable?"),
 entry("gift","Gift or offering",["gift","presented me with","gave me a","offered me a"],"Receiving something can evoke support, obligation, recognition or a relationship with the giver. An unwanted gift may carry different associations.","An offering may be viewed as a metaphor for receiving a quality, responsibility or opportunity.","Who gave it to you, and did you want to receive it?"),
 entry("journey","Journey",["journey","travelling","traveling","long trip"],"A journey may evoke movement through change, a search for direction or a departure from familiar routines. Reaching the destination is not always the central event.","A journey can be explored as a metaphor for inner development or passage between perspectives.","Did you know where you were going, and what mattered along the way?"),
 entry("silver","Silver",["silver","silvery"],"Silver may evoke reflection, coolness, value, light or something familiar from jewellery or objects in your life.","Silver can be read as a metaphor for reflection and gentle illumination.","Was silver a colour, a material or a source of light?"),
 entry("fog","Fog or mist",["fog","foggy","mist","misty"],"Fog may evoke uncertainty, reduced visibility or a quiet atmosphere. It may feel protective or disorienting depending on your experience.","Mist can be an image of the space between what is known and what is emerging into awareness.","Were you trying to see through it, or enjoying the obscured surroundings?"),
 entry("clock","Clock or time",["clock","clocks","time stood still","time stopped"],"A clock may evoke deadlines, routines, waiting or an unusual experience of time. A stopped clock differs from one moving rapidly.","A clock can be a metaphor for cycles and the relationship between attention and time.","Was time moving normally, and did it matter to you?"),
 entry("butterfly","Butterfly",["butterfly","butterflies"],"A butterfly may evoke a change in form, fleeting beauty or a delicate stage of growth. Its condition and your response can change the association.","A butterfly may symbolise renewal or the passage between phases of life.","Was it emerging, resting, flying or struggling?"),
 entry("wolf","Wolf",["wolf","wolves"],"A wolf may evoke belonging, independence, alertness or threat. A pack and a solitary animal offer different associations.","A wolf can be an image of instinct or collective belonging, depending on your own associations.","Were you alongside the wolf, watching it or avoiding it?"),
 entry("dragon","Dragon",["dragon","dragons"],"A dragon can evoke immense power, imagination, danger or guardianship. Your relationship to it matters more than its size.","A dragon may be an archetypal image of formidable power or a threshold guardian, not evidence of an actual being.","Did you confront, befriend, ride or observe the dragon?"),
 entry("whale","Whale",["whale","whales"],"A whale may evoke scale, depth, communication or awe. An encounter at a distance differs from swimming alongside it.","A whale can symbolise the vastness of inner experience or a sense of connection.","How close were you, and what was the whale doing?"),
 entry("rainbow","Rainbow",["rainbow","rainbows"],"A rainbow may evoke contrast, hope, beauty or a moment of change after difficult conditions. It may simply be a vivid remembered image.","A rainbow can symbolise coexistence, connection or renewal without promising a particular outcome.","What was happening around the rainbow?"),
 entry("snow","Snow or ice",["snow","snowing","ice","icy","frozen lake"],"Snow and ice may evoke stillness, distance, preservation or difficulty moving. A beautiful winter scene differs from being stranded in cold.","Frozen imagery may symbolise stillness or a pause before change.","Did the cold feel peaceful, uncomfortable or irrelevant?"),
 entry("desert","Desert",["desert","sand dunes","arid landscape"],"A desert may evoke solitude, scarcity, openness or searching for resources. The presence of shelter or companions can alter the reading.","A desert may be a metaphor for simplicity, retreat or testing one's direction.","Were you crossing the desert, living there or looking for something?"),
 entry("garden","Garden",["garden","gardens","flowerbed"],"A garden can evoke care, growth, personal space and the consequences of tending something over time.","A garden may symbolise cultivation of attention or the conditions needed for renewal.","Was the garden cultivated, wild, neglected or unfamiliar?"),
 entry("oasis","Oasis",["oasis"],"An oasis may evoke relief, a pause or finding something valuable in a difficult setting.","An oasis may symbolise restoration or a moment of refuge along a journey.","Did you reach it, or was it still in the distance?"),
 entry("candle","Candle",["candle","candles","candlelight"],"A candle may evoke focused attention, remembrance, warmth or fragile visibility. An extinguished flame carries a different association.","A candle may be a metaphor for contemplation, remembrance or the persistence of awareness.","Was the flame steady, flickering or extinguished?"),
 entry("tower","Tower",["tower","towers","skyscraper"],"A tower can evoke perspective, distance, aspiration or isolation. Being high up differs from trying to reach the top.","A tower may symbolise a perspective gained through distance or effort.","Were you inside the tower, climbing it or seeing it from elsewhere?"),
 entry("island","Island",["island","islands"],"An island may evoke independence, refuge, isolation or a place apart from ordinary obligations.","An island may be read as a metaphor for retreat or a distinct inner space.","Did you want to remain there or find a way off?"),
 entry("mask","Mask",["mask","masks","masked face"],"A mask may evoke roles, protection, performance or uncertainty about identity. Wearing one differs from encountering someone who is masked.","A mask may invite reflection on the difference between appearance and experience.","Who wore the mask, and what did it conceal or reveal?"),
 entry("letter","Letter or note",["letter","handwritten note","sealed envelope"],"A letter may evoke connection, memory, expectation or information that is not yet available. Receiving it and reading it are different events.","A written message may symbolise a question worth contemplating, without implying supernatural communication.","Could you read it, and did you recognise the sender?"),
 entry("empty","Empty space",["empty room","empty house","empty street","empty space"],"An empty setting may evoke absence, freedom, waiting or room for something new. The feeling of the scene is important.","Emptiness may be a contemplative metaphor for openness or stillness.","Did the absence feel welcome, lonely or neutral?"),
 entry("rescue","Rescue or helping",["rescued me","saved me","i rescued","i saved","came to help"],"Rescue imagery may evoke support, responsibility or the possibility of relief. Helping another person differs from receiving help.","Rescue may symbolise compassion or the recognition that independence and support can coexist.","Who needed help, and what changed when help arrived?"),
 entry("searching","Searching",["searching for","looking for","trying to find"],"Searching can evoke curiosity, longing, an unfinished task or the need to locate something important. The object of the search matters.","Searching may be a metaphor for inquiry or the process of finding direction.","What were you looking for, and did you find it?"),
 entry("jumping","Jumping",["i jumped","jumped off","jumping off","i leapt","leapt from"],"A jump may evoke choice, experimentation, escape or willingness to take a risk. Choosing to jump differs from being forced to fall.","A leap may be a metaphor for commitment or entering uncertainty voluntarily.","What made you decide to jump, and where did you land?"),
 entry("return","Returning",["returned to","went back to","came back to"],"Returning to a place or person can evoke memory, continuity, unfinished business or a changed relationship to something familiar.","A return may symbolise revisiting a familiar theme from a different perspective.","What was different when you returned?"),
 entry("childhood","Childhood setting",["childhood home","childhood house","as a child","when i was little"],"A childhood setting may evoke memory, earlier roles or the contrast between past and present. It does not establish that a particular event happened.","A childhood image may invite reflection on continuity between earlier and present experience.","Did the place resemble your memory, or had it changed?"),
 entry("teeth-loss","Losing teeth",["teeth fell out","teeth falling out","lost my teeth","my tooth fell out"],"Losing teeth may evoke vulnerability, changing appearance or difficulty expressing something. The experience may also draw on ordinary dental concerns or bodily sensations.","This image may be read as a metaphor for relinquishing a familiar means of expression or strength.","Did the loss feel painful, embarrassing, surprising or unimportant?"),
 entry("broken-mirror","Broken mirror",["broken mirror","mirror shattered","mirror broke","shattered mirror"],"A broken reflection may evoke disrupted self-image, changing perspectives or loss of a familiar way of seeing yourself. It is not an omen.","A broken mirror may symbolise the possibility of reconsidering a fixed image of identity.","What did the reflection look like before and after the break?"),
 entry("elevator","Lift or elevator",["elevator","lift doors","lift went up","lift went down","lift was stuck"],"A lift may evoke changing circumstances or moving between levels with limited control over the mechanism.","A lift may be a metaphor for movement between perspectives without following a predictable path.","Could you choose the destination, and did the lift reach it?"),
 entry("train","Train",["train","trains","railway","railroad"],"A train may evoke movement along an established route, shared expectations or travel towards a destination with limited freedom to steer.","A train may symbolise the rhythm of a journey shaped partly by circumstances beyond individual choice.","Did you choose to board, and did you know where it was going?"),
 entry("station","Station",["train station","railway station","bus station","platform"],"A station may evoke waiting, departure, arrival or uncertainty about the next stage of a journey. Its importance depends on what you were trying to do.","A station may symbolise an interval between phases, rather than an instruction to move on.","Were you arriving, leaving, waiting or trying to find the right route?"),
 entry("window-broken","Broken window",["broken window","window shattered","window broke"],"A broken window may evoke changed boundaries between private and public space or a disruption in how you see a situation.","A broken window can be read as a metaphor for an altered boundary between inner and outer experience.","Did the break allow something in, let something out or simply change the view?"),
 entry("volcano","Volcano",["volcano","volcanoes","volcanic eruption","lava"],"A volcano may evoke pressure, visible change, creative energy or danger. A dormant mountain differs from an erupting one.","Volcanic imagery may symbolise transformation or release, without forecasting any event.","Were you near the eruption, observing it or moving away?"),
 entry("beach","Beach or shoreline",["beach","shoreline","seashore"],"A shoreline may evoke the meeting of contrasting environments, rest, arrival or a changing boundary. The tide and your activity give the image context.","A shoreline may symbolise a meeting between familiar awareness and less familiar experience.","Were you staying on the shore, entering the water or returning from it?"),
 entry("turtle","Turtle",["turtle","turtles","tortoise"],"A turtle may evoke protection, steady movement or carrying a sense of home. Its pace and your encounter matter.","A turtle may symbolise patience, groundedness or continuity.","Was the turtle moving, hiding or interacting with you?"),
 entry("crow","Crow or raven",["crow","crows","raven","ravens"],"A crow or raven may evoke intelligence, watchfulness, mystery or personal associations with the animal. Its presence is not inherently threatening.","A dark bird may be read as an archetypal image of observation or the unfamiliar, not a prediction of misfortune.","What was the bird doing, and what associations do you have with it?"),
 entry("bee","Bee",["bee","bees","beehive"],"Bees may evoke collective effort, attention to detail, productivity or concern about being stung. Their behaviour matters.","A hive may symbolise cooperation and the relationship between individual effort and community.","Were you watching, tending or avoiding the bees?"),
 entry("flowers","Flowers",["flower","flowers","blossom","blossoms"],"Flowers may evoke growth, affection, remembrance or fleeting beauty. Their condition and whether they were given to someone can change the association.","Flowers may symbolise emergence, renewal or appreciation of a temporary moment.","Were they blooming, wilting, growing wild or being offered?"),
 entry("ring","Ring",["ring on my finger","wedding ring","engagement ring","gold ring","silver ring"],"A ring may evoke commitment, continuity, identity or an association with a particular relationship. Finding one differs from losing one.","A ring can be a metaphor for continuity or a freely chosen bond.","Did the ring belong to you, and what did it represent to you?"),
 entry("clock-broken","Stopped clock",["clock stopped","stopped clock","clock was broken"],"A stopped clock may evoke interrupted routine, a pause or uncertainty about timing. It does not establish that time itself changed.","A stopped clock may symbolise a moment of stillness or attention beyond ordinary schedules.","Were you concerned about the time, or did its absence feel liberating?"),
 entry("food","Food or eating",["food","eating","meal","feast","hungry"],"Food may evoke nourishment, comfort, appetite, social connection or unmet needs. A shared meal differs from being unable to eat.","Food may symbolise receiving or offering nourishment in a metaphorical sense.","Were you satisfied, hungry, sharing food or unable to eat it?"),
 entry("music-performance","Performing music",["playing music","playing the piano","playing guitar","singing on stage","performing on stage"],"Performing may evoke expression, visibility, skill or being heard. Your relationship to the audience and the music changes the reading.","Musical performance may symbolise expression and resonance with others.","Were you performing freely, being judged or trying to communicate something?"),
 entry("alien","Unfamiliar or extraterrestrial being",["alien","aliens","extraterrestrial","extraterrestrials"],"An unfamiliar being may evoke difference, curiosity, isolation or contact with something outside ordinary expectations. The interaction is more meaningful than assuming a fixed identity.","Such imagery can be explored as a metaphor for otherness or the unknown, without treating a dream as proof of an encounter.","Could you communicate, and did the being behave as you expected?"),
 entry("space","Outer space",["outer space","star field","galaxy","galaxies","in space"],"Outer space may evoke scale, freedom, distance or disorientation. The presence of a destination or familiar companion changes the association.","Cosmic imagery may symbolise a wider perspective or contemplation of the unknown.","Were you exploring, drifting, travelling towards something or observing from afar?"),
 entry("time-travel","Time travel",["time travel","travelled back in time","traveled back in time","went back in time","travelled into the future"],"Time travel may evoke memory, anticipation, alternative possibilities or a wish to revisit a decision. It does not predict future events.","Time travel may be a metaphor for reflecting on continuity between different phases of experience.","Which period did you visit, and what was different there?"),
 entry("double","Double or duplicate self",["my double","another version of me","another version of myself","doppelganger","doppelgänger"],"Encountering a duplicate of yourself may evoke recognition, contrast, alternative choices or unfamiliar aspects of identity. The scene does not establish a separate entity exists.","A double may be explored as an archetypal image of self-observation or alternative perspectives.","How did the other version of you behave, and what felt familiar or different?"),
 entry("crossing","Crossing a boundary",["crossed a bridge","crossed the bridge","crossing a bridge","crossing the bridge","crossed the road","crossing the road","stepped through the doorway"],"Crossing a boundary may evoke a movement between conditions, places or roles. Reaching the other side differs from pausing midway or deciding to return.","Crossing can be contemplated as a metaphor for passage between familiar and unfamiliar experience.","What changed when you crossed, and did you choose to do it?"),
 entry("exam-unprepared","Unprepared for an exam",["unprepared for an exam","hadn't studied","had not studied","forgot to study","didn't study for the exam"],"An unprepared exam may evoke expectations, uncertainty about readiness or the pressure of being evaluated. It need not be about school itself.","The image may invite reflection on the standards by which you judge yourself rather than an imposed spiritual test.","What was expected of you, and who set that expectation?"),
 entry("locked-out","Being locked out",["locked out","couldn't get inside","could not get inside","couldn't get in the house"],"Being excluded from a place may evoke a boundary, a missed opportunity or uncertainty about belonging. A familiar locked home differs from an unfamiliar building.","A closed entrance may invite contemplation of access and boundaries without assuming a hidden force is withholding something.","What did you want to enter, and did you have another way in?"),
 entry("hiding","Hiding",["i hid","i was hiding","hid from","hiding from"],"Hiding may evoke privacy, protection, avoidance or the wish to remain unseen. Whether the hiding place felt safe matters.","Hiding may be a metaphor for withdrawing attention or choosing what to reveal, rather than a judgement about courage.","What were you hiding from, and did you want to be found?"),
 entry("crying","Crying",["i cried","i was crying","i started crying","tears rolled down my face"],"Crying may accompany grief, relief, joy or another intense experience. Tears alone do not reveal which feeling was present.","Tears may be contemplated as a metaphor for release or tenderness, without assigning a single spiritual meaning.","Did you remember why you were crying, or only the sensation?"),
 entry("laughing","Laughing",["i laughed","i was laughing","i started laughing"],"Laughter may evoke joy, connection, discomfort or a surprising response to a situation. Its meaning depends on the scene.","Laughter may be a metaphor for openness, lightness or a shift in perspective.","Was the laughter shared, spontaneous or uncomfortable?"),
 entry("blindness","Difficulty seeing",["couldn't see anything","could not see anything","lost my sight","my vision went dark"],"Difficulty seeing may evoke uncertainty, loss of orientation or the need to rely on other cues. It can also reflect ordinary features of dream imagery.","A lack of visibility may serve as a metaphor for uncertainty, not a judgement about spiritual awareness.","What other details helped you orient yourself?"),
 entry("running","Running",["i ran","i was running","i started running"],"Running may evoke effort, urgency, freedom or movement towards something. Running for enjoyment differs from trying to escape.","Running can be a metaphor for momentum or the pace of an experience.","Were you moving towards something, away from it or simply enjoying the movement?"),
 entry("waterfall","Waterfall",["waterfall","waterfalls"],"A waterfall may evoke flow, force, a change in level or the contrast between movement and stillness. Watching one differs from being carried over it.","A waterfall may symbolise a transition or release within a larger flow of experience.","Were you above, beneath or beside the waterfall?"),
 entry("tide","Tide",["rising tide","falling tide","high tide","low tide","tide coming in","tide going out"],"A changing tide may evoke cycles, shifting access or circumstances that move according to their own timing. Your location matters.","A tide may be contemplated as a metaphor for rhythms and changing boundaries.","Did the changing water open a route, close one or simply mark time?"),
 entry("eclipse","Eclipse",["eclipse","solar eclipse","lunar eclipse"],"An eclipse may evoke a temporary change in visibility, an interruption to something familiar or a moment of wonder.","An eclipse can symbolise a temporary shift in perspective rather than a warning or prediction.","What changed in the scene when the light changed?"),
 entry("canyon","Canyon",["canyon","gorge","ravine"],"A canyon may evoke distance, separation, depth or the practical challenge of reaching another side. Its scale can shape the experience.","A canyon can be a metaphor for contemplating distance or the space between perspectives.","Were you crossing it, looking into it or moving along its floor?"),
 entry("feather","Feather",["feather","feathers"],"A feather may evoke lightness, fragility, memory or a connection with birds. Its meaning can depend on where it appeared.","A feather may be contemplated as a metaphor for lightness or attention, without assuming it is an external sign.","Did you find, receive, lose or simply notice the feather?"),
 entry("shell","Seashell",["seashell","seashells","sea shell"],"A seashell may evoke memory, protection, a trace of life or an association with the shore. An empty shell differs from an inhabited one.","A shell can symbolise the relationship between an outer boundary and inner space.","Was the shell empty, inhabited, collected or left where it was?"),
 entry("crystal","Crystal",["crystal","crystals","quartz","amethyst"],"A crystal may evoke structure, clarity, beauty, value or your personal experience of collecting and handling stones.","A crystal may serve as a metaphor for clarity or focused attention. The dream does not establish an energetic or healing effect.","What drew your attention to the crystal: its colour, shape, location or something else?"),
 entry("map","Map or compass",["map","maps","compass"],"A map or compass may evoke orientation, a plan or the wish to locate yourself in unfamiliar circumstances. An inaccurate map changes the association.","Navigation tools may symbolise inquiry or choosing direction within your own framework.","Could you read the map or compass, and did it help you?"),
 entry("bridge-broken","Broken bridge",["broken bridge","bridge collapsed","bridge broke","collapsed bridge"],"A damaged bridge may evoke an interrupted connection, a blocked route or an uncertain way forward. It matters whether an alternative route was available.","A broken bridge can be a metaphor for a passage that is not currently available, rather than a command to repair a relationship.","What lay on the other side, and what did you do when the route changed?"),
 entry("lost-object","Losing an object",["lost my keys","lost my phone","lost my wallet","couldn't find my keys","could not find my keys"],"Losing a useful object may evoke interrupted access, communication or security. The specific object helps distinguish the possible association.","A missing object may invite reflection on what you rely upon, rather than suggesting that something will be taken from you.","What did the missing object normally allow you to do?"),
 entry("familiar-unfamiliar","Familiar place changed",["my house looked different","my home looked different","familiar place looked different","my childhood home had changed"],"A familiar place appearing different may evoke a contrast between memory and present experience, or the discovery of an unfamiliar detail within something known.","The changed familiar place may symbolise revisiting experience from a new perspective.","What was recognisable, and which details had changed?"),
 entry("impossible-space","Impossible architecture",["room inside a room","endless hallway","endless corridor","stairs that never ended","impossible staircase"],"Impossible architecture may evoke repetition, curiosity or the unusual spatial logic of dreams. The difficulty of navigating it may be more important than the geometry.","An impossible space can be contemplated as a metaphor for exploring without a familiar map.","Were you trying to escape, understand or simply explore the space?"),
];
const escape=(s:string)=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const normalise=(s:string)=>s.toLowerCase().replace(/[’]/g,"'").replace(/\s+/g,' ').trim();
export interface MatchedMeaning{entry:MeaningEntry;evidence:string[];index:number}
export function matchDreamMeanings(content:string,onlyIds?:ReadonlySet<string>):MatchedMeaning[]{
 const text=normalise(content);
 const flight=embodiedFlight(text);
 return DREAM_MEANINGS.flatMap(entry=>{
  if(onlyIds&&!onlyIds.has(entry.id))return [];
  const found=entry.terms.flatMap(term=>{
   for(const m of text.matchAll(new RegExp('\\b'+escape(term)+'\\b','gi'))){
    const index=m.index??0;
    if(!contextualOccurrence(text,term,index))continue;
    const prefix=text.slice(Math.max(0,index-45),index);
    // An adjective in a compound is not necessarily an object or action.
    if(entry.id==='crystal'&&term==='crystal'&&/^\s+clear\b/.test(text.slice(index+term.length)))continue;
    if(entry.id==='running'&&term==='i ran'&&/^\s+into\b/.test(text.slice(index+term.length)))continue;
    if(/\b(?:no one|nobody|no|not|never|without|[a-z]+n't)\s+(?:a |an |any |the )?(?:\w+\s+){0,1}$/i.test(prefix)&&!/\bnot only\s+$/i.test(prefix))continue;
    return [{term,index}];
   }
   return [];
  }).sort((a,b)=>a.index-b.index||b.term.length-a.term.length);
  // “Became” on its own can refer to a feeling. Require an embodied scene.
  if(entry.id==='transformation'&&flight?.changed&&/^i became /.test(flight.wording)){
   found.push({term:'became',index:flight.index+2});
   found.sort((a,b)=>a.index-b.index);
  }
  if(flight&&entry.id==='bird'&&found.some(x=>x.index>=flight.index&&x.index<flight.index+flight.wording.length)){
   entry={...entry,
    symbolic:'Taking flight in the body of the '+flight.bird+' may give you a different sense of your own reach, strength or vulnerability.',
    spiritual:'You might explore what the '+flight.bird+' means to you and how it felt to see through its eyes.',
    question:'What still felt like you while you were the '+flight.bird+'?'};
  }
  if(entry.id==='recurrence'){
   const wording=recurringWording(content);
   if(wording&&!found.some(x=>x.term===wording))found.push({term:wording,index:text.indexOf(wording)});
   found.sort((a,b)=>a.index-b.index||b.term.length-a.term.length);
  }
  return found.length?[{entry,evidence:[...new Set(found.map(x=>x.term))].slice(0,4),index:found[0]!.index}]:[];
 }).sort((a,b)=>a.index-b.index||a.entry.id.localeCompare(b.entry.id));
}
export const MEANING_CATEGORIES=["All","Nature","People","Animals","Colours","Places & objects","Body & actions","Dream experiences"] as const;
export type MeaningCategory=typeof MEANING_CATEGORIES[number];
const categoryGroups:Record<Exclude<MeaningCategory,'All'>,readonly string[]>={
 "Nature": [
  "waterfall",
  "tide",
  "eclipse",
  "canyon",
  "volcano",
  "beach",
  "flowers",
  "rainbow",
  "snow",
  "desert",
  "garden",
  "oasis",
  "island",
  "water",
  "forest",
  "cliff",
  "night",
  "light",
  "fire",
  "mountain",
  "storm",
  "moon",
  "tree",
  "cave",
  "earthquake",
  "ocean-depth",
  "flood",
  "clear-water",
  "dirty-water",
  "stone",
  "fog"
 ],
 "People": [
  "witch",
  "guide",
  "family",
  "stranger",
  "friend",
  "ex",
  "ancestor",
  "shadow"
 ],
 "Animals": [
  "turtle",
  "crow",
  "bee",
  "butterfly",
  "wolf",
  "dragon",
  "whale",
  "snake",
  "dog",
  "bird",
  "spider",
  "cat",
  "horse",
  "insect",
  "fish"
 ],
 "Colours": [
  "blue",
  "gold",
  "red",
  "green",
  "white",
  "black",
  "purple",
  "yellow",
  "silver"
 ],
 "Places & objects": [
  "feather",
  "shell",
  "crystal",
  "map",
  "bridge-broken",
  "broken-mirror",
  "elevator",
  "train",
  "station",
  "window-broken",
  "ring",
  "clock-broken",
  "candle",
  "tower",
  "mask",
  "letter",
  "empty",
  "bridge",
  "door",
  "house",
  "mirror",
  "vehicle",
  "road",
  "key",
  "stairs",
  "school",
  "money",
  "hospital",
  "clothing",
  "phone",
  "maze",
  "temple",
  "book",
  "city",
  "window",
  "locked-door",
  "open-door",
  "clock"
 ],
 "Body & actions": [
  "crossing",
  "locked-out",
  "hiding",
  "crying",
  "laughing",
  "blindness",
  "running",
  "lost-object",
  "teeth-loss",
  "food",
  "music-performance",
  "rescue",
  "searching",
  "jumping",
  "return",
  "falling",
  "confinement",
  "coercion",
  "flight",
  "pursuit",
  "teeth",
  "hands",
  "ocean-crossing",
  "drowning",
  "swimming",
  "lost",
  "late",
  "voice",
  "breathing-underwater",
  "gift",
  "journey"
 ],
 "Dream experiences": [
  "exam-unprepared",
  "familiar-unfamiliar",
  "impossible-space",
  "alien",
  "space",
  "time-travel",
  "double",
  "childhood",
  "death",
  "recurrence",
  "paralysis",
  "pregnancy",
  "wedding",
  "music",
  "name",
  "lucidity",
  "false-awakening",
  "transformation"
 ]
};
export function meaningCategory(id:string):Exclude<MeaningCategory,'All'>|undefined{
 return (Object.keys(categoryGroups) as Exclude<MeaningCategory,'All'>[]).find(category=>categoryGroups[category].includes(id));
}
export function searchDreamMeanings(query:string,category:MeaningCategory='All'){
 const q=normalise(query),words=q.split(' ').filter(Boolean);
 const ranked=DREAM_MEANINGS.filter(e=>category==='All'||meaningCategory(e.id)===category).map(e=>{
  const title=normalise(e.title),terms=e.terms.map(normalise);
  const names=[title,...terms].join(' ');
  const full=normalise([names,e.symbolic,e.spiritual].join(' '));
  if(!words.every(w=>full.includes(w)))return {e,score:-1};
  const score=!q?0:title===q?100:terms.includes(q)?90:title.startsWith(q)?80:words.every(w=>names.includes(w))?60:10;
  return {e,score};
 });
 return ranked.filter(x=>x.score>=0).sort((a,b)=>b.score-a.score||a.e.title.localeCompare(b.e.title)).map(x=>x.e);
}
// Only first-person feeling statements qualify. Do not infer the dreamer's
// emotion from an object, another person's expression or a keyword alone.
export function reportedDreamFeelings(content:string):string[]{
 return dreamNarrative(content).distinct.slice(0,8);
}
export function interpretDreamMeanings(content:string){
 const matches=matchDreamMeanings(content);
 const has=(id:string)=>matches.some(x=>x.entry.id===id);
 const context=contextualReflections(content);
 const together:string[]=[...context.symbolic];
 const at=(id:string)=>matches.find(x=>x.entry.id===id)?.index??Infinity;
 // Specific combinations depend on matched actions and objects, not guessed feelings.
 if(has('guide')&&has('coercion')&&at('guide')<at('coercion')&&(has('falling')||has('cliff'))){
  together.push('The movement from being guided to being pushed changes the possible meaning of the journey. One reading is a shift from following another person’s direction to losing the ability to choose what happens next. The edge or fall makes that change especially vivid.');
  if(has('confinement'))together.push('The enclosure adds a second possible layer: restriction or containment may echo the loss of choice. This is a symbolic possibility, not evidence of a particular past experience.');
 }else if(has('cliff')&&has('falling'))together.push('The cliff and fall place the focus on a transition between standing at an edge and moving beyond it. Consider whether that passage felt chosen, unexpected or inevitable.');
 if(has('family')&&has('water'))together.push('The family figure and water bring together a relationship and an emotionally evocative setting. One possible reading is the importance of connection, care or memory in a changing emotional landscape; the person’s actual role matters more than a generic definition.');
 if(has('blue')&&has('gold'))together.push('Blue and gold can offer a contrast between depth or quiet and warmth or value. Treat that contrast as an invitation to explore the colours you remember, rather than assuming either colour has a fixed message.');
 if(has('bridge')&&has('water'))together.push('The bridge and water can form an image of navigating change while remaining connected to what lies on either side. Whether the crossing succeeds can change the possible meaning.');
 if(has('water')&&has('drowning'))together.push('The water and difficulty staying afloat can be explored as a contrast between immersion and the need for breathing room. If someone else was drowning, the more relevant association might be concern or helplessness rather than feeling overwhelmed yourself.');
 if(has('swimming')&&has('clear-water'))together.push('Swimming in a scene that includes clear water invites a different reading from struggling in murky water: perhaps active exploration with some visibility of what lies ahead. Whether you actually swam in that water and how it felt are important distinctions.');
 if(has('dirty-water')&&has('swimming'))together.push('Murky water and swimming can be read together as navigating a situation without full visibility. Consider whether the uncertainty was uncomfortable or simply part of exploring.');
 if(has('maze')&&has('lost'))together.push('The maze and being lost make orientation a possible shared theme. The important question may be whether a destination was clear but inaccessible, or whether the destination itself was uncertain.');
 if(has('phone')&&has('friend'))together.push('The communication device and a friend place connection at the centre of one possible reading. Whether contact succeeded, failed or was never attempted changes the interpretation.');
 if(has('paralysis'))together.push('The wording includes difficulty moving. If this was specifically during the transition into or out of sleep, a sleep-related bodily experience may be relevant; if it happened within the dream, the scene itself may be a useful symbolic anchor. Neither possibility can be established from the wording alone.');
 if(has('locked-door')&&has('key'))together.push('The locked entrance and key suggest a possible tension between access and a means of gaining it. A key in the same dream does not necessarily open that particular door; what you actually tried matters.');
 if(has('house')&&has('mirror'))together.push('A familiar or unfamiliar interior alongside a reflection can bring personal history and self-image into the same reading. Notice whether recognition, surprise or a change in the reflected image matters more than the house itself.');
 if(has('ancestor')&&has('gift'))together.push('An elder or ancestral figure alongside an offering can invite reflection on inherited values, remembered support or responsibility. The relationship and the item offered may be more informative than either symbol alone.');
 if(has('breathing-underwater')&&!has('drowning'))together.push('The unusual ability to breathe beneath water opens a possible reading of adaptation: being able to remain present in a setting normally difficult to inhabit. Notice whether that felt natural or surprising.');
 if(has('lucidity'))together.push('Your wording describes awareness of dreaming. This opens a distinct question about agency: did recognising the dream change how you responded, or did the scene continue independently of your awareness?');
 if(has('transformation'))together.push('The account contains a transformation. Compare the original and resulting images, including whether the change was chosen or unexpected. The contrast may reveal more useful associations than interpreting the two images separately.');
 if(has('mask')&&has('mirror'))together.push('The mask and reflection can be explored as a contrast between presentation and recognition. The scene may invite reflection on roles, visibility or identity, particularly if you remember who wore the mask.');
 if(has('childhood')&&has('return'))together.push('Returning alongside a childhood image brings past and present into the same account. Consider whether the familiar place felt different now, without treating the dream as evidence of a forgotten event.');
 if(has('jumping')&&!has('coercion')&&has('cliff'))together.push('The cliff and a deliberate jump can evoke choosing to enter uncertainty. Whether the leap was voluntary and what followed are central to this reading.');
 if(has('desert')&&has('oasis'))together.push('The desert and oasis offer contrasting images of exposure and refuge. Whether the refuge was reached or only seen can change a reading about resources, relief and direction.');
 if(has('searching')&&has('key'))together.push('Searching and a key suggest a possible concern with access or finding a way forward. What you were searching for need not be the same thing the key opens.');
 if(has('bridge-broken')&&has('water'))together.push("The interrupted bridge and water can invite reflection on the difference between navigating a changing situation and finding that a familiar route is no longer available. Consider what you did next, rather than assuming a particular relationship is broken.");
 if(has('exam-unprepared')&&has('school'))together.push("School and unpreparedness bring expectations and readiness into the same reading. Consider whether the pressure came from the task, another person or your own expectations.");
 if(has('locked-out')&&has('house'))together.push("A house alongside difficulty entering it may evoke belonging, privacy or changing access to familiar surroundings. Whether it was your home or another person's makes a difference.");
 if(has('lost-object')&&has('key'))together.push("A lost key may bring together an interrupted means of access and a search for another route. Consider what the key would have allowed you to do rather than assuming a missed opportunity in waking life.");
 if(has('familiar-unfamiliar')&&has('childhood'))together.push("A changed childhood setting offers a contrast between memory and the present image. Notice which details remained familiar and which differed, without assuming the dream reveals an actual forgotten event.");
 if(has('tide')&&has('beach'))together.push("The changing tide and shore create a boundary that is not fixed. Whether the changing water made movement easier or more difficult can help you explore timing and changing circumstances.");
 if(has('map')&&has('lost'))together.push("Navigation tools alongside being lost may suggest a contrast between having a plan and feeling uncertain about direction. Consider whether the tool helped, was unreadable or pointed somewhere unexpected.");
 if(has('recurrence'))together.push('You describe repetition. Compare the earliest and most recent versions of the dream: the recurring sequence may matter more than any isolated symbol, and a changed ending or feeling may be especially worth noting.');
 if(!together.length&&matches.length>=2)together.push('Your account brings together '+matches.slice(0,4).map(m=>m.entry.title.toLowerCase()).join(', ')+'. Consider the sequence, the actions linking these motifs and whether their possible meanings reinforce or contrast with one another.');
 const spiritualTogether:string[]=[...context.spiritual];
 if(has('guide')&&has('coercion')&&at('guide')<at('coercion')&&(has('cliff')||has('falling'))){
  spiritualTogether.push('As an archetypal reading, the guide and the threshold may invite reflection on discernment: when to trust guidance and when to retain your own direction. The forced movement makes personal sovereignty a possible theme, rather than implying a supernatural attack or an instruction to surrender.');
  if(has('confinement'))spiritualTogether.push('The enclosure can be read as an image of a boundary that no longer feels freely chosen. Consider what inner freedom means to you, without treating the dream as evidence of hidden forces.');
 }
 if(has('family')&&has('water'))spiritualTogether.push('The family figure and water may symbolise continuity, care and the depths of personal connection. This reading invites contemplation of the relationship as you experience it, not a claim about the other person.');
 if(has('blue')&&has('gold'))spiritualTogether.push('Blue and gold may be read as complementary images of contemplation and illumination. The contrast could invite reflection on what is quietly meaningful and what you treasure.');
 if(has('bridge')&&has('water'))spiritualTogether.push('The bridge and water may form an archetypal passage: movement between familiar and unfamiliar experience while retaining a connection to both. Consider what a crossing means in your own spiritual framework.');
 if(has('locked-door')&&has('key'))spiritualTogether.push('The key and closed threshold can be explored as images of discernment, access and readiness. They do not establish that you must pass a test or receive permission from an external force.');
 if(has('house')&&has('mirror'))spiritualTogether.push('The interior and reflection can be read as metaphors for encountering aspects of your own experience. Consider recognition and self-understanding rather than assuming the reflection reveals a hidden entity.');
 if(has('ancestor')&&has('gift'))spiritualTogether.push('Lineage and receiving can form a metaphor for continuity: what you carry from those who came before, and what you choose to make your own. Any religious or cultural interpretation belongs within your own tradition.');
 if(has('breathing-underwater')&&!has('drowning'))spiritualTogether.push('Breathing beneath the surface may be read as an image of remaining present within deeper awareness. It offers a contemplative metaphor rather than evidence of an unusual physical or spiritual ability.');
 if(has('lucidity'))spiritualTogether.push('Recognising the dream can invite contemplation of the relationship between awareness and experience. The distinction between witnessing and directing the scene may be worth exploring.');
 if(has('transformation'))spiritualTogether.push('A changing form can be an image of impermanence or renewal. Consider what the two forms mean to you and what remains continuous through the change.');
 if(has('water')&&has('drowning'))spiritualTogether.push('Water and struggling to breathe can be read as images of immersion and the need for space. A contemplative approach may focus on boundaries and grounding rather than treating distress as a spiritual requirement.');
 if(has('swimming')&&has('clear-water'))spiritualTogether.push('Clear water and swimming may offer an image of moving through experience with awareness and openness. Consider the role of ease or effort in your own spiritual framework.');
 if(has('dirty-water')&&has('swimming'))spiritualTogether.push('Swimming alongside murky water can be a metaphor for staying present amid uncertainty, without requiring that every hidden detail become clear.');
 if(has('maze')&&has('lost'))spiritualTogether.push('A labyrinth and difficulty finding direction may invite reflection on a non-linear path of discovery, where a pause or change in approach can matter as much as the destination.');
 if(has('phone')&&has('friend'))spiritualTogether.push('Communication and friendship can form an image of connection, listening and reciprocity. The dream does not establish that a message has been transmitted outside sleep.');
 if(has('mask')&&has('mirror'))spiritualTogether.push('A mask and mirror may symbolise the distinction between the roles we inhabit and the experience of witnessing ourselves. Consider what authenticity means to you.');
 if(has('childhood')&&has('return'))spiritualTogether.push('A return to childhood imagery may be a metaphor for continuity and meeting earlier aspects of your experience with present awareness.');
 if(has('jumping')&&!has('coercion')&&has('cliff'))spiritualTogether.push('A chosen leap at a threshold may symbolise willingness to encounter uncertainty. It is a metaphor, not encouragement to take physical risks.');
 if(has('desert')&&has('oasis'))spiritualTogether.push('The desert and oasis may symbolise solitude and restoration: the rhythm between inward exploration and nourishment.');
 if(has('searching')&&has('key'))spiritualTogether.push('The search and key can be contemplated as images of inquiry and readiness, without assuming the dream holds a single hidden answer.');
 if(has('bridge-broken')&&has('water'))spiritualTogether.push("A damaged crossing above water can be contemplated as an image of adapting to change when an expected passage is unavailable. It need not be a sign or instruction.");
 if(has('exam-unprepared')&&has('school'))spiritualTogether.push("The exam can be approached as a metaphor for how you assess your readiness and worth, without treating it as a test imposed by a spiritual authority.");
 if(has('locked-out')&&has('house'))spiritualTogether.push("A familiar interior that cannot be entered may invite contemplation of boundaries, belonging and the distinction between seeking access and needing it.");
 if(has('lost-object')&&has('key'))spiritualTogether.push("Losing a key may be contemplated as a shift in how you approach access or inquiry, without treating the missing object as an omen.");
 if(has('familiar-unfamiliar')&&has('childhood'))spiritualTogether.push("A familiar place in an unfamiliar form may invite reflection on the continuity of memory and the changing perspective from which you revisit it.");
 if(has('tide')&&has('beach'))spiritualTogether.push("A shore and changing tide may be contemplated as a metaphor for rhythms, the passage of experience and the changing meeting point between familiar and unfamiliar conditions.");
 if(has('map')&&has('lost'))spiritualTogether.push("A map alongside uncertainty can be contemplated as a distinction between having a framework and finding your own way through experience.");
 if(has('recurrence'))spiritualTogether.push('Repetition may make this a useful motif for ongoing reflection. It need not be treated as a prophecy, warning or message from an outside source.');
 if(!spiritualTogether.length&&matches.length>=2)spiritualTogether.push('One spiritual lens brings together '+matches.slice(0,3).map(m=>m.entry.title.toLowerCase()).join(', ')+'. Consider these as metaphors for your inner experience, and notice which associations are meaningful in your own tradition or worldview.');
 const narrative=dreamNarrative(content);
 const reportedFeelings=narrative.distinct.slice(0,8);
 // Complement the motif reading only when the account contains direct feeling evidence.
 if(narrative.waking.length&&narrative.cues.some(c=>c.phase!=='waking')){
  together.push('Your account includes feelings elsewhere in the dream report as well as on waking ('+narrative.waking.join(', ')+'). The contrast may help you decide which symbolic associations fit, without assuming that one feeling caused another.');
  spiritualTogether.push('Consider the feelings on waking ('+narrative.waking.join(', ')+') alongside the other feelings you recorded. The difference or continuity may offer a personal contemplative focus beyond the images alone.');
 }else if(reportedFeelings.length>1){
  together.push('You describe more than one feeling: '+reportedFeelings.join(', ')+'. Consider whether they coexisted or changed as the account unfolded. If you recall an image, its associations may differ depending on those feelings.');
  spiritualTogether.push('Your recorded feelings ('+reportedFeelings.join(', ')+') offer a personal lens on the experience. Consider how these experiences can coexist without needing a single fixed spiritual meaning.');
 }
 if(!matches.length&&!together.length&&reportedFeelings.length===1){
  const word=reportedFeelings[0]!;
  const phase=narrative.waking.length?'on waking':narrative.inDream.length?'in the dream':'with timing not specified';
  together.push('You explicitly describe '+word+' ('+phase+'). Even without a recognised dictionary image, that feeling is a detail you can reflect on. Consider when you first noticed it and what you remember around it.');
  spiritualTogether.push('You may contemplate the feeling you named, '+word+', as part of your own experience. You do not need to attach a spiritual cause or meaning to it.');
 }
 return {matches,together,spiritualTogether,reportedFeelings,limited:matches.length===0&&!together.length};
}
