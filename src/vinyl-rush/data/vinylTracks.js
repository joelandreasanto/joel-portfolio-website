/* ============================================================================
   VINYL RUSH — VERIFIED ORIGINAL-YEAR MASTER SONG LIBRARY (1955–2024)
   - Single cohesive Hitster-style classic playlist (~200 iconic hits across
     7 decades), designed to be easily expanded by appending tracks here OR
     importing a custom Spotify playlist while falling back to these verified
     original release years (avoiding Spotify remaster/compilation dates!).
   - Every track carries its TRUE historical original release year.
   ============================================================================ */

export const WIN_TARGETS = [6, 8, 10, 12, 15, 20];
export const DEFAULT_WIN_TARGET = 10;
export const STARTING_TOKENS = 2;
export const MAX_TOKENS = 5;
export const COUNTER_WINDOW_SECONDS = 10;

export const PLAYER_COLORS = [
  '#EC4899', // Hot Magenta
  '#22D3EE', // Electric Cyan
  '#FBBF24', // Disco Gold
  '#A855F7', // Neon Violet
  '#34D399', // Laser Mint
  '#FB7185', // Synth Coral
  '#60A5FA', // Arcade Blue
  '#FB923C', // Sunset Orange
];

/**
 * Compact curated track tuples:
 * [year, artist, title, optionalArtistAliases?, optionalTitleAliases?]
 * Every year is the TRUE original public release year (single or debut album).
 */
