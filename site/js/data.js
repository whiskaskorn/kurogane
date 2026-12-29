// Демо-данные. Позже их заменит API на ASP.NET Core, форма объектов останется той же.
// Названия, годы, студии и число серий настоящие. Озвучки, расписание и комментарии вымышлены.

export const moods = ['swords', 'road', 'worlds', 'depths'];

export const dubs = [
  { id: 'vezha', lang: 'uk', kind: 'dub', name: { uk: 'Вежа', ru: 'Вежа', en: 'Vezha' } },
  { id: 'struna', lang: 'uk', kind: 'dub', name: { uk: 'Третя струна', ru: 'Третя струна', en: 'Tretia Struna' } },
  { id: 'sever', lang: 'ru', kind: 'dub', name: { uk: 'Северный ветер', ru: 'Северный ветер', en: 'Severny Veter' } },
  { id: 'koster', lang: 'ru', kind: 'dub', name: { uk: 'Голос у костра', ru: 'Голос у костра', en: 'Golos u Kostra' } },
  { id: 'lantern', lang: 'en', kind: 'dub', name: { uk: 'Lantern', ru: 'Lantern', en: 'Lantern' } },
  { id: 'orig', lang: 'ja', kind: 'sub', name: { uk: 'Оригінал із субтитрами', ru: 'Оригинал с субтитрами', en: 'Original with subtitles' } },
];

