/*
 * The question bank. Every question has a closed list of answers, so a typed answer can be checked, and each answer
 * carries a commonness: roughly what percent of people asked the question would say it. Rarity (and so points) comes
 * from that number; see rarity.ts.
 *
 * Answers are written as `Name|alias|alias=commonness`, separated by `;`. Aliases are other accepted spellings. An alias
 * shared by two answers (Roosevelt, Bush, Congo) is ambiguous on purpose: typing it asks the player to be more specific.
 *
 * `suffix: true` also accepts an answer at the end of a longer phrase ("Los Angeles Lakers" for "Lakers").
 */

export interface Answer {
  name: string;
  /** roughly what percent of people would say it (0–100) */
  c: number;
  alt: string[];
}

export interface Question {
  id: string;
  category: string;
  prompt: string;
  answers: Answer[];
  suffix?: boolean;
}

function parse(list: string): Answer[] {
  return list
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((entry) => {
      const eq = entry.lastIndexOf('=');
      const names = (eq >= 0 ? entry.slice(0, eq) : entry).split('|').map((n) => n.trim());
      const c = eq >= 0 ? Number(entry.slice(eq + 1)) : 0.5;
      return { name: names[0], c, alt: names.slice(1) };
    });
}

function q(id: string, category: string, prompt: string, list: string, suffix = false): Question {
  return { id, category, prompt, answers: parse(list), ...(suffix ? { suffix } : {}) };
}

