/* Karlo_design — texts of the printed assembly guide for the box builder (box.html).
   box.js builds the guide for the exact box the client designed; it goes to the workshop with the order
   and is printed into the parcel when the client assembles the kit himself. */
window.BX_INS = {
ru:{
 title:"Инструкция по сборке", order:"Заказ", made:"Сделано в Karlo_design · Тампере", parts:"Детали в наборе", pcs:"шт.",
 tips_t:"Перед сборкой", tips:[
  "Клей не нужен. Шипы и пазы вырезаны с натягом — детали садятся туго и держатся сами.",
  "Вставляйте шип в паз ровно, без перекоса. Дожимайте пальцами или лёгкими постукиваниями деревянным бруском через ткань.",
  "Если какая-то деталь идёт слишком туго, пройдитесь по шипу мелкой наждачной бумагой (P240) один-два раза. Не режьте и не стачивайте сильно.",
  "Тёмные края — это след лазера, так и должно быть. Сажу можно стереть чуть влажной салфеткой.",
  "Гравировка всегда на лицевой стороне, она смотрит наружу."],
 steps_t:"Сборка шаг за шагом", step:"Шаг", done_t:"Готово!",
 done:"Откройте и закройте крышку несколько раз — она должна поворачиваться свободно. Спасибо, что собираете вместе с нами!",
 done_ch:"Выдвиньте и задвиньте каждый ящик — они должны скользить свободно. Спасибо, что собираете вместе с нами!",
 n:{fta:"Ножка: пластина с прорезью сверху",ftb:"Ножка: пластина с прорезью снизу",skf:"Цоколь: спереди и сзади",sks:"Цоколь: сбоку",handle:"Ручка",bottom:"Дно", lid:"Крышка", front:"Передняя стенка", back:"Задняя стенка", side:"Боковина", dv:"Перегородка вдоль (спереди назад)", dh:"Перегородка поперёк (слева направо)",
    top:"Верх", shelf:"Полка", rail:"Направляющая", dfront:"Ящик: передняя стенка", dback:"Ящик: задняя стенка", dbottom:"Ящик: дно", dside:"Ящик: боковина"},
 s:{
  ft:"Ножки. Соедините пластины {fta} и {ftb} крестом: прорезь в прорезь, до упора. Затем вставьте шипы каждой ножки в четыре прорези у угла дна {bottom} — с нижней стороны.",sk:"Цоколь. Соедините пластины {skf} и {sks} по углам в рамку. Затем вставьте их верхние шипы в прорези дна {bottom} — с нижней стороны.",fs2:"Передняя стенка {front} и две низкие боковины {side}. Вставьте их шипы в пазы дна {bottom} и друг в друга. Круглые отверстия передней стенки — вверху.",hd2:"Ручки {handle}. Вставьте шипы ручек в прорези обеих половинок крышки {lid} и дожмите до упора — снаружи, узором вверх.",lid2:"Две половинки крышки {lid}. Вставьте квадратный язычок каждой в круглое отверстие передней стенки {front}: левую — слева, правую — справа. Узор — сверху. Придержите их открытыми.",bk2:"Задняя стенка {back}. Заведите в её отверстия вторые язычки половинок и наденьте стенку на шипы дна и боковин. Дожмите все стороны.",s0:"Две боковины {side}. Наденьте их слева и справа, чтобы все шипы вошли в пазы. Дожмите.",
  hd:"Ручка {handle}. Вставьте два шипа ручки в прорези у переднего края крышки {lid} и дожмите до упора — снаружи крышки, узором вверх.",
  hdr:"Ручки {handle}. Вставьте шипы ручки в прорези передней стенки каждого ящика {dfront} и дожмите до упора.",
  div:"Перегородки. Сначала соедините перегородки крест-накрест: прорезь сверху у продольной ({dv}) входит в прорезь снизу у поперечной ({dh}). Затем вставьте их язычки в прорези дна {bottom}.",
  div1:"Перегородки. Вставьте язычки перегородок в прорези дна {bottom} и дожмите до упора.",
  fb:"Передняя {front} и задняя {back} стенки. Вставьте их шипы в пазы по длинным краям дна {bottom}. Гравировка передней стенки — наружу.",
  sl:"Первая боковина {side}. Наденьте её слева, чтобы шипы дна, передней и задней стенок вошли в её пазы. Круглое отверстие — сзади, вверху.",
  lid:"Крышка {lid}. Вставьте квадратный язычок крышки в круглое отверстие левой боковины. Узор и надпись — сверху.",
  sr:"Вторая боковина {side}. Поверните её отверстием назад и вверх, заведите в него второй язычок крышки и наденьте боковину на шипы. Дожмите все стороны.",
  rail:"Направляющие {rail}. Вставьте их язычки в прорези дна {bottom} и полок {shelf} — по две на каждый ящик.",
  rail0:"Направляющие {rail}. Вставьте их язычки в прорези дна {bottom} — по две на ящик.",
  case:"Корпус. Сначала соедините дно {bottom} с задней стенкой {back}. Положите одну боковину {side} внутренней стороной вверх и вставьте в неё этот узел, затем полки {shelf}.",
  case0:"Корпус. Сначала соедините дно {bottom} с задней стенкой {back}. Положите одну боковину {side} внутренней стороной вверх и вставьте в неё этот узел.",
  top:"Верх {top} и вторая боковина {side}. Наденьте верх с узором наружу, затем вторую боковину так, чтобы все шипы вошли в пазы. Дожмите.",
  dr:"Ящики. Каждый ящик: дно {dbottom}, передняя {dfront}, задняя {dback} и две боковины {dside}. Сначала стенки на дно, потом боковины. Передняя стенка с полукруглой выемкой — вперёд.",
  drin:"Вставьте ящики в корпус на направляющие и задвиньте до упора. Ящик с гравировкой — наверх."}
},
en:{
 title:"Assembly guide", order:"Order", made:"Made by Karlo_design · Tampere", parts:"Parts in the kit", pcs:"pcs",
 tips_t:"Before you start", tips:[
  "No glue needed. The joints are cut with a tight fit — the parts press together and hold by themselves.",
  "Push each tab into its slot straight, not at an angle. Press with your fingers or tap gently with a wooden block through a cloth.",
  "If a part is too tight, rub the tab once or twice with fine sandpaper (P240). Do not cut or sand off much.",
  "Dark edges are a normal trace of the laser. Wipe the soot off with a slightly damp cloth.",
  "The engraving always faces outwards."],
 steps_t:"Step by step", step:"Step", done_t:"Done!",
 done:"Open and close the lid a few times — it should turn freely. Thank you for building it with us!",
 done_ch:"Pull out and push in every drawer — they should slide freely. Thank you for building it with us!",
 n:{fta:"Foot: plate with the slot on top",ftb:"Foot: plate with the slot below",skf:"Plinth: front and back",sks:"Plinth: side",handle:"Handle",bottom:"Bottom", lid:"Lid", front:"Front wall", back:"Back wall", side:"Side wall", dv:"Divider, front to back", dh:"Divider, left to right",
    top:"Top", shelf:"Shelf", rail:"Rail", dfront:"Drawer front", dback:"Drawer back", dbottom:"Drawer bottom", dside:"Drawer side"},
 s:{
  ft:"Feet. Push the plates {fta} and {ftb} into each other crosswise, slot into slot, all the way. Then press the tabs of each foot into the four slots at a corner of the bottom {bottom}, from below.",sk:"Plinth. Join the plates {skf} and {sks} at the corners into a frame. Then press their top tabs into the slots of the bottom {bottom}, from below.",fs2:"Front wall {front} and the two low side walls {side}. Push their fingers into the bottom {bottom} and into each other. The round holes of the front wall are at the top.",hd2:"Handles {handle}. Press the tabs of the handles into the slots of both lid halves {lid} all the way — from outside, pattern up.",lid2:"Two lid halves {lid}. Put the square tongue of each into a round hole of the front wall {front}: the left one on the left, the right one on the right. Pattern on top. Hold them open.",bk2:"Back wall {back}. Guide the other tongues of the halves into its holes and press the wall onto the fingers of the bottom and the sides. Press all sides home.",s0:"Two side walls {side}. Press them on from the left and the right so that all fingers go in.",
  hd:"Handle {handle}. Push its two tabs into the slots at the front edge of the lid {lid}, on the patterned outer side, all the way in.",
  hdr:"Handles {handle}. Push the tabs of a handle into the slots of every drawer front {dfront}, all the way in.",
  div:"Dividers. First slot the dividers into each other crosswise: the slot from the top of the front-to-back divider ({dv}) goes into the slot from the bottom of the left-to-right one ({dh}). Then push their tabs into the slots of the bottom {bottom}.",
  div1:"Dividers. Push the tabs of the dividers into the slots of the bottom {bottom} all the way.",
  fb:"Front {front} and back {back} walls. Push their fingers into the long edges of the bottom {bottom}. The engraving on the front wall faces out.",
  sl:"First side wall {side}. Press it on from the left so the fingers of the bottom, front and back go into it. The round hole is at the back, at the top.",
  lid:"Lid {lid}. Put the square tongue of the lid into the round hole of the left side. Pattern and text on top.",
  sr:"Second side wall {side}. Turn it with the hole to the back and top, guide the other tongue of the lid into the hole and press the side onto the fingers. Press all sides home.",
  rail:"Rails {rail}. Push their tabs into the slots of the bottom {bottom} and the shelves {shelf} — two for each drawer.",
  rail0:"Rails {rail}. Push their tabs into the slots of the bottom {bottom} — two for each drawer.",
  case:"Frame. First join the bottom {bottom} with the back {back}. Lay one side wall {side} inside up and push this unit into it, then the shelves {shelf}.",
  case0:"Frame. First join the bottom {bottom} with the back {back}. Lay one side wall {side} inside up and push this unit into it.",
  top:"Top {top} and the second side wall {side}. Put the top on with the pattern outside, then the second side so all fingers go in. Press home.",
  dr:"Drawers. Each drawer: bottom {dbottom}, front {dfront}, back {dback} and two sides {dside}. Walls onto the bottom first, then the sides. The front with the round finger pull goes to the front.",
  drin:"Slide the drawers into the frame on the rails, all the way in. The engraved drawer goes on top."}
},
fi:{
 title:"Kokoamisohje", order:"Tilaus", made:"Valmistaja Karlo_design · Tampere", parts:"Sarjan osat", pcs:"kpl",
 tips_t:"Ennen kokoamista", tips:[
  "Liimaa ei tarvita. Liitokset on leikattu tiukoiksi — osat puristuvat yhteen ja pysyvät itsestään.",
  "Työnnä tappi uraan suoraan, ei vinosti. Paina sormin tai napauta kevyesti puupalalla kankaan läpi.",
  "Jos osa on liian tiukka, hio tappia kerran tai kaksi hienolla hiomapaperilla (P240). Älä leikkaa äläkä hio paljon.",
  "Tummat reunat ovat laserin normaali jälki. Noen voi pyyhkiä kostealla liinalla.",
  "Kaiverrus on aina ulkopinnalla."],
 steps_t:"Vaihe vaiheelta", step:"Vaihe", done_t:"Valmis!",
 done:"Avaa ja sulje kansi muutaman kerran — sen pitää kääntyä vapaasti. Kiitos, että kokosit sen kanssamme!",
 done_ch:"Vedä jokainen laatikko ulos ja työnnä takaisin — niiden pitää liukua vapaasti. Kiitos, että kokosit sen kanssamme!",
 n:{fta:"Jalka: levy, lovi ylhäällä",ftb:"Jalka: levy, lovi alhaalla",skf:"Jalusta: edessä ja takana",sks:"Jalusta: sivulla",handle:"Kahva",bottom:"Pohja", lid:"Kansi", front:"Etuseinä", back:"Takaseinä", side:"Sivuseinä", dv:"Väliseinä, edestä taakse", dh:"Väliseinä, vasemmalta oikealle",
    top:"Kansilevy", shelf:"Hylly", rail:"Kisko", dfront:"Laatikon etuseinä", dback:"Laatikon takaseinä", dbottom:"Laatikon pohja", dside:"Laatikon sivu"},
 s:{
  ft:"Jalat. Liitä levyt {fta} ja {ftb} ristiin, lovi loveen pohjaan asti. Paina sitten kunkin jalan tapit pohjan {bottom} kulman neljään uraan alapuolelta.",sk:"Jalusta. Liitä levyt {skf} ja {sks} kulmista kehykseksi. Paina sitten niiden ylätapit pohjan {bottom} uriin alapuolelta.",fs2:"Etuseinä {front} ja kaksi matalaa sivuseinää {side}. Paina niiden tapit pohjan {bottom} uriin ja toisiinsa. Etuseinän pyöreät reiät ylhäällä.",hd2:"Kahvat {handle}. Paina kahvojen tapit kannen molempien puolikkaiden {lid} uriin pohjaan asti — ulkopuolelta, kuvio ylöspäin.",lid2:"Kannen kaksi puolikasta {lid}. Pane kummankin neliökieleke etuseinän {front} pyöreään reikään: vasen vasemmalle, oikea oikealle. Kuvio ylöspäin. Pidä ne auki.",bk2:"Takaseinä {back}. Ohjaa puolikkaiden toiset kielekkeet sen reikiin ja paina seinä pohjan ja sivujen tappeihin. Paina kaikki sivut kiinni.",s0:"Kaksi sivuseinää {side}. Paina ne vasemmalta ja oikealta niin, että kaikki tapit menevät uriin.",
  hd:"Kahva {handle}. Työnnä sen kaksi tappia kannen {lid} etureunan uriin ulkopuolelta, kuviopuoli ylöspäin, pohjaan asti.",
  hdr:"Kahvat {handle}. Työnnä kahvan tapit jokaisen laatikon etuseinän {dfront} uriin pohjaan asti.",
  div:"Väliseinät. Liitä väliseinät ensin ristiin: edestä taakse kulkevan ({dv}) yläura menee vasemmalta oikealle kulkevan ({dh}) alauraan. Työnnä sitten niiden kielekkeet pohjan {bottom} uriin.",
  div1:"Väliseinät. Työnnä väliseinien kielekkeet pohjan {bottom} uriin pohjaan asti.",
  fb:"Etu- {front} ja takaseinä {back}. Työnnä niiden tapit pohjan {bottom} pitkiin reunoihin. Etuseinän kaiverrus ulospäin.",
  sl:"Ensimmäinen sivuseinä {side}. Paina se vasemmalta niin, että pohjan, etu- ja takaseinän tapit menevät sen uriin. Pyöreä reikä on takana ylhäällä.",
  lid:"Kansi {lid}. Pane kannen neliökieleke vasemman sivun pyöreään reikään. Kuvio ja teksti ylöspäin.",
  sr:"Toinen sivuseinä {side}. Käännä reikä taakse ja ylös, ohjaa kannen toinen kieleke reikään ja paina sivu tappeihin. Paina kaikki sivut kiinni.",
  rail:"Kiskot {rail}. Työnnä niiden kielekkeet pohjan {bottom} ja hyllyjen {shelf} uriin — kaksi jokaiselle laatikolle.",
  rail0:"Kiskot {rail}. Työnnä niiden kielekkeet pohjan {bottom} uriin — kaksi jokaiselle laatikolle.",
  case:"Runko. Liitä ensin pohja {bottom} ja takaseinä {back} yhteen. Aseta yksi sivuseinä {side} sisäpuoli ylöspäin ja työnnä siihen tämä osa, sitten hyllyt {shelf}.",
  case0:"Runko. Liitä ensin pohja {bottom} ja takaseinä {back} yhteen. Aseta yksi sivuseinä {side} sisäpuoli ylöspäin ja työnnä siihen tämä osa.",
  top:"Kansilevy {top} ja toinen sivuseinä {side}. Pane kansilevy kuvio ulospäin, sitten toinen sivu niin, että kaikki tapit menevät uriin. Paina kiinni.",
  dr:"Laatikot. Jokainen laatikko: pohja {dbottom}, etuseinä {dfront}, takaseinä {dback} ja kaksi sivua {dside}. Ensin seinät pohjaan, sitten sivut. Pyöreällä otteella varustettu etuseinä eteen.",
  drin:"Liu'uta laatikot runkoon kiskojen päälle pohjaan asti. Kaiverrettu laatikko ylimmäksi."}
},
uk:{
 title:"Інструкція зі складання", order:"Замовлення", made:"Зроблено в Karlo_design · Тампере", parts:"Деталі в наборі", pcs:"шт.",
 tips_t:"Перед складанням", tips:[
  "Клей не потрібен. Шипи й пази вирізані з натягом — деталі сідають туго й тримаються самі.",
  "Вставляйте шип у паз рівно, без перекосу. Дотискайте пальцями або легкими постукуваннями дерев'яним брусочком через тканину.",
  "Якщо деталь іде надто туго, пройдіться по шипу дрібним наждачним папером (P240) один-два рази. Не ріжте й не стачуйте сильно.",
  "Темні краї — це слід лазера, так і має бути. Сажу можна стерти трохи вологою серветкою.",
  "Гравіювання завжди на лицьовому боці, назовні."],
 steps_t:"Складання крок за кроком", step:"Крок", done_t:"Готово!",
 done:"Відкрийте й закрийте кришку кілька разів — вона має повертатися вільно. Дякуємо, що складаєте разом із нами!",
 done_ch:"Висуньте й засуньте кожну шухляду — вони мають ковзати вільно. Дякуємо, що складаєте разом із нами!",
 n:{fta:"Ніжка: пластина з прорізом зверху",ftb:"Ніжка: пластина з прорізом знизу",skf:"Цоколь: спереду й ззаду",sks:"Цоколь: збоку",handle:"Ручка",bottom:"Дно", lid:"Кришка", front:"Передня стінка", back:"Задня стінка", side:"Бокова стінка", dv:"Перегородка вздовж (спереду назад)", dh:"Перегородка впоперек (зліва направо)",
    top:"Верх", shelf:"Полиця", rail:"Напрямна", dfront:"Шухляда: передня стінка", dback:"Шухляда: задня стінка", dbottom:"Шухляда: дно", dside:"Шухляда: бокова стінка"},
 s:{
  ft:"Ніжки. З’єднайте пластини {fta} і {ftb} хрестом: проріз у проріз, до упору. Потім вставте шипи кожної ніжки в чотири прорізи біля кута дна {bottom} — з нижнього боку.",sk:"Цоколь. З’єднайте пластини {skf} і {sks} по кутах у рамку. Потім вставте їхні верхні шипи в прорізи дна {bottom} — з нижнього боку.",fs2:"Передня стінка {front} і дві низькі бокові {side}. Вставте їхні шипи в пази дна {bottom} та одна в одну. Круглі отвори передньої стінки — вгорі.",hd2:"Ручки {handle}. Вставте шипи ручок у прорізи обох половинок кришки {lid} і дотисніть до упору — ззовні, візерунком догори.",lid2:"Дві половинки кришки {lid}. Вставте квадратний язичок кожної в круглий отвір передньої стінки {front}: ліву — зліва, праву — справа. Візерунок — зверху. Притримайте їх відкритими.",bk2:"Задня стінка {back}. Заведіть у її отвори другі язички половинок і надіньте стінку на шипи дна та боків. Дотисніть з усіх боків.",s0:"Дві бокові стінки {side}. Надіньте їх зліва й справа, щоб усі шипи ввійшли в пази. Дотисніть.",
  hd:"Ручка {handle}. Вставте два шипи ручки в прорізи біля переднього краю кришки {lid} і дотисніть до упору — ззовні кришки, візерунком догори.",
  hdr:"Ручки {handle}. Вставте шипи ручки в прорізи передньої стінки кожної шухляди {dfront} і дотисніть до упору.",
  div:"Перегородки. Спершу з'єднайте перегородки навхрест: проріз зверху в поздовжньої ({dv}) входить у проріз знизу в поперечної ({dh}). Потім вставте їхні язички в прорізи дна {bottom}.",
  div1:"Перегородки. Вставте язички перегородок у прорізи дна {bottom} до упору.",
  fb:"Передня {front} і задня {back} стінки. Вставте їхні шипи в пази по довгих краях дна {bottom}. Гравіювання передньої стінки — назовні.",
  sl:"Перша бокова стінка {side}. Надіньте її зліва, щоб шипи дна, передньої й задньої стінок увійшли в її пази. Круглий отвір — ззаду, вгорі.",
  lid:"Кришка {lid}. Вставте квадратний язичок кришки в круглий отвір лівої стінки. Візерунок і напис — зверху.",
  sr:"Друга бокова стінка {side}. Поверніть її отвором назад і вгору, заведіть у нього другий язичок кришки й надіньте стінку на шипи. Дотисніть усі боки.",
  rail:"Напрямні {rail}. Вставте їхні язички в прорізи дна {bottom} і полиць {shelf} — по дві на кожну шухляду.",
  rail0:"Напрямні {rail}. Вставте їхні язички в прорізи дна {bottom} — по дві на шухляду.",
  case:"Корпус. Спочатку з'єднайте дно {bottom} із задньою стінкою {back}. Покладіть одну бокову стінку {side} внутрішнім боком догори й вставте в неї цей вузол, потім полиці {shelf}.",
  case0:"Корпус. Спочатку з'єднайте дно {bottom} із задньою стінкою {back}. Покладіть одну бокову стінку {side} внутрішнім боком догори й вставте в неї цей вузол.",
  top:"Верх {top} і друга бокова стінка {side}. Надіньте верх візерунком назовні, потім другу стінку так, щоб усі шипи увійшли в пази. Дотисніть.",
  dr:"Шухляди. Кожна шухляда: дно {dbottom}, передня {dfront}, задня {dback} і дві бокові {dside}. Спершу стінки на дно, потім бокові. Передня стінка з напівкруглим вирізом — уперед.",
  drin:"Вставте шухляди в корпус на напрямні й засуньте до упору. Шухляда з гравіюванням — нагору."}
}
};
/* the combo: lid + compartment on top, drawers below (Dec 25): built as an upper and a lower unit between the two sides */
Object.assign(BX_INS.ru.n, {"deck": "Дно верхнего отсека", "hdd": "Ручка ящика"}); BX_INS.ru.done_cb = "Откройте и закройте крышку, выдвиньте и задвиньте каждый ящик — всё должно двигаться свободно. Спасибо, что собираете вместе с нами!"; Object.assign(BX_INS.ru.s, {"cdiv": "Перегородки верхнего отсека. Сначала соедините их крест-накрест: прорезь сверху у продольной ({dv}) входит в прорезь снизу у поперечной ({dh}). Затем вставьте их язычки в прорези дна отсека {deck}.", "cdiv1": "Перегородки верхнего отсека. Вставьте их язычки в прорези дна отсека {deck} и дожмите до упора.", "cfr": "Передняя стенка отсека {front}. Соедините её нижний край с зубчатым краем дна отсека {deck}. Гравировка — наружу. Получился верхний узел.", "cbb": "Задняя стенка {back}. Соедините её с дном {bottom}: зубчики дна входят в нижний край стенки. Получился нижний узел.", "csl": "Первая боковина {side}. Положите её внутренней стороной вверх, круглым отверстием назад. Вставьте в неё нижний узел, полку {shelf} и верхний узел — язычки дна отсека идут в прорези боковины.", "csl0": "Первая боковина {side}. Положите её внутренней стороной вверх, круглым отверстием назад. Вставьте в неё нижний узел и верхний узел — язычки дна отсека идут в прорези боковины.", "cs0": "Вторая боковина {side}. Наденьте её сверху так, чтобы все язычки и зубчики вошли в свои пазы. Дожмите все стороны.", "c2s": "Две боковины {side}. Положите одну внутренней стороной вверх, вставьте в неё дно {bottom}, полку {shelf} и верхний узел. Наденьте вторую боковину и дожмите. Задней стенки пока нет.", "c2s0": "Две боковины {side}. Положите одну внутренней стороной вверх, вставьте в неё дно {bottom} и верхний узел. Наденьте вторую боковину и дожмите. Задней стенки пока нет.", "drin1": "Вставьте ящик в корпус на направляющие и задвиньте до упора."});
Object.assign(BX_INS.en.n, {"deck": "Floor of the upper compartment", "hdd": "Drawer handle"}); BX_INS.en.done_cb = "Open and close the lid, pull out and push in every drawer — everything should move freely. Thank you for building it with us!"; Object.assign(BX_INS.en.s, {"cdiv": "Dividers of the upper compartment. First slot them into each other crosswise: the slot from the top of the front-to-back divider ({dv}) goes into the slot from the bottom of the left-to-right one ({dh}). Then push their tabs into the slots of the compartment floor {deck}.", "cdiv1": "Dividers of the upper compartment. Push their tabs into the slots of the compartment floor {deck}, all the way.", "cfr": "Front wall of the compartment {front}. Join its lower edge with the toothed edge of the compartment floor {deck}. The engraving faces out. This is the upper unit.", "cbb": "Back wall {back}. Join it with the bottom {bottom}: the teeth of the bottom go into the lower edge of the wall. This is the lower unit.", "csl": "First side wall {side}. Lay it inside up, the round hole at the back. Push the lower unit, the shelf {shelf} and the upper unit into it — the tabs of the compartment floor go into the slots of the side.", "csl0": "First side wall {side}. Lay it inside up, the round hole at the back. Push the lower unit and the upper unit into it — the tabs of the compartment floor go into the slots of the side.", "cs0": "Second side wall {side}. Put it on top so that every tab and tooth finds its slot. Press all sides home.", "c2s": "Two side walls {side}. Lay one inside up, push the bottom {bottom}, the shelf {shelf} and the upper unit into it. Put on the second side and press it home. The back stays off for now.", "c2s0": "Two side walls {side}. Lay one inside up, push the bottom {bottom} and the upper unit into it. Put on the second side and press it home. The back stays off for now.", "drin1": "Slide the drawer into the body on the rails, all the way in."});
Object.assign(BX_INS.fi.n, {"deck": "Ylälokeron pohja", "hdd": "Laatikon kahva"}); BX_INS.fi.done_cb = "Avaa ja sulje kansi, vedä ja työnnä jokaista laatikkoa — kaiken pitää liikkua vapaasti. Kiitos, että kokoat kanssamme!"; Object.assign(BX_INS.fi.s, {"cdiv": "Ylälokeron väliseinät. Liitä ne ensin ristiin: pitkittäisen ({dv}) yläreunan lovi menee poikittaisen ({dh}) alareunan loveen. Työnnä sitten niiden kielekkeet lokeron pohjan {deck} uriin.", "cdiv1": "Ylälokeron väliseinät. Työnnä niiden kielekkeet lokeron pohjan {deck} uriin pohjaan asti.", "cfr": "Lokeron etuseinä {front}. Liitä sen alareuna lokeron pohjan {deck} hammastettuun reunaan. Kaiverrus ulospäin. Tämä on yläosa.", "cbb": "Takaseinä {back}. Liitä se pohjaan {bottom}: pohjan hampaat menevät seinän alareunaan. Tämä on alaosa.", "csl": "Ensimmäinen sivuseinä {side}. Aseta se sisäpuoli ylöspäin, pyöreä reikä takana. Työnnä siihen alaosa, hylly {shelf} ja yläosa — lokeron pohjan kielekkeet menevät sivuseinän uriin.", "csl0": "Ensimmäinen sivuseinä {side}. Aseta se sisäpuoli ylöspäin, pyöreä reikä takana. Työnnä siihen alaosa ja yläosa — lokeron pohjan kielekkeet menevät sivuseinän uriin.", "cs0": "Toinen sivuseinä {side}. Aseta se päälle niin, että jokainen kieleke ja hammas osuu uraansa. Paina kaikki sivut kiinni.", "c2s": "Kaksi sivuseinää {side}. Aseta toinen sisäpuoli ylöspäin ja työnnä siihen pohja {bottom}, hylly {shelf} ja yläosa. Aseta toinen sivuseinä päälle ja paina kiinni. Takaseinä tulee vasta myöhemmin.", "c2s0": "Kaksi sivuseinää {side}. Aseta toinen sisäpuoli ylöspäin ja työnnä siihen pohja {bottom} ja yläosa. Aseta toinen sivuseinä päälle ja paina kiinni. Takaseinä tulee vasta myöhemmin.", "drin1": "Liu'uta laatikko runkoon kiskojen päälle pohjaan asti."});
Object.assign(BX_INS.uk.n, {"deck": "Дно верхнього відсіку", "hdd": "Ручка шухляди"}); BX_INS.uk.done_cb = "Відкрийте й закрийте кришку, висуньте й засуньте кожну шухляду — усе має рухатися вільно. Дякуємо, що збираєте разом із нами!"; Object.assign(BX_INS.uk.s, {"cdiv": "Перегородки верхнього відсіку. Спочатку з'єднайте їх навхрест: проріз зверху в поздовжньої ({dv}) входить у проріз знизу в поперечної ({dh}). Потім вставте їхні язички в прорізи дна відсіку {deck}.", "cdiv1": "Перегородки верхнього відсіку. Вставте їхні язички в прорізи дна відсіку {deck} і дотисніть до упору.", "cfr": "Передня стінка відсіку {front}. З'єднайте її нижній край із зубчастим краєм дна відсіку {deck}. Гравіювання — назовні. Вийшов верхній вузол.", "cbb": "Задня стінка {back}. З'єднайте її з дном {bottom}: зубчики дна входять у нижній край стінки. Вийшов нижній вузол.", "csl": "Перша бокова стінка {side}. Покладіть її внутрішнім боком догори, круглим отвором назад. Вставте в неї нижній вузол, полицю {shelf} і верхній вузол — язички дна відсіку йдуть у прорізи бокової стінки.", "csl0": "Перша бокова стінка {side}. Покладіть її внутрішнім боком догори, круглим отвором назад. Вставте в неї нижній вузол і верхній вузол — язички дна відсіку йдуть у прорізи бокової стінки.", "cs0": "Друга бокова стінка {side}. Надіньте її зверху так, щоб усі язички й зубчики ввійшли у свої пази. Дотисніть усі боки.", "c2s": "Дві бокові стінки {side}. Покладіть одну внутрішнім боком догори, вставте в неї дно {bottom}, полицю {shelf} і верхній вузол. Надіньте другу й дотисніть. Задньої стінки поки немає.", "c2s0": "Дві бокові стінки {side}. Покладіть одну внутрішнім боком догори, вставте в неї дно {bottom} і верхній вузол. Надіньте другу й дотисніть. Задньої стінки поки немає.", "drin1": "Вставте шухляду в корпус на напрямні й засуньте до упору."});