const RAW_TRACKS = [
  // 1950s & 1960s
  [1955, 'Bill Haley & His Comets', 'Rock Around the Clock', ['Bill Haley']],
  [1956, 'Elvis Presley', 'Hound Dog', ['Elvis']],
  [1957, 'Elvis Presley', 'Jailhouse Rock', ['Elvis']],
  [1958, 'Chuck Berry', 'Johnny B. Goode', [], ['Johnny B Good']],
  [1960, 'Etta James', 'At Last'],
  [1961, 'Ben E. King', 'Stand by Me', ['Ben E King']],
  [1961, 'Elvis Presley', "Can't Help Falling in Love", ['Elvis']],
  [1963, 'The Ronettes', 'Be My Baby'],
  [1964, 'The Animals', 'The House of the Rising Sun', [], ['House of the Rising Sun']],
  [1964, 'Roy Orbison', 'Oh, Pretty Woman', [], ['Pretty Woman']],
  [1965, 'The Rolling Stones', "(I Can't Get No) Satisfaction", ['Rolling Stones'], ['Satisfaction']],
  [1965, 'The Beatles', 'Yesterday', ['Beatles']],
  [1965, 'The Righteous Brothers', 'Unchained Melody'],
  [1966, 'The Beach Boys', 'Good Vibrations', ['Beach Boys']],
  [1966, 'The Rolling Stones', 'Paint It Black', ['Rolling Stones']],
  [1966, 'The Mamas & the Papas', "California Dreamin'", ['Mamas and the Papas'], ['California Dreaming']],
  [1967, 'Aretha Franklin', 'Respect'],
  [1967, 'The Doors', 'Light My Fire', ['Doors']],
  [1967, 'Louis Armstrong', 'What a Wonderful World'],
  [1968, 'The Beatles', 'Hey Jude', ['Beatles']],
  [1968, 'Otis Redding', "(Sittin' On) The Dock of the Bay", [], ['Dock of the Bay', 'Sitting on the Dock of the Bay']],
  [1968, 'Marvin Gaye & Tammi Terrell', "Ain't No Mountain High Enough", ['Marvin Gaye']],
  [1969, 'The Beatles', 'Here Comes the Sun', ['Beatles']],
  [1969, 'Creedence Clearwater Revival', 'Fortunate Son', ['CCR']],
  [1969, 'David Bowie', 'Space Oddity'],
  [1969, 'Neil Diamond', 'Sweet Caroline'],

  // 1970s
  [1970, 'The Beatles', 'Let It Be', ['Beatles']],
  [1970, 'Simon & Garfunkel', 'Bridge over Troubled Water'],
  [1970, 'Black Sabbath', 'Paranoid'],
  [1971, 'John Lennon', 'Imagine'],
  [1971, 'Led Zeppelin', 'Stairway to Heaven'],
  [1971, 'Don McLean', 'American Pie'],
  [1971, 'Bill Withers', "Ain't No Sunshine"],
  [1971, 'John Denver', 'Take Me Home, Country Roads', [], ['Country Roads']],
  [1972, 'Elton John', 'Rocket Man'],
  [1972, 'Stevie Wonder', 'Superstition'],
  [1972, 'Deep Purple', 'Smoke on the Water'],
  [1973, 'Aerosmith', 'Dream On'],
  [1973, 'Lynyrd Skynyrd', 'Free Bird'],
  [1973, 'Billy Joel', 'Piano Man'],
  [1973, 'Pink Floyd', 'Money'],
  [1974, 'ABBA', 'Waterloo'],
  [1974, 'Lynyrd Skynyrd', 'Sweet Home Alabama'],
  [1975, 'Queen', 'Bohemian Rhapsody'],
  [1975, 'Pink Floyd', 'Wish You Were Here'],
  [1975, 'Bruce Springsteen', 'Born to Run'],
  [1976, 'ABBA', 'Dancing Queen'],
  [1976, 'Eagles', 'Hotel California', ['The Eagles']],
  [1976, 'Boney M.', 'Daddy Cool', ['Boney M']],
  [1976, 'Boston', 'More Than a Feeling'],
  [1977, 'Bee Gees', "Stayin' Alive", ['The Bee Gees'], ['Staying Alive']],
  [1977, 'Fleetwood Mac', 'Dreams'],
  [1977, 'Queen', 'We Will Rock You'],
  [1977, 'Queen', 'We Are the Champions'],
  [1977, 'Electric Light Orchestra', 'Mr. Blue Sky', ['ELO'], ['Mr Blue Sky']],
  [1978, 'Earth, Wind & Fire', 'September', ['Earth Wind and Fire']],
  [1978, 'Village People', 'Y.M.C.A.', [], ['YMCA']],
  [1978, 'Gloria Gaynor', 'I Will Survive'],
  [1978, 'Queen', "Don't Stop Me Now"],
  [1978, 'Dire Straits', 'Sultans of Swing'],
  [1978, 'John Travolta & Olivia Newton-John', 'Summer Nights', ['Grease']],
  [1979, 'AC/DC', 'Highway to Hell', ['ACDC']],
  [1979, 'Pink Floyd', 'Another Brick in the Wall', [], ['Another Brick in the Wall Part 2']],
  [1979, 'The Police', 'Message in a Bottle', ['Police']],
  [1979, 'ABBA', 'Gimme! Gimme! Gimme!', [], ['Gimme Gimme Gimme']],
  [1979, 'Michael Jackson', "Don't Stop 'Til You Get Enough", ['MJ']],

  // 1980s
  [1980, 'AC/DC', 'Back in Black', ['ACDC']],
  [1980, 'Queen', 'Another One Bites the Dust'],
  [1980, 'Kool & The Gang', 'Celebration'],
  [1980, 'Lipps Inc.', 'Funkytown', ['Lipps Inc'], ['Funky Town']],
  [1981, 'Journey', "Don't Stop Believin'", [], ['Dont Stop Believing']],
  [1981, 'Phil Collins', 'In the Air Tonight'],
  [1981, 'Soft Cell', 'Tainted Love'],
  [1981, 'Queen & David Bowie', 'Under Pressure', ['Queen', 'David Bowie']],
  [1982, 'Toto', 'Africa'],
  [1982, 'Survivor', 'Eye of the Tiger'],
  [1982, 'Michael Jackson', 'Billie Jean', ['MJ']],
  [1982, 'Michael Jackson', 'Beat It', ['MJ']],
  [1982, 'Michael Jackson', 'Thriller', ['MJ']],
  [1982, 'Dexys Midnight Runners', 'Come On Eileen'],
  [1982, 'Falco', 'Der Kommissar'],
  [1983, 'Eurythmics', 'Sweet Dreams (Are Made of This)', [], ['Sweet Dreams']],
  [1983, 'The Police', 'Every Breath You Take', ['Police']],
  [1983, 'Cyndi Lauper', 'Girls Just Want to Have Fun'],
  [1983, 'Nena', '99 Luftballons', [], ['99 Red Balloons']],
  [1983, 'Bonnie Tyler', 'Total Eclipse of the Heart'],
  [1983, 'Elton John', "I'm Still Standing"],
  [1983, 'Van Halen', 'Jump'],
  [1984, 'Wham!', 'Wake Me Up Before You Go-Go', ['Wham']],
  [1984, 'Wham!', 'Last Christmas', ['Wham']],
  [1984, 'Prince', 'Purple Rain', ['Prince and the Revolution']],
  [1984, 'Bruce Springsteen', 'Dancing in the Dark'],
  [1984, 'Alphaville', 'Forever Young'],
  [1984, 'George Michael', 'Careless Whisper', ['Wham']],
  [1984, 'Madonna', 'Like a Virgin'],
  [1984, 'Tina Turner', "What's Love Got to Do with It"],
  [1985, 'a-ha', 'Take On Me', ['Aha']],
  [1985, 'Tears for Fears', 'Everybody Wants to Rule the World'],
  [1985, 'Simple Minds', "Don't You (Forget About Me)", [], ['Dont You Forget About Me']],
  [1985, 'Dire Straits', 'Money for Nothing'],
  [1985, 'Falco', 'Rock Me Amadeus'],
  [1985, 'Modern Talking', "You're My Heart, You're My Soul"],
  [1986, 'Bon Jovi', "Livin' on a Prayer", [], ['Living on a Prayer']],
  [1986, 'Europe', 'The Final Countdown', [], ['Final Countdown']],
  [1986, 'Berlin', 'Take My Breath Away'],
  [1986, 'Run-DMC & Aerosmith', 'Walk This Way', ['Run DMC', 'Aerosmith']],
  [1987, "Guns N' Roses", "Sweet Child o' Mine", ['Guns and Roses', 'GNR'], ['Sweet Child of Mine']],
  [1987, 'Rick Astley', 'Never Gonna Give You Up'],
  [1987, 'Whitney Houston', 'I Wanna Dance with Somebody'],
  [1987, 'U2', 'With or Without You'],
  [1987, 'Bill Medley & Jennifer Warnes', "(I've Had) The Time of My Life", ['Dirty Dancing'], ['Time of My Life']],
  [1988, 'Tracy Chapman', 'Fast Car'],
  [1988, 'Bobby McFerrin', "Don't Worry, Be Happy"],
  [1988, 'The Proclaimers', "I'm Gonna Be (500 Miles)", ['Proclaimers'], ['500 Miles']],
  [1989, 'Madonna', 'Like a Prayer'],
  [1989, 'Billy Joel', "We Didn't Start the Fire"],
  [1989, 'Phil Collins', 'Another Day in Paradise'],
  [1989, 'Roxette', 'The Look'],
  [1989, 'Kaoma', 'Lambada'],

  // 1990s
  [1990, 'MC Hammer', "U Can't Touch This", [], ["Can't Touch This", 'You Cant Touch This']],
  [1990, 'AC/DC', 'Thunderstruck', ['ACDC']],
  [1990, 'Vanilla Ice', 'Ice Ice Baby'],
  [1990, 'Depeche Mode', 'Enjoy the Silence'],
  [1990, 'Roxette', 'It Must Have Been Love'],
  [1991, 'Nirvana', 'Smells Like Teen Spirit'],
  [1991, 'Metallica', 'Enter Sandman'],
  [1991, 'R.E.M.', 'Losing My Religion', ['REM']],
  [1991, 'Red Hot Chili Peppers', 'Under the Bridge', ['RHCP']],
  [1991, 'Scorpions', 'Wind of Change'],
  [1992, 'Whitney Houston', 'I Will Always Love You'],
  [1992, 'Snap!', 'Rhythm Is a Dancer', ['Snap']],
  [1992, 'Radiohead', 'Creep'],
  [1992, 'Dr. Alban', "It's My Life", ['Dr Alban']],
  [1993, 'Haddaway', 'What Is Love'],
  [1993, '4 Non Blondes', "What's Up?", [], ['Whats Up']],
  [1993, 'Ace of Base', 'All That She Wants'],
  [1993, 'Meat Loaf', "I'd Do Anything for Love"],
  [1994, 'Mariah Carey', 'All I Want for Christmas Is You'],
  [1994, 'Green Day', 'Basket Case'],
  [1994, 'The Cranberries', 'Zombie', ['Cranberries']],
  [1994, 'Rednex', 'Cotton Eye Joe'],
  [1994, 'Elton John', 'Can You Feel the Love Tonight'],
  [1995, 'Oasis', 'Wonderwall'],
  [1995, 'Coolio', "Gangsta's Paradise"],
  [1995, 'Take That', 'Back for Good'],
  [1995, 'Los del Río', 'Macarena', ['Los del Rio']],
  [1996, 'Spice Girls', 'Wannabe'],
  [1996, 'No Doubt', "Don't Speak"],
  [1996, 'Fugees', 'Killing Me Softly', ['The Fugees']],
  [1997, 'Céline Dion', 'My Heart Will Go On', ['Celine Dion']],
  [1997, 'Aqua', 'Barbie Girl'],
  [1997, 'The Verve', 'Bitter Sweet Symphony', ['Verve'], ['Bittersweet Symphony']],
  [1997, 'Backstreet Boys', "Everybody (Backstreet's Back)", [], ['Everybody']],
  [1997, 'Natalie Imbruglia', 'Torn'],
  [1998, 'Britney Spears', '...Baby One More Time', [], ['Baby One More Time']],
  [1998, 'Cher', 'Believe'],
  [1998, 'Aerosmith', "I Don't Want to Miss a Thing"],
  [1998, 'Goo Goo Dolls', 'Iris'],
  [1999, 'Backstreet Boys', 'I Want It That Way'],
  [1999, 'Lou Bega', 'Mambo No. 5', [], ['Mambo Number 5']],
  [1999, 'Eiffel 65', 'Blue (Da Ba Dee)', [], ['Blue']],
  [1999, 'Ricky Martin', "Livin' la Vida Loca", [], ['Living la Vida Loca']],
  [1999, 'Smash Mouth', 'All Star'],
  [1999, 'Red Hot Chili Peppers', 'Californication', ['RHCP']],
  [1999, 'Santana', 'Smooth'],

  // 2000s
  [2000, 'Eminem', 'The Real Slim Shady'],
  [2000, 'Bon Jovi', "It's My Life"],
  [2000, 'Linkin Park', 'In the End'],
  [2000, 'Coldplay', 'Yellow'],
  [2000, 'Outkast', 'Ms. Jackson', [], ['Ms Jackson']],
  [2000, 'Robbie Williams', 'Rock DJ'],
  [2001, 'Kylie Minogue', "Can't Get You Out of My Head"],
  [2001, 'Alicia Keys', "Fallin'", [], ['Falling']],
  [2001, 'Shakira', 'Whenever, Wherever'],
  [2001, 'Nickelback', 'How You Remind Me'],
  [2002, 'Eminem', 'Lose Yourself'],
  [2002, 'Avril Lavigne', 'Complicated'],
  [2002, 'Coldplay', 'Clocks'],
  [2002, 'Nelly', 'Hot in Herre'],
  [2003, 'The Killers', 'Mr. Brightside', ['Killers'], ['Mr Brightside']],
  [2003, 'Outkast', 'Hey Ya!'],
  [2003, 'The White Stripes', 'Seven Nation Army', ['White Stripes']],
  [2003, 'Beyoncé', 'Crazy in Love', ['Beyonce']],
  [2003, '50 Cent', 'In da Club'],
  [2003, 'Evanescence', 'Bring Me to Life'],
  [2003, 'Linkin Park', 'Numb'],
  [2004, 'Usher', 'Yeah!'],
  [2004, 'Green Day', 'Boulevard of Broken Dreams'],
  [2004, 'Maroon 5', 'This Love'],
  [2004, 'O-Zone', 'Dragostea Din Tei', ['OZone'], ['Numa Numa']],
  [2005, 'James Blunt', "You're Beautiful"],
  [2005, 'Coldplay', 'Fix You'],
  [2005, 'Madonna', 'Hung Up'],
  [2005, 'Gorillaz', 'Feel Good Inc.', [], ['Feel Good Inc']],
  [2006, 'Shakira', "Hips Don't Lie"],
  [2006, 'Gnarls Barkley', 'Crazy'],
  [2006, 'Amy Winehouse', 'Rehab'],
  [2006, 'Justin Timberlake', 'SexyBack', [], ['Sexy Back']],
  [2007, 'Rihanna', 'Umbrella'],
  [2007, 'Timbaland', 'Apologize', ['OneRepublic']],
  [2007, 'Kanye West', 'Stronger'],
  [2007, 'Flo Rida', 'Low'],
  [2008, 'Coldplay', 'Viva la Vida'],
  [2008, 'Lady Gaga', 'Poker Face'],
  [2008, 'Katy Perry', 'I Kissed a Girl'],
  [2008, 'Kings of Leon', 'Sex on Fire'],
  [2008, 'Beyoncé', 'Single Ladies (Put a Ring on It)', ['Beyonce'], ['Single Ladies']],
  [2009, 'The Black Eyed Peas', 'I Gotta Feeling', ['Black Eyed Peas']],
  [2009, 'Lady Gaga', 'Bad Romance'],
  [2009, 'Kesha', 'TiK ToK', ['Ke$ha'], ['Tik Tok']],
  [2009, 'Miley Cyrus', 'Party in the U.S.A.', [], ['Party in the USA']],
  [2009, 'Jay-Z & Alicia Keys', 'Empire State of Mind', ['Jay Z', 'Alicia Keys']],

  // 2010s
  [2010, 'Adele', 'Rolling in the Deep'],
  [2010, 'Katy Perry', 'Firework'],
  [2010, 'Bruno Mars', 'Just the Way You Are'],
  [2010, 'Shakira', 'Waka Waka (This Time for Africa)', [], ['Waka Waka']],
  [2010, 'Eminem & Rihanna', 'Love the Way You Lie', ['Eminem']],
  [2011, 'Gotye', 'Somebody That I Used to Know', ['Gotye & Kimbra']],
  [2011, 'Rihanna', 'We Found Love', ['Rihanna & Calvin Harris']],
  [2011, 'Avicii', 'Levels'],
  [2011, 'LMFAO', 'Party Rock Anthem'],
  [2011, 'Foster the People', 'Pumped Up Kicks'],
  [2012, 'PSY', 'Gangnam Style'],
  [2012, 'Carly Rae Jepsen', 'Call Me Maybe'],
  [2012, 'Macklemore & Ryan Lewis', 'Thrift Shop', ['Macklemore']],
  [2012, 'Imagine Dragons', 'Radioactive'],
  [2012, 'Rihanna', 'Diamonds'],
  [2013, 'Daft Punk', 'Get Lucky', ['Daft Punk & Pharrell Williams']],
  [2013, 'Avicii', 'Wake Me Up'],
  [2013, 'Pharrell Williams', 'Happy', ['Pharrell']],
  [2013, 'Hozier', 'Take Me to Church'],
  [2013, 'John Legend', 'All of Me'],
  [2013, 'OneRepublic', 'Counting Stars'],
  [2014, 'Mark Ronson & Bruno Mars', 'Uptown Funk', ['Bruno Mars', 'Mark Ronson']],
  [2014, 'Taylor Swift', 'Shake It Off'],
  [2014, 'Ed Sheeran', 'Thinking Out Loud'],
  [2014, 'Sia', 'Chandelier'],
  [2015, 'Adele', 'Hello'],
  [2015, 'Justin Bieber', 'Sorry'],
  [2015, 'The Weeknd', "Can't Feel My Face", ['Weeknd']],
  [2015, 'Wiz Khalifa & Charlie Puth', 'See You Again', ['Wiz Khalifa']],
  [2016, 'Justin Timberlake', "Can't Stop the Feeling!"],
  [2016, 'Drake', 'One Dance'],
  [2016, 'The Chainsmokers', 'Closer', ['Chainsmokers']],
  [2016, 'The Weeknd', 'Starboy', ['Weeknd']],
  [2017, 'Ed Sheeran', 'Shape of You'],
  [2017, 'Luis Fonsi & Daddy Yankee', 'Despacito', ['Luis Fonsi']],
  [2017, 'Imagine Dragons', 'Believer'],
  [2017, 'Dua Lipa', 'New Rules'],
  [2018, 'Lady Gaga & Bradley Cooper', 'Shallow', ['Lady Gaga']],
  [2018, 'Post Malone & Swae Lee', 'Sunflower', ['Post Malone']],
  [2018, 'Drake', "God's Plan"],
  [2018, 'Ava Max', 'Sweet but Psycho'],
  [2019, 'The Weeknd', 'Blinding Lights', ['Weeknd']],
  [2019, 'Billie Eilish', 'Bad Guy'],
  [2019, 'Lil Nas X', 'Old Town Road'],
  [2019, 'Tones and I', 'Dance Monkey'],
  [2019, 'Lewis Capaldi', 'Someone You Loved'],

  // 2020s
  [2020, 'Dua Lipa', 'Levitating'],
  [2020, 'Harry Styles', 'Watermelon Sugar'],
  [2020, 'Glass Animals', 'Heat Waves'],
  [2020, 'Joel Corry & MNEK', 'Head & Heart', ['Joel Corry']],
  [2021, 'Olivia Rodrigo', 'drivers license', [], ['Drivers License']],
  [2021, 'The Kid LAROI & Justin Bieber', 'Stay', ['Kid Laroi', 'Justin Bieber']],
  [2021, 'Måneskin', 'Beggin', ['Maneskin'], ["Beggin'"]],
  [2021, 'Ed Sheeran', 'Bad Habits'],
  [2021, 'Adele', 'Easy on Me'],
  [2022, 'Harry Styles', 'As It Was'],
  [2022, 'Taylor Swift', 'Anti-Hero', [], ['Anti Hero']],
  [2022, 'David Guetta & Bebe Rexha', "I'm Good (Blue)", ['David Guetta'], ['Im Good']],
  [2022, 'Sam Smith & Kim Petras', 'Unholy', ['Sam Smith']],
  [2023, 'Miley Cyrus', 'Flowers'],
  [2023, 'Dua Lipa', 'Dance the Night'],
  [2023, 'Taylor Swift', 'Cruel Summer'],
  [2023, 'Tate McRae', 'greedy'],
  [2023, 'Teddy Swims', 'Lose Control'],
  [2024, 'Sabrina Carpenter', 'Espresso'],
  [2024, 'Benson Boone', 'Beautiful Things'],
  [2024, 'Billie Eilish', 'Birds of a Feather'],
  [2024, 'Chappell Roan', 'Good Luck, Babe!', [], ['Good Luck Babe']],
  [2024, 'Lady Gaga & Bruno Mars', 'Die With a Smile', ['Bruno Mars', 'Lady Gaga']],
];