// tint — цвет «мира» тайтла: им подкрашивается его страница
export const titles = [
  { id: 'berserk', year: 1997, eps: 25, studio: 'OLM', mood: 'swords', tint: '#3a1c19', dubs: ['vezha', 'sever', 'koster', 'lantern', 'orig'],
    name: { uk: 'Берсерк', ru: 'Берсерк', en: 'Berserk' }, orig: 'Kenpuu Denki Berserk',
    about: { uk: 'Найманець Ґатс не служив нікому, доки не програв двобій Ґріффіту. Тепер він б’ється за чужу мрію і надто пізно дізнається її ціну.', ru: 'Наёмник Гатс не служил никому, пока не проиграл поединок Гриффиту. Теперь он дерётся за чужую мечту и слишком поздно узнаёт её цену.', en: 'Guts served no one until he lost a duel to Griffith. Now he fights for another man’s dream, and learns its price too late.' } },
  { id: 'mushoku', year: 2021, eps: 23, studio: 'Studio Bind', mood: 'worlds', tint: '#1d3440', dubs: ['vezha', 'struna', 'sever', 'lantern', 'orig'],
    name: { uk: 'Реінкарнація безробітного', ru: 'Реинкарнация безработного', en: 'Mushoku Tensei: Jobless Reincarnation' }, orig: 'Mushoku Tensei: Isekai Ittara Honki Dasu',
    about: { uk: 'Друге життя в магічному світі дістається людині, яка змарнувала перше. Рудеус вирішує цього разу жити на повну.', ru: 'Вторая жизнь в магическом мире достаётся человеку, который впустую прожил первую. Рудеус решает на этот раз жить всерьёз.', en: 'A man who wasted his first life gets a second one in a world of magic. This time Rudeus means to live it properly.' } },
  { id: 'frieren', year: 2023, eps: 28, studio: 'Madhouse', mood: 'road', tint: '#1f3a3f', dubs: ['vezha', 'struna', 'sever', 'koster', 'lantern', 'orig'],
    name: { uk: 'Фрірен, що проводжає в останню путь', ru: 'Провожающая в последний путь Фрирен', en: 'Frieren: Beyond Journey’s End' }, orig: 'Sousou no Frieren',
    about: { uk: 'Короля демонів переможено, герої постаріли, а ельфійка майже не змінилась. Вона вирушає в дорогу знову, щоб зрозуміти тих, кого не встигла.', ru: 'Король демонов побеждён, герои состарились, а эльфийка почти не изменилась. Она снова отправляется в путь, чтобы понять тех, кого не успела.', en: 'The Demon King is dead and the heroes have grown old, all but the elf. She takes the road again to understand the people she never really knew.' } },
  { id: 'vinland', year: 2019, eps: 24, studio: 'Wit Studio', mood: 'road', tint: '#22343a', dubs: ['struna', 'sever', 'koster', 'lantern', 'orig'],
    name: { uk: 'Сага про Вінланд', ru: 'Сага о Винланде', en: 'Vinland Saga' }, orig: 'Vinland Saga',
    about: { uk: 'Торфінн росте серед вікінгів поряд із убивцею свого батька і чекає на чесний двобій.', ru: 'Торфинн растёт среди викингов рядом с убийцей своего отца и ждёт честного поединка.', en: 'Thorfinn grows up among Vikings beside the man who killed his father, waiting for a fair duel.' } },
  { id: 'claymore', year: 2007, eps: 26, studio: 'Madhouse', mood: 'swords', tint: '#2a3236', dubs: ['vezha', 'sever', 'orig'],
    name: { uk: 'Клеймор', ru: 'Клеймор', en: 'Claymore' }, orig: 'Claymore',
    about: { uk: 'Сріблоокі мечниці полюють на йома, хоча самі наполовину такі ж. Клер шукає ту, що забрала в неї найдорожче.', ru: 'Среброглазые мечницы охотятся на йома, хотя сами наполовину такие же. Клэр ищет ту, что отняла у неё самое дорогое.', en: 'Silver-eyed swordswomen hunt yoma while being half yoma themselves. Clare is looking for the one who took everything from her.' } },
  { id: 'abyss', year: 2017, eps: 13, studio: 'Kinema Citrus', mood: 'depths', tint: '#1b3a39', dubs: ['vezha', 'struna', 'koster', 'lantern', 'orig'],
    name: { uk: 'Створений у безодні', ru: 'Созданный в Бездне', en: 'Made in Abyss' }, orig: 'Made in Abyss',
    about: { uk: 'Ріко спускається у величезну прірву за своєю матір’ю. Що глибше шар, то дорожче обходиться шлях назад.', ru: 'Рико спускается в огромную пропасть за своей матерью. Чем глубже слой, тем дороже обходится путь назад.', en: 'Riko climbs down into a vast pit to find her mother. The deeper the layer, the more the way back costs.' } },
  { id: 'dororo', year: 2019, eps: 24, studio: 'MAPPA, Tezuka Productions', mood: 'depths', tint: '#3d201c', dubs: ['struna', 'sever', 'orig'],
    name: { uk: 'Дороро', ru: 'Дороро', en: 'Dororo' }, orig: 'Dororo',
    about: { uk: 'Батько віддав демонам тіло новонародженого сина. Хяккімару повертає його собі, частину за частиною.', ru: 'Отец отдал демонам тело новорождённого сына. Хяккимару возвращает его себе, часть за частью.', en: 'A lord traded his newborn son’s body to demons. Hyakkimaru is taking it back, piece by piece.' } },
  { id: 'lodoss', year: 1990, eps: 13, studio: 'Madhouse', mood: 'worlds', tint: '#24363a', dubs: ['sever', 'koster', 'orig'],
    name: { uk: 'Хроніки війни на острові Лодосс', ru: 'Летопись войн острова Лодосс', en: 'Record of Lodoss War' }, orig: 'Lodoss-tou Senki',
    about: { uk: 'Проклятий острів, шестеро мандрівників і дракони, які пам’ятають давніх богів. Класика, з якої багато що почалося.', ru: 'Проклятый остров, шестеро путников и драконы, которые помнят древних богов. Классика, с которой многое началось.', en: 'A cursed island, six travellers, and dragons that remember the old gods. The classic that started a great deal.' } },
  { id: 'kingdoms', year: 2002, eps: 45, studio: 'Studio Pierrot', mood: 'worlds', tint: '#263a37', dubs: ['vezha', 'koster', 'orig'],
    name: { uk: 'Дванадцять королівств', ru: 'Двенадцать королевств', en: 'The Twelve Kingdoms' }, orig: 'Juuni Kokuki',
    about: { uk: 'Школярку Йоко забирають у світ, де правителів обирають кіріни. Їй доведеться стати королевою.', ru: 'Школьницу Ёко забирают в мир, где правителей выбирают кирины. Ей придётся стать королевой.', en: 'Schoolgirl Youko is taken to a world where kirin choose the rulers. She will have to become a queen.' } },
  { id: 'spice', year: 2008, eps: 13, studio: 'Imagin', mood: 'road', tint: '#3d2a1c', dubs: ['vezha', 'struna', 'sever', 'koster', 'orig'],
    name: { uk: 'Вовчиця та прянощі', ru: 'Волчица и пряности', en: 'Spice and Wolf' }, orig: 'Ookami to Koushinryou',
    about: { uk: 'Мандрівний торговець везе на північ богиню врожаю. Дорогою вони торгуються з усіма, а найбільше одне з одним.', ru: 'Странствующий торговец везёт на север богиню урожая. По дороге они торгуются со всеми, а больше всего друг с другом.', en: 'A travelling merchant takes a harvest goddess north. They haggle with everyone on the way, mostly each other.' } },
  { id: 'escaflowne', year: 1996, eps: 26, studio: 'Sunrise', mood: 'worlds', tint: '#1f3040', dubs: ['sever', 'lantern', 'orig'],
    name: { uk: 'Видіння Ескафлоне', ru: 'Видение Эскафлона', en: 'The Vision of Escaflowne' }, orig: 'Tenkuu no Escaflowne',
    about: { uk: 'У небі світу Ґайя висять Земля та Місяць. Хітомі потрапляє туди саме тоді, коли починається війна.', ru: 'В небе мира Гайя висят Земля и Луна. Хитоми попадает туда как раз тогда, когда начинается война.', en: 'Earth and the Moon hang in the sky of Gaea. Hitomi arrives there just as a war begins.' } },
  { id: 'magus', year: 2017, eps: 24, studio: 'Wit Studio', mood: 'depths', tint: '#26372c', dubs: ['vezha', 'struna', 'lantern', 'orig'],
    name: { uk: 'Наречена чаклуна', ru: 'Невеста чародея', en: 'The Ancient Magus’ Bride' }, orig: 'Mahoutsukai no Yome',
    about: { uk: 'Чісе продає себе на аукціоні, і її купує чаклун із черепом замість обличчя. Він хоче навчити її магії.', ru: 'Тисэ продаёт себя на аукционе, и её покупает чародей с черепом вместо лица. Он хочет научить её магии.', en: 'Chise sells herself at auction, and the buyer is a mage with a skull for a head. He wants to teach her magic.' } },
  { id: 'moribito', year: 2007, eps: 26, studio: 'Production I.G', mood: 'road', tint: '#22393b', dubs: ['struna', 'koster', 'orig'],
    name: { uk: 'Хранитель священного духа', ru: 'Хранитель священного духа', en: 'Moribito: Guardian of the Spirit' }, orig: 'Seirei no Moribito',
    about: { uk: 'Списоносиця Бальса береться захищати принца, якого власний батько наказав убити.', ru: 'Копейщица Балса берётся защищать принца, которого приказал убить собственный отец.', en: 'Balsa the spearwoman agrees to protect a prince whose own father has ordered his death.' } },
  { id: 'dungeon', year: 2024, eps: 24, studio: 'Trigger', mood: 'depths', tint: '#33292b', dubs: ['vezha', 'struna', 'sever', 'koster', 'lantern', 'orig'],
    name: { uk: 'Підземелля смакоти', ru: 'Подземелье вкусностей', en: 'Delicious in Dungeon' }, orig: 'Dungeon Meshi',
    about: { uk: 'Сестру Лайоса проковтнув дракон, грошей на припаси немає. Лишається одне: їсти монстрів дорогою вниз.', ru: 'Сестру Лайоса проглотил дракон, денег на припасы нет. Остаётся одно: есть монстров по пути вниз.', en: 'A dragon has swallowed Laios’s sister and there is no money for supplies. So they eat the monsters on the way down.' } },
  { id: 'goblin', year: 2018, eps: 12, studio: 'White Fox', mood: 'swords', tint: '#36231b', dubs: ['sever', 'lantern', 'orig'],
    name: { uk: 'Вбивця гоблінів', ru: 'Убийца гоблинов', en: 'Goblin Slayer' }, orig: 'Goblin Slayer',
    about: { uk: 'Поки інші мріють про драконів, він бере лише дешеві замовлення на гоблінів. І ніколи їх не недооцінює.', ru: 'Пока другие мечтают о драконах, он берёт только дешёвые заказы на гоблинов. И никогда их не недооценивает.', en: 'Others dream of dragons. He takes only the cheap goblin jobs, and he never underestimates them.' } },
  { id: 'titan', year: 2013, eps: 25, studio: 'Wit Studio', mood: 'swords', tint: '#34312a', dubs: ['vezha', 'struna', 'sever', 'koster', 'lantern', 'orig'],
    name: { uk: 'Атака титанів', ru: 'Атака титанов', en: 'Attack on Titan' }, orig: 'Shingeki no Kyojin',
    about: { uk: 'Сто років стіни берегли людей від титанів. Потім над муром з’явилося обличчя.', ru: 'Сто лет стены берегли людей от титанов. Потом над стеной показалось лицо.', en: 'For a hundred years the walls kept the titans out. Then a face appeared above them.' } },
];

