/*
 * The question bank. Every question has a closed list of answers, so a typed answer can be checked, and each answer
 * carries a commonness: roughly what percent of people asked the question would say it. Rarity (and so points) comes
 * from that number; see rarity.ts.
 *
 * Answers are written as `Name|alias|alias=commonness`, separated by `;`. Aliases are other accepted spellings. An alias
 * shared by two answers (Tulip, Blacksmith) is ambiguous on purpose: typing it asks the player to be more specific.
 *
 * A question can list filler words that are ignored around an answer, so "Diamond Ore" counts as Diamond and
 * "Music Disc Cat" as Cat.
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
  /** words ignored around an answer ("ore" in "Diamond Ore") */
  filler?: string[];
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

function q(id: string, category: string, prompt: string, list: string, filler?: string): Question {
  return { id, category, prompt, answers: parse(list), ...(filler ? { filler: filler.split(' ') } : {}) };
}

export const BANK: Question[] = [
  q('hurt-mobs', 'Mobs', 'Name a mob that can hurt you', `
    Zombie=60; Creeper=60; Skeleton=50; Spider=40; Enderman=35; Ender Dragon|Dragon=15; Witch=15; Slime=12; Wither=10;
    Blaze=10; Ghast=10; Phantom=10; Warden=10; Drowned=8; Wolf=6; Zombified Piglin|Zombie Pigman|Pigman=6; Pillager=6;
    Wither Skeleton=6; Iron Golem|Golem=5; Bee=5; Piglin=5; Husk=4; Cave Spider=4; Silverfish=4; Magma Cube=4;
    Stray=3; Vindicator=3; Evoker=3; Ravager=3; Guardian=3; Shulker=3; Vex=2; Elder Guardian=2; Endermite=2; Hoglin=2;
    Polar Bear=2; Breeze=2; Zombie Villager=2; Creaking=1.5; Zoglin=1; Piglin Brute=1; Llama=1; Goat=1; Pufferfish=1;
    Bogged=1; Dolphin=0.5; Panda=0.5; Trader Llama=0.3; Camel Husk=0.3; Parched=0.3; Zombie Nautilus=0.3`),

  q('passive-mobs', 'Mobs', 'Name a mob that never attacks', `
    Pig=50; Cow=50; Sheep=45; Chicken=45; Horse=25; Villager=15; Rabbit|Bunny=10; Cat=10; Squid=8; Axolotl=8; Bat=6;
    Donkey=6; Parrot=6; Fox=6; Mooshroom|Mooshroom Cow|Mushroom Cow=6; Turtle|Sea Turtle=5; Frog=5; Ocelot=4; Mule=4;
    Allay=3; Camel=3; Sniffer=3; Armadillo=3; Glow Squid=3; Snow Golem|Snowman=3; Wandering Trader=3; Cod=2; Salmon=2;
    Tropical Fish=2; Strider=2; Happy Ghast=2; Copper Golem=1.5; Skeleton Horse=1; Tadpole=1; Zombie Horse=0.5;
    Nautilus=0.5`),

  q('nether-mobs', 'Mobs', 'Name a mob that spawns in the Nether', `
    Ghast=40; Blaze=35; Piglin=30; Zombified Piglin|Zombie Pigman|Pigman=30; Magma Cube=25; Wither Skeleton=25;
    Hoglin=12; Strider=10; Piglin Brute=4; Enderman=3; Skeleton=3`),

  q('rideable', 'Mobs', 'Name something you can ride', `
    Horse=55; Pig=30; Boat=25; Minecart=25; Donkey=15; Llama=10; Mule=8; Camel=8; Strider=8; Skeleton Horse=5;
    Happy Ghast=4; Zombie Horse=3; Bamboo Raft|Raft=2; Trader Llama=1; Nautilus=1; Ravager=0.5`),

  q('biomes', 'Exploring', 'Name a biome', `
    Plains=45; Desert=45; Forest=40; Jungle=35; Ocean=25; Taiga=20; Savanna=18; Swamp=18; Mushroom Fields|Mushroom Island=15;
    Badlands|Mesa=15; Snowy Plains|Snowy Tundra|Tundra=12; Birch Forest=10; Dark Forest|Roofed Forest=10; Cherry Grove=10;
    Deep Dark=10; Nether Wastes=6; Ice Spikes=8; Mangrove Swamp=6; Beach=6; River=6; Lush Caves=6; Flower Forest=5;
    Crimson Forest=5; Warped Forest=5; Soul Sand Valley=5; Dripstone Caves=4; Basalt Deltas=4; Bamboo Jungle=4;
    Snowy Taiga=4; Deep Ocean=3; Frozen Ocean=3; Warm Ocean=3; Meadow=3; Sunflower Plains=3; Pale Garden=3;
    The End=3; Snowy Beach=1.5; Frozen River=1.5; Grove=1.5; Snowy Slopes=1.5; Jagged Peaks=1.5; Frozen Peaks=1;
    Stony Peaks=1; Windswept Hills|Extreme Hills=2; Windswept Forest=0.8; Windswept Gravelly Hills=0.5;
    Windswept Savanna=0.5; Old Growth Pine Taiga|Giant Tree Taiga|Mega Taiga=1.5; Old Growth Spruce Taiga=0.6;
    Old Growth Birch Forest=0.6; Sparse Jungle=0.6; Savanna Plateau=0.6; Eroded Badlands=0.6; Wooded Badlands=0.6;
    Lukewarm Ocean=1; Cold Ocean=1; Deep Frozen Ocean=0.4; Deep Lukewarm Ocean=0.2; Deep Cold Ocean=0.2;
    Stony Shore=0.6; End Highlands=0.3; End Midlands=0.2; Small End Islands=0.2; End Barrens=0.2;
    The Void=0.3`, 'biome'),

  q('ores', 'Mining', 'Name an ore', `
    Diamond=60; Iron=50; Coal=40; Gold=40; Emerald=25; Redstone=25; Lapis Lazuli|Lapis=20; Copper=15;
    Nether Quartz|Quartz=8; Ancient Debris|Netherite=8; Nether Gold=4`, 'ore ores'),

  q('light', 'Mining', 'Name a block that gives off light', `
    Torch=55; Glowstone=35; Lava=25; Lantern=20; Sea Lantern=15; Jack o'Lantern|Jack o Lantern|Jack-o-Lantern=12;
    Redstone Lamp=12; Campfire=12; Fire=10; Redstone Torch=10; Beacon=8; Shroomlight=6; Soul Torch=6; Soul Lantern=5;
    End Rod=5; Magma Block=5; Froglight=4; Candle=4; Glow Lichen=3; Sea Pickle=3; Soul Campfire=3; Glow Berries=2;
    Crying Obsidian=2; Respawn Anchor=1.5; Conduit=1.5; Copper Bulb=1.5; Amethyst Cluster=1; Nether Portal=2;
    End Portal=1; Furnace=2; Enchanting Table=0.5; Brewing Stand=0.5; Sculk Catalyst=0.5; Dragon Egg=0.3;
    Light Block=0.3; Ender Chest=0.5`),

  q('enchantments', 'Enchanting', 'Name an enchantment', `
    Sharpness|Sharp=50; Efficiency|Eff=35; Protection|Prot=35; Unbreaking|Unb=35; Mending=30; Fortune=25; Silk Touch|Silk=25; Fire Aspect=20;
    Looting=18; Feather Falling|FF=15; Knockback=12; Infinity=12; Power=10; Smite=8; Flame=8; Punch=6; Thorns=6;
    Respiration=5; Depth Strider=5; Frost Walker=5; Aqua Affinity=4; Fire Protection=4; Blast Protection=4;
    Bane of Arthropods|Bane=4; Riptide=4; Loyalty=4; Sweeping Edge=3; Projectile Protection=3; Channeling=3; Multishot=3;
    Soul Speed=2; Swift Sneak=2; Luck of the Sea=2; Lure=2; Impaling=2; Quick Charge=2; Piercing=2;
    Curse of Vanishing|Vanishing=2; Curse of Binding|Binding=2; Density=1; Breach=1; Wind Burst=1; Lunge=0.5`, 'enchantment'),

  q('effects', 'Brewing', 'Name a status effect', `
    Speed|Swiftness=40; Strength=35; Poison=30; Regeneration|Regen=30; Invisibility|Invis=25; Night Vision=20; Fire Resistance|Fire Res=20;
    Slowness=18; Jump Boost|Leaping|Jump=15; Weakness=12; Instant Health|Healing=12; Water Breathing=10; Haste=10;
    Wither=8; Instant Damage|Harming=8; Nausea=8; Blindness=8; Resistance=8; Slow Falling=6; Levitation=6; Hunger=6;
    Absorption=5; Mining Fatigue=4; Glowing=4; Saturation=3; Darkness=3; Health Boost=2; Luck=2; Bad Omen=3;
    Hero of the Village=2; Conduit Power=1.5; Dolphin's Grace=1.5; Bad Luck|Unluck=0.8; Trial Omen=0.8; Raid Omen=0.8;
    Wind Charged|Wind Charge=0.6; Weaving=0.5; Oozing=0.5; Infested=0.5`, 'effect potion of'),

  q('brewing', 'Brewing', 'Name a brewing ingredient', `
    Nether Wart|Netherwart=40; Blaze Powder=35; Redstone Dust|Redstone=20; Glowstone Dust|Glowstone=20; Sugar=15;
    Spider Eye=15; Gunpowder=15; Fermented Spider Eye=12; Magma Cream=10; Golden Carrot=10; Ghast Tear=8;
    Glistering Melon Slice|Glistering Melon|Golden Melon=8; Rabbit's Foot|Rabbit Foot=6; Pufferfish=6;
    Phantom Membrane=5; Turtle Shell|Turtle Helmet=4; Dragon's Breath=4; Breeze Rod=1.5; Slime Block=1; Cobweb=1;
    Stone=0.5; Water Bottle=3`),

  q('food', 'Farming', 'Name a food you can eat', `
    Steak|Cooked Beef|Beef|Raw Beef=45; Apple=40; Bread=40; Golden Apple=30; Porkchop|Cooked Porkchop|Raw Porkchop=25;
    Carrot=25; Chicken|Cooked Chicken|Raw Chicken=20; Potato|Baked Potato=20; Cake=15; Cookie=12; Melon Slice|Melon=12;
    Rotten Flesh=12; Pumpkin Pie=10; Mushroom Stew=8; Enchanted Golden Apple|Notch Apple=8; Golden Carrot=8;
    Cod|Cooked Cod|Raw Cod|Fish=8; Salmon|Cooked Salmon|Raw Salmon=8; Mutton|Cooked Mutton=6; Beetroot=6;
    Sweet Berries=6; Rabbit|Cooked Rabbit=4; Spider Eye=4; Rabbit Stew=4; Honey Bottle|Honey=4; Glow Berries=4;
    Dried Kelp|Kelp=4; Beetroot Soup=3; Chorus Fruit=4; Suspicious Stew=3; Pufferfish=2; Tropical Fish=2;
    Poisonous Potato=1.5`),

  q('crops', 'Farming', 'Name a crop you can farm', `
    Wheat=55; Carrot|Carrots=45; Potato|Potatoes=40; Sugar Cane=25; Pumpkin=20; Melon=20; Beetroot=15; Bamboo=8;
    Cactus=8; Nether Wart=6; Cocoa Beans|Cocoa=5; Sweet Berries=5; Kelp=3; Mushroom|Mushrooms=3; Chorus Fruit=2;
    Glow Berries=2; Torchflower=1; Pitcher Plant=1; Sea Pickle=0.5`),

  q('flowers', 'Farming', 'Name a flower', `
    Poppy|Rose=45; Dandelion=40; Red Tulip|Tulip=4; Orange Tulip|Tulip=2; White Tulip|Tulip=2; Pink Tulip|Tulip=2; Sunflower=20;
    Blue Orchid=12; Cornflower=8; Oxeye Daisy|Daisy=8; Lily of the Valley=8; Allium=6; Azure Bluet|Bluet=5;
    Peony=4; Lilac=4; Rose Bush=4; Wither Rose=4; Torchflower=3; Pitcher Plant=2; Pink Petals=2; Spore Blossom=1.5;
    Chorus Flower=1; Eyeblossom=1; Wildflowers=1; Cactus Flower=0.5`),

  q('wood', 'Crafting', 'Name a type of wood', `
    Oak=55; Birch=35; Spruce=30; Jungle=18; Dark Oak=15; Acacia=12; Cherry=10; Mangrove=6; Crimson=4; Warped=4;
    Bamboo=3; Pale Oak=2`, 'wood log logs planks plank'),

  q('dyes', 'Crafting', 'Name a dye color', `
    Red=30; Blue=30; Green=25; Yellow=22; Black=22; White=20; Orange=12; Purple=12; Pink=10; Light Blue=5; Lime=5;
    Gray|Grey=4; Brown=4; Cyan=3; Magenta=3; Light Gray|Light Grey=1.5`, 'dye'),

  q('armor', 'Crafting', 'Name an armor material', `
    Diamond=55; Iron=50; Netherite=40; Gold=30; Leather=25; Chainmail|Chain=12; Turtle Shell|Turtle=3; Copper=3`, 'armor'),

  q('headwear', 'Crafting', 'Name something you can wear on your head', `
    Diamond Helmet=30; Iron Helmet=25; Netherite Helmet=20; Carved Pumpkin|Pumpkin=20; Gold Helmet|Golden Helmet=12;
    Leather Cap|Leather Helmet=12; Creeper Head=10; Chainmail Helmet=8; Turtle Shell|Turtle Helmet=6;
    Zombie Head=5; Skeleton Skull=5; Wither Skeleton Skull=5; Player Head=3; Dragon Head=3; Piglin Head=1.5;
    Copper Helmet=1.5`),

  q('tools', 'Crafting', 'Name a tool or weapon', `
    Pickaxe=55; Sword=55; Axe=40; Shovel=35; Bow=30; Hoe=20; Crossbow=15; Trident=12; Fishing Rod=10; Shears=8;
    Flint and Steel=8; Shield=8; Mace=6; Bucket=3; Spyglass=2; Brush=2; Compass=2; Clock=1; Spear=1.5;
    Carrot on a Stick=1; Warped Fungus on a Stick=0.5; Lead=0.5; Wind Charge=1`),

  q('redstone', 'Redstone', 'Name a redstone component', `
    Redstone Dust|Redstone|Redstone Wire=30; Lever=30; Piston=30; Button=25; Repeater|Redstone Repeater=25;
    Redstone Torch=25; Comparator|Redstone Comparator=20; Pressure Plate=20; Sticky Piston=15; Observer=15;
    Hopper=12; Dispenser=10; Dropper=8; Redstone Lamp=8; Redstone Block|Block of Redstone=6; Note Block=5;
    Daylight Detector|Daylight Sensor=5; Tripwire Hook|Tripwire=5; Target|Target Block=3; Trapped Chest=3;
    Sculk Sensor=2; Calibrated Sculk Sensor=1; Crafter=1.5; Lectern=1; Lightning Rod=1; Copper Bulb=1;
    Command Block=1`),

  q('structures', 'Exploring', 'Name a structure you can find in the world', `
    Village=50; Nether Fortress|Fortress=20; Stronghold=20; Mineshaft|Abandoned Mineshaft=18; Desert Temple|Desert Pyramid=15;
    Woodland Mansion|Mansion=12; Ocean Monument|Monument=12; Jungle Temple|Jungle Pyramid=10; Shipwreck=10; End City=10;
    Ancient City=10; Pillager Outpost|Outpost=8; Bastion Remnant|Bastion=8; Witch Hut|Swamp Hut=6; Igloo=6;
    Ruined Portal=6; Dungeon|Monster Room=6; Trial Chambers|Trial Chamber=5; Ocean Ruins=4; Buried Treasure=3;
    Desert Well=2; Trail Ruins=2; Fossil=1.5; Amethyst Geode|Geode=1.5; Ship=0.5`),

  q('professions', 'Mobs', 'Name a villager job', `
    Farmer=45; Librarian=40; Armorer|Blacksmith=12; Weaponsmith|Blacksmith=12; Toolsmith|Blacksmith=12; Butcher=15; Fisherman=15;
    Cleric|Priest=15; Cartographer=8; Fletcher=8; Shepherd=8; Mason|Stone Mason=6; Leatherworker=4; Nitwit=4`),

  q('music-discs', 'Music', 'Name a music disc', `
    Pigstep=35; Cat=25; 13=20; Otherside=20; Blocks=10; Chirp=8; Far=6; Mall=6; Mellohi=6; Stal=6; Strad=5; Ward=5;
    11=6; Wait=4; 5=4; Relic=3; Creator=2; Creator (Music Box)|Creator Music Box=0.5; Precipice=1.5; Tears=1;
    Lava Chicken=1.5`, 'music disc'),

  q('note-block', 'Music', 'Name a sound a note block can make', `
    Harp|Piano=35; Bass Drum|Kick=20; Snare|Snare Drum=20; Bass=18; Bell=15; Flute=12; Guitar=12; Xylophone=10;
    Chime|Chimes=6; Banjo=5; Didgeridoo=4; Cow Bell|Cowbell=5; Iron Xylophone|Vibraphone=2; Bit|Square Wave=2;
    Pling|Electric Piano=2; Clicks|Hat|Hi-Hat=3`),

  q('trims', 'Style', 'Name an armor trim', `
    Silence=25; Eye=15; Ward=12; Rib=12; Vex=12; Snout=10; Spire=10; Tide=10; Dune=8; Coast=8; Wild=8; Sentry=8;
    Wayfinder=2; Raiser=1.5; Shaper=1.5; Host=1.5; Flow=2.5; Bolt=2.5`, 'trim armor smithing template'),

  q('bartering', 'Exploring', 'Name something a Piglin gives you for gold', `
    Ender Pearl|Ender Pearls=40; Obsidian=25; Crying Obsidian=20; Fire Charge=15; Potion of Fire Resistance|Fire Resistance Potion=15;
    String=12; Quartz|Nether Quartz=12; Iron Nugget|Iron Nuggets=10; Soul Sand=10; Leather=8; Gravel=8; Blackstone=6;
    Nether Brick|Nether Bricks=5; Spectral Arrow|Spectral Arrows=4; Enchanted Book|Soul Speed Book=5;
    Iron Boots|Soul Speed Boots=4; Water Bottle=2; Splash Potion of Fire Resistance=2`),
  q('nether-blocks', 'Exploring', 'Name a block found in the Nether', `
    Netherrack=55; Soul Sand=35; Glowstone=30; Lava=20; Magma Block=18; Nether Bricks|Nether Brick=15; Nether Quartz Ore|Quartz Ore=15;
    Ancient Debris=15; Basalt=12; Blackstone=12; Soul Soil=8; Nether Gold Ore=8; Crimson Nylium=4; Warped Nylium=4;
    Nether Wart Block=4; Warped Wart Block=2; Shroomlight=4; Crimson Stem|Crimson Log=3; Warped Stem|Warped Log=3;
    Crimson Fungus=3; Warped Fungus=3; Weeping Vines=3; Twisting Vines=2; Gravel=3; Obsidian=4; Crying Obsidian=3;
    Bone Block=2; Gilded Blackstone=1.5; Polished Blackstone Bricks=1; Crimson Roots=1; Warped Roots=1; Fire=3;
    Soul Fire=1; Nether Sprouts=0.5; Lodestone=0.5; Chain=0.5; Smooth Basalt=0.5`, 'block'),

  q('end-things', 'Exploring', 'Name something you can find in the End', `
    Ender Dragon|Dragon=45; Enderman=35; End Stone=30; Obsidian=15; End Crystal=15; Shulker=15; End City=12;
    Elytra=12; Dragon Egg=12; Chorus Fruit=10; Chorus Plant=8; Purpur Block|Purpur=8; End Portal=8; End Gateway=5;
    End Rod=5; End Ship=4; Shulker Box=4; Dragon Head=3; Bedrock=2; Iron Bars=2; Chorus Flower=2; Ender Chest=2;
    End Stone Bricks=2; Brewing Stand=1; Shulker Shell=2; Dragon's Breath=1.5; Void=3; Endermite=1`),

  q('diamond-crafts', 'Crafting', 'Name something you craft with diamonds', `
    Diamond Sword=45; Diamond Pickaxe=45; Diamond Armor=20; Diamond Axe=20; Diamond Helmet=15; Diamond Chestplate=15;
    Enchanting Table|Enchantment Table=15; Diamond Shovel=15; Diamond Boots=12; Diamond Leggings=12; Diamond Hoe=8;
    Block of Diamond|Diamond Block=12; Jukebox=4; Smithing Template|Netherite Upgrade=2`),

  q('mob-drops', 'Mobs', 'Name an item a mob can drop', `
    Rotten Flesh=40; Bone|Bones=35; Gunpowder=30; String=25; Ender Pearl=25; Arrow|Arrows=20; Leather=20;
    Feather|Feathers=15; Spider Eye=15; Wool=15; Raw Beef|Beef=10; Porkchop|Raw Porkchop=10; Raw Chicken=8;
    Slimeball|Slime Ball=10; Blaze Rod=12; Ghast Tear=8; Nether Star=10; Totem of Undying|Totem=8; Ink Sac=6;
    Magma Cream=5; Phantom Membrane=5; Egg=4; Trident=4; Wither Skeleton Skull|Wither Skull=4; Shulker Shell=3;
    Prismarine Shard=3; Prismarine Crystals=2; Iron Ingot=3; Poppy=2; Rabbit Hide=2; Rabbit's Foot|Rabbit Foot=2;
    Glow Ink Sac=2; Nautilus Shell=2; Breeze Rod=2; Turtle Scute|Scute=1.5; Armadillo Scute=1; Emerald=2;
    Raw Mutton|Mutton=3; Raw Cod|Cod=2; Raw Salmon|Salmon=2; Bowl=0.5; Honeycomb=0.3; Sponge=1; Experience|XP=3`),

  q('gamemodes', 'Basics', 'Name a game mode', `
    Survival=60; Creative=60; Hardcore=25; Adventure=10; Spectator=10`),

  q('stone', 'Mining', 'Name a kind of stone or rock block', `
    Stone=40; Cobblestone|Cobble=40; Granite=20; Diorite=18; Andesite=18; Deepslate=15; Obsidian=15; Bedrock=12;
    Sandstone=10; Stone Bricks=8; Mossy Cobblestone=8; Smooth Stone=6; Netherrack=6; End Stone=6; Blackstone=6;
    Basalt=5; Tuff=5; Calcite=4; Cobbled Deepslate=3; Red Sandstone=3; Dripstone Block|Dripstone=3; Prismarine=3;
    Mossy Stone Bricks=2; Cracked Stone Bricks=1.5; Chiseled Stone Bricks=1; Polished Granite=1; Polished Diorite=1;
    Polished Andesite=1; Mud Bricks=1; Smooth Basalt=0.5; Gilded Blackstone=0.5; Reinforced Deepslate=0.5`, 'block'),

  q('gravity', 'Basics', 'Name a block that falls when nothing is under it', `
    Sand=60; Gravel=50; Anvil=20; Red Sand=10; Concrete Powder=10; Dragon Egg=4; Pointed Dripstone|Dripstone=3;
    Scaffolding=3; Suspicious Sand=2; Suspicious Gravel=1.5`),

  q('fuel', 'Crafting', 'Name something you can burn in a furnace as fuel', `
    Coal=60; Charcoal=30; Wood|Logs|Log=25; Lava Bucket|Bucket of Lava|Lava=20; Planks|Wooden Planks=18;
    Block of Coal|Coal Block=12; Sticks|Stick=10; Blaze Rod=6; Saplings|Sapling=4; Dried Kelp Block=4;
    Bamboo=4; Wool=3; Carpet=2; Bookshelf=2; Crafting Table=2; Chest=2; Boat=2; Fence=1.5; Ladder=1.5;
    Wooden Tools=1.5; Bow=1; Fishing Rod=1; Scaffolding=1; Banner=0.5; Bowl=0.5; Mangrove Roots=0.3; Azalea=0.3`),

  q('storage', 'Crafting', 'Name something that holds items', `
    Chest=60; Shulker Box=25; Barrel=20; Ender Chest=20; Hopper=12; Bundle=8; Trapped Chest=5; Dispenser=4;
    Dropper=4; Furnace=4; Minecart with Chest|Chest Minecart=3; Chest Boat|Boat with Chest=2; Chiseled Bookshelf=2;
    Decorated Pot=2; Brewing Stand=2; Crafter=1.5; Smoker=1; Blast Furnace=1; Hopper Minecart=1; Lectern=0.5;
    Jukebox=0.5; Item Frame=1; Armor Stand=1; Donkey=0.5; Llama=0.5; Allay=0.5; Campfire=0.3`),

  q('workstations', 'Crafting', 'Name a workstation or utility block', `
    Crafting Table|Workbench=50; Furnace=40; Anvil=25; Enchanting Table|Enchantment Table=25; Brewing Stand=18;
    Smithing Table=15; Grindstone=8; Stonecutter=8; Loom=6; Blast Furnace=6; Smoker=6; Cartography Table=4;
    Fletching Table=4; Composter=4; Barrel=3; Lectern=3; Cauldron=3; Beacon=3; Bed=3; Bell=1.5; Lodestone=1;
    Respawn Anchor=1; Conduit=0.5; Crafter=1; Jukebox=1`, 'block'),

  q('raid-mobs', 'Mobs', 'Name a mob that shows up in a raid', `
    Pillager=55; Ravager=30; Vindicator=25; Evoker=20; Witch=12; Vex=8; Illusioner=2`),

  q('enchantable', 'Enchanting', 'Name something you can enchant', `
    Sword=50; Pickaxe=45; Bow=25; Axe=20; Armor=15; Helmet=10; Chestplate=10; Leggings=8; Boots=10; Shovel=10;
    Trident=10; Crossbow=10; Book=10; Fishing Rod=8; Elytra=5; Hoe=5; Mace=4; Shield=3; Shears=3; Flint and Steel=2;
    Carrot on a Stick=1; Brush=1; Turtle Shell=1; Carved Pumpkin=0.5; Compass=0.5; Mob Head|Skull=0.3;
    Warped Fungus on a Stick=0.3`),

  q('water-mobs', 'Mobs', 'Name a mob that lives in water', `
    Squid=45; Dolphin=40; Cod|Fish=15; Salmon|Fish=15; Pufferfish|Fish=15; Tropical Fish|Fish=12; Turtle|Sea Turtle=15;
    Axolotl=12; Guardian=12; Drowned=12; Glow Squid=8; Elder Guardian=8; Frog=4; Tadpole=3; Nautilus=2;
    Zombie Nautilus=0.5`),

  q('undead', 'Mobs', 'Name an undead mob', `
    Zombie=55; Skeleton=50; Wither Skeleton=15; Husk=12; Drowned=12; Zombie Villager=10; Wither=10;
    Zombified Piglin|Zombie Pigman|Pigman=10; Stray=8; Phantom=8; Skeleton Horse=4; Zombie Horse=3; Bogged=3;
    Zoglin=2; Parched=1; Camel Husk=1; Zombie Nautilus=1`),

  q('desert', 'Exploring', 'Name something you can find in a desert', `
    Sand=45; Cactus=45; Husk=15; Desert Temple|Desert Pyramid|Pyramid=20; Sandstone=20; Dead Bush=12; Village=10;
    Rabbit=8; Camel=8; Desert Well|Well=6; TNT=5; Fossil=4; Suspicious Sand=3; Lava=3; Cactus Flower=1;
    Parched=1; Zombie=2; Creeper=2; Skeleton=2; Spider=2; Camel Husk=0.5`),
];

export const BANK_BY_ID = new Map(BANK.map((x) => [x.id, x]));
