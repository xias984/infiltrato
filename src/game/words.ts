export type CategoryId =
  | 'natale'
  | 'cucina'
  | 'film'
  | 'animali'
  | 'luoghi'
  | 'casa'
  | 'sport'
  | 'mestieri'
  | 'musica';

export type CategoryChoice = 'miste' | CategoryId;

export const CATEGORIES: Record<CategoryId, { name: string; words: readonly string[] }> = {
  natale: {
    name: 'Speciale Natale',
    words: [
      'Panettone', 'Pandoro', 'Albero di Natale', 'Presepe', 'Babbo Natale', 'Befana', 'Renna',
      'Slitta', 'Stella cometa', 'Vischio', 'Agrifoglio', 'Pungitopo', 'Stella di Natale',
      'Calza della Befana', 'Carbone dolce', 'Torrone', 'Zampone', 'Cotechino', 'Lenticchie',
      'Tombola', 'Letterina', 'Pacco regalo', 'Carta da regalo', 'Fiocco rosso', 'Ghirlanda',
      'Pallina di Natale', 'Lucine colorate', 'Puntale', 'Candela', 'Camino', 'Pupazzo di neve',
      'Fiocco di neve', 'Elfo', 'Polo Nord', 'Re Magi', 'Bue e asinello', 'Capanna', 'Pastorello',
      'Zampogna', 'Messa di mezzanotte', 'Vigilia', 'Cenone', "Calendario dell'Avvento",
      'Mercatini di Natale', 'Pan di zenzero', 'Bastoncino di zucchero', 'Cioccolata calda',
      'Maglione natalizio', 'Cappello di Babbo Natale', 'Jingle Bells', 'Tu scendi dalle stelle',
      'Struffoli', 'Panforte', 'Ricciarelli', 'Frutta secca', 'Mandarini', 'Brindisi', 'Capodanno',
      "Fuochi d'artificio", 'Canto di Natale', 'Schiaccianoci', 'Epifania', 'Muschio',
      'Campanella', 'Angioletto',
    ],
  },
  cucina: {
    name: 'Cucina e cibo',
    words: [
      'Pizza', 'Lasagne', 'Tortellini', 'Carbonara', 'Risotto', 'Polenta', 'Gnocchi', 'Parmigiana',
      'Cotoletta', 'Polpette', 'Minestrone', 'Pesto', 'Ragù', 'Mozzarella', 'Parmigiano',
      'Gorgonzola', 'Prosciutto', 'Salame', 'Mortadella', 'Focaccia', 'Piadina', 'Arancini',
      'Supplì', 'Tiramisù', 'Gelato', 'Cannolo siciliano', 'Babà', 'Crostata', 'Cornetto',
      'Biscotti', 'Marmellata', 'Miele', 'Cioccolato', 'Caffè', 'Cappuccino', 'Tè', 'Limonata',
      'Uovo sodo', 'Frittata', 'Insalata', 'Patatine fritte', 'Hamburger', 'Sushi', 'Popcorn',
      'Anguria', 'Fragola', 'Banana', 'Ananas', 'Pomodoro', 'Melanzana', 'Zucca', 'Carota',
      'Aglio', 'Basilico', 'Peperoncino', 'Zucchero filato',
    ],
  },
  film: {
    name: 'Film, cartoni e anime',
    words: [
      'Pinocchio', 'Biancaneve', 'Cenerentola', 'Il Re Leone', 'La Sirenetta', 'Aladdin',
      'La Bella e la Bestia', 'Frozen', 'Toy Story', 'Alla ricerca di Nemo', 'Gli Incredibili',
      'Ratatouille', 'Up', 'Inside Out', 'Coco', 'Oceania', 'Shrek', 'Madagascar', 'Kung Fu Panda',
      "L'era glaciale", 'Cattivissimo me', 'Dumbo', 'Bambi', 'Peter Pan', 'Il libro della giungla',
      'Robin Hood', 'La carica dei 101', 'Gli Aristogatti', 'Lilli e il vagabondo', 'Topolino',
      'Paperino', 'Titti e Silvestro', 'Tom e Jerry', 'Scooby-Doo', 'I Simpson', 'I Puffi',
      'La Pimpa', 'Peppa Pig', 'Masha e Orso', 'Harry Potter', 'Star Wars',
      'Il Signore degli Anelli', 'Mary Poppins', "Mamma, ho perso l'aereo", 'E.T.',
      'Ritorno al futuro', 'Jurassic Park', 'Indiana Jones', 'Spider-Man', 'Batman', 'Superman',
      'Dragon Ball', 'Sailor Moon', 'Naruto', 'One Piece', 'Pokémon', 'Doraemon',
      'Detective Conan', 'Lupin III', 'Holly e Benji', 'Heidi', 'Lady Oscar', 'Capitan Harlock',
      'Il mio vicino Totoro', 'La città incantata', 'Kiki consegne a domicilio',
    ],
  },
  animali: {
    name: 'Animali',
    words: [
      'Cane', 'Gatto', 'Cavallo', 'Mucca', 'Maiale', 'Pecora', 'Capra', 'Gallina', 'Coniglio',
      'Criceto', 'Tartaruga', 'Pappagallo', 'Leone', 'Tigre', 'Elefante', 'Giraffa', 'Zebra',
      'Ippopotamo', 'Rinoceronte', 'Coccodrillo', 'Scimmia', 'Gorilla', 'Panda', 'Koala',
      'Canguro', 'Orso polare', 'Lupo', 'Volpe', 'Riccio', 'Scoiattolo', 'Castoro', 'Cervo',
      'Pinguino', 'Foca', 'Delfino', 'Balena', 'Squalo', 'Polpo', 'Medusa', 'Granchio',
      'Stella marina', 'Cavalluccio marino', 'Aquila', 'Gufo', 'Pavone', 'Fenicottero', 'Cigno',
      'Ape', 'Farfalla', 'Coccinella', 'Formica', 'Ragno', 'Lumaca', 'Rana', 'Serpente',
      'Camaleonte', 'Pipistrello', 'Cammello',
    ],
  },
  luoghi: {
    name: 'Luoghi e vacanze',
    words: [
      'Roma', 'Venezia', 'Firenze', 'Napoli', 'Milano', 'Parigi', 'Londra', 'New York', 'Egitto',
      'Giappone', 'Australia', 'Grecia', 'Sardegna', 'Sicilia', 'Colosseo', 'Torre di Pisa',
      'Torre Eiffel', 'Vesuvio', 'Dolomiti', 'Lago di Garda', 'Spiaggia', 'Montagna', 'Campeggio',
      'Crociera', 'Aeroporto', 'Stazione', 'Autostrada', 'Agriturismo', 'Albergo',
      'Rifugio alpino', 'Isola deserta', 'Deserto', 'Giungla', 'Cascata', 'Grotta', 'Castello',
      'Museo', 'Zoo', 'Acquario', 'Luna park', 'Parco acquatico', 'Circo', 'Cinema', 'Teatro',
      'Biblioteca', 'Scuola', 'Ospedale', 'Supermercato', 'Piscina', 'Terme', 'Faro', 'Porto',
      'Fattoria', 'Ristorante',
    ],
  },
  casa: {
    name: 'Oggetti di casa',
    words: [
      'Divano', 'Letto', 'Lampada', 'Specchio', 'Tappeto', 'Frigorifero', 'Forno', 'Lavatrice',
      'Lavastoviglie', 'Aspirapolvere', 'Ferro da stiro', 'Scopa', 'Secchio', 'Televisore',
      'Telecomando', 'Telefono', 'Computer', 'Orologio a cucù', 'Sveglia', 'Ombrello', 'Forbici',
      'Martello', 'Cacciavite', 'Scala', 'Chiavi', 'Portafoglio', 'Occhiali', 'Spazzolino',
      'Asciugacapelli', 'Pettine', 'Asciugamano', 'Sapone', 'Carta igienica', 'Cuscino', 'Coperta',
      'Tenda', 'Pentola', 'Padella', 'Mestolo', 'Grattugia', 'Moka', 'Tostapane', 'Frullatore',
      'Bicchiere', 'Forchetta', 'Cucchiaio', 'Tovaglia', 'Vaso di fiori', 'Quadro', 'Libreria',
      'Armadio', 'Cassetto', 'Ventilatore', 'Termosifone', 'Lampadina', 'Campanello', 'Zerbino',
      'Cestino',
    ],
  },
  sport: {
    name: 'Sport e giochi',
    words: [
      'Calcio', 'Pallavolo', 'Basket', 'Tennis', 'Nuoto', 'Ciclismo', 'Sci', 'Snowboard',
      'Pattinaggio', 'Rugby', 'Golf', 'Boxe', 'Karate', 'Judo', 'Scherma', 'Ginnastica artistica',
      'Equitazione', 'Vela', 'Surf', 'Canoa', 'Tuffi', 'Maratona', 'Automobilismo', 'Bowling',
      'Ping pong', 'Bocce', 'Freccette', 'Biliardo', 'Calcio balilla', 'Scacchi', 'Dama',
      'Briscola', 'Burraco', 'Nascondino', 'Acchiapparella', 'Mosca cieca', 'Rubabandiera',
      'Tiro alla fune', 'Corsa nei sacchi', 'Salto alla corda', "Gioco dell'oca", 'Puzzle',
      'Domino', 'Videogioco', 'Altalena', 'Scivolo', 'Aquilone', 'Trottola', 'Biglie', 'Yo-yo',
      'Palla avvelenata', 'Cruciverba', 'Indovinello', 'Tris', 'Morra cinese', 'Arrampicata',
      'Padel', 'Monopattino', 'Skateboard', 'Olimpiadi',
    ],
  },
  mestieri: {
    name: 'Mestieri',
    words: [
      'Medico', 'Infermiere', 'Dentista', 'Veterinario', 'Maestra', 'Professore', 'Bidello',
      'Cuoco', 'Pizzaiolo', 'Cameriere', 'Barista', 'Panettiere', 'Pasticciere', 'Gelataio',
      'Macellaio', 'Pescatore', 'Contadino', 'Giardiniere', 'Fioraio', 'Falegname', 'Idraulico',
      'Elettricista', 'Muratore', 'Imbianchino', 'Fabbro', 'Meccanico', 'Tassista',
      'Autista di autobus', 'Camionista', 'Pilota di aereo', 'Capitano di nave', 'Astronauta',
      'Vigile del fuoco', 'Poliziotto', 'Carabiniere', 'Postino', 'Avvocato', 'Giudice',
      'Giornalista', 'Fotografo', 'Attore', 'Regista', 'Pittore', 'Scultore', 'Scrittore', 'Sarto',
      'Parrucchiere', 'Calzolaio', 'Orologiaio', 'Farmacista', 'Scienziato', 'Archeologo',
      'Architetto', 'Arbitro', 'Bagnino', 'Mago', 'Clown', 'Spazzacamino',
    ],
  },
  musica: {
    name: 'Musica e cantanti',
    words: [
      'Chitarra', 'Pianoforte', 'Violino', 'Batteria', 'Flauto', 'Tromba', 'Sassofono',
      'Fisarmonica', 'Arpa', 'Tamburo', 'Triangolo', 'Maracas', 'Armonica a bocca', 'Xilofono',
      'Contrabbasso', 'Ukulele', 'Microfono', 'Karaoke', "Direttore d'orchestra", 'Coro',
      'Festival di Sanremo', 'Discoteca', 'Concerto', 'Ninna nanna', 'Opera lirica', 'Valzer',
      'Tango', 'Rock', 'Rap', 'Cuffie', 'Giradischi', 'Giuseppe Verdi', 'Mozart', 'Beethoven',
      'Luciano Pavarotti', 'Andrea Bocelli', 'Laura Pausini', 'Eros Ramazzotti', 'Vasco Rossi',
      'Ligabue', 'Jovanotti', 'Zucchero', 'Gianni Morandi', 'Adriano Celentano', 'Mina',
      'Lucio Dalla', 'Lucio Battisti', 'Domenico Modugno', 'Raffaella Carrà', 'Tiziano Ferro',
      'Måneskin', 'Elisa', 'Giorgia', 'Cesare Cremonini', 'Marco Mengoni', 'Michael Jackson',
      'Madonna', 'Elvis Presley', 'The Beatles', 'Queen', 'ABBA', 'Taylor Swift',
      'Nel blu dipinto di blu', 'Azzurro', 'Inno di Mameli',
    ],
  },
};

export const CATEGORY_IDS = Object.keys(CATEGORIES) as CategoryId[];

export function categoryName(choice: CategoryChoice): string {
  return choice === 'miste' ? 'Miste (tutte)' : CATEGORIES[choice].name;
}
