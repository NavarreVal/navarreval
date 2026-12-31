/*
 * BUCKET LIST
 *
 * This array mirrors the "CAPT Bucket List" Google Sheet, which is the source of truth.
 * Sheet columns: Item, Location, Category, Status, Date done, Notes.
 *
 * Do not fetch the sheet from the page. When the sheet changes, edit DESTINATIONS by hand.
 *
 * Sheet field -> property
 *   Item        -> name
 *   Location    -> city
 *   Category    -> category
 *   Status      -> status      ("Not yet", "Visited", "Done", or whatever the sheet says)
 *   Date done   -> dateDone    ("" until the sheet has a date; never invent one)
 *   Notes       -> notes       (kept so the row matches the sheet; never shown)
 *
 * Poster-only fields, not on the sheet:
 *   tagline    one line about the place (public copy, not a personal reason)
 *   facts      two or three short historical notes, checked against published history
 *   image      { webp, jpeg, alt, width, height, focus }
 *   credit     { author, authorUrl, license, licenseUrl, sourceUrl }
 *
 * Leave personal reasons, companions, and planned dates off entirely.
 * Empty fields are not rendered. The Notes field is never rendered, even when it has text.
 *
 * Adding a stop
 *   1. Add the row to the sheet.
 *   2. Append an object here, in the same order. Do not reorder this array
 *      to change what the page shows. Render mixes categories on its own.
 *   3. Put a freely licensed photo in /images/bucket-list/ as WebP and JPEG.
 *      Use a new filename. That folder is cached for a year.
 *   4. Log the photo in IMAGE-LICENSES.md (source URL, author, license).
 *   5. New categories pick up a color on their own. Add a LIVERIES entry only
 *      when a category should keep a fixed color.
 */