export const VINYL_MASTER_DECK = RAW_TRACKS.map(
  ([year, artist, title, artistAliases = [], titleAliases = []], index) => ({
    id: `vr_${String(index + 1).padStart(3, '0')}`,
    year,
    artist,
    title,
    artistAliases,
    titleAliases,
  })
);

function quickKey(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\([^)]*\)/g, '')
    .replace(/\[[^\]]*\]/g, '')
    .replace(/\s*-\s*(remaster|radio|single|live|mono|stereo|edit|version|deluxe|anniversary).*$/i, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const VERIFIED_YEAR_LOOKUP = new Map();
for (const tr of VINYL_MASTER_DECK) {
  VERIFIED_YEAR_LOOKUP.set(`${quickKey(tr.artist)}::${quickKey(tr.title)}`, tr.year);
  VERIFIED_YEAR_LOOKUP.set(`title::${quickKey(tr.title)}`, tr.year);
}

/**
 * Given a track imported from a Spotify playlist (which may carry a remaster/compilation year),
 * always prefer the verified original release year from our offline master table!
 */
export function resolveVerifiedReleaseYear(title, artist, spotifyAlbumReleaseDate) {
  const kExact = `${quickKey(artist)}::${quickKey(title)}`;
  if (VERIFIED_YEAR_LOOKUP.has(kExact)) return VERIFIED_YEAR_LOOKUP.get(kExact);

  // Check primary artist before feat./&/comma
  const primaryArtist = String(artist || '').split(/[,&]|feat\.?|ft\.?/i)[0];
  const kPrimary = `${quickKey(primaryArtist)}::${quickKey(title)}`;
  if (VERIFIED_YEAR_LOOKUP.has(kPrimary)) return VERIFIED_YEAR_LOOKUP.get(kPrimary);

  const parsed = Number.parseInt(String(spotifyAlbumReleaseDate || '').slice(0, 4), 10);
  if (Number.isFinite(parsed) && parsed >= 1920 && parsed <= 2030) {
    return parsed;
  }
  return 2000;
}
