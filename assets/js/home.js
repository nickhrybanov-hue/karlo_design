/* Karlo_design — home page: texts (EN/FI/RU/UA), schedule calendar, live laser-engraving hero. */
(() => {
"use strict";
const CAL_ID = "0f0f31adc5e864fcb9923b02bdfb8ce67e323be019e98346bc946d827a4d1aee@group.calendar.google.com";

const T = {
en:{xm_c:"The ornament from every side and its gift wrapping: black paper with a gold wax seal.",xm_ac:"Collage: the Christmas ornament from the front, the back and the rim, and wrapped as a gift with a gold wax seal",xm_t:"Christmas ornament «A Winter Forest Tale»",xm_d:"Made of birch, the body is cherry veneer, coated with a clear eco-friendly stain.",xm_a1:"Christmas ornament: a layered winter scene in a cherry frame",xm_a2:"The back of the ornament with cut-out stars",xm_a3:"The bent cherry-veneer rim engraved «Design Karlo»",xm_a4:"The ornament seen from the front",fq_t:"Questions &amp; <em>answers</em>",fq_go:"Book",fq1_q:"What age are the classes for?",fq1_a:"For children. Please check the exact age when you book.",fq2_q:"How long is a workshop?",fq2_a:"2 hours.",fq3_q:"What will my child make?",fq3_a:"A new piece at every class, following the programme: lamp, box, bicycle, little house — the first-level works.",fq4_q:"Is any experience needed?",fq4_a:"No. We start with an introduction to working with wood.",fq5_q:"How much does it cost?",fq5_a:"Please ask about the price when you book.",fq6_q:"Where are the classes?",fq6_a:"In our studio at Keskustori 4, Tampere.",fq7_q:"How do I sign up?",fq7_a:"Right here:",bk_wa:"Write on WhatsApp",bk_msg:"Hello! I would like to book Karlo Workshop.",kg_hint:"Turn the knob — like the volume in a car",kg_aria:"Turn to change the photo",st_k:"Star motivation",st_t:"A motivation programme <em>for children</em>",st_hook:"We finish what we start — step by step.",st_d:"Every child gets a wooden medallion. Each class adds a gold star to it — and the progress is right there in their hands.",st_how:"How it works",st1_t:"One class — one star",st1_d:"For every workshop the child receives a gold star.",st2_t:"The star goes into the medallion",st2_d:"The child places it into the wooden medallion — the progress is visible and you can touch it.",st3_t:"Each class makes it more exciting",st3_d:"Empty slots are waiting — and children want to come back and fill them.",st_fin:"A finale <em>children love</em>",st_p1:"A trophy",st_p1d:"for their achievements",st_p2:"Nice gifts",st_p2d:"for a full medallion",st_p3:"A new medallion",st_p3d:"and the second level begins",st_end:"It is exciting — and it gives a child the feeling of <em>real achievements</em>.",st_alt1:"Wooden Papa Karlo level 1 medallions, a trophy and gifts",ws_t2:"Workshop — <em>more than a workshop</em>",ws_hook:"Something happens here that children remember for a long time.",ws_d2:"Every class — <em>a new piece</em>",ws_poster_alt:"Papa Karlo workshop: all finished pieces of the first level — a lamp, a box, a bicycle and a house made of plywood",hero_tag2:"Unique works.<br>Handcrafted pieces made to order.",go_k:"Karlo_design",go_t:"What would you <em>like?</em>",go_b:"Where to go",kc_go:"Order a keychain",kc_h:"Keychain",kc_short:"Design a wooden keychain with a name or logo in the builder — we cut and engrave it in Tampere.",pc_k:"Make it yourself",pc_t:"Design your piece <em>in the builder</em>",pc_d:"Put together a keychain or a box right in the browser — we cut and engrave it from real wood.",pc1:"Shape, text, font and wood — you see the result right away.",pc2:"Size, dividers, drawers and a pattern on the lid.",kh_t:"Key holder",pc3:"Wall key holder with a shelf and hooks. The top follows your theme — a crown, a farm or your own idea — with your name on it.",pc_order:"Order",pc_go:"Start",pw_k:"How we work",pw_t:"From an idea <em>to a thing</em>",pw1_t:"Request",pw1_d:"Leave your contact or describe the idea — you can attach a DXF or SVG file.",pw2_t:"Design",pw2_d:"We prepare the design and agree it with you.",pw3_t:"Price and time",pw3_d:"We confirm the size, material, price and deadline.",pw4_t:"Making",pw4_d:"We cut and engrave in our Tampere workshop, then hand it over or ship it.",wk_k:"Our work",wk_t:"We can make <em>a lot</em>",wk_d:"From a sign one and a half metres wide to a keychain — everything is designed and made in our workshop in Tampere. Swipe through.",wk_prev:"Previous piece",wk_next:"Next piece",wk_play:"Video: the sign lights up",c_sign:"Sign",c_decor:"Decor",c_light:"Night light",c_gift:"Gift",c_biz:"For business",c_kc:"Keychains and pendants",w1_t:"LapWall sign",w1_d:"1702 × 641 mm · 3D letters with halo lighting",w2_t:"LapWall inside",w2_d:"Front, wiring and lighting — assembled in our workshop",w3_t:"Perfume stand",w3_d:"Layered fretwork, engraved portrait and landscape, lighting",w4_t:"«Nika» night light",w4_d:"A layered 3D scene with a name and lighting",w5_t:"Openwork basket",w5_d:"Fine fretwork in plywood and engraved patterns",w6_t:"Media Lab photo frame",w6_d:"Birthday gift · 3 layers: 3 + 2 + 2 mm",w7_t:"QR code sign",w7_d:"Engraved wood · desk stand",w8_t:"Keychains",w8_d:"Names, logos and QR codes on birch",w9_t:"Emblem pendants",w9_d:"Layered emblems: insert and rim in different veneers",w10_t:"Plant signs",w10_d:"Small engraved signs — for a flower pot or a gift",wk_ct:"Your idea is <em>next</em>",wk_cd:"Tell us what you would like to make, or design it yourself in the builder.",wk_cb:"Order a piece",wk_cc:"I'm a creator",n_karlo:"Karlo",kr_k:"Who is Karlo",kr_t:"Karlo — from the heart. <em>To the heart.</em>",kr_d:"In the old fairy tale, Papa Carlo carved a living boy out of a log of wood. Our Karlo is Mykola Hrybanov: he also starts with wood and ends with things that have a soul.",kr_d2:"He is a design engineer. When he works on a project, he dives into the task completely, all the way until the finished product passes its tests.",kr_q:"From the heart into 3D. From 3D into wood. <em>From wood to your heart.</em>",kr_sign:"Mykola Hrybanov · Karlo",kr_alt:"Mykola Hrybanov, founder of Karlo_design",kr_rk:"Reel",kr_rl:"Karlo at work — play",kr_ig:"Open in Instagram",kr1_t:"Wood since childhood",kr1_d:"He has loved working with wood since he was a child. At school he took part in Olympiads and won first places.",kr2_t:"Design engineer",kr2_d:"In two years at one company he designed more than 100 belt conveyors, a production line for paving tiles and curbs, mixers of different sizes and a bitumen melting unit.",kr3_t:"The spark",kr3_d:"In a friend's workshop he saw a CNC laser cutting plywood. Right after that he designed a mechanical construction kit: more than 100 parts, assembled without glue or fasteners.",kr4_t:"Karlo_design",kr4_d:"That kit was the start of a hobby that grew into a studio in Tampere: wood, media and education.",kr_fk:"How Karlo works",kr_flow:["Studies the brief", "Models the 3D assembly", "Tests and refines it", "Draws 2D plans for production"],kr_gt:"From Karlo's <em>workshop</em>",kr_gd:"Karlo's 3D models: wooden pieces and engineering projects.",kc_house:"Wooden house",kc_gears:"Mechanical construction kit",kc_ball:"New Year ornament",kc_truck:"Plywood fire truck",kc_house2:"House with a porch",kc_layout:"Parts laid out for laser cutting",kc_eng:"Engineering 3D project",kc_eng2:"Engineering 3D project: production line",rv4_q:"All the kids and the instructor are wonderful, the atmosphere is friendly and kind.",rv4_a:"Margarita Niemi",rv4_p:"Facebook comment",rv5_q:"Well done! 👏 May everything work out and your ideas come true — and many more exciting things lie ahead! ❤️",rv5_a:"Natalia Gribanova",rv5_p:"Facebook comment",rv_k:"Reviews",rv_t:"What people <em>say</em>",rv_d:"Real comments left under our posts on Instagram and Facebook.",rv_note:"Translated from Russian. Original comments are on our social media.",rv1_q:"Guys, it was so much fun with you! Just like therapy.",rv2_q:"Pure fun.",rv3_q:"Can I join Media Lab? I'll even braid two pigtails and talk in a squeaky voice. What a great idea!",rv1_a:"@heda_finland",rv2_a:"@margarita.niemi",rv3_a:"@byssik",rv1_p:"Instagram comment",rv2_p:"Instagram comment",rv3_p:"Instagram comment · Media Lab",ws_gal_t:"From our <em>workshops</em>",ws_gal_d:"Real sessions in Tampere: hands, wood and things made to keep.",ws_gal_alt:"Karlo Workshop session in Tampere",hero_k:"Creative studio · Finland",hero_tag:"Create. Inspire. Share.",hero_sub:"Creative studio from Finland. Wood. Media. Education.",
 explore:"Explore our world",hero_b2:"Book a session",laser_cap:"Live · laser engraving",laser_alt:"Animation: a laser head engraves Karlo_design on birch plywood",pillars_s:"Wood · Media · Education",
 man_k:"Karlo_design",man_t:"We don't just create objects. <em>We create experiences.</em>",
 man_d:"Three directions, one studio in the centre of Tampere: pieces made by hand and with a laser, films created by young authors, and workshops where everyone takes their own work home.",
 p_wood:"Wood",p_media:"Media",p_edu:"Education",
 mq:["Wood","Media","Education","Laser engraving","Film","Workshops"],
 world_k:"Three experiences",world_t:"One studio — <em>three worlds</em>",
 world_d:"Choose where to begin: make something to keep, tell a story on camera, or build it with your own hands.",
 prod_short:"Handmade products, laser engraving and cutting, custom designs and personalised gifts.",
 lab_short:"Participants invent, script, film and edit their own projects — all the way to the premiere.",
 ws_short:"Children make wooden pieces by hand, learn real skills and take their creations home.",
 explore_prod:"Explore Production",discover_lab:"Discover Media Lab",explore_ws:"Explore Workshops",
 alt_prod:"Birch plywood sheet with a laser-cut honeycomb pattern, an engraved coaster and a Karlo_design tag",
 alt_carlo:"An old master craftsman in a workshop watches a laser engrave leaves on birch plywood; wood shavings, a hand plane, finished pieces and a green sprout on the workbench",
 alt_laser:"A laser head engraving Karlo_design into birch plywood, with sparks and smoke",
 alt_lab:"A cinema camera on a tripod in a dark studio with warm bokeh lights",
 alt_ws:"Workbench with a wooden birdhouse kit, a mallet, a pencil, a steel ruler and wood shavings",
 alt_about:"A stack of birch plywood boards with an engraved K_ coaster and a Karlo_design tag",
 prod_t:"Ideas, cut and engraved <em>in wood</em>",
 prod_d:"We design and make pieces by hand and with a laser — from a single engraved gift to an original wooden construction.",
 prod_l:["Handmade products","Laser engraving","Laser cutting","Custom designs","Personalised gifts","Original wooden constructions","Design & prototyping"],
 prod_b:"Order a piece",
 lab_slogan:"Imagine. <em>Create.</em> Film.",
 lab_d:"A film studio where participants develop their own projects and learn through practice — from the first idea to the premiere.",
 lab_l:["Creative thinking","Script","Video production","Camera confidence","Acting","Filming","Editing","Teamwork","Final Premiere Day"],
 ws_t:"Small hands, <em>real wood</em>",
 ws_d:"Children create wooden products by hand — and leave with something they made themselves.",
 ws_l:["Discover woodworking","Learn practical skills","Assemble your own project","Express your creativity","Take your creation home"],
 ws_b:"Book a workshop",sch:"Schedule",
 how_k:"Three steps",how_t:"How to <em>sign up</em>",
 s1_t:"Choose a session",s1_d:"Check the schedule and pick a programme: Media Lab or Workshop.",
 s2_t:"Message us",s2_d:"Fill in the form — it opens WhatsApp or SMS. We will reply and confirm the time.",
 s3_t:"Come and <em>create</em>",s3_d:"Come to the studio at Keskustori 4, Tampere — we'll do the rest together.",
 sch_t:"Upcoming <em>sessions</em>",sch_d:"The schedule updates automatically.",open_cal:"Open the calendar separately ↗",
 ab_t:"An independent creative studio <em>in Finland</em>",
 ab_d:"Karlo_design is based in the centre of Tampere. We bring together three things we love — wood, media and education — and work on them in one place: we make, we film and we teach through practice.",
 ab_wood:"Handmade pieces, laser engraving and cutting.",ab_media:"Film projects created by the participants.",ab_edu:"Workshops where you learn by doing."},
fi:{xm_c:"Koriste joka puolelta ja sen lahjapaketti: musta paperi ja kultainen lakkasinetti.",xm_ac:"Kollaasi: joulukoriste edestä, takaa ja reunasta sekä lahjapaketissa kultaisella lakkasinetillä",xm_t:"Joulukoriste «Talvimetsän satu»",xm_d:"Valmistettu koivusta, runko kirsikkaviilua, käsitelty värittömällä ympäristöystävällisellä petsillä.",xm_a1:"Joulukoriste: kerroksellinen talvimaisema kirsikkakehyksessä",xm_a2:"Koristeen takapuoli ja leikatut tähdet",xm_a3:"Taivutettu kirsikkaviilureuna ja kaiverrus «Design Karlo»",xm_a4:"Koriste edestä",fq_t:"Kysymykset ja <em>vastaukset</em>",fq_go:"Ilmoittaudu",fq1_q:"Minkä ikäisille tunnit ovat?",fq1_a:"Lapsille. Tarkista tarkka ikä ilmoittautuessasi.",fq2_q:"Kuinka kauan työpaja kestää?",fq2_a:"2 tuntia.",fq3_q:"Mitä lapsi tekee?",fq3_a:"Joka kerta uuden työn ohjelman mukaan: valaisin, laatikko, polkupyörä, pieni talo — ensimmäisen tason työt.",fq4_q:"Tarvitaanko kokemusta?",fq4_a:"Ei. Aloitamme tutustumalla puutyöhön.",fq5_q:"Paljonko osallistuminen maksaa?",fq5_a:"Kysy hintaa ilmoittautuessasi.",fq6_q:"Missä tunnit pidetään?",fq6_a:"Studiollamme osoitteessa Keskustori 4, Tampere.",fq7_q:"Miten ilmoittaudun?",fq7_a:"Tästä:",bk_wa:"Kirjoita WhatsAppissa",bk_msg:"Hei! Haluaisin ilmoittautua Karlo Workshopiin.",kg_hint:"Käännä nuppia — kuin äänenvoimakkuutta autossa",kg_aria:"Käännä vaihtaaksesi kuvaa",st_k:"Tähtimotivaatio",st_t:"Motivaatio-ohjelma <em>lapsille</em>",st_hook:"Viedään aloitettu loppuun — askel kerrallaan.",st_d:"Jokainen lapsi saa puisen medaljongin. Jokaisesta tunnista siihen tulee kultainen tähti — ja edistyminen on omissa käsissä.",st_how:"Näin se toimii",st1_t:"Yksi tunti — yksi tähti",st1_d:"Jokaisesta työpajasta lapsi saa kultaisen tähden.",st2_t:"Tähti medaljonkiin",st2_d:"Lapsi asettaa sen puiseen medaljonkiin — edistyminen näkyy ja tuntuu kädessä.",st3_t:"Joka kerta kiinnostavampaa",st3_d:"Tyhjät paikat odottavat — ja lapsi haluaa tulla takaisin täyttämään ne.",st_fin:"Finaali, <em>jota lapset rakastavat</em>",st_p1:"Pokaali",st_p1d:"saavutuksista",st_p2:"Mukavia lahjoja",st_p2d:"täydestä medaljongista",st_p3:"Uusi medaljonki",st_p3d:"ja toinen taso alkaa",st_end:"Se innostaa — ja antaa lapselle tunteen <em>oikeista saavutuksista</em>.",st_alt1:"Papa Karlo -tason 1 puiset medaljongit, pokaali ja lahjat",ws_t2:"Workshop — <em>enemmän kuin paja</em>",ws_hook:"Täällä tapahtuu jotain, minkä lapset muistavat pitkään.",ws_d2:"Joka tunti — <em>uusi esine</em>",ws_poster_alt:"Papa Karlo -työpaja: kaikki ensimmäisen tason työt – valaisin, laatikko, polkupyörä ja talo vanerista",hero_tag2:"Ainutlaatuisia töitä.<br>Käsintehtyjä tuotteita tilauksesta.",go_k:"Karlo_design",go_t:"Mitä <em>haluaisit?</em>",go_b:"Mihin mennä",kc_go:"Tilaa avaimenperä",kc_h:"Avaimenperä",kc_short:"Suunnittele puinen avaimenperä nimellä tai logolla — leikkaamme ja kaiverramme sen Tampereella.",pc_k:"Tee itse",pc_t:"Suunnittele oma tuotteesi <em>suunnittelijassa</em>",pc_d:"Kokoa avaimenperä tai rasia suoraan selaimessa — leikkaamme ja kaiverramme sen aidosta puusta.",pc1:"Muoto, teksti, fontti ja puu — näet tuloksen heti.",pc2:"Koko, väliseinät, laatikot ja kuvio kanteen.",kh_t:"Avainteline",pc3:"Seinälle ripustettava avainteline hyllyllä ja koukuilla. Yläosa tehdään teemasi mukaan — kruunu, maatila tai oma ideasi — nimelläsi.",pc_order:"Tilaa",pc_go:"Aloita",pw_k:"Näin työskentelemme",pw_t:"Ideasta <em>esineeksi</em>",pw1_t:"Pyyntö",pw1_d:"Jätä yhteystietosi tai kuvaile idea — voit liittää DXF- tai SVG-tiedoston.",pw2_t:"Malli",pw2_d:"Teemme mallin ja hyväksytämme sen sinulla.",pw3_t:"Hinta ja aikataulu",pw3_d:"Sovimme koon, materiaalin, hinnan ja aikataulun.",pw4_t:"Valmistus",pw4_d:"Leikkaamme ja kaiverramme verstaallamme Tampereella, luovutamme tai lähetämme.",wk_k:"Töitämme",wk_t:"Osaamme <em>paljon</em>",wk_d:"Puolitoistametrisestä kyltistä avaimenperään — kaikki on suunniteltu ja tehty verstaallamme Tampereella. Selaa nauhaa.",wk_prev:"Edellinen työ",wk_next:"Seuraava työ",wk_play:"Video: kyltti syttyy",c_sign:"Kyltti",c_decor:"Sisustus",c_light:"Yövalo",c_gift:"Lahja",c_biz:"Yrityksille",c_kc:"Avaimenperät ja riipukset",w1_t:"LapWall-kyltti",w1_d:"1702 × 641 mm · 3D-kirjaimet ja taustavalo",w2_t:"LapWall sisältä",w2_d:"Etupuoli, johdotus ja valot — koottu verstaallamme",w3_t:"Hajuvesiteline",w3_d:"Kerroksellinen leikkaus, kaiverrettu muotokuva ja maisema, valot",w4_t:"Yövalo «Nika»",w4_d:"Kerroksellinen 3D-näkymä, nimi ja valo",w5_t:"Pitsimäinen kori",w5_d:"Hienoa vanerileikkausta ja kaiverrettuja kuvioita",w6_t:"Media Lab -valokuvakehys",w6_d:"Syntymäpäivälahja · 3 kerrosta: 3 + 2 + 2 mm",w7_t:"QR-koodikyltti",w7_d:"Kaiverrus puuhun · pöytäteline",w8_t:"Avaimenperät",w8_d:"Nimet, logot ja QR-koodit koivulla",w9_t:"Tunnusriipukset",w9_d:"Kerrokselliset tunnukset: osa ja kehys eri viiluista",w10_t:"Kasvikyltit",w10_d:"Pienet kaiverretut kyltit — ruukkuun tai lahjaksi",wk_ct:"Sinun ideasi on <em>seuraava</em>",wk_cd:"Kerro, mitä haluat tehdä, tai suunnittele itse suunnittelijassa.",wk_cb:"Tilaa tuote",wk_cc:"Olen tekijä",n_karlo:"Karlo",kr_k:"Kuka on Karlo",kr_t:"Karlo — sydämestä. <em>Sydämeen.</em>",kr_d:"Vanhassa sadussa Papa Carlo veisti puupölkystä elävän pojan. Meidän Karlomme on Mykola Hrybanov: hänkin aloittaa puusta ja päätyy esineisiin, joissa on sielu.",kr_d2:"Hän on suunnitteluinsinööri. Projektin parissa hän uppoutuu tehtävään kokonaan, kunnes valmis tuote läpäisee testit.",kr_q:"Sydämestä 3D:ksi. 3D:stä puuksi. <em>Puusta sydämeesi.</em>",kr_sign:"Mykola Hrybanov · Karlo",kr_alt:"Mykola Hrybanov, Karlo_designin perustaja",kr_rk:"Reel",kr_rl:"Karlo työssä — katso",kr_ig:"Avaa Instagramissa",kr1_t:"Puu lapsuudesta asti",kr1_d:"Puutyöt ovat olleet hänelle mieluisia lapsesta asti. Koulussa hän osallistui olympialaisiin ja voitti ensimmäisiä sijoja.",kr2_t:"Suunnitteluinsinööri",kr2_d:"Kahdessa vuodessa samassa yrityksessä hän suunnitteli yli 100 hihnakuljetinta, tuotantolinjan päällystekiville ja reunakiville, erikokoisia sekoittimia sekä bitumin sulatuslaitteen.",kr3_t:"Kipinä",kr3_d:"Ystävän verstaalla hän näki, miten CNC-laser leikkaa vaneria. Heti sen jälkeen hän suunnitteli mekaanisen rakennussarjan: yli 100 osaa, koottu ilman liimaa ja kiinnikkeitä.",kr4_t:"Karlo_design",kr4_d:"Siitä alkoi harrastus, josta kasvoi studio Tampereelle: puuta, mediaa ja opetusta.",kr_fk:"Näin Karlo työskentelee",kr_flow:["Tutkii toimeksiannon", "Mallintaa 3D-kokoonpanon", "Testaa ja hioo", "Piirtää 2D-piirustukset tuotantoon"],kr_gt:"Karlon <em>verstaalta</em>",kr_gd:"Karlon 3D-malleja: puutöitä ja insinööriprojekteja.",kc_house:"Puutalo",kc_gears:"Mekaaninen rakennussarja",kc_ball:"Uudenvuoden koriste",kc_truck:"Vanerinen paloauto",kc_house2:"Talo kuistilla",kc_layout:"Osat asetettuna laserleikkausta varten",kc_eng:"Insinöörin 3D-projekti",kc_eng2:"Insinöörin 3D-projekti: tuotantolinja",rv4_q:"Kaikki lapset ja ohjaaja ovat ihania, tunnelma on ystävällinen ja lämmin.",rv4_a:"Margarita Niemi",rv4_p:"Facebook-kommentti",rv5_q:"Hienoa! 👏 Onnistukoon kaikki ja toteutukoot ideat — edessä on vielä paljon kiinnostavaa! ❤️",rv5_a:"Natalia Gribanova",rv5_p:"Facebook-kommentti",rv_k:"Palaute",rv_t:"Mitä meistä <em>sanotaan</em>",rv_d:"Aitoja kommentteja julkaisuistamme Instagramissa ja Facebookissa.",rv_note:"Käännetty venäjästä. Alkuperäiset kommentit löytyvät somekanavistamme.",rv1_q:"Teidän kanssanne oli todella hauskaa! Ihan kuin terapiaa.",rv2_q:"Pelkkää hauskuutta.",rv3_q:"Pääsenkö minäkin Media Labiin? Letitän jopa kaksi lettiä ja puhun kimeällä äänellä. Loistava idea!",rv1_a:"@heda_finland",rv2_a:"@margarita.niemi",rv3_a:"@byssik",rv1_p:"Instagram-kommentti",rv2_p:"Instagram-kommentti",rv3_p:"Instagram-kommentti · Media Lab",ws_gal_t:"Työpajoistamme <em>kuvina</em>",ws_gal_d:"Oikeita tunteja Tampereella: kädet, puu ja itse tehdyt esineet.",ws_gal_alt:"Karlo Workshop -tunti Tampereella",hero_k:"Luova studio · Suomi",hero_tag:"Luo. Inspiroi. Jaa.",hero_sub:"Luova studio Suomesta. Puu. Media. Oppiminen.",
 explore:"Tutustu maailmaamme",hero_b2:"Varaa tunti",laser_cap:"Livenä · laserkaiverrus",laser_alt:"Animaatio: laserpää kaivertaa tekstin Karlo_design koivuvaneriin",pillars_s:"Puu · Media · Oppiminen",
 man_k:"Karlo_design",man_t:"Emme tee vain esineitä. <em>Luomme kokemuksia.</em>",
 man_d:"Kolme suuntaa, yksi studio Tampereen keskustassa: käsin ja laserilla tehtyjä esineitä, nuorten tekijöiden elokuvia ja työpajoja, joista jokainen vie oman työnsä kotiin.",
 p_wood:"Puu",p_media:"Media",p_edu:"Oppiminen",
 mq:["Puu","Media","Oppiminen","Laserkaiverrus","Elokuva","Työpajat"],
 world_k:"Kolme kokemusta",world_t:"Yksi studio – <em>kolme maailmaa</em>",
 world_d:"Valitse, mistä aloitat: tee jotain pysyvää, kerro tarina kameralle tai rakenna omin käsin.",
 prod_short:"Käsintehdyt tuotteet, laserkaiverrus ja -leikkaus, yksilölliset suunnitelmat ja personoidut lahjat.",
 lab_short:"Osallistujat keksivät, käsikirjoittavat, kuvaavat ja editoivat omat projektinsa – ensi-iltaan asti.",
 ws_short:"Lapset tekevät puisia esineitä käsin, oppivat oikeita taitoja ja vievät työnsä kotiin.",
 explore_prod:"Tutustu Productioniin",discover_lab:"Tutustu Media Labiin",explore_ws:"Tutustu työpajoihin",
 alt_prod:"Koivuvanerilevy, jossa laserleikattu hunajakennokuvio, kaiverrettu lasinalunen ja Karlo_design-merkki",
 alt_carlo:"Vanha mestari verstaalla seuraa, kun laser kaivertaa lehtiä koivuvaneriin; pöydällä lastuja, höylä, valmiita töitä ja vihreä taimi",
 alt_laser:"Laserpää kaivertaa tekstiä Karlo_design koivuvaneriin, kipinöitä ja savua",
 alt_lab:"Elokuvakamera jalustalla pimeässä studiossa, lämpimiä valopisteitä taustalla",
 alt_ws:"Työpöytä, jolla puinen linnunpönttösarja, nuija, kynä, teräsviivain ja lastuja",
 alt_about:"Pino koivuvanerilevyjä, kaiverrettu K_-lasinalunen ja Karlo_design-merkki",
 prod_t:"Ideat puuhun – <em>leikattuna ja kaiverrettuna</em>",
 prod_d:"Suunnittelemme ja valmistamme esineitä käsin ja laserilla – yksittäisestä kaiverretusta lahjasta omaperäiseen puurakenteeseen.",
 prod_l:["Käsintehdyt tuotteet","Laserkaiverrus","Laserleikkaus","Yksilölliset suunnitelmat","Personoidut lahjat","Omaperäiset puurakenteet","Suunnittelu ja prototyypit"],
 prod_b:"Tilaa työ",
 lab_slogan:"Keksi. <em>Luo.</em> Kuvaa.",
 lab_d:"Elokuvastudio, jossa osallistujat kehittävät omia projektejaan ja oppivat tekemällä – ensimmäisestä ideasta ensi-iltaan.",
 lab_l:["Luova ajattelu","Käsikirjoitus","Videotuotanto","Varmuutta kameran edessä","Näytteleminen","Kuvaaminen","Editointi","Tiimityö","Ensi-iltapäivä"],
 ws_t:"Pienet kädet, <em>oikeaa puuta</em>",
 ws_d:"Lapset tekevät puisia esineitä omin käsin – ja lähtevät kotiin itse tekemänsä työn kanssa.",
 ws_l:["Tutustu puutöihin","Opi käytännön taitoja","Kokoa oma projekti","Ilmaise luovuuttasi","Vie työsi kotiin"],
 ws_b:"Varaa työpaja",sch:"Aikataulu",
 how_k:"Kolme vaihetta",how_t:"Näin <em>ilmoittaudut</em>",
 s1_t:"Valitse tunti",s1_d:"Katso aikataulu ja valitse ohjelma: Media Lab tai Workshop.",
 s2_t:"Kirjoita meille",s2_d:"Täytä lomake – se avaa WhatsAppin tai tekstiviestin. Vastaamme ja vahvistamme ajan.",
 s3_t:"Tule ja <em>luo</em>",s3_d:"Tule studiolle osoitteeseen Keskustori 4, Tampere – loput teemme yhdessä.",
 sch_t:"Tulevat <em>tunnit</em>",sch_d:"Aikataulu päivittyy automaattisesti.",open_cal:"Avaa kalenteri erikseen ↗",
 ab_t:"Itsenäinen luova studio <em>Suomessa</em>",
 ab_d:"Karlo_design toimii Tampereen keskustassa. Yhdistämme kolme asiaa, joista pidämme – puun, median ja oppimisen – ja teemme niitä samassa paikassa: valmistamme, kuvaamme ja opetamme tekemällä.",
 ab_wood:"Käsintehdyt esineet, laserkaiverrus ja -leikkaus.",ab_media:"Osallistujien itse tekemät elokuvaprojektit.",ab_edu:"Työpajat, joissa opitaan tekemällä."},
ru:{xm_c:"Игрушка со всех сторон и её подарочная упаковка: чёрная бумага и золотая сургучная печать.",xm_ac:"Коллаж: рождественская игрушка спереди, сзади и сбоку и в подарочной упаковке с золотой сургучной печатью",xm_t:"Рождественская игрушка «Сказка зимнего леса»",xm_d:"Выполнена из берёзы, корпус — вишнёвый шпон, покрыта бесцветной экологически чистой морилкой.",xm_a1:"Рождественская игрушка: многослойная зимняя сцена в вишнёвой рамке",xm_a2:"Обратная сторона игрушки с вырезанными звёздами",xm_a3:"Гнутый обод из вишнёвого шпона с гравировкой «Design Karlo»",xm_a4:"Игрушка спереди",fq_t:"Вопросы и <em>ответы</em>",fq_go:"Записаться",fq1_q:"Для какого возраста занятия?",fq1_a:"Для детей. Точный возраст уточните при записи.",fq2_q:"Сколько длится мастер-класс?",fq2_a:"2 часа.",fq3_q:"Что именно ребёнок будет создавать?",fq3_a:"На каждом занятии — новое изделие по плану: светильник, ящик, велосипед, домик — работы первого уровня.",fq4_q:"Нужно ли иметь опыт?",fq4_a:"Нет. Начинаем со знакомства с работой по дереву.",fq5_q:"Сколько стоит участие?",fq5_a:"Стоимость уточняйте при записи.",fq6_q:"Где проходят занятия?",fq6_a:"В нашей студии: Keskustori 4, Тампере.",fq7_q:"Как записаться?",fq7_a:"Записаться можно здесь:",bk_wa:"Написать в WhatsApp",bk_msg:"Здравствуйте! Хочу записаться на Karlo Workshop.",kg_hint:"Поверните ручку — как громкость в машине",kg_aria:"Поверните, чтобы сменить фото",st_k:"Звёздная мотивация",st_t:"Мотивационная программа <em>для детей</em>",st_hook:"Доводим начатое до конца — шаг за шагом.",st_d:"Каждый ребёнок получает деревянный медальон. За каждое занятие в нём появляется золотая звезда — и прогресс буквально в руках.",st_how:"Как это работает",st1_t:"Одно занятие — одна звезда",st1_d:"За каждый мастер-класс ребёнок получает золотую звезду.",st2_t:"Звезда — в медальон",st2_d:"Ребёнок сам вставляет её в деревянный медальон — прогресс видно и можно потрогать.",st3_t:"С каждым занятием интереснее",st3_d:"Пустые места ждут своих звёзд — и хочется прийти снова, чтобы их заполнить.",st_fin:"Финал, который <em>дети обожают</em>",st_p1:"Кубок",st_p1d:"за достижения",st_p2:"Приятные подарки",st_p2d:"за полный медальон",st_p3:"Новый медальон",st_p3d:"и начинается второй уровень",st_end:"Это увлекает и даёт ребёнку чувство <em>настоящих достижений</em>.",st_alt1:"Деревянные медальоны Papa Karlo первого уровня, кубок и подарки",ws_t2:"Workshop — это не просто <em>мастерская</em>",ws_hook:"Здесь происходит то, что дети потом долго вспоминают.",ws_d2:"Каждое занятие — <em>новое изделие</em>",ws_poster_alt:"Мастер-класс Papa Karlo: все работы первого уровня — светильник, ящик, велосипед и домик из фанеры",hero_tag2:"Уникальные работы.<br>Авторские изделия под заказ.",go_k:"Karlo_design",go_t:"Что вас <em>интересует?</em>",go_b:"Куда пойти",kc_go:"Заказать брелок",kc_h:"Брелок",kc_short:"Соберите деревянный брелок с именем или логотипом в конструкторе — мы вырежем и выгравируем его в Тампере.",pc_k:"Сделай сам",pc_t:"Создай своё изделие <em>в конструкторе</em>",pc_d:"Соберите брелок или коробочку прямо в браузере — мы вырежем и выгравируем их из настоящего дерева.",pc1:"Форма, надпись, шрифт и дерево — результат сразу на экране.",pc2:"Размер, перегородки, ящики и узор на крышке.",kh_t:"Ключница",pc3:"Настенная ключница с полочкой и крючками. Верх делаем по вашей теме — корона, ферма или своя идея — с вашим именем.",pc_order:"Заказать",pc_go:"Начать",pw_k:"Как мы работаем",pw_t:"От идеи — <em>к вещи</em>",pw1_t:"Заявка",pw1_d:"Оставьте контакт или опишите идею — можно приложить файл DXF или SVG.",pw2_t:"Макет",pw2_d:"Готовим макет и согласуем его с вами.",pw3_t:"Цена и срок",pw3_d:"Уточняем размеры, материал, стоимость и срок.",pw4_t:"Изготовление",pw4_d:"Режем и гравируем в мастерской в Тампере, отдаём или отправляем.",wk_k:"Мои работы",wk_t:"Мы умеем <em>многое</em>",wk_d:"От вывески в полтора метра до брелока на ключах — всё придумано и сделано в нашей мастерской в Тампере. Листайте ленту.",wk_prev:"Предыдущая работа",wk_next:"Следующая работа",wk_play:"Видео: вывеска загорается",c_sign:"Вывеска",c_decor:"Декор",c_light:"Светильник",c_gift:"Подарок",c_biz:"Для бизнеса",c_kc:"Брелоки и подвески",w1_t:"Вывеска LapWall",w1_d:"1702 × 641 мм · объёмные буквы с контурной подсветкой",w2_t:"LapWall изнутри",w2_d:"Лицевая сторона, проводка и подсветка — собрано в нашей мастерской",w3_t:"Подставка для парфюма",w3_d:"Многослойная резьба, гравировка портрета и пейзажа, подсветка",w4_t:"Ночник «Ника»",w4_d:"Объёмная многослойная сцена с именем и подсветкой",w5_t:"Ажурная корзинка",w5_d:"Тонкая резьба по фанере и гравировка узоров",w6_t:"Фоторамка Media Lab",w6_d:"Подарок на день рождения · 3 слоя: 3 + 2 + 2 мм",w7_t:"Табличка с QR-кодом",w7_d:"Гравировка на дереве · настольная подставка",w8_t:"Брелоки",w8_d:"Имена, логотипы и QR-коды на берёзе",w9_t:"Подвески с эмблемами",w9_d:"Многослойные эмблемы: вставка и рамка из разного шпона",w10_t:"Указатели для цветов",w10_d:"Маленькие таблички с гравировкой — для горшка или подарка",wk_ct:"Ваша идея — <em>следующая</em>",wk_cd:"Расскажите, что хотите сделать, или соберите сами в конструкторе.",wk_cb:"Заказать изделие",wk_cc:"Я — создатель",n_karlo:"Карло",kr_k:"Кто такой Карло",kr_t:"Карло — от души. <em>В душу.</em>",kr_d:"В сказке папа Карло вырезал из полена живого мальчишку. Наш Карло — Коля Грибанов: он тоже начинает с дерева, а заканчивает вещами, в которых есть душа.",kr_d2:"Он инженер-конструктор. Когда работает над проектом, погружается в задачу целиком — до тех пор, пока готовое изделие не пройдёт испытания.",kr_q:"От души — в 3D. Из 3D — в дерево. <em>Из дерева — в душу.</em>",kr_sign:"Коля Грибанов · Карло",kr_alt:"Коля Грибанов, основатель Karlo_design",kr_rk:"Рилс",kr_rl:"Карло за работой — смотреть",kr_ig:"Открыть в Instagram",kr1_t:"Дерево с детства",kr1_d:"Работать с деревом ему нравится с детства. В школе участвовал в олимпиадах и занимал первые места.",kr2_t:"Инженер-конструктор",kr2_d:"За два года в одной компании спроектировал больше 100 ленточных конвейеров, линию для производства тротуарной плитки и бордюров, смесители разных размеров и установку для плавки битума.",kr3_t:"Искра",kr3_d:"В мастерской друга увидел, как лазерный станок с ЧПУ режет фанеру. Сразу после этого придумал механический конструктор: больше 100 деталей, собранных без клея и крепежа.",kr4_t:"Karlo_design",kr4_d:"С этого конструктора началось хобби, которое выросло в студию в Тампере: дерево, медиа и обучение.",kr_fk:"Как работает Карло",kr_flow:["Изучает техзадание", "Моделирует 3D-сборку", "Проверяет и дорабатывает", "Чертит 2D-эскизы для производства"],kr_gt:"Из мастерской <em>Карло</em>",kr_gd:"3D-модели Карло: изделия из дерева и инженерные проекты.",kc_house:"Деревянный домик",kc_gears:"Механический конструктор",kc_ball:"Новогодний шар",kc_truck:"Пожарная машина из фанеры",kc_house2:"Домик с крыльцом",kc_layout:"Раскладка деталей для лазерной резки",kc_eng:"Инженерный 3D-проект",kc_eng2:"Инженерный 3D-проект: производственная линия",rv4_q:"Все ребята и руководитель — чудесные, атмосфера дружеская и добрая.",rv4_a:"Margarita Niemi",rv4_p:"Комментарий в Facebook",rv5_q:"Молодец! 👏 Пусть всё получается, идеи воплощаются, а впереди ждёт ещё много интересного! ❤️",rv5_a:"Наталия Грибанова",rv5_p:"Комментарий в Facebook",rv_k:"Отзывы",rv_t:"Что о нас <em>говорят</em>",rv_d:"Настоящие комментарии под нашими публикациями в Instagram и Facebook.",rv_note:"",rv1_q:"Ребята, с вами было очень весело! Прямо как терапия.",rv2_q:"Сплошное веселье.",rv3_q:"Можно мне в Media Lab? Я даже заплету две косички и буду говорить писклявым голосом. Классную идею придумали!",rv1_a:"@heda_finland",rv2_a:"@margarita.niemi",rv3_a:"@byssik",rv1_p:"Комментарий в Instagram",rv2_p:"Комментарий в Instagram",rv3_p:"Комментарий в Instagram · Media Lab",ws_gal_t:"С наших <em>мастер-классов</em>",ws_gal_d:"Настоящие занятия в Тампере: руки, дерево и вещи, сделанные на память.",ws_gal_alt:"Мастер-класс Karlo Workshop в Тампере",hero_k:"Творческая студия · Финляндия",hero_tag:"Создавай. Вдохновляй. Делись.",hero_sub:"Творческая студия из Финляндии. Дерево. Медиа. Обучение.",
 explore:"Открыть наш мир",hero_b2:"Записаться на занятие",laser_cap:"В эфире · лазерная гравировка",laser_alt:"Анимация: лазерная головка гравирует Karlo_design на берёзовой фанере",pillars_s:"Дерево · Медиа · Обучение",
 man_k:"Karlo_design",man_t:"Мы не просто создаём вещи. <em>Мы создаём впечатления.</em>",
 man_d:"Три направления, одна студия в центре Тампере: вещи, сделанные руками и на лазере, фильмы юных авторов и мастер-классы, после которых каждый уносит домой свою работу.",
 p_wood:"Дерево",p_media:"Медиа",p_edu:"Обучение",
 mq:["Дерево","Медиа","Обучение","Лазерная гравировка","Кино","Мастер-классы"],
 world_k:"Три направления",world_t:"Одна студия — <em>три мира</em>",
 world_d:"Выберите, с чего начать: сделать вещь на память, рассказать историю на камеру или собрать своими руками.",
 prod_short:"Изделия ручной работы, лазерная гравировка и резка, индивидуальный дизайн и персональные подарки.",
 lab_short:"Участники придумывают, пишут сценарий, снимают и монтируют свои проекты — до самой премьеры.",
 ws_short:"Дети своими руками делают вещи из дерева, учатся настоящим навыкам и забирают работы домой.",
 explore_prod:"Открыть Production",discover_lab:"Открыть Media Lab",explore_ws:"Открыть мастер-классы",
 alt_prod:"Лист берёзовой фанеры с вырезанным на лазере узором-сотами, гравированная подставка и бирка Karlo_design",
 alt_carlo:"Старый мастер в мастерской смотрит, как лазер гравирует листья на берёзовой фанере; на верстаке стружка, рубанок, готовые изделия и зелёный росток",
 alt_laser:"Лазерная головка гравирует Karlo_design на берёзовой фанере, искры и дым",
 alt_lab:"Кинокамера на штативе в тёмной студии с тёплыми огнями боке",
 alt_ws:"Верстак с набором деревянного скворечника, киянкой, карандашом, стальной линейкой и стружкой",
 alt_about:"Стопка листов берёзовой фанеры, гравированная подставка K_ и бирка Karlo_design",
 prod_t:"Идеи, вырезанные и выгравированные <em>в дереве</em>",
 prod_d:"Проектируем и делаем вещи руками и на лазере — от одного подарка с гравировкой до оригинальной деревянной конструкции.",
 prod_l:["Изделия ручной работы","Лазерная гравировка","Лазерная резка","Индивидуальный дизайн","Персональные подарки","Оригинальные деревянные конструкции","Дизайн и прототипирование"],
 prod_b:"Заказать изделие",
 lab_slogan:"Придумывай. <em>Создавай.</em> Снимай.",
 lab_d:"Киностудия, где участники развивают собственные проекты и учатся на практике — от первой идеи до премьеры.",
 lab_l:["Креативное мышление","Сценарий","Видеопроизводство","Уверенность перед камерой","Актёрское мастерство","Съёмка","Монтаж","Работа в команде","Финальный день премьеры"],
 ws_t:"Маленькие руки, <em>настоящее дерево</em>",
 ws_d:"Дети создают деревянные изделия своими руками — и уходят домой с вещью, которую сделали сами.",
 ws_l:["Знакомство с работой по дереву","Практические навыки","Сборка собственного проекта","Творчество","Своё изделие — с собой домой"],
 ws_b:"Записаться на мастер-класс",sch:"Расписание",
 how_k:"Три шага",how_t:"Как <em>записаться</em>",
 s1_t:"Выберите занятие",s1_d:"Посмотрите расписание и выберите направление: Media Lab или Workshop.",
 s2_t:"Напишите нам",s2_d:"Заполните форму — откроется WhatsApp или SMS. Мы ответим и подтвердим время.",
 s3_t:"Приходите и <em>творите</em>",s3_d:"Приходите в студию на Keskustori 4 в Тампере — дальше всё делаем вместе.",
 sch_t:"Ближайшие <em>занятия</em>",sch_d:"Расписание обновляется автоматически.",open_cal:"Открыть календарь отдельно ↗",
 ab_t:"Независимая творческая студия <em>в Финляндии</em>",
 ab_d:"Karlo_design находится в центре Тампере. Мы соединяем три вещи, которые любим, — дерево, медиа и обучение — и занимаемся ими в одном месте: делаем, снимаем и учим на практике.",
 ab_wood:"Вещи ручной работы, лазерная гравировка и резка.",ab_media:"Кинопроекты, которые создают сами участники.",ab_edu:"Мастер-классы, где учатся на практике."},
uk:{xm_c:"Іграшка з усіх боків і її подарункове пакування: чорний папір і золота сургучна печатка.",xm_ac:"Колаж: різдвяна іграшка спереду, ззаду й збоку та в подарунковому пакуванні із золотою сургучною печаткою",xm_t:"Різдвяна іграшка «Казка зимового лісу»",xm_d:"Виконана з берези, корпус — вишневий шпон, покрита безбарвною екологічно чистою морилкою.",xm_a1:"Різдвяна іграшка: багатошарова зимова сцена у вишневій рамці",xm_a2:"Зворотний бік іграшки з вирізаними зірками",xm_a3:"Гнутий обідок із вишневого шпону з гравіюванням «Design Karlo»",xm_a4:"Іграшка спереду",fq_t:"Питання та <em>відповіді</em>",fq_go:"Записатися",fq1_q:"Для якого віку заняття?",fq1_a:"Для дітей. Точний вік уточніть під час запису.",fq2_q:"Скільки триває майстер-клас?",fq2_a:"2 години.",fq3_q:"Що саме дитина створюватиме?",fq3_a:"На кожному занятті — новий виріб за планом: світильник, скринька, велосипед, будиночок — роботи першого рівня.",fq4_q:"Чи потрібен досвід?",fq4_a:"Ні. Починаємо зі знайомства з роботою з деревом.",fq5_q:"Скільки коштує участь?",fq5_a:"Вартість уточнюйте під час запису.",fq6_q:"Де проходять заняття?",fq6_a:"У нашій студії: Keskustori 4, Тампере.",fq7_q:"Як записатися?",fq7_a:"Записатися можна тут:",bk_wa:"Написати у WhatsApp",bk_msg:"Вітаю! Хочу записатися на Karlo Workshop.",kg_hint:"Поверніть ручку — як гучність в авто",kg_aria:"Поверніть, щоб змінити фото",st_k:"Зіркова мотивація",st_t:"Мотиваційна програма <em>для дітей</em>",st_hook:"Доводимо почате до кінця — крок за кроком.",st_d:"Кожна дитина отримує дерев'яний медальйон. За кожне заняття в ньому з'являється золота зірка — і прогрес буквально в руках.",st_how:"Як це працює",st1_t:"Одне заняття — одна зірка",st1_d:"За кожен майстер-клас дитина отримує золоту зірку.",st2_t:"Зірка — у медальйон",st2_d:"Дитина сама вставляє її в дерев'яний медальйон — прогрес видно і його можна торкнутися.",st3_t:"З кожним заняттям цікавіше",st3_d:"Порожні місця чекають на свої зірки — і хочеться прийти знову, щоб їх заповнити.",st_fin:"Фінал, який <em>діти обожнюють</em>",st_p1:"Кубок",st_p1d:"за досягнення",st_p2:"Приємні подарунки",st_p2d:"за повний медальйон",st_p3:"Новий медальйон",st_p3d:"і починається другий рівень",st_end:"Це захоплює і дає дитині відчуття <em>справжніх досягнень</em>.",st_alt1:"Дерев'яні медальйони Papa Karlo першого рівня, кубок і подарунки",ws_t2:"Workshop — це не просто <em>майстерня</em>",ws_hook:"Тут відбувається те, що діти потім довго згадують.",ws_d2:"Кожне заняття — <em>новий виріб</em>",ws_poster_alt:"Майстер-клас Papa Karlo: усі роботи першого рівня — світильник, скринька, велосипед і будиночок із фанери",hero_tag2:"Унікальні роботи.<br>Авторські вироби на замовлення.",go_k:"Karlo_design",go_t:"Що вас <em>цікавить?</em>",go_b:"Куди піти",kc_go:"Замовити брелок",kc_h:"Брелок",kc_short:"Зберіть дерев'яний брелок з ім'ям або логотипом у конструкторі — ми виріжемо й вигравіюємо його в Тампере.",pc_k:"Зроби сам",pc_t:"Створи свій виріб <em>у конструкторі</em>",pc_d:"Зберіть брелок або скриньку просто в браузері — ми виріжемо й вигравіюємо їх зі справжнього дерева.",pc1:"Форма, напис, шрифт і дерево — результат одразу на екрані.",pc2:"Розмір, перегородки, шухляди й візерунок на кришці.",kh_t:"Ключниця",pc3:"Настінна ключниця з поличкою та гачками. Верх робимо за вашою темою — корона, ферма або власна ідея — з вашим іменем.",pc_order:"Замовити",pc_go:"Почати",pw_k:"Як ми працюємо",pw_t:"Від ідеї — <em>до речі</em>",pw1_t:"Заявка",pw1_d:"Залиште контакт або опишіть ідею — можна додати файл DXF чи SVG.",pw2_t:"Макет",pw2_d:"Готуємо макет і погоджуємо його з вами.",pw3_t:"Ціна й термін",pw3_d:"Уточнюємо розміри, матеріал, вартість і термін.",pw4_t:"Виготовлення",pw4_d:"Ріжемо й гравіюємо в майстерні в Тампере, віддаємо або надсилаємо.",wk_k:"Мої роботи",wk_t:"Ми вміємо <em>багато</em>",wk_d:"Від вивіски в півтора метра до брелока на ключах — усе придумано й зроблено в нашій майстерні в Тампере. Гортайте стрічку.",wk_prev:"Попередня робота",wk_next:"Наступна робота",wk_play:"Відео: вивіска загоряється",c_sign:"Вивіска",c_decor:"Декор",c_light:"Світильник",c_gift:"Подарунок",c_biz:"Для бізнесу",c_kc:"Брелоки й підвіски",w1_t:"Вивіска LapWall",w1_d:"1702 × 641 мм · об’ємні літери з контурним підсвічуванням",w2_t:"LapWall зсередини",w2_d:"Лицьовий бік, проводка й підсвічування — зібрано в нашій майстерні",w3_t:"Підставка для парфумів",w3_d:"Багатошарове різьблення, гравіювання портрета й пейзажу, підсвічування",w4_t:"Нічник «Ніка»",w4_d:"Об’ємна багатошарова сцена з ім’ям і підсвічуванням",w5_t:"Ажурний кошик",w5_d:"Тонке різьблення по фанері й гравіювання візерунків",w6_t:"Фоторамка Media Lab",w6_d:"Подарунок на день народження · 3 шари: 3 + 2 + 2 мм",w7_t:"Табличка з QR-кодом",w7_d:"Гравіювання на дереві · настільна підставка",w8_t:"Брелоки",w8_d:"Імена, логотипи й QR-коди на березі",w9_t:"Підвіски з емблемами",w9_d:"Багатошарові емблеми: вставка й рамка з різного шпону",w10_t:"Покажчики для квітів",w10_d:"Маленькі таблички з гравіюванням — для вазона чи подарунка",wk_ct:"Ваша ідея — <em>наступна</em>",wk_cd:"Розкажіть, що хочете зробити, або зберіть самі в конструкторі.",wk_cb:"Замовити виріб",wk_cc:"Я — творець",n_karlo:"Карло",kr_k:"Хто такий Карло",kr_t:"Карло — від душі. <em>У душу.</em>",kr_d:"У казці тато Карло вирізав із поліна живого хлопчика. Наш Карло — Микола Грибанов: він теж починає з дерева, а закінчує речами, у яких є душа.",kr_d2:"Він інженер-конструктор. Коли працює над проєктом, занурюється в задачу повністю — доки готовий виріб не пройде випробування.",kr_q:"Від душі — у 3D. З 3D — у дерево. <em>З дерева — у душу.</em>",kr_sign:"Микола Грибанов · Карло",kr_alt:"Микола Грибанов, засновник Karlo_design",kr_rk:"Рілс",kr_rl:"Карло за роботою — дивитися",kr_ig:"Відкрити в Instagram",kr1_t:"Дерево з дитинства",kr1_d:"Працювати з деревом йому подобається з дитинства. У школі брав участь в олімпіадах і посідав перші місця.",kr2_t:"Інженер-конструктор",kr2_d:"За два роки в одній компанії спроєктував понад 100 стрічкових конвеєрів, лінію для виробництва тротуарної плитки й бордюрів, змішувачі різних розмірів і установку для плавлення бітуму.",kr3_t:"Іскра",kr3_d:"У майстерні друга побачив, як лазерний верстат із ЧПК ріже фанеру. Одразу після цього придумав механічний конструктор: понад 100 деталей, зібраних без клею та кріплень.",kr4_t:"Karlo_design",kr4_d:"З цього конструктора почалося хобі, яке виросло в студію в Тампере: дерево, медіа та навчання.",kr_fk:"Як працює Карло",kr_flow:["Вивчає технічне завдання", "Моделює 3D-збірку", "Перевіряє й доопрацьовує", "Креслить 2D-ескізи для виробництва"],kr_gt:"З майстерні <em>Карло</em>",kr_gd:"3D-моделі Карло: вироби з дерева та інженерні проєкти.",kc_house:"Дерев’яний будиночок",kc_gears:"Механічний конструктор",kc_ball:"Новорічна куля",kc_truck:"Пожежна машина з фанери",kc_house2:"Будиночок із ґанком",kc_layout:"Розкладка деталей для лазерного різання",kc_eng:"Інженерний 3D-проєкт",kc_eng2:"Інженерний 3D-проєкт: виробнича лінія",rv4_q:"Усі діти й керівник — чудові, атмосфера дружня і добра.",rv4_a:"Margarita Niemi",rv4_p:"Коментар у Facebook",rv5_q:"Молодець! 👏 Нехай усе вдається, ідеї втілюються, а попереду чекає ще багато цікавого! ❤️",rv5_a:"Наталія Грибанова",rv5_p:"Коментар у Facebook",rv_k:"Відгуки",rv_t:"Що про нас <em>кажуть</em>",rv_d:"Справжні коментарі під нашими публікаціями в Instagram і Facebook.",rv_note:"Переклад з російської. Оригінали коментарів — у наших соцмережах.",rv1_q:"Друзі, з вами було дуже весело! Просто як терапія.",rv2_q:"Суцільні веселощі.",rv3_q:"Можна мені в Media Lab? Я навіть заплету дві кіски й говоритиму писклявим голосом. Класну ідею придумали!",rv1_a:"@heda_finland",rv2_a:"@margarita.niemi",rv3_a:"@byssik",rv1_p:"Коментар в Instagram",rv2_p:"Коментар в Instagram",rv3_p:"Коментар в Instagram · Media Lab",ws_gal_t:"З наших <em>майстер-класів</em>",ws_gal_d:"Справжні заняття в Тампере: руки, дерево й речі, зроблені на згадку.",ws_gal_alt:"Майстер-клас Karlo Workshop у Тампере",hero_k:"Творча студія · Фінляндія",hero_tag:"Створюй. Надихай. Ділись.",hero_sub:"Творча студія з Фінляндії. Дерево. Медіа. Навчання.",
 explore:"Відкрити наш світ",hero_b2:"Записатися на заняття",laser_cap:"Наживо · лазерне гравіювання",laser_alt:"Анімація: лазерна головка гравіює Karlo_design на березовій фанері",pillars_s:"Дерево · Медіа · Навчання",
 man_k:"Karlo_design",man_t:"Ми не просто створюємо речі. <em>Ми створюємо враження.</em>",
 man_d:"Три напрями, одна студія в центрі Тампере: речі, зроблені руками й на лазері, фільми юних авторів і майстер-класи, після яких кожен забирає додому свою роботу.",
 p_wood:"Дерево",p_media:"Медіа",p_edu:"Навчання",
 mq:["Дерево","Медіа","Навчання","Лазерне гравіювання","Кіно","Майстер-класи"],
 world_k:"Три напрями",world_t:"Одна студія — <em>три світи</em>",
 world_d:"Оберіть, з чого почати: зробити річ на згадку, розповісти історію на камеру або зібрати власними руками.",
 prod_short:"Вироби ручної роботи, лазерне гравіювання й різання, індивідуальний дизайн і персональні подарунки.",
 lab_short:"Учасники вигадують, пишуть сценарій, знімають і монтують власні проєкти — аж до прем'єри.",
 ws_short:"Діти власноруч роблять речі з дерева, вчаться справжніх навичок і забирають роботи додому.",
 explore_prod:"Відкрити Production",discover_lab:"Відкрити Media Lab",explore_ws:"Відкрити майстер-класи",
 alt_prod:"Аркуш березової фанери з вирізаним на лазері візерунком-стільниками, гравірована підставка й бирка Karlo_design",
 alt_carlo:"Старий майстер у майстерні дивиться, як лазер гравірує листя на березовій фанері; на верстаті стружка, рубанок, готові вироби й зелений паросток",
 alt_laser:"Лазерна головка гравіює Karlo_design на березовій фанері, іскри й дим",
 alt_lab:"Кінокамера на штативі в темній студії з теплими вогнями боке",
 alt_ws:"Верстак із набором дерев'яної шпаківні, киянкою, олівцем, сталевою лінійкою та стружкою",
 alt_about:"Стос аркушів березової фанери, гравірована підставка K_ і бирка Karlo_design",
 prod_t:"Ідеї, вирізані й вигравіювані <em>в дереві</em>",
 prod_d:"Проєктуємо й робимо речі руками та на лазері — від одного подарунка з гравіюванням до оригінальної дерев'яної конструкції.",
 prod_l:["Вироби ручної роботи","Лазерне гравіювання","Лазерне різання","Індивідуальний дизайн","Персональні подарунки","Оригінальні дерев'яні конструкції","Дизайн і прототипування"],
 prod_b:"Замовити виріб",
 lab_slogan:"Вигадуй. <em>Створюй.</em> Знімай.",
 lab_d:"Кіностудія, де учасники розвивають власні проєкти й навчаються на практиці — від першої ідеї до прем'єри.",
 lab_l:["Креативне мислення","Сценарій","Відеовиробництво","Впевненість перед камерою","Акторська майстерність","Зйомка","Монтаж","Робота в команді","Фінальний день прем'єри"],
 ws_t:"Маленькі руки, <em>справжнє дерево</em>",
 ws_d:"Діти створюють дерев'яні вироби власними руками — і йдуть додому з річчю, яку зробили самі.",
 ws_l:["Знайомство з роботою з деревом","Практичні навички","Збирання власного проєкту","Творчість","Свій виріб — із собою додому"],
 ws_b:"Записатися на майстер-клас",sch:"Розклад",
 how_k:"Три кроки",how_t:"Як <em>записатися</em>",
 s1_t:"Оберіть заняття",s1_d:"Перегляньте розклад і оберіть напрям: Media Lab або Workshop.",
 s2_t:"Напишіть нам",s2_d:"Заповніть форму — відкриється WhatsApp або SMS. Ми відповімо й підтвердимо час.",
 s3_t:"Приходьте й <em>творіть</em>",s3_d:"Приходьте до студії на Keskustori 4 у Тампере — далі все робимо разом.",
 sch_t:"Найближчі <em>заняття</em>",sch_d:"Розклад оновлюється автоматично.",open_cal:"Відкрити календар окремо ↗",
 ab_t:"Незалежна творча студія <em>у Фінляндії</em>",
 ab_d:"Karlo_design розташована в центрі Тампере. Ми поєднуємо три речі, які любимо, — дерево, медіа й навчання — і займаємося ними в одному місці: робимо, знімаємо та навчаємо на практиці.",
 ab_wood:"Речі ручної роботи, лазерне гравіювання й різання.",ab_media:"Кінопроєкти, які створюють самі учасники.",ab_edu:"Майстер-класи, де навчаються на практиці."}
};

/* Google Calendar in the current language */
KD.onLang(l => {
  const cal = document.getElementById("cal"), link = document.getElementById("calLink");
  if(!cal) return;
  const url = "https://calendar.google.com/calendar/embed?src=" + encodeURIComponent(CAL_ID) +
    "&ctz=Europe%2FHelsinki&mode=AGENDA&showTitle=0&showPrint=0&showCalendars=0&hl=" + l;
  cal.innerHTML = '<iframe src="' + url + '" loading="lazy" title="Karlo_design schedule"></iframe>';
  link.href = url;
});
KD.page(T);

/* «Book» reveals the «Schedule» button (and WhatsApp); «Schedule» unfolds the calendar */
const fold = (box, btn, on) => { box.hidden = false; requestAnimationFrame(() => requestAnimationFrame(() => box.classList.toggle("open", on))); if(btn) btn.setAttribute("aria-expanded", on);
  if(!on) setTimeout(() => { if(!box.classList.contains("open")) box.hidden = true; }, 500); };
const bb = document.getElementById("bookBtn"), bm = document.getElementById("bookMore");
const sb = document.getElementById("schBtn"), box = document.getElementById("schedule");
if(bb && bm){
  bb.addEventListener("click", e => { e.preventDefault(); fold(bm, bb, bb.getAttribute("aria-expanded") !== "true"); });
  const wa = document.getElementById("bkWa");
  const setWa = () => { if(wa) wa.href = "https://wa.me/358415778406?text=" + encodeURIComponent(KD.t("bk_msg")); };
  KD.onLang(setWa); setWa(); if(wa) wa.addEventListener("pointerdown", setWa);
}
if(sb && box){
  sb.addEventListener("click", () => { const on = sb.getAttribute("aria-expanded") !== "true"; fold(box, sb, on);
    if(on) setTimeout(() => box.scrollIntoView({behavior:"smooth", block:"nearest"}), 160); });
  if(location.hash === "#schedule"){ fold(bm, bb, true); fold(box, sb, true); }
}
})();