export const BANK: Question[] = [
  q('us-states', 'Geography', 'Name a US state', `
    California=55; Texas=55; New York=50; Florida=45; Hawaii=25; Alaska=25; Washington=18; Ohio=15; Georgia=14;
    Illinois=12; Arizona=12; Colorado=12; Nevada=10; Michigan=10; Pennsylvania=10; Oregon=9; New Jersey=9;
    Massachusetts=8; Virginia=8; North Carolina=8; Tennessee=7; Louisiana=7; Utah=6; Kentucky=6; Alabama=6; Montana=5;
    Idaho=5; Maine=5; Minnesota=5; Wisconsin=5; Missouri=5; South Carolina=5; Kansas=5; Oklahoma=5; Iowa=4; Nebraska=4;
    Indiana=4; Maryland=4; Mississippi=4; Arkansas=4; New Mexico=4; Vermont=3; Connecticut=3; Wyoming=3;
    West Virginia=3; North Dakota=2; South Dakota=2; Rhode Island=2; New Hampshire=2; Delaware=1.5`),

  q('state-capitals', 'Geography', 'Name a US state capital', `
    Sacramento=25; Austin=25; Boston=20; Atlanta=18; Denver=15; Honolulu=12; Phoenix=12; Nashville=10;
    Salt Lake City=8; Albany=6; Tallahassee=6; Springfield=6; Juneau=5; Columbus=5; Indianapolis=5; Richmond=5;
    Raleigh=5; Providence=3; Hartford=3; Harrisburg=3; Madison=3; Saint Paul=3; Des Moines=3; Oklahoma City=3;
    Little Rock=3; Baton Rouge=3; Santa Fe=3; Trenton=2; Annapolis=2; Dover=2; Augusta=2; Lansing=2; Lincoln=2;
    Topeka=2; Jackson=2; Montgomery=2; Boise=2; Carson City=2; Concord=1.5; Montpelier=1.5; Columbia=1.5;
    Charleston=1.5; Olympia=1.5; Salem=1.5; Frankfort=1; Helena=1; Cheyenne=1; Bismarck=1; Jefferson City=1;
    Pierre=0.8`),

  q('europe', 'Geography', 'Name a country in Europe', `
    France=45; Germany=45; Italy=40; Spain=40; United Kingdom|UK|Britain|Great Britain|England=35; Greece=18;
    Russia=15; Portugal=15; Netherlands|Holland=15; Ireland=12; Sweden=12; Norway=12; Switzerland=12; Poland=10;
    Belgium=9; Austria=9; Denmark=9; Finland=8; Ukraine=8; Iceland=6; Czech Republic|Czechia=5; Hungary=5; Croatia=5;
    Romania=4; Turkey|Turkiye=4; Serbia=3; Bulgaria=3; Luxembourg=3; Monaco=3; Slovakia=2; Slovenia=2; Malta=2;
    Belarus=2; Lithuania=2; Latvia=2; Estonia=2; Albania=2; Bosnia and Herzegovina|Bosnia=2;
    Vatican City|Vatican|Holy See=2; Liechtenstein=1.5; Cyprus=1.5; North Macedonia|Macedonia=1; Montenegro=1;
    Moldova=1; Andorra=1; San Marino=1; Kosovo=1; Georgia=0.5; Armenia=0.5; Azerbaijan=0.5; Kazakhstan=0.5`),

  q('africa', 'Geography', 'Name a country in Africa', `
    Egypt=45; South Africa=35; Nigeria=30; Kenya=28; Morocco=20; Ethiopia=18; Ghana=15; Madagascar=10; Somalia=10;
    Sudan=9; Libya=8; Algeria=8; Tunisia=7; Uganda=7; Tanzania=7; Zimbabwe=7;
    Democratic Republic of the Congo|DRC|DR Congo|Congo|Zaire=6; Rwanda=6; Senegal=5; Cameroon=5; Angola=4;
    Mozambique=4; Namibia=4; Botswana=4; Zambia=4; Mali=4; Ivory Coast|Cote d'Ivoire=4; Liberia=3; Sierra Leone=3;
    Chad=3; Niger=3; Mauritania=2; Burkina Faso=2; Malawi=2; Eritrea=2; South Sudan=2; Guinea=2;
    Republic of the Congo|Congo-Brazzaville|Congo=2; Gabon=1.5; Benin=1.5; Togo=1.5; Gambia|The Gambia=1.5;
    Mauritius=1.5; Seychelles=1.5; Equatorial Guinea=1; Guinea-Bissau=1; Lesotho=1; Eswatini|Swaziland=1; Burundi=1;
    Djibouti=1; Cape Verde|Cabo Verde=1; Central African Republic|CAR=1; Comoros=0.5;
    Sao Tome and Principe=0.3`),

  q('asia', 'Geography', 'Name a country in Asia', `
    China=45; Japan=45; India=40; South Korea|Korea=20; Thailand=15; Vietnam=15; North Korea|Korea=12;
    Philippines=12; Indonesia=10; Pakistan=10; Malaysia=8; Singapore=8; Iran=8; Saudi Arabia=8; Afghanistan=7;
    Iraq=7; Israel=6; Nepal=6; Bangladesh=6; Taiwan=6; Sri Lanka=5; Mongolia=5; Cambodia=5;
    United Arab Emirates|UAE=5; Qatar=4; Syria=4; Laos=3; Myanmar|Burma=3; Kazakhstan=3; Kuwait=3; Yemen=3;
    Jordan=3; Lebanon=3; Russia=3; Uzbekistan=2; Bhutan=2; Maldives=2; Bahrain=2; Oman=2; Palestine=2;
    Turkey|Turkiye=3; Turkmenistan=1; Kyrgyzstan=1; Tajikistan=1; Brunei=1; East Timor|Timor-Leste=1; Georgia=1;
    Armenia=1; Azerbaijan=1; Cyprus=0.5`),

  q('south-america', 'Geography', 'Name a country in South America', `
    Brazil=55; Argentina=45; Chile=30; Peru=30; Colombia=30; Venezuela=20; Ecuador=15; Bolivia=15; Uruguay=10;
    Paraguay=10; Guyana=3; Suriname=2; French Guiana=1`),

  q('canada', 'Geography', 'Name a Canadian province or territory', `
    Ontario=45; Quebec=40; British Columbia|BC=35; Alberta=30; Manitoba=15; Nova Scotia=15; Saskatchewan=12;
    New Brunswick=8; Newfoundland and Labrador|Newfoundland=8; Prince Edward Island|PEI=8; Yukon=6;
    Northwest Territories=4; Nunavut=4`),

  q('elements', 'Science', 'Name a chemical element', `
    Oxygen=50; Hydrogen=45; Carbon=35; Gold=30; Iron=28; Helium=25; Nitrogen=20; Silver=18; Copper=14; Sodium=10;
    Calcium=10; Neon=9; Lead=9; Uranium=8; Aluminium|Aluminum=8; Chlorine=7; Potassium=7; Zinc=6; Mercury=6;
    Platinum=6; Plutonium=5; Titanium=5; Magnesium=5; Sulfur|Sulphur=5; Lithium=5; Tin=4; Nickel=4; Silicon=4;
    Phosphorus=3; Argon=3; Fluorine=3; Iodine=3; Krypton=2.5; Radon=2; Xenon=2; Cobalt=2; Chromium=2; Tungsten=2;
    Boron=2; Arsenic=2; Beryllium=1.5; Manganese=1.5; Radium=1.5; Bromine=1; Cesium|Caesium=1; Bismuth=1;
    Palladium=1; Osmium=0.8; Iridium=0.8; Vanadium=0.8; Gallium=0.8; Selenium=0.8; Barium=0.8; Germanium=0.6;
    Strontium=0.6; Cadmium=0.6; Thorium=0.6; Americium=0.6; Einsteinium=0.6; Polonium=0.6; Antimony=0.5;
    Tellurium=0.4; Curium=0.4; Neptunium=0.4; Francium=0.4; Rubidium=0.4; Zirconium=0.4; Fermium=0.3; Nobelium=0.3;
    Scandium=0.3; Yttrium=0.3; Niobium=0.3; Molybdenum=0.3; Rhodium=0.3; Indium=0.3; Californium=0.3;
    Neodymium=0.3; Technetium=0.2; Ruthenium=0.2; Hafnium=0.2; Tantalum=0.2; Rhenium=0.2; Thallium=0.2;
    Astatine=0.2; Actinium=0.2; Berkelium=0.2; Mendelevium=0.2; Lanthanum=0.2; Cerium=0.2; Protactinium=0.1;
    Lawrencium=0.1; Rutherfordium=0.1; Dubnium=0.1; Seaborgium=0.1; Bohrium=0.1; Hassium=0.1; Meitnerium=0.1;
    Darmstadtium=0.1; Roentgenium=0.1; Copernicium=0.1; Nihonium=0.1; Flerovium=0.1; Moscovium=0.1;
    Livermorium=0.1; Tennessine=0.1; Oganesson=0.1; Praseodymium=0.1; Promethium=0.1; Samarium=0.1; Europium=0.1;
    Gadolinium=0.1; Terbium=0.1; Dysprosium=0.1; Holmium=0.1; Erbium=0.1; Thulium=0.1; Ytterbium=0.1;
    Lutetium=0.1`),

  q('moons', 'Space', 'Name a moon in our solar system', `
    The Moon|Moon|Luna|Earth's moon=50; Titan=30; Europa=25; Io=20; Ganymede=18; Phobos=12; Charon=9; Callisto=8;
    Enceladus=8; Triton=7; Deimos=6; Mimas=3; Oberon=3; Titania=3; Miranda=3; Ariel=2; Rhea=2; Iapetus=2; Umbriel=1;
    Dione=1; Tethys=1; Hyperion=1; Phoebe=1; Puck=1; Nereid=1; Proteus=1; Amalthea=1; Pandora=1; Prometheus=1;
    Janus=1; Himalia=0.5; Epimetheus=0.5; Nix=0.5; Hydra=0.5; Kerberos=0.2; Styx=0.2; Dysnomia=0.2; Thebe=0.3;
    Metis=0.3; Adrastea=0.2; Atlas=0.3; Pan=0.3; Daphnis=0.2; Larissa=0.2; Galatea=0.2; Despina=0.2; Thalassa=0.2;
    Naiad=0.2; Cordelia=0.2; Ophelia=0.2; Bianca=0.2; Cressida=0.2; Desdemona=0.2; Juliet=0.2; Portia=0.2;
    Rosalind=0.2; Belinda=0.2; Caliban=0.2; Sycorax=0.2`),

  q('constellations', 'Space', 'Name a constellation', `
    Orion=35; Ursa Major|Big Dipper|Great Bear=30; Ursa Minor|Little Dipper|Little Bear=15; Cassiopeia=10;
    Scorpius|Scorpio=8; Leo=6; Pegasus=6; Andromeda=6; Taurus=5; Gemini=5; Crux|Southern Cross=5; Draco=4;
    Cygnus=4; Perseus=4; Hercules=4; Canis Major=4; Sagittarius=4; Cancer=3; Aries=3; Virgo=3; Aquarius=3; Libra=2;
    Capricornus|Capricorn=2; Pisces=2; Lyra=2; Aquila=2; Canis Minor=2; Centaurus=2; Hydra=2; Phoenix=2;
    Cepheus=1.5; Bootes=1.5; Ophiuchus=1.5; Auriga=1; Corona Borealis=1; Lupus=1; Corona Australis=0.5;
    Monoceros=0.5; Serpens=0.5; Eridanus=0.5; Lepus=0.5; Columba=0.5; Carina=0.5; Vela=0.5; Corvus=0.5;
    Leo Minor=0.5; Delphinus=0.5; Puppis=0.4; Crater=0.4; Lynx=0.4; Triangulum=0.4; Cetus=0.4; Pyxis=0.3;
    Sextans=0.3; Sagitta=0.3; Coma Berenices=0.3; Antlia=0.2; Camelopardalis=0.2; Lacerta=0.2; Vulpecula=0.2;
    Equuleus=0.2; Piscis Austrinus=0.2; Grus=0.2; Tucana=0.2; Indus=0.2; Pavo=0.2; Ara=0.2; Sculptor=0.2;
    Fornax=0.2; Dorado=0.2; Scutum=0.2; Canes Venatici=0.2; Telescopium=0.1; Microscopium=0.1; Caelum=0.1;
    Horologium=0.1; Reticulum=0.1; Pictor=0.1; Volans=0.1; Chamaeleon=0.1; Musca=0.1; Apus=0.1; Octans=0.1;
    Hydrus=0.1; Mensa=0.1; Circinus=0.1; Norma=0.1; Triangulum Australe=0.1`),

  q('zodiac', 'Pop culture', 'Name a sign of the zodiac', `
    Leo=20; Aries=18; Gemini=18; Scorpio=18; Taurus=15; Cancer=15; Virgo=15; Libra=12; Pisces=12; Sagittarius=10;
    Capricorn=10; Aquarius=10`),

  q('greek-gods', 'Mythology', 'Name a Greek god, goddess or Titan', `
    Zeus=60; Poseidon=40; Hades=40; Athena=35; Apollo=30; Aphrodite=30; Ares=20; Hermes=20; Artemis=18; Hera=18;
    Dionysus=12; Hephaestus=8; Demeter=8; Persephone=6; Eros=5; Hestia=4; Nike=4; Pan=4; Cronus|Kronos=4; Gaia|Gaea=3;
    Atlas=2; Prometheus=2; Uranus|Ouranos=2; Hecate=2; Nemesis=2; Helios=2; Thanatos=1.5; Morpheus=1.5; Hypnos=1;
    Selene=1; Eos=1; Iris=1; Tyche=1; Asclepius=1; Rhea=1; Oceanus=0.5; Hyperion=0.5; Themis=0.5; Mnemosyne=0.5;
    Nyx=0.8; Erebus=0.3; Chaos=0.5; Hebe=0.5; Triton=0.5; Boreas=0.3; Zephyrus=0.3; Aeolus=0.3; Priapus=0.2;
    Harmonia=0.2; Eris=0.5; Phobos=0.3; Deimos=0.3; Enyo=0.1; Metis=0.2; Leto=0.3; Maia=0.2; Dione=0.1; Tethys=0.2;
    Coeus=0.1; Crius=0.1; Iapetus=0.2; Epimetheus=0.3; Pontus=0.1; Nereus=0.2`),

  q('nba', 'Sports', 'Name an NBA team', `
    Lakers=45; Celtics=30; Bulls=30; Warriors=25; Knicks=15; Heat=15; Spurs=10; Nets=8; Mavericks|Mavs=8; Rockets=8;
    76ers|Sixers=7; Clippers=6; Raptors=6; Suns=6; Bucks=6; Cavaliers|Cavs=6; Nuggets=5; Thunder=4;
    Trail Blazers|Blazers=4; Jazz=4; Magic=4; Kings=3; Timberwolves|Wolves=3; Pistons=3; Pacers=3; Hawks=3;
    Hornets=3; Grizzlies=2; Pelicans=2; Wizards=2`, true),

  q('nfl', 'Sports', 'Name an NFL team', `
    Cowboys=35; Patriots=30; Packers=25; Steelers=25; Chiefs=25; 49ers|Niners|Forty Niners=20; Eagles=20; Giants=15;
    Bears=15; Broncos=10; Seahawks=10; Raiders=10; Dolphins=10; Ravens=8; Saints=8; Bills=8; Jets=8; Rams=7;
    Falcons=6; Vikings=6; Lions=6; Colts=6; Buccaneers|Bucs=6; Browns=5; Chargers=4; Bengals=4; Panthers=4; Titans=3;
    Cardinals=3; Texans=3; Jaguars|Jags=3; Commanders|Washington=3`, true),

  q('shakespeare', 'Literature', 'Name a play by Shakespeare', `
    Romeo and Juliet=55; Hamlet=50; Macbeth=40; Othello=20; A Midsummer Night's Dream|Midsummer Night's Dream=18;
    King Lear=15; Julius Caesar=15; The Tempest=10; Much Ado About Nothing=8; The Merchant of Venice=8;
    Twelfth Night=7; The Taming of the Shrew=7; As You Like It=4; Richard III=4; Henry V=4; Antony and Cleopatra=4;
    The Comedy of Errors=2; All's Well That Ends Well=2; The Winter's Tale=2; Titus Andronicus=2;
    Henry IV Part 1|Henry IV=2; Measure for Measure=1.5; Coriolanus=1; The Two Gentlemen of Verona=1;
    Love's Labour's Lost|Love's Labor's Lost=1; The Merry Wives of Windsor=1; Richard II=1; Henry VIII=0.8;
    Timon of Athens=0.5; Troilus and Cressida=0.5; Cymbeline=0.5; Pericles=0.5; King John=0.5; Henry IV Part 2=0.5;
    Henry VI Part 1|Henry VI=0.5; Henry VI Part 2=0.3; Henry VI Part 3=0.3; The Two Noble Kinsmen=0.2`),

  q('bones', 'Science', 'Name a bone in the human body', `
    Femur=35; Skull|Cranium=30; Rib|Ribs=25; Tibia=15; Humerus=15; Fibula=12; Clavicle|Collarbone=12; Radius=10;
    Ulna=10; Patella|Kneecap=10; Vertebra|Vertebrae|Spine=10; Pelvis|Hip bone=10; Mandible|Jawbone|Jaw=10;
    Scapula|Shoulder blade=8; Sternum|Breastbone=8; Coccyx|Tailbone=6; Phalanges|Phalanx|Finger bones=5; Sacrum=3;
    Metacarpals|Metacarpal=3; Metatarsals|Metatarsal=3; Stapes|Stirrup=3; Carpals|Carpal=2; Tarsals|Tarsal=2;
    Maxilla=2; Incus|Anvil=2; Malleus|Hammer=2; Calcaneus|Heel bone=1.5; Hyoid=1; Talus=1; Frontal bone=1;
    Parietal bone=1; Temporal bone=1; Occipital bone=1; Zygomatic|Cheekbone=1; Nasal bone=0.8; Sphenoid=0.5;
    Ethmoid=0.5; Scaphoid=0.5; Ilium=0.5; Atlas=0.5; Axis=0.4; Vomer=0.3; Lacrimal=0.3; Palatine=0.3; Ischium=0.3;
    Pubis=0.3; Lunate=0.2; Cuboid=0.2; Navicular=0.2; Cuneiform=0.2; Sesamoid=0.2; Triquetrum=0.1; Pisiform=0.1;
    Trapezium=0.1; Trapezoid=0.1; Capitate=0.1; Hamate=0.1`),

  q('orchestra', 'Music', 'Name an instrument in a symphony orchestra', `
    Violin=45; Cello=25; Flute=25; Trumpet=25; Piano=15; Clarinet=15; Trombone=15; Viola=10;
    Double bass|Bass|Contrabass|Upright bass=10; Harp=10; Oboe=10; French horn|Horn=10; Tuba=10;
    Timpani|Kettle drum|Kettledrum=6; Bassoon=6; Piccolo=5; Cymbals|Cymbal=5; Triangle=5; Snare drum|Drum=4;
    Bass drum|Drum=4; Xylophone=4; Glockenspiel=3; Saxophone|Sax=3; Gong|Tam-tam=2; Tambourine=2; Organ=2;
    English horn|Cor anglais=1.5; Marimba=1.5; Harpsichord=1.5; Celesta=1; Tubular bells|Chimes=1; Castanets=1;
    Vibraphone=1; Contrabassoon=0.8; Bass clarinet=0.8; Woodblock|Wood block=0.5; Cornet=0.5; Euphonium=0.5;
    Bass trombone=0.5; Wagner tuba=0.2`),

  q('presidents', 'History', 'Name a US president', `
    George Washington|Washington=50; Abraham Lincoln|Lincoln|Abe Lincoln=45; Barack Obama|Obama=30;
    Donald Trump|Trump=30; Joe Biden|Biden=20; John F. Kennedy|JFK|Kennedy=20; Thomas Jefferson|Jefferson=15;
    Franklin D. Roosevelt|Franklin Roosevelt|FDR|Roosevelt=10; Ronald Reagan|Reagan=10; Bill Clinton|Clinton=10;
    Theodore Roosevelt|Teddy Roosevelt|Roosevelt=8; George W. Bush|George W Bush|Dubya|Bush=8;
    Richard Nixon|Nixon=8; Jimmy Carter|Carter=6; John Adams|Adams=5; Andrew Jackson|Jackson=5;
    Dwight D. Eisenhower|Eisenhower|Ike=5; George H. W. Bush|George HW Bush|Bush=4; Harry S. Truman|Truman=4;
    James Madison|Madison=4; James Monroe|Monroe=3; Lyndon B. Johnson|LBJ|Lyndon Johnson|Johnson=3;
    Ulysses S. Grant|Grant=3; John Quincy Adams|Adams=2; Gerald Ford|Ford=2; Woodrow Wilson|Wilson=2;
    Herbert Hoover|Hoover=2; Calvin Coolidge|Coolidge=1.5; William McKinley|McKinley=1.5;
    William Howard Taft|Taft=1.5; Andrew Johnson|Johnson=1; Warren G. Harding|Harding=1; James K. Polk|Polk=1;
    Grover Cleveland|Cleveland=1; Martin Van Buren|Van Buren=1; William Henry Harrison|Harrison=1;
    James A. Garfield|Garfield=0.8; Benjamin Harrison|Harrison=0.5; John Tyler|Tyler=0.5;
    Zachary Taylor|Taylor=0.5; Millard Fillmore|Fillmore=0.5; Franklin Pierce|Pierce=0.5;
    James Buchanan|Buchanan=0.5; Rutherford B. Hayes|Hayes=0.5; Chester A. Arthur|Chester Arthur|Arthur=0.4`),

  q('pixar', 'Movies', 'Name a Pixar feature film', `
    Toy Story=50; Finding Nemo=40; Monsters, Inc.|Monsters Inc=30; Cars=30; The Incredibles|Incredibles=30; Up=25;
    Inside Out=25; Coco=20; Ratatouille=20; WALL-E|Wall E=18; Brave=10; Toy Story 3=8; Finding Dory=8;
    A Bug's Life=8; Toy Story 2=6; Soul=6; Luca=6; Turning Red=6; Inside Out 2=6; Toy Story 4=5;
    Monsters University=5; Incredibles 2=5; Elemental=4; Cars 2=3; Onward=3; The Good Dinosaur=3; Lightyear=3;
    Cars 3=2; Elio=2; Hoppers=2; Toy Story 5=4`),

  q('taylor', 'Music', 'Name a Taylor Swift studio album', `
    1989=25; Red=20; Folklore=18; Midnights=15; Reputation=15; Lover=12; Fearless=12;
    The Tortured Poets Department|Tortured Poets Department|TTPD=10; The Life of a Showgirl|Life of a Showgirl=10;
    Speak Now=8; Evermore=8; Taylor Swift|Debut=5`),

  q('body-3', 'Wordplay', 'Name a body part with exactly three letters', `
    Arm=40; Leg=40; Eye=35; Ear=30; Toe=25; Lip=20; Hip=18; Jaw=15; Rib=12; Gum=8; Gut=5; Lid=3; Lap=3; Abs=3;
    Pec=2; Bum=1`),
];

export const BANK_BY_ID = new Map(BANK.map((x) => [x.id, x]));