(function () {
  var DESTINATIONS = [
    {
      name: "Cathedral Basilica of St. Louis",
      city: "St. Louis, MO",
      category: "Cathedral / basilica",
      status: "Not yet",
      dateDone: "",
      notes: "",
      tagline: "Romanesque granite outside. A Byzantine sky of glass inside.",
      facts: [
        "Barnett, Haynes & Barnett broke ground on 1 May 1907. The first Mass was 18 October 1914. Consecration waited until 29 June 1926.",
        "Romanesque Revival on the outside, Neo-Byzantine within. In 1997 Pope John Paul II named it a minor basilica. St. Louis still calls it the New Cathedral, to set it apart from the old one by the river.",
        "The mosaics, started in 1912 and finished in 1988, use 41.5 million glass tesserae in more than 7,000 colors across 83,000 square feet. One of the largest mosaic collections in the Western Hemisphere."
      ],
      image: {
        webp: "/images/bucket-list/cathedral-basilica-st-louis-mosaic.webp",
        jpeg: "/images/bucket-list/cathedral-basilica-st-louis-mosaic.jpg",
        alt: "Sanctuary and gilded mosaic arches inside the Cathedral Basilica of Saint Louis",
        width: 1600,
        height: 1200,
        focus: "center 42%"
      },
      credit: {
        author: "Farragutful",
        authorUrl: "https://commons.wikimedia.org/wiki/User:Farragutful",
        license: "CC BY-SA 4.0",
        licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
        sourceUrl: "https://commons.wikimedia.org/wiki/File:Cathedral_Basilica_of_St._Louis_interior_04.jpg"
      }
    },
    {
      name: "Notre-Dame Basilica",
      city: "Montreal, QC, Canada",
      category: "Cathedral / basilica",
      status: "Not yet",
      dateDone: "",
      notes: "Passport needed",
      tagline: "Not the one in Paris. The night sky here is indoors.",
      facts: [
        "James O'Donnell, an Irish-American Anglican from New York, designed the Gothic Revival church. He converted to Catholicism on his deathbed and is the only person buried in the crypt.",
        "The cornerstone was laid on 1 September 1824 and the church was dedicated on 1 July 1829. For more than fifty years it was the largest church in North America.",
        "Victor Bourgeau painted the interior from 1872 to 1879: deep blue vaults, gold stars, a nod to the Sainte-Chapelle. The windows tell Montreal's religious history rather than scripture. The Casavant organ of 1891 has about 7,000 pipes."
      ],
      image: {
        webp: "/images/bucket-list/notre-dame-basilica-montreal-interior.webp",
        jpeg: "/images/bucket-list/notre-dame-basilica-montreal-interior.jpg",
        alt: "Interior of Notre-Dame Basilica in Montreal, a deep blue vault scattered with gold stars above the sanctuary",
        width: 1600,
        height: 1108,
        focus: "center"
      },
      credit: {
        author: "Diliff",
        authorUrl: "https://commons.wikimedia.org/wiki/User:Diliff",
        license: "CC BY-SA 3.0",
        licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
        sourceUrl: "https://commons.wikimedia.org/wiki/File:Notre-Dame_Basilica_Interior,_Montreal,_Canada_-_Diliff.jpg"
      }
    },
    {
      name: "St. Patrick's Cathedral",
      city: "New York, NY",
      category: "Cathedral / basilica",
      status: "Not yet",
      dateDone: "",
      notes: "",
      tagline: "White marble, raised while Fifth Avenue was still mostly rock.",
      facts: [
        "James Renwick Jr. designed it in Decorated neo-Gothic and clad it in Tuckahoe marble. It is the largest Gothic Revival Catholic cathedral in North America.",
        "The cornerstone was laid on 15 August 1858, before a crowd of about 100,000, on ground that was still mostly rock. The Civil War stopped the work. Dedication came on 25 May 1879. The spires, 329.5 feet, were added in 1888.",
        "It fills the block between Fifth and Madison, 50th and 51st, across from what is now Rockefeller Center. It replaced St. Patrick's Old Cathedral on Mulberry Street."
      ],
      image: {
        webp: "/images/bucket-list/st-patricks-cathedral-nyc-night.webp",
        jpeg: "/images/bucket-list/st-patricks-cathedral-nyc-night.jpg",
        alt: "St. Patrick's Cathedral at night, marble Gothic spires lit above a Fifth Avenue street",
        width: 1067,
        height: 1600,
        focus: "center 36%"
      },
      credit: {
        author: "Nan Palmero",
        authorUrl: "https://www.flickr.com/people/97402086@N00",
        license: "CC BY 2.0",
        licenseUrl: "https://creativecommons.org/licenses/by/2.0/",
        sourceUrl: "https://commons.wikimedia.org/wiki/File:Saint_Patrick%27s_Cathedral_(40611877404).jpg"
      }
    },
    {
      name: "Cathedral of Saint Paul",
      city: "St. Paul, MN",
      category: "Cathedral / basilica",
      status: "Not yet",
      dateDone: "",
      notes: "",
      tagline: "A copper dome on the hill, and the river town below it.",
      facts: [
        "Emmanuel Louis Masqueray, chief architect of the 1904 St. Louis World's Fair, designed this Beaux-Arts church. It was built from 1906 to 1915 on the brow of the hill, where Norman Kittson's mansion had stood.",
        "The copper-clad dome tops out at 306.5 feet. The church is the co-cathedral of the Archdiocese of Saint Paul and Minneapolis, paired with the Basilica of Saint Mary.",
        "It is the fourth building here to carry Paul's name. The first was a log chapel dedicated in 1841, when the settlement was still called Pig's Eye. In 2009 the U.S. bishops named this one the National Shrine of the Apostle Paul."
      ],
      image: {
        webp: "/images/bucket-list/cathedral-saint-paul-mn-selby.webp",
        jpeg: "/images/bucket-list/cathedral-saint-paul-mn-selby.jpg",
        alt: "Cathedral of Saint Paul on Cathedral Hill, copper dome and columned entrance seen from the street",
        width: 1600,
        height: 1200,
        focus: "center 38%"
      },
      credit: {
        author: "w_lemay",
        authorUrl: "https://www.flickr.com/photos/59081381@N03/51707923220/",
        license: "CC BY-SA 2.0",
        licenseUrl: "https://creativecommons.org/licenses/by-sa/2.0/",
        sourceUrl: "https://commons.wikimedia.org/wiki/File:The_Cathedral_of_Saint_Paul,_Selby_Avenue_and_Summit_Avenue,_Cathedral_Hill,_Saint_Paul,_MN_-_51707923220.jpg"
      }
    },
    {
      name: "Basilica of the National Shrine of the Immaculate Conception",
      city: "Washington, DC",
      category: "Cathedral / basilica",
      status: "Not yet",
      dateDone: "",
      notes: "",
      tagline: "The largest Catholic church on the continent. The cathedral is a different building.",
      facts: [
        "Byzantine Revival and Romanesque Revival, by Maginnis & Walsh of Boston, and the largest Catholic church in North America. Bishop Thomas Shahan took the idea to Pope Pius X in 1913. The pope sent his blessing, and $400.",
        "Ground was broken on 16 May 1920. The Depression and the war stopped the work above the crypt. The Great Upper Church was dedicated on 20 November 1959.",
        "Eighty-two chapels honor Mary. The Trinity Dome mosaic, twenty-four tons of Venetian glass, was dedicated on 8 December 2017. A minor basilica since 1990. The archdiocese's cathedral is St. Matthew the Apostle."
      ],
      image: {
        webp: "/images/bucket-list/national-shrine-immaculate-conception.webp",
        jpeg: "/images/bucket-list/national-shrine-immaculate-conception.jpg",
        alt: "Basilica of the National Shrine of the Immaculate Conception in Washington, dome and bell tower in daylight",
        width: 1600,
        height: 948,
        focus: "center"
      },
      credit: {
        author: "AgnosticPreachersKid",
        authorUrl: "https://commons.wikimedia.org/wiki/User:AgnosticPreachersKid",
        license: "CC BY-SA 3.0",
        licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
        sourceUrl: "https://commons.wikimedia.org/wiki/File:Basilica_of_the_National_Shrine_of_the_Immaculate_Conception.jpg"
      }
    },
    {
      name: "Washington National Cathedral",
      city: "Washington, DC",
      category: "Cathedral / basilica",
      status: "Not yet",
      dateDone: "",
      notes: "",
      tagline: "Eighty-three years of limestone, finished on the day it was begun.",
      facts: [
        "Its name is the Cathedral Church of Saint Peter and Saint Paul. It belongs to the Episcopal Church. Neo-Gothic, modeled on English work of the late fourteenth century, and the second-largest church building in the United States.",
        "The foundation stone, a piece from Bethlehem set into American granite, was laid on 29 September 1907 with Theodore Roosevelt there. The last finial, 1,008 pounds of Indiana limestone, was set on 29 September 1990 with George H. W. Bush there. Congress chartered the cathedral in 1893 and paid for none of the stone.",
        "The Space Window holds a fragment of lunar rock, dedicated on 21 July 1974. High on the northwest tower is a Darth Vader grotesque, from a public design contest, carved by Patrick J. Plunkett. Woodrow Wilson is the only American president buried in the District of Columbia."
      ],
      image: {
        webp: "/images/bucket-list/washington-national-cathedral-west.webp",
        jpeg: "/images/bucket-list/washington-national-cathedral-west.jpg",
        alt: "West front of Washington National Cathedral, a long Gothic limestone facade and central tower",
        width: 1200,
        height: 1600,
        focus: "center 40%"
      },
      credit: {
        author: "APK",
        authorUrl: "https://commons.wikimedia.org/wiki/User:APK",
        license: "CC BY 4.0",
        licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
        sourceUrl: "https://commons.wikimedia.org/wiki/File:Washington_National_Cathedral_-_9.jpg"
      }
    },
    {
      name: "Camino de Santiago pilgrimage to Santiago de Compostela",
      city: "Galicia, Spain",
      category: "Pilgrimage",
      status: "Not yet",
      dateDone: "",
      notes: "Passport needed",
      tagline: "Not one church. A road that ends at a shrine.",
      facts: [
        "The Camino de Santiago is a network of pilgrimage roads ending at the shrine of St. James in Santiago de Compostela. The entry is the walk, not a single building.",
        "Tradition dates the finding of the tomb to the early ninth century. Alfonso II of Asturias is counted as the first pilgrim, and he ordered a chapel on the site. The cathedral that closes the road was begun in 1075 and consecrated in 1211.",
        "The French Way is set down in the 12th-century Codex Calixtinus. UNESCO listed that route in 1993. In 1987 the Council of Europe named the Camino its first European Cultural Route."
      ],
      image: {
        webp: "/images/bucket-list/camino-de-santiago-waymarker-erro.webp",
        jpeg: "/images/bucket-list/camino-de-santiago-waymarker-erro.jpg",
        alt: "A stone Camino de Santiago waymarker beside a dirt track in open country near Erro, Navarre",
        width: 1600,
        height: 1200,
        focus: "center"
      },
      credit: {
        author: "Hayden Soloviev",
        authorUrl: "https://commons.wikimedia.org/wiki/User:Hayden_Soloviev",
        license: "CC BY 4.0",
        licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
        sourceUrl: "https://commons.wikimedia.org/wiki/File:Waymarker_of_the_Camino_de_Santiago_near_Erro,_Navarre,_Spain.jpg"
      }
    },
    {
      name: "Sverd i fjell (Swords in Rock)",
      city: "Hafrsfjord, Stavanger, Norway",
      category: "Monument",
      status: "Not yet",
      dateDone: "",
      notes: "Passport needed",
      tagline: "Three swords in the rock. None of them coming out.",
      facts: [
        "Three bronze swords stand in the rock at Møllebukta, on the shore of Hafrsfjord in Stavanger. Fritz Røed made them. King Olav V unveiled the monument in 1983.",
        "They commemorate the Battle of Hafrsfjord, traditionally dated to 872, when Harald Fairhair is said to have brought Norway under one crown.",
        "The tallest sword stands for Harald. The two shorter ones stand for the petty kings he defeated. They are planted so they cannot be drawn again: a peace monument about ten metres high."
      ],
      image: {
        webp: "/images/bucket-list/sverd-i-fjell-hafrsfjord.webp",
        jpeg: "/images/bucket-list/sverd-i-fjell-hafrsfjord.jpg",
        alt: "Sverd i fjell, three bronze swords planted in the rock beside Hafrsfjord",
        width: 1600,
        height: 1137,
        focus: "center"
      },
      credit: {
        author: "Mia1964",
        authorUrl: "https://commons.wikimedia.org/wiki/User:Mia1964",
        license: "CC BY-SA 4.0",
        licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
        sourceUrl: "https://commons.wikimedia.org/wiki/File:Sverd_i_fjell.jpg"
      }
    },
    {
      name: "Nauvoo Temple",
      city: "Nauvoo, IL",
      category: "Temple",
      status: "Done",
      dateDone: "2004",
      notes: "",
      tagline: "Limestone on the bluff, raised again where the first temple stood.",
      facts: [
        "William Weeks was the architect, working under Joseph Smith. Cornerstones were laid on 6 April 1841. A private dedication was held on 30 April 1846, and Orson Hyde offered a public dedicatory prayer on 1 May. Endowments had already started in the attic in December 1845, before the main body of the Church left Nauvoo in February 1846.",
        "On the night of 8-9 October 1848 an arson fire gutted the building. A tornado on 27 May 1850 brought down a remaining wall. In February 1865 the city ordered the last fragment of the west facade taken down.",
        "In April 1999 Gordon B. Hinckley announced a temple on the original site. He dedicated the Nauvoo Illinois Temple on 27 June 2002, the anniversary of the deaths of Joseph and Hyrum Smith at Carthage. The exterior recalls the first temple. The interior follows the plan of a modern temple."
      ],
      image: {
        webp: "/images/bucket-list/nauvoo-temple-afternoon.webp",
        jpeg: "/images/bucket-list/nauvoo-temple-afternoon.jpg",
        alt: "Nauvoo Illinois Temple on a sunny afternoon, limestone walls and a tall spire above a green lawn",
        width: 1600,
        height: 1064,
        focus: "center"
      },
      credit: {
        author: "Nyttend",
        authorUrl: "https://commons.wikimedia.org/wiki/User:Nyttend",
        license: "Public domain",
        licenseUrl: "https://creativecommons.org/publicdomain/mark/1.0/",
        sourceUrl: "https://commons.wikimedia.org/wiki/File:Sunny_afternoon_view_of_Nauvoo_Illinois_Temple.jpg"
      }
    },
    {
      name: "Kirtland Temple",
      city: "Kirtland, OH",
      category: "Church history site",
      status: "Done",
      dateDone: "2004",
      notes: "",
      tagline: "Two stacked halls, and a tower over the Ohio woods.",
      facts: [
        "Work began in June 1833. The temple was dedicated on 27 March 1836. On 3 April, Joseph Smith and Oliver Cowdery recorded a vision of Jesus Christ in the building, and then of Moses, Elias, and Elijah.",
        "Two assembly halls sit one above the other, each with pulpits at both ends. The exterior mixes Federal, Greek Revival, and Gothic details. It was the first temple the Latter-day Saints finished.",
        "A court awarded the building to the Reorganized Church of Jesus Christ of Latter Day Saints in 1880. That church, later Community of Christ, kept it until March 2024, when the Church of Jesus Christ of Latter-day Saints purchased it. It is a National Historic Landmark."
      ],
      image: {
        webp: "/images/bucket-list/kirtland-temple.webp",
        jpeg: "/images/bucket-list/kirtland-temple.jpg",
        alt: "Kirtland Temple in Kirtland, Ohio, a pale meetinghouse with a square tower, arched windows, and a columned porch",
        width: 1600,
        height: 1200,
        focus: "center"
      },
      credit: {
        author: "JonRidinger",
        authorUrl: "https://commons.wikimedia.org/wiki/User:JonRidinger",
        license: "CC BY 3.0",
        licenseUrl: "https://creativecommons.org/licenses/by/3.0/",
        sourceUrl: "https://commons.wikimedia.org/wiki/File:Kirtland_Temple_1.jpg"
      }
    },
    {
      name: "Return to the Nauvoo Temple",
      city: "Nauvoo, IL",
      category: "Temple",
      status: "Not yet",
      dateDone: "",
      notes: "",
      tagline: "The same temple, on the same bluff. This stop is the return.",
      facts: [
        "This stop is a return to the Nauvoo Illinois Temple, the building named on the Nauvoo Temple entry. It is one temple, not a second.",
        "It stands on the footprint of the 1840s temple, above the Mississippi. The walls are limestone. Sunstones, moonstones, and starstones are cut into the exterior, as on the first building.",
        "Gordon B. Hinckley dedicated it on 27 June 2002. The day was the anniversary of the deaths of Joseph and Hyrum Smith at Carthage Jail."
      ],
      image: {
        webp: "/images/bucket-list/nauvoo-temple-side.webp",
        jpeg: "/images/bucket-list/nauvoo-temple-side.jpg",
        alt: "Side of the Nauvoo Illinois Temple, a stone spire and sunstone pilasters against a blue sky",
        width: 1200,
        height: 1600,
        focus: "center 40%"
      },
      credit: {
        author: "Connelly Brown",
        authorUrl: "https://commons.wikimedia.org/wiki/User:Connellypb",
        license: "CC BY-SA 4.0",
        licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
        sourceUrl: "https://commons.wikimedia.org/wiki/File:Nauvoo_Temple02.jpg"
      }
    },
    {
      name: "Sacred Grove",
      city: "Palmyra, NY",
      category: "Church history site",
      status: "Done",
      dateDone: "2004",
      notes: "",
      tagline: "A farm woodlot near Palmyra, with paths kept through the trees.",
      facts: [
        "In the spring of 1820 Joseph Smith, then 14, said he walked into the woods on his family's farm and prayed about which church to join. He reported a vision of God the Father and Jesus Christ. Latter-day Saints call that the First Vision.",
        "The Smiths took up the farm in 1818. By the spring of 1820 they had cleared fields and left standing woods. The grove is that remaining woodland, near the site of the family's log home.",
        "The Church of Jesus Christ of Latter-day Saints keeps the site and maintains paths through the trees. The name Sacred Grove was already in use by the early twentieth century."
      ],
      image: {
        webp: "/images/bucket-list/sacred-grove-palmyra.webp",
        jpeg: "/images/bucket-list/sacred-grove-palmyra.jpg",
        alt: "A leaf-covered path through the trees of the Sacred Grove near Palmyra, New York",
        width: 1089,
        height: 1600,
        focus: "center"
      },
      credit: {
        author: "Ashleywood3",
        authorUrl: "",
        license: "CC BY-SA 4.0",
        licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
        sourceUrl: "https://commons.wikimedia.org/wiki/File:The_%22Sacred_Grove%22.jpg"
      }
    },
    {
      name: "Carthage Jail",
      city: "Carthage, IL",
      category: "Church history site",
      status: "Done",
      dateDone: "2004",
      notes: "",
      tagline: "A limestone county jail, and the afternoon of 27 June 1844.",
      facts: [
        "Hancock County built the jail in 1839, a two-story limestone building at Walnut and Fayette in Carthage. Joseph and Hyrum Smith were held in the upstairs room, the jailer's bedroom.",
        "On 27 June 1844 a mob rushed the jail. Joseph and Hyrum were shot and killed. John Taylor was wounded and survived. Willard Richards, also in the room, survived.",
        "They had surrendered in Carthage on a charge of treason, after the Nauvoo City Council ordered the Nauvoo Expositor press destroyed. The Church of Jesus Christ of Latter-day Saints bought the jail in 1903. It was listed on the National Register of Historic Places in 1973."
      ],
      image: {
        webp: "/images/bucket-list/carthage-jail-southwest.webp",
        jpeg: "/images/bucket-list/carthage-jail-southwest.jpg",
        alt: "Carthage Jail, a two-story limestone building with green shutters, seen from the southwest",
        width: 1600,
        height: 1064,
        focus: "center"
      },
      credit: {
        author: "Nyttend",
        authorUrl: "https://commons.wikimedia.org/wiki/User:Nyttend",
        license: "Public domain",
        licenseUrl: "https://creativecommons.org/publicdomain/mark/1.0/",
        sourceUrl: "https://commons.wikimedia.org/wiki/File:Carthage_Jail_from_southwest.jpg"
      }
    },
    {
      name: "Tomb of the Unknown Soldier",
      city: "Arlington National Cemetery, Arlington, VA",
      category: "Monument",
      status: "Not yet",
      dateDone: "",
      notes: "Pair with the DC cathedral trip",
      tagline: "White marble on the hill. The west face names no one.",
      facts: [
        "On 11 November 1921 an unidentified American World War I service member was buried in the Tomb at Arlington National Cemetery. Unknowns from World War II and Korea were interred in 1958.",
        "The marble sarcophagus, placed in 1932, shows Peace, Victory, and Valor on the east face. The west face reads: \"Here rests in honored glory an American soldier known but to God.\"",
        "Soldiers of the 3rd U.S. Infantry Regiment, The Old Guard, have guarded the Tomb around the clock since 1937. The sentinel walks 21 steps, then stands for 21 seconds."
      ],
      image: {
        webp: "/images/bucket-list/tomb-of-the-unknown-soldier-arlington.webp",
        jpeg: "/images/bucket-list/tomb-of-the-unknown-soldier-arlington.jpg",
        alt: "Tomb of the Unknown Soldier at Arlington National Cemetery, a white marble sarcophagus with a wreath, soldiers in dress uniform nearby",
        width: 1600,
        height: 1256,
        focus: "center"
      },
      credit: {
        author: "Carol M. Highsmith",
        authorUrl: "https://www.loc.gov/pictures/item/2011630826/",
        license: "Public domain",
        licenseUrl: "https://creativecommons.org/publicdomain/mark/1.0/",
        sourceUrl: "https://commons.wikimedia.org/wiki/File:Tomb_of_the_Unknowns,_Arlington_National_Cemetery,_Arlington,_Virginia_LCCN2011630826.tif"
      }
    },
    {
      name: "Eat a baked Alaska",
      city: "",
      category: "Food",
      status: "Not yet",
      dateDone: "",
      notes: "",
      tagline: "Cake and ice cream under a torched meringue. Hot outside, cold inside.",
      facts: [],
      image: {
        webp: "/images/bucket-list/baked-alaska-oceanaire.webp",
        jpeg: "/images/bucket-list/baked-alaska-oceanaire.jpg",
        alt: "A baked Alaska on a restaurant plate, swirled meringue catching blue flame as it is torched",
        width: 1600,
        height: 1063,
        focus: "center"
      },
      credit: {
        author: "vxla",
        authorUrl: "https://www.flickr.com/people/14812197@N00",
        license: "CC BY 2.0",
        licenseUrl: "https://creativecommons.org/licenses/by/2.0/",
        sourceUrl: "https://commons.wikimedia.org/wiki/File:Baked_Alaska_at_the_Oceannaire_in_San_Diego,_California_(8727198792).jpg"
      }
    },
    {
      name: "See a Millennial Choirs & Orchestras (MCO) Christmas concert live (O Holy Night, arr. Brandon Stewart)",
      city: "MCO Christmas concert venue (check tour dates)",
      category: "Music / concert",
      status: "Not yet",
      dateDone: "",
      notes: "Inspired by a Charlie Smith Channel reel: https://www.instagram.com/reel/DgutMLFoap5/",
      tagline: "Youth choirs, an adult choir, and a symphony orchestra. Christmas in a concert hall.",
      facts: [
        "Brett and Brandon Stewart founded Millennial Choirs & Orchestras in 2007. Each locale has four youth choirs, an auditioned adult choir, and a symphony orchestra.",
        "MCO released the album O Holy Night in 2012. It stayed in the top 10 of Billboard's Traditional Classical chart for seven weeks.",
        "Millennial Music Publishing lists Brandon Stewart as the arranger of O Holy Night, for choir with piano or orchestra."
      ],
      image: {
        webp: "/images/bucket-list/mco-strathmore-concert.webp",
        jpeg: "/images/bucket-list/mco-strathmore-concert.jpg",
        alt: "Millennial Choirs and Orchestras on a concert-hall stage, choir risers and orchestra before a packed audience",
        width: 1600,
        height: 1067,
        focus: "center 42%"
      },
      credit: {
        author: "CEvansMCO",
        authorUrl: "https://commons.wikimedia.org/wiki/User:CEvansMCO",
        license: "CC BY-SA 4.0",
        licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
        sourceUrl: "https://commons.wikimedia.org/wiki/File:MCO_at_The_Music_Center_at_Strathmore_in_June_2016.jpg"
      }
    },
    {
      name: "BYU Jerusalem Center",
      city: "Jerusalem, Israel",
      category: "Church history site",
      status: "Not yet",
      dateDone: "",
      notes: "Passport needed",
      tagline: "Gardens on Mount Scopus, above the Old City.",
      facts: [
        "The BYU Jerusalem Center for Near Eastern Studies stands on Mount Scopus, overlooking the Mount of Olives, the Kidron Valley, and the Old City.",
        "The eight-level building covers 125,000 square feet and sits among five acres of landscaped gardens.",
        "The upper level holds a recital and special events auditorium with an organ."
      ],
      image: {
        webp: "/images/bucket-list/byu-jerusalem-center-kidron.webp",
        jpeg: "/images/bucket-list/byu-jerusalem-center-kidron.jpg",
        alt: "BYU Jerusalem Center on a hillside, a pale stone building with a long row of arches and terraced gardens",
        width: 1600,
        height: 1064,
        focus: "center 38%"
      },
      credit: {
        author: "Sir kiss",
        authorUrl: "https://commons.wikimedia.org/wiki/User:Sir_kiss",
        license: "Public domain",
        licenseUrl: "https://creativecommons.org/publicdomain/mark/1.0/",
        sourceUrl: "https://commons.wikimedia.org/wiki/File:Kidron_jerusalem_(10).JPG"
      }
    },
    {
      name: "Go on an elk hunt",
      city: "",
      category: "Hunt",
      status: "Not yet",
      dateDone: "",
      notes: "",
      tagline: "Not a building. A hunt for elk.",
      facts: [],
      image: {
        webp: "/images/bucket-list/tule-elk-bull-point-reyes.webp",
        jpeg: "/images/bucket-list/tule-elk-bull-point-reyes.jpg",
        alt: "A bull elk with large antlers standing in dry coastal scrub at Point Reyes, California",
        width: 1600,
        height: 1518,
        focus: "center 38%"
      },
      credit: {
        author: "Krunal Desai",
        authorUrl: "https://commons.wikimedia.org/wiki/User:KrunalPDesai",
        license: "CC BY-SA 4.0",
        licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
        sourceUrl: "https://commons.wikimedia.org/wiki/File:Tule_elk_bull_with_fully-grown_antlers.jpg"
      }
    },
    {
      name: "Go on an archery hunt",
      city: "",
      category: "Hunt",
      status: "Not yet",
      dateDone: "",
      notes: "",
      tagline: "Not a rifle season. A hunt with a bow.",
      facts: [],
      image: {
        webp: "/images/bucket-list/hunting-compound-bow-quiver.webp",
        jpeg: "/images/bucket-list/hunting-compound-bow-quiver.jpg",
        alt: "A camouflage hunting compound bow with a mounted quiver of arrows, laid on a pale cloth",
        width: 1600,
        height: 1200,
        focus: "center"
      },
      credit: {
        author: "Micron67",
        authorUrl: "https://commons.wikimedia.org/wiki/User:Micron67",
        license: "CC BY-SA 4.0",
        licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
        sourceUrl: "https://commons.wikimedia.org/wiki/File:Jagd-Compound-Bogen_mit_K%C3%B6cher_und_Jagdpfeilen.jpg"
      }
    }
  ];

  /* Fixed colors for categories already on the sheet. Unknown categories
     rotate through FALLBACK_LIVERIES so a later stop still gets a color. */
  var LIVERIES = {
    "Cathedral / basilica": {
      ink: "#7c1c2b",
      deep: "#1a2744",
      gold: "#c6a15a",
      paper: "#f7f0df",
      stamp: "#9d2430"
    },
    "Pilgrimage": {
      ink: "#3d5c3a",
      deep: "#1c2e22",
      gold: "#c4a15a",
      paper: "#f4efe2",
      stamp: "#3d5c3a"
    },
    "Monument": {
      ink: "#243044",
      deep: "#141c28",
      gold: "#b7c4ce",
      paper: "#eef1f4",
      stamp: "#243044"
    }
  };

  var FALLBACK_LIVERIES = [
    { ink: "#1e4d3a", deep: "#14261e", gold: "#d2b48c", paper: "#f3efe4", stamp: "#1e4d3a" },
    { ink: "#1a2744", deep: "#10182b", gold: "#d4a017", paper: "#f4efe2", stamp: "#1a2744" },
    { ink: "#8a4b08", deep: "#3d2a14", gold: "#e0c27a", paper: "#f8f1e2", stamp: "#8a4b08" },
    { ink: "#5c2d4a", deep: "#2c1624", gold: "#e4c9a0", paper: "#f7f0e8", stamp: "#5c2d4a" }
  ];

  function filled(value) {
    return typeof value === "string" && value.trim() !== "";
  }

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function safeUrl(url) {
    if (!filled(url)) return "";
    var trimmed = url.trim();
    if (/^https:\/\//i.test(trimmed)) return trimmed;
    return "";
  }

  function slug(name, index) {
    var base = String(name || "stop").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    return base || "stop-" + (index + 1);
  }

  function pad(n) {
    return n < 10 ? "0" + n : String(n);
  }

  function liveryFor(category, seen) {
    var key = filled(category) ? category.trim() : "";
    if (key && LIVERIES[key]) return LIVERIES[key];
    if (!key) key = "Uncategorized";
    if (!seen[key]) {
      var count = Object.keys(seen).length;
      seen[key] = FALLBACK_LIVERIES[count % FALLBACK_LIVERIES.length];
    }
    return seen[key];
  }

  function statusSlug(status) {
    var s = status.trim().toLowerCase();
    if (s === "not yet") return "not-yet";
    if (s === "visited") return "visited";
    /* The sheet says Done, not Visited. Keep that word as its own slug. */
    if (s === "done") return "done";
    var slug = s.replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    return slug || "other";
  }

  function stampClass(status) {
    var slug = statusSlug(status);
    /* Done and Visited share the green passport stamp. Not yet stays red. */
    if (slug === "visited" || slug === "done") return "stamp is-visited";
    if (slug === "not-yet") return "stamp is-open";
    return "stamp is-other";
  }

  function styleAttr(livery) {
    return "--ink:" + livery.ink + ";--deep:" + livery.deep + ";--gold:" + livery.gold + ";--paper:" + livery.paper + ";--stamp:" + livery.stamp;
  }

  function uniqueCategories(items) {
    var cats = [];
    items.forEach(function (item) {
      var c = filled(item.category) ? item.category.trim() : "";
      if (c && cats.indexOf(c) === -1) cats.push(c);
    });
    return cats;
  }

  var HERO_LINE = "Things to do before we die.";

  function categoryOf(item) {
    return filled(item.category) ? item.category.trim() : "Uncategorized";
  }

  /*
   * Mix sheet order for display. Categories are taken round-robin, and a
   * larger category is spread so it does not form a longer run than the
   * counts require. ceil(count / (everything else + 1)) is the shortest
   * maximum run that can still hold that category. The next place goes to
   * whichever category still has the most entries left without breaking
   * that limit. Ties follow the order categories first appear on the sheet.
   * Inside a category, sheet order is kept. Same input, same order.
   */
  function interleaveByCategory(items) {
    var order = [];
    var queues = {};
    items.forEach(function (item, index) {
      var cat = categoryOf(item);
      if (!queues[cat]) {
        queues[cat] = [];
        order.push(cat);
      }
      queues[cat].push({ item: item, sheetIndex: index });
    });
    var total = items.length;
    var counts = {};
    var maxRun = {};
    var remaining = {};
    order.forEach(function (cat) {
      counts[cat] = queues[cat].length;
      remaining[cat] = counts[cat];
      maxRun[cat] = Math.ceil(counts[cat] / (total - counts[cat] + 1));
    });

    function choose(respectLimit, lastCat, run) {
      var best = null;
      var bestLeft = -1;
      var bestIdx = Infinity;
      order.forEach(function (cat, idx) {
        if (remaining[cat] <= 0) return;
        if (respectLimit && cat === lastCat && run >= maxRun[cat]) return;
        var left = remaining[cat];
        if (left > bestLeft || (left === bestLeft && idx < bestIdx)) {
          best = cat;
          bestLeft = left;
          bestIdx = idx;
        }
      });
      return best;
    }

    var result = [];
    var lastCat = null;
    var run = 0;
    while (result.length < total) {
      var pick = choose(true, lastCat, run) || choose(false, lastCat, run);
      var entry = queues[pick].shift();
      remaining[pick] -= 1;
      run = pick === lastCat ? run + 1 : 1;
      lastCat = pick;
      result.push(entry);
    }
    return result;
  }

  function kicker(items) {
    var cats = uniqueCategories(items);
    if (cats.length === 1) return cats[0];
    if (!cats.length) return "Open departures";
    return "Mixed timetable";
  }

  function photoHtml(item, eager) {
    var image = item.image || {};
    var webp = safeUrl(image.webp) || (typeof image.webp === "string" && image.webp.charAt(0) === "/" ? image.webp : "");
    var jpeg = safeUrl(image.jpeg) || (typeof image.jpeg === "string" && image.jpeg.charAt(0) === "/" ? image.jpeg : "");
    if (!webp && !jpeg) return "";
    var alt = esc(image.alt || item.name || "");
    var width = Number(image.width) || 1600;
    var height = Number(image.height) || 1000;
    var focus = filled(image.focus) ? image.focus.trim() : "center";
    var orient = width >= height ? "landscape" : "portrait";
    var loading = eager ? "eager" : "lazy";
    var priority = eager ? ' fetchpriority="high"' : "";
    var sources = "";
    if (webp) sources += '<source type="image/webp" srcset="' + esc(webp) + '">';
    var imgSrc = jpeg || webp;
    var credit = creditHtml(item.credit);
    return (
      '<figure class="poster-photo is-' + orient + '">' +
        "<picture>" + sources +
          '<img src="' + esc(imgSrc) + '" alt="' + alt + '" width="' + width + '" height="' + height + '" style="object-position:' + esc(focus) + '" loading="' + loading + '" decoding="async"' + priority + ">" +
        "</picture>" +
        credit +
      "</figure>"
    );
  }

  function creditHtml(credit) {
    if (!credit || !filled(credit.author)) return "";
    var authorUrl = safeUrl(credit.authorUrl);
    var licenseUrl = safeUrl(credit.licenseUrl);
    var sourceUrl = safeUrl(credit.sourceUrl);
    var author = authorUrl
      ? '<a href="' + esc(authorUrl) + '">' + esc(credit.author.trim()) + "</a>"
      : esc(credit.author.trim());
    var license = filled(credit.license)
      ? (licenseUrl
        ? '<a href="' + esc(licenseUrl) + '">' + esc(credit.license.trim()) + "</a>"
        : esc(credit.license.trim()))
      : "";
    var source = sourceUrl ? '<a href="' + esc(sourceUrl) + '">Wikimedia Commons</a>' : "";
    var bits = ["Photo: " + author];
    if (license) bits.push(license);
    if (source) bits.push(source);
    return '<figcaption class="credit">' + bits.join(", ") + ".</figcaption>";
  }

  function passHtml(item) {
    var rows = "";
    if (filled(item.city)) {
      rows += '<p class="pass-row"><span>To</span><strong>' + esc(item.city.trim()) + "</strong></p>";
    }
    if (filled(item.category)) {
      rows += '<p class="pass-row"><span>Class</span><strong>' + esc(item.category.trim()) + "</strong></p>";
    }
    if (filled(item.dateDone)) {
      rows += '<p class="pass-row"><span>Date</span><strong>' + esc(item.dateDone.trim()) + "</strong></p>";
    }
    var stamp = "";
    if (filled(item.status)) {
      var slug = statusSlug(item.status);
      var label = "Status: " + item.status.trim();
      var mark = '<span class="stamp-word">' + esc(item.status.trim()) + "</span>";
      if ((slug === "visited" || slug === "done") && filled(item.dateDone)) {
        mark += '<span class="stamp-year">' + esc(item.dateDone.trim()) + "</span>";
        label += ", " + item.dateDone.trim();
      }
      stamp = '<p class="' + stampClass(item.status) + '" data-status="' + esc(slug) + '" aria-label="' + esc(label) + '">' + mark + "</p>";
    }
    if (!rows && !stamp) return "";
    return (
      '<div class="pass">' +
        '<div class="pass-body">' +
          '<p class="pass-carrier">NavarreVal Lines</p>' +
          rows +
        "</div>" +
        stamp +
      "</div>"
    );
  }

  function hooksHtml(facts) {
    if (!facts || !facts.length) return "";
    var html = "";
    facts.forEach(function (fact) {
      if (filled(fact)) html += "<p>" + esc(fact.trim()) + "</p>";
    });
    if (!html) return "";
    return '<div class="hooks">' + html + "</div>";
  }

  function posterHtml(item, index, livery) {
    var id = slug(item.name, index);
    var eager = index === 0;
    var photo = photoHtml(item, eager);
    var tagline = filled(item.tagline) ? '<p class="tagline">' + esc(item.tagline.trim()) + "</p>" : "";
    var klass = filled(item.category) ? '<p class="poster-class">' + esc(item.category.trim()) + "</p>" : "";
    var city = filled(item.city) ? '<p class="poster-city">' + esc(item.city.trim()) + "</p>" : "";
    return (
      '<article class="poster reveal" id="' + esc(id) + '" style="' + styleAttr(livery) + '">' +
        '<div class="poster-sheet' + (photo ? "" : " no-photo") + '">' +
          photo +
          '<div class="poster-copy">' +
            '<p class="poster-index">No. ' + pad(index + 1) + "</p>" +
            klass +
            "<h3>" + esc(filled(item.name) ? item.name.trim() : "Untitled") + "</h3>" +
            city +
            tagline +
            passHtml(item) +
            hooksHtml(item.facts) +
          "</div>" +
        "</div>" +
      "</article>"
    );
  }

  function render() {
    var kickerEl = document.getElementById("hero-kicker");
    var deckEl = document.getElementById("hero-deck");
    var routeEl = document.getElementById("route");
    var stopsEl = document.getElementById("stops");
    if (!stopsEl) return;

    if (kickerEl) kickerEl.textContent = kicker(DESTINATIONS);
    if (deckEl) deckEl.textContent = HERO_LINE;

    var display = interleaveByCategory(DESTINATIONS);
    var seen = {};
    var groups = [];
    display.forEach(function (entry, index) {
      entry.displayIndex = index;
      var category = categoryOf(entry.item);
      var last = groups[groups.length - 1];
      if (!last || last.category !== category) {
        groups.push({ category: category, livery: liveryFor(category, seen), items: [] });
        last = groups[groups.length - 1];
      }
      last.items.push(entry);
    });

    var route = '<div class="route-head"><p class="route-kicker">Schematic</p><h2 id="route-title">The line</h2><p class="route-note">Mixed by kind. Not to scale.</p></div>';
    if (groups.length) {
      route += '<ul class="legend">';
      var legendSeen = {};
      groups.forEach(function (group) {
        if (legendSeen[group.category]) return;
        legendSeen[group.category] = true;
        route += '<li style="' + styleAttr(group.livery) + '"><span class="swatch"></span>' + esc(group.category) + "</li>";
      });
      route += "</ul>";
    }
    route += '<ol class="rail" style="--rail-count:' + display.length + '">';
    display.forEach(function (entry) {
      var item = entry.item;
      var index = entry.displayIndex;
      var category = categoryOf(item);
      var livery = liveryFor(category, seen);
      var id = slug(item.name, index);
      var place = filled(item.name) ? item.name.trim() : "Untitled";
      var city = filled(item.city) ? item.city.trim() : "";
      route +=
        '<li style="' + styleAttr(livery) + '">' +
          '<a href="#' + esc(id) + '">' +
            '<span class="rail-dot" aria-hidden="true"></span>' +
            '<span class="rail-num">' + pad(index + 1) + "</span>" +
            '<span class="rail-place">' + esc(place) + "</span>" +
            (city ? '<span class="rail-city">' + esc(city) + "</span>" : "") +
          "</a>" +
        "</li>";
    });
    route += "</ol>";
    if (routeEl) routeEl.innerHTML = route;

    var html = "";
    groups.forEach(function (group) {
      html +=
        '<section class="class-block" style="' + styleAttr(group.livery) + '">' +
          '<header class="class-banner">' +
            "<p>Class of travel</p>" +
            "<h2>" + esc(group.category) + "</h2>" +
          "</header>";
      group.items.forEach(function (entry) {
        html += posterHtml(entry.item, entry.displayIndex, group.livery);
      });
      html += "</section>";
    });
    stopsEl.innerHTML = html;

    var reveals = Array.prototype.slice.call(document.querySelectorAll(".reveal"));
    function markInView() {
      var vh = window.innerHeight || document.documentElement.clientHeight || 800;
      reveals.forEach(function (node) {
        var rect = node.getBoundingClientRect();
        if (rect.top < vh * 0.94 && rect.bottom > 0) node.classList.add("is-in");
      });
    }
    if ("IntersectionObserver" in window) {
      var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
      reveals.forEach(function (node) { observer.observe(node); });
    } else {
      reveals.forEach(function (node) { node.classList.add("is-in"); });
    }
    markInView();

    if (location.hash) {
      var target = document.querySelector(location.hash);
      if (target && target.scrollIntoView) {
        target.scrollIntoView({ block: "start", behavior: "instant" });
        target.classList.add("is-in");
      }
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", render);
  } else {
    render();
  }
})();