export const byId = id => titles.find(t => t.id === id);
export const dubById = id => dubs.find(d => d.id === id);

// Расписание: день недели (0 — понедельник) → [тайтл, серия, озвучка]
export const schedule = [
  [['frieren', 14, 'vezha'], ['goblin', 7, 'sever'], ['kingdoms', 31, 'koster'], ['abyss', 9, 'struna']],
  [['berserk', 12, 'vezha'], ['spice', 6, 'struna'], ['escaflowne', 18, 'sever'], ['dungeon', 11, 'koster'], ['titan', 20, 'lantern']],
  [['mushoku', 17, 'struna'], ['claymore', 21, 'vezha'], ['vinland', 8, 'koster'], ['magus', 15, 'lantern']],
  [['dororo', 13, 'struna'], ['lodoss', 5, 'sever'], ['moribito', 22, 'koster'], ['frieren', 15, 'sever'], ['berserk', 11, 'koster']],
  [['dungeon', 12, 'vezha'], ['titan', 21, 'struna'], ['mushoku', 16, 'sever'], ['kingdoms', 32, 'vezha']],
  [['vinland', 9, 'sever'], ['magus', 16, 'vezha'], ['abyss', 10, 'koster'], ['spice', 7, 'vezha'], ['escaflowne', 19, 'lantern']],
  [['claymore', 22, 'sever'], ['berserk', 13, 'vezha'], ['dororo', 14, 'sever'], ['moribito', 23, 'struna']],
];