/* «Our work» strip: native swipe (scroll-snap), arrows, counter, keyboard, mouse drag; video plays when visible */
(() => {
  const box = document.getElementById("works");
  if(!box) return;
  const track = box.querySelector(".works-track"), cards = Array.from(track.children);
  const prev = box.querySelector("[data-w=prev]"), next = box.querySelector("[data-w=next]");
  const cur = box.querySelector(".works-cur"), bar = box.querySelector(".works-bar i");
  const total = cards.length, pad = n => String(n).padStart(2, "0");
  box.querySelector(".works-all").textContent = pad(total);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const step = () => cards[1] ? cards[1].offsetLeft - cards[0].offsetLeft : track.clientWidth;
  const index = () => Math.round(track.scrollLeft / step());
  const go = i => track.scrollTo({left: Math.max(0, Math.min(total - 1, i)) * step(), behavior: reduce.matches ? "auto" : "smooth"});
  function sync(){
    const max = track.scrollWidth - track.clientWidth, i = Math.min(total - 1, index());
    const end = track.scrollLeft >= max - 4;
    cur.textContent = pad(end ? total : i + 1);
    bar.style.transform = "scaleX(" + (max > 0 ? Math.max(.06, track.scrollLeft / max) : 1) + ")";
    prev.disabled = track.scrollLeft <= 4; next.disabled = end;
  }
  prev.addEventListener("click", () => go(index() - 1));
  next.addEventListener("click", () => go(index() + 1));
  track.addEventListener("scroll", () => requestAnimationFrame(sync), {passive: true});
  addEventListener("resize", sync);
  track.addEventListener("keydown", e => {
    if(e.key === "ArrowRight"){ e.preventDefault(); go(index() + 1); }
    if(e.key === "ArrowLeft"){ e.preventDefault(); go(index() - 1); }
  });
  /* drag with a mouse (touch already swipes natively) */
  let down = null, moved = false;
  track.addEventListener("pointerdown", e => {
    if(e.pointerType !== "mouse" || e.button) return;
    down = {x: e.clientX, l: track.scrollLeft}; moved = false; track.classList.add("drag");
  });
  addEventListener("pointermove", e => {
    if(!down) return;
    const dx = e.clientX - down.x; if(Math.abs(dx) > 4) moved = true;
    track.scrollLeft = down.l - dx;
  });
  addEventListener("pointerup", () => {
    if(!down) return;
    down = null; track.classList.remove("drag");
    if(moved) go(index());
  });
  track.addEventListener("click", e => { if(moved){ e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
  /* videos: play only while on screen */
  const vids = Array.from(track.querySelectorAll("video"));
  if(vids.length && "IntersectionObserver" in window){
    const io = new IntersectionObserver(es => es.forEach(en => {
      const v = en.target;
      if(en.isIntersecting && !reduce.matches){ v.play().catch(() => {}); } else v.pause();
    }), {threshold: .5});
    vids.forEach(v => io.observe(v));
  }
  sync();
})();

/* Hero: laser head engraves "Karlo_design" on the board, loops; static when reduced motion */
(() => {
  const svg = document.getElementById("laserArt");
  if(!svg) return;
  const NS = "http://www.w3.org/2000/svg";
  const head = document.getElementById("laserHead"), on = document.getElementById("laserOn"),
        glow = document.getElementById("laserGlow"), text = document.getElementById("burnText"),
        burn = document.getElementById("burnRect"), hot = document.getElementById("hotRect"),
        sparkG = document.getElementById("sparks"), smokeG = document.getElementById("smoke");
  const HEAD0 = 276, X0 = 66, X1 = 352, BEAM_Y = 240;      // head origin, text span, beam tip
  const BURN = 5200, HOLD = 2000, FADE = 700, BACK = 900;  // ms
  const CYCLE = BURN + HOLD + FADE + BACK;
  const ease = t => t < .5 ? 2*t*t : 1 - Math.pow(-2*t + 2, 2) / 2;
  const mq = matchMedia("(prefers-reduced-motion: reduce)");
  let raf = 0, t0 = 0, last = 0, visible = true, sparks = [], smoke = [], smokeAcc = 0;

  function place(x, burnTo, hotOn){
    head.setAttribute("transform", "translate(" + (x - HEAD0) + " 0)");
    burn.setAttribute("width", Math.max(0, burnTo - 56));
    hot.setAttribute("x", burnTo - 18);
    hot.setAttribute("width", hotOn ? 18 : 0);
  }
  function clearFx(){ sparks.forEach(p => p.el.remove()); smoke.forEach(p => p.el.remove()); sparks = []; smoke = []; }
  function showStatic(){
    cancelAnimationFrame(raf); raf = 0; clearFx();
    place(X1 + 8, 400, false); on.style.display = "none"; text.style.opacity = 1;
  }
  function spawnSpark(x){
    const el = document.createElementNS(NS, "line");
    el.setAttribute("stroke", Math.random() < .5 ? "#ffb347" : "#ffe08a");
    el.setAttribute("stroke-width", 1.5 + Math.random() * 1.5);
    sparkG.appendChild(el);
    const a = -Math.PI/2 + (Math.random() - .5) * 2.6, v = 60 + Math.random() * 110;
    sparks.push({el, x, y: BEAM_Y, vx: Math.cos(a)*v, vy: Math.sin(a)*v, life: 0, max: .25 + Math.random()*.35});
  }
  function spawnSmoke(x){
    const el = document.createElementNS(NS, "circle");
    smokeG.appendChild(el);
    smoke.push({el, x: x + (Math.random()-.5)*4, y: BEAM_Y - 4, vx: 6 + Math.random()*8, vy: -(18 + Math.random()*12), r: 2 + Math.random()*2, life: 0, max: 1.4 + Math.random()*.8});
  }
  function stepFx(dt, x, burning){
    if(burning){
      const n = Math.random() < .7 ? 2 : 1;
      for(let i = 0; i < n; i++) spawnSpark(x);
      smokeAcc += dt;
      while(smokeAcc > .09){ smokeAcc -= .09; spawnSmoke(x); }
    }
    sparks = sparks.filter(p => {
      p.life += dt; if(p.life > p.max){ p.el.remove(); return false; }
      p.vy += 420 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      p.el.setAttribute("x1", p.x); p.el.setAttribute("y1", p.y);
      p.el.setAttribute("x2", p.x - p.vx * .025); p.el.setAttribute("y2", p.y - p.vy * .025);
      p.el.setAttribute("opacity", 1 - p.life / p.max);
      return true;
    });
    smoke = smoke.filter(p => {
      p.life += dt; if(p.life > p.max){ p.el.remove(); return false; }
      const k = p.life / p.max;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.el.setAttribute("cx", p.x); p.el.setAttribute("cy", p.y);
      p.el.setAttribute("r", p.r + k * 9);
      p.el.setAttribute("opacity", .32 * (1 - k) * Math.min(1, p.life * 6));
      return true;
    });
  }
  function frame(now){
    raf = requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
    const t = (now - t0) % CYCLE;
    let x, burnTo, burning = false, opacity = 1;
    if(t < BURN){
      x = X0 + (X1 - X0) * ease(t / BURN); burnTo = x; burning = true;
    } else if(t < BURN + HOLD){
      x = X1; burnTo = 400;
    } else if(t < BURN + HOLD + FADE){
      x = X1; burnTo = 400; opacity = 1 - (t - BURN - HOLD) / FADE;
    } else {
      x = X1 + (X0 - X1) * ease((t - BURN - HOLD - FADE) / BACK); burnTo = 56; opacity = 0;
    }
    if(t < BURN || opacity === 0) text.style.opacity = 1; else text.style.opacity = opacity;
    on.style.display = burning ? "" : "none";
    if(burning) glow.setAttribute("r", 18 + Math.random() * 8);
    place(x, burnTo, burning);
    stepFx(dt, x, burning);
  }
  function start(){
    if(mq.matches){ showStatic(); return; }
    if(raf || !visible) return;
    last = 0; if(!t0) t0 = performance.now();
    raf = requestAnimationFrame(frame);
  }
  function stop(){ cancelAnimationFrame(raf); raf = 0; }
  if("IntersectionObserver" in window){
    new IntersectionObserver(es => { visible = es[0].isIntersecting; visible ? start() : stop(); }).observe(svg);
  }
  mq.addEventListener ? mq.addEventListener("change", () => { stop(); t0 = 0; mq.matches ? showStatic() : start(); }) : 0;
  if(mq.matches) showStatic(); else start();
})();
/* FAQ «Как записаться?» → opens the booking buttons */
(() => { const g = document.getElementById("fqGo"), b = document.getElementById("bookBtn"); if(!g || !b) return;
  g.addEventListener("click", () => { b.scrollIntoView({behavior:"smooth", block:"center"}); if(b.getAttribute("aria-expanded") !== "true") setTimeout(() => b.click(), 400); }); })();

/* Home motion: hero scroll-out depth (--hp), a warm lamp under the pointer, review cards lit where the cursor is,
   and a progress line + edge fade for the swipeable reviews on phones. Transform / opacity only; still for reduced motion. */
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)"), fine = matchMedia("(hover: hover) and (pointer: fine)");
  const hero = document.querySelector(".hero");
  if(hero){
    let heroOn = true, tick = false;
    const upd = () => { tick = false;
      const h = hero.offsetHeight || 1, p = Math.min(1, Math.max(0, scrollY / h));
      hero.style.setProperty("--hp", p.toFixed(3)); };
    const req = () => { if(heroOn && !tick && !reduce.matches){ tick = true; requestAnimationFrame(upd); } };
    addEventListener("scroll", req, {passive: true}); addEventListener("resize", req);
    if("IntersectionObserver" in window) new IntersectionObserver(es => { heroOn = es[0].isIntersecting; if(heroOn) req(); else hero.style.setProperty("--hp", 1); }).observe(hero);
    req();
    const lamp = hero.querySelector(".fx-lamp");
    if(lamp && fine.matches && !reduce.matches){
      let raf = 0, x = 0, y = 0;
      hero.addEventListener("pointermove", e => {
        const r = hero.getBoundingClientRect(); x = e.clientX - r.left; y = e.clientY - r.top;
        if(!raf) raf = requestAnimationFrame(() => { raf = 0; lamp.style.setProperty("--lx", x + "px"); lamp.style.setProperty("--ly", y + "px"); hero.classList.add("fx-lit"); });
      }, {passive: true});
      hero.addEventListener("pointerleave", () => hero.classList.remove("fx-lit"));
    }
  }
  /* review cards: the light follows the cursor */
  if(fine.matches) document.querySelectorAll(".rvw").forEach(c => c.addEventListener("pointermove", e => {
    const r = c.getBoundingClientRect();
    c.style.setProperty("--mx", (e.clientX - r.left).toFixed(0) + "px"); c.style.setProperty("--my", (e.clientY - r.top).toFixed(0) + "px");
  }, {passive: true}));
  /* phones: swipe progress under the reviews */
  const rv = document.querySelector(".rvws"), bar = document.querySelector(".rv-prog i");
  if(rv && bar){
    let t = false;
    const sync = () => { t = false;
      const max = rv.scrollWidth - rv.clientWidth, k = max > 4 ? rv.scrollLeft / max : 1;
      const n = rv.children.length || 1;
      bar.style.transform = "scaleX(" + Math.max(1 / n, Math.min(1, 1 / n + k * (1 - 1 / n))).toFixed(3) + ")";
      rv.classList.toggle("fx-end", max <= 4 || rv.scrollLeft >= max - 6); };
    rv.addEventListener("scroll", () => { if(!t){ t = true; requestAnimationFrame(sync); } }, {passive: true});
    addEventListener("resize", sync); sync();
  }
})();

/* about: Karlo's reel — a poster in the site's style; the Instagram player loads only on tap */
(() => {
  const box = document.querySelector(".kr-video[data-reel]"); if(!box) return;
  const btn = box.querySelector(".kr-reel");
  btn.addEventListener("click", () => {
    const f = document.createElement("iframe");
    f.src = "https://www.instagram.com/reel/" + box.dataset.reel + "/embed/";
    f.title = KD.t("kr_rl"); f.allow = "autoplay; encrypted-media; picture-in-picture; clipboard-write"; f.allowFullscreen = true;
    f.setAttribute("scrolling", "no"); f.referrerPolicy = "strict-origin-when-cross-origin";
    f.addEventListener("load", () => box.classList.add("ready"), {once:true});
    box.classList.add("on"); box.append(f); f.focus();
  }, {once:true});
})();