export const comments = {
  berserk: [
    { who: 'Orest_K', ep: 12, ago: 2, text: { uk: 'Перше, що дивлюсь у цій озвучці після оригіналу. Голос Ґатса спочатку здавався зависоким, а до бою на мосту вже не помічаєш.', ru: 'Первое, что смотрю в этой озвучке после оригинала. Голос Гатса сначала казался высоким, а к бою на мосту уже не замечаешь.', en: 'First thing I’ve watched in this dub after the original. Guts sounded too high at first, but by the bridge fight I’d stopped noticing.' } },
    { who: 'мияру', ep: 12, ago: 5, spoiler: true, text: { uk: 'Після цієї серії передивіться першу. Там усе вже показано, просто ще не розумієш, на що дивишся.', ru: 'После этой серии пересмотрите первую. Там всё уже показано, просто ещё не понимаешь, на что смотришь.', en: 'Go back to episode one after this. It’s all there already, you just don’t know what you’re looking at yet.' } },
    { who: 'saltpeter', ep: 11, ago: 26, text: { uk: 'Музика Хірасави тримає цю серію краще за анімацію.', ru: 'Музыка Хирасавы держит эту серию лучше анимации.', en: 'Hirasawa’s score carries this one harder than the animation does.' } },
  ],
  any: [
    { who: 'Daryna', ep: 1, ago: 7, text: { uk: 'Почала заради фонів, залишилась заради історії.', ru: 'Начала ради фонов, осталась ради истории.', en: 'Came for the backgrounds, stayed for the story.' } },
    { who: 'kestrel', ep: 2, ago: 30, text: { uk: 'Хтось порівнював озвучки? У моїй тихі сцени трохи губляться за музикою.', ru: 'Кто-нибудь сравнивал озвучки? В моей тихие сцены немного теряются за музыкой.', en: 'Has anyone compared the dubs? In mine the quiet scenes get a bit lost under the music.' } },
  ],
};
