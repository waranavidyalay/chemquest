// ChemQuest — Element name + summary translations (Task 4b)
// --------------------------------------------------------------------------
// Multilingual element names and one-sentence summaries for ALL 118 elements
// in Hindi (hi), Spanish (es) and French (fr).
//
// English names/summaries live in `@/lib/chem/elements` (`getElement(z)`),
// so the `en` maps here are intentionally empty and the getter functions
// fall back to `getElement(z)` for the "en" locale (or whenever a
// translation is missing for the requested locale).
//
// Names follow the IUPAC-recognised official names in each language.
// Summaries are short (8–14 words), friendly, single sentences adapted
// from the English summary in `elements.ts`.
//
// Exported API:
//   - ELEMENT_NAMES:       Record<Locale, Record<number, string>>
//   - ELEMENT_SUMMARIES:   Record<Locale, Record<number, string>>
//   - getElementName(z, locale): string     (falls back to English)
//   - getElementSummary(z, locale): string  (falls back to English)
// --------------------------------------------------------------------------

import type { Locale } from "@/lib/i18n/translations";
import { getElement } from "@/lib/chem/elements";

// Compact tuple form: [atomicNumber, name, summary]
type Tuple = readonly [number, string, string];

// Build a parallel { names, summaries } pair from a tuple list.
function buildPair(tuples: readonly Tuple[]) {
  const names: Record<number, string> = {};
  const sums: Record<number, string> = {};
  for (const [z, n, s] of tuples) {
    names[z] = n;
    sums[z] = s;
  }
  return { names, sums };
}

// ---------------------------------------------------------------------------
// Hindi (hi) — हिन्दी
// ---------------------------------------------------------------------------
const HI: readonly Tuple[] = [
  [1, "हाइड्रोजन", "ब्रह्मांड का सबसे हल्का और सबसे प्रचुर तत्व।"],
  [2, "हीलियम", "एक सुपर-हल्की नोबल गैस जो प्रतिक्रिया करने से इंकार कर देती है।"],
  [3, "लिथियम", "सबसे हल्की धातु, इतनी नरम कि चाकू से काटी जा सके।"],
  [4, "बेरिलियम", "एक हल्की, कठोर धातु जो आश्चर्यजनक रूप से जहरीली होती है।"],
  [5, "बोरॉन", "एक कठोर मेटालॉयड जो ऑक्सीजन के साथ बंध बनाना पसंद करता है।"],
  [6, "कार्बन", "जीवन का तत्व — यह सभी ज्ञात जीवों का निर्माण करता है।"],
  [7, "नाइट्रोजन", "वह गैस जो आपके श्वास की हवा का 78% बनाती है।"],
  [8, "ऑक्सीजन", "जीवन का श्वास और दहन का चैंपियन।"],
  [9, "फ्लोरीन", "सभी में सबसे अधिक प्रतिक्रियाशील और विद्युतऋणात्मक तत्व।"],
  [10, "नीऑन", "एक अक्रिय गैस जो विद्युत प्रवाहित होने पर चमकती है।"],
  [11, "सोडियम", "एक नरम, चांदी जैसी धातु जो पानी में विस्फोट करती है।"],
  [12, "मैग्नीशियम", "एक हल्की धातु जो चमकदार सफेद रोशनी से जलती है।"],
  [13, "एल्युमिनियम", "एक हल्की, जंग-रहित धातु जो अनंत पुनर्चक्रित हो सकती है।"],
  [14, "सिलिकॉन", "वह अर्धचालक जो डिजिटल युग को शक्ति देता है।"],
  [15, "फॉस्फोरस", "एक चमकने वाला तत्व जो DNA, हड्डियों और ऊर्जा के लिए आवश्यक है।"],
  [16, "सल्फर", "एक पीला अधातु जो सड़े-अंडे की गंध के लिए प्रसिद्ध है।"],
  [17, "क्लोरीन", "एक हरा, घुटन भरा गैस जो एक तेज रोगाणुनाशक है।"],
  [18, "आर्गन", "पृथ्वी के वायुमंडल का सबसे प्रचुर नोबल गैस।"],
  [19, "पोटैशियम", "एक प्रतिक्रियाशील धातु जो आपके दिल की धड़कन बनाए रखती है।"],
  [20, "कैल्शियम", "हड्डियों, दांतों और शंखों की संरचनात्मक धातु।"],
  [21, "स्कैंडियम", "एक हल्का, दुर्लभ ट्रांजिशन धातु जो एयरोस्पेस में उपयोगी है।"],
  [22, "टाइटेनियम", "एक सुपर-मजबूत, हल्की, जंग-प्रतिरोधी धातु।"],
  [23, "वैनेडियम", "एक कठोर ट्रांजिशन धातु जिसके यौगिक सुंदर रंगीन होते हैं।"],
  [24, "क्रोमियम", "एक कठोर, चमकदार धातु जो अपने दर्पण फिनिश के लिए प्रसिद्ध है।"],
  [25, "मैंगनीज", "एक भंगुर धातु जो स्टील को मजबूत बनाने के लिए आवश्यक है।"],
  [26, "लोहा", "इतिहास की सबसे अधिक उपयोग की जाने वाली धातु और पृथ्वी का क्रोड।"],
  [27, "कोबाल्ट", "एक चुंबकीय धातु जो दुनिया को गहरे नीले रंग से रंगती है।"],
  [28, "निकल", "एक संक्षारण-प्रतिरोधी धातु जिससे सिक्के बनते हैं।"],
  [29, "तांबा", "लाल रंग की धातु जो आधुनिक दुनिया को तार देती है।"],
  [30, "जिंक", "एक नीली धातु जो जंग रोकने के लिए स्वयं का बलिदान करती है।"],
  [31, "गैलियम", "एक धातु जो आपके हाथ की गर्मी में पिघल जाती है।"],
  [32, "जर्मेनियम", "एक भंगुर अर्धचालक जिसने इलेक्ट्रॉनिक्स को आगे बढ़ाया।"],
  [33, "आर्सेनिक", "एक कुख्यात जहर जो एक उपयोगी अर्धचालक भी है।"],
  [34, "सेलेनियम", "जीवन के लिए आवश्यक लेकिन अति में जहरीला लेस तत्व।"],
  [35, "ब्रोमीन", "केवल दो तत्वों में से एक जो कमरे के ताप पर तरल है।"],
  [36, "क्रिप्टॉन", "एक नोबल गैस जो कभी-कभी अपना 'नो-रिएक्शन' नियम तोड़ती है।"],
  [37, "रूबिडियम", "एक अति-प्रतिक्रियाशील नरम धातु जो सटीक घड़ियों में उपयोग होती है।"],
  [38, "स्ट्रोंशियम", "एक धातु जो आतिशबाजी को चमकदार क्रिमसन लाल रंग देती है।"],
  [39, "यट्रियम", "लाल रंग और लेज़र के लिए महत्वपूर्ण एक ट्रांजिशन धातु।"],
  [40, "जिरकोनियम", "एक संक्षारण-प्रतिरोधी धातु जो नाभिकीय रिएक्टरों को पसंद करती है।"],
  [41, "नायोबियम", "दुनिया के सबसे बड़े चुंबकों के लिए एक सुपरचालक धातु।"],
  [42, "मोलिब्डेनम", "एक उच्च-गलनांक धातु जो स्टील को मजबूत बनाती है।"],
  [43, "टेक्नीशियम", "पहला कृत्रिम रूप से बनाया गया तत्व — पूरी तरह रेडियोधर्मी।"],
  [44, "रूथेनियम", "एक कठोर, दुर्लभ प्लैटिनम-समूह धातु।"],
  [45, "रोडियम", "पृथ्वी पर सबसे दुर्लभ और सबसे महंगी धातुओं में से एक।"],
  [46, "पैलेडियम", "एक धातु जो बड़ी मात्रा में हाइड्रोजन गैस सोख सकती है।"],
  [47, "चांदी", "सबसे अच्छा विद्युत चालक और सबसे चमकदार धातु।"],
  [48, "कैडमियम", "एक जहरीली धातु जो रंजक और बैटरी में उपयोग होती है।"],
  [49, "इंडियम", "एक नरम धातु जिस पर टच-स्क्रीन दुनिया निर्भर करती है।"],
  [50, "टिन", "एक संक्षारण-प्रतिरोधी धातु जो कांस्य युग से उपयोग हो रही है।"],
  [51, "एंटीमनी", "एक भंगुर मेटालॉयड जो प्राचीन काल से उपयोग हो रहा है।"],
  [52, "टेलूरियम", "एक दुर्लभ मेटालॉयड जो सौर पैनलों को कुशल बनाता है।"],
  [53, "आयोडीन", "एक बैंगनी, उर्ध्वपातित हैलोजन जो आपके थायरॉयड के लिए आवश्यक है।"],
  [54, "ज़ेनॉन", "एक भारी नोबल गैस जो चमकदार फ्लैश पैदा करती है।"],
  [55, "सीज़ियम", "एक अति-प्रतिक्रियाशील धातु जो सेकंड को परिभाषित करती है।"],
  [56, "बेरियम", "एक भारी धातु जिसके यौगिक चमकदार हरे रंग में चमकते हैं।"],
  [57, "लैंथेनम", "पहला लैंथेनाइड, ग्रीक 'छिपा रहने' के लिए नामित।"],
  [58, "सेरियम", "सबसे प्रचुर दुर्लभ-पृथ्वी तत्व।"],
  [59, "प्रेसियोडाइमियम", "एक हरा लैंथेनाइड जो दुर्लभ-पृथ्वी चुंबकों को मजबूत करता है।"],
  [60, "नियोडाइमियम", "दुनिया के सबसे मजबूत चुंबकों के पीछे का तत्व।"],
  [61, "प्रोमेथियम", "एक रेडियोधर्मी लैंथेनाइड जो अंधेरे में हल्के रूप से चमकता है।"],
  [62, "समैरियम", "एक लैंथेनाइड जो ऊष्मा-प्रतिरोधी चुंबकों में उपयोग होता है।"],
  [63, "यूरोपियम", "एक दुर्लभ पृथ्वी जो स्क्रीन में लाल और नीला चमकती है।"],
  [64, "गैडोलिनियम", "MRI स्कैन में उपयोग होने वाली एक चुंबकीय दुर्लभ पृथ्वी।"],
  [65, "टर्बियम", "जीवंत स्क्रीन के लिए एक हरा-चमकता दुर्लभ पृथ्वी।"],
  [66, "डिस्प्रोसियम", "एक लैंथेनाइड जो गर्म होने पर चुंबक काम करते रखती है।"],
  [67, "होल्मियम", "सबसे मजबूत चुंबकीय गुण वाला तत्व।"],
  [68, "एर्बियम", "एक गुलाबी दुर्लभ पृथ्वी जो इंटरनेट संकेतों को प्रबलित करती है।"],
  [69, "थुलियम", "सबसे दुर्लभ स्थिर लैंथेनाइड।"],
  [70, "यटर्बियम", "सबसे सटीक घड़ियों में उपयोग होने वाली एक नरम दुर्लभ पृथ्वी।"],
  [71, "ल्यूटेशियम", "सबसे सघन और सबसे कठोर लैंथेनाइड।"],
  [72, "हैफ्नियम", "एक संक्षारण-प्रतिरोधी धातु जो न्यूट्रॉन को अवशोषित करती है।"],
  [73, "टैंटलम", "इलेक्ट्रॉनिक्स के लिए आवश्यक एक कठोर, जैव-संगत धातु।"],
  [74, "टंगस्टन", "सभी धातुओं में सबसे उच्च गलनांक वाली धातु।"],
  [75, "रेनियम", "सबसे दुर्लभ और सबसे ऊष्मा-प्रतिरोधी धातुओं में से एक।"],
  [76, "ओस्मियम", "प्राकृतिक रूप से पाया जाने वाला सबसे सघन तत्व।"],
  [77, "इरिडियम", "ज्ञात सबसे संक्षारण-प्रतिरोधी धातु।"],
  [78, "प्लैटिनम", "एक कीमती, अक्रिय उत्प्रेरक धातु।"],
  [79, "सोना", "धन का शाश्वत प्रतीक और एक उत्कृष्ट चालक।"],
  [80, "पारा", "कमरे के ताप पर एकमात्र तरल धातु।"],
  [81, "थैलियम", "एक नरम, अत्यधिक जहरीली भारी धातु।"],
  [82, "सीसा", "प्राचीन काल से उपयोग होने वाली एक सघन, नरम धातु।"],
  [83, "बिस्मथ", "एक भंगुर धातु जो शानदार इंद्रधनुषी क्रिस्टल बनाती है।"],
  [84, "पोलोनियम", "मैरी क्यूरी द्वारा खोजा गया एक तीव्र रेडियोधर्मी धातु।"],
  [85, "एस्टेटाइन", "पृथ्वी पर सबसे दुर्लभ प्राकृतिक रूप से पाया जाने वाला तत्व।"],
  [86, "रेडॉन", "जमीन से रिसने वाली एक रेडियोधर्मी नोबल गैस।"],
  [87, "फ्रांसियम", "एक तीव्र रेडियोधर्मी क्षारीय धातु।"],
  [88, "रेडियम", "क्यूरी द्वारा खोजी गई एक चमकने वाली रेडियोधर्मी धातु।"],
  [89, "एक्टिनियम", "एक्टिनाइड श्रृंखला शुरू करने वाली एक चमकने वाली रेडियोधर्मी धातु।"],
  [90, "थोरियम", "अगली पीढ़ी के रिएक्टरों के लिए विचारित एक रेडियोधर्मी धातु।"],
  [91, "प्रोटैक्टिनियम", "एक दुर्लभ, सघन, रेडियोधर्मी एक्टिनाइड।"],
  [92, "यूरेनियम", "वह भारी धातु जो नाभिकीय रिएक्टरों और हथियारों को शक्ति देती है।"],
  [93, "नेप्च्यूनियम", "पहला सिंथेटिक ट्रांसयूरेनियम तत्व।"],
  [94, "प्लूटोनियम", "नाभिकीय ऊर्जा और हथियारों के केंद्र में एक विखंडनीय धातु।"],
  [95, "अमेरिसियम", "घरेलू स्मोक डिटेक्टर में छिपा हुआ एक सिंथेटिक एक्टिनाइड।"],
  [96, "क्यूरियम", "मैरी क्यूरी के नाम पर एक चमकने वाली रेडियोधर्मी धातु।"],
  [97, "बर्केलियम", "बर्कले, कैलिफोर्निया के नाम पर एक सिंथेटिक एक्टिनाइड।"],
  [98, "कैलिफ़ोर्नियम", "एक शक्तिशाली न्यूट्रॉन स्रोत जो छोटा और पोर्टेबल है।"],
  [99, "आइंस्टीनियम", "पहले हाइड्रोजन-बम परीक्षण में जन्मा एक सिंथेटिक तत्व।"],
  [100, "फ़र्मियम", "न्यूट्रॉन कैप्चर से बनाया जा सकने वाला सबसे भारी तत्व।"],
  [101, "मेंडेलेवियम", "आवर्त सारणी के जनक के नाम पर एक सिंथेटिक एक्टिनाइड।"],
  [102, "नोबेलियम", "एक अल्पजीवी सिंथेटिक एक्टिनाइड।"],
  [103, "लॉरेंशियम", "अंतिम एक्टिनाइड, साइक्लोट्रॉन आविष्कारक अर्नेस्ट लॉरेंस के नाम पर।"],
  [104, "रदरफोर्डियम", "पहला 'सुपरहेवी' ट्रांसएक्टिनाइड तत्व।"],
  [105, "डब्नियम", "एक सिंथेटिक सुपरहेवी ट्रांजिशन धातु।"],
  [106, "सीबोर्गियम", "एक सुपरहेवी तत्व जो जीवित वैज्ञानिक के नाम पर रखा गया था।"],
  [107, "बोहरियम", "एक सिंथेटिक सुपरहेवी धातु।"],
  [108, "हैसियम", "एक सुपरहेवी तत्व जो ओसमियम की तरह व्यवहार करने की भविष्यवाणी है।"],
  [109, "माइटनेरियम", "भौतिक विज्ञानी लीज़ माइटनर के नाम पर एक सिंथेटिक तत्व।"],
  [110, "डार्मस्टैड्टियम", "एक सुपरहेवी सिंथेटिक तत्व।"],
  [111, "रोएंटजेनियम", "सोने के समान व्यवहार करने की भविष्यवाणी वाला एक सिंथेटिक तत्व।"],
  [112, "कोपरनिसियम", "एक सुपरहेवी तत्व जो नोबल गैस की तरह व्यवहार कर सकता है।"],
  [113, "निहोनियम", "एशिया में खोजा गया पहला तत्व।"],
  [114, "फ्लेरोवियम", "एक सुपरहेवी तत्व जो वाष्पशील धातु हो सकता है।"],
  [115, "मॉस्कोवियम", "एक सुपरहेवी सिंथेटिक तत्व।"],
  [116, "लिवरमोरियम", "कैलिफोर्निया की एक प्रयोगशाला के नाम पर एक सुपरहेवी तत्व।"],
  [117, "टेनेसीन", "दूसरा सबसे भारी ज्ञात तत्व, एक सिंथेटिक हैलोजन।"],
  [118, "ओगानेसॉन", "अब तक बनाया गया सबसे भारी तत्व — एक सिंथेटिक नोबल गैस।"],
];

// ---------------------------------------------------------------------------
// Spanish (es) — Español
// ---------------------------------------------------------------------------
const ES: readonly Tuple[] = [
  [1, "Hidrógeno", "El elemento más ligero y abundante del universo."],
  [2, "Helio", "Un gas noble superligero que se niega a reaccionar."],
  [3, "Litio", "El metal más ligero, tan blando que se corta con un cuchillo."],
  [4, "Berilio", "Un metal ligero y rígido que es sorprendentemente tóxico."],
  [5, "Boro", "Un metaloide resistente que adora enlazarse con el oxígeno."],
  [6, "Carbono", "El elemento de la vida — forma todos los seres vivos."],
  [7, "Nitrógeno", "El gas que compone el 78% del aire que respiras."],
  [8, "Oxígeno", "El aliento de la vida y el campeón de la combustión."],
  [9, "Flúor", "El elemento más reactivo y electronegativo de todos."],
  [10, "Neón", "Un gas inerte que brilla rojo-anaranjado al electrificarse."],
  [11, "Sodio", "Un metal blando plateado tan reactivo que explota en agua."],
  [12, "Magnesio", "Un metal ligero que arde con un destello blanco cegador."],
  [13, "Aluminio", "Un metal ligero y resistente a la corrosión, infinitamente reciclable."],
  [14, "Silicio", "El semiconductor que impulsa la era digital."],
  [15, "Fósforo", "Un elemento luminiscente vital para el ADN, los huesos y la energía."],
  [16, "Azufre", "Un no metal amarillo famoso por su olor a huevo podrido."],
  [17, "Cloro", "Un gas verde sofocante que es un potente desinfectante."],
  [18, "Argón", "El gas noble más abundante en la atmósfera terrestre."],
  [19, "Potasio", "Un metal reactivo que mantiene latiendo tu corazón."],
  [20, "Calcio", "El metal estructural de huesos, dientes y conchas marinas."],
  [21, "Escandio", "Un metal de transición ligero y raro usado en aeronáutica."],
  [22, "Titanio", "Un metal súper fuerte, ligero e inoxidable."],
  [23, "Vanadio", "Un metal de transición duro con compuestos bellamente coloreados."],
  [24, "Cromo", "Un metal duro y brillante famoso por su acabado espejo."],
  [25, "Manganeso", "Un metal quebradizo esencial para endurecer el acero."],
  [26, "Hierro", "El metal más usado de la historia y el núcleo de la Tierra."],
  [27, "Cobalto", "Un metal magnético que pinta el mundo de azul profundo."],
  [28, "Níquel", "Un metal resistente a la corrosión que acuña monedas."],
  [29, "Cobre", "El metal rojizo que cablea el mundo moderno."],
  [30, "Zinc", "Un metal azulado que se sacrifica para detener el óxido."],
  [31, "Galio", "Un metal que se derrite con el calor de tu mano."],
  [32, "Germanio", "Un semiconductor quebradizo que ayudó a lanzar la electrónica."],
  [33, "Arsénico", "Un veneno infame que también es un semiconductor útil."],
  [34, "Selenio", "Un oligoelemento esencial para la vida pero tóxico en exceso."],
  [35, "Bromo", "Uno de los dos elementos líquidos a temperatura ambiente."],
  [36, "Kriptón", "Un gas noble que a veces rompe su regla de no reaccionar."],
  [37, "Rubidio", "Un metal blando superreactivo usado en relojes de precisión."],
  [38, "Estroncio", "Un metal que pinta los fuegos artificiales de rojo carmesí."],
  [39, "Itrio", "Un metal de transición clave para colores rojos y láseres."],
  [40, "Circonio", "Un metal inoxidable que adora los reactores nucleares."],
  [41, "Niobio", "Un metal superconductor para los mayores imanes del mundo."],
  [42, "Molibdeno", "Un metal de alto punto de fusión que endurece el acero."],
  [43, "Tecnecio", "El primer elemento fabricado artificialmente — todos es radiactivo."],
  [44, "Rutenio", "Un metal duro y raro del grupo del platino."],
  [45, "Rodio", "Uno de los metales más raros y caros de la Tierra."],
  [46, "Paladio", "Un metal que absorbe enormes cantidades de gas hidrógeno."],
  [47, "Plata", "El mejor conductor eléctrico y el metal más brillante."],
  [48, "Cadmio", "Un metal tóxico usado en pigmentos y baterías."],
  [49, "Indio", "Un metal blando del que dependen las pantallas táctiles."],
  [50, "Estaño", "Un metal resistente a la corrosión usado desde la Edad del Bronce."],
  [51, "Antimonio", "Un metaloide quebradizo usado desde la antigüedad."],
  [52, "Teluro", "Un metaloide raro que hace eficientes los paneles solares."],
  [53, "Yodo", "Un halógeno púrpura sublimable vital para tu tiroides."],
  [54, "Xenón", "Un gas noble pesado que produce destellos brillantes."],
  [55, "Cesio", "Un metal ultrarreactivo que define el segundo."],
  [56, "Bario", "Un metal pesado cuyos compuestos brillan en verde intenso."],
  [57, "Lantano", "El primer lantánido, nombrado por el griego «estar oculto»."],
  [58, "Cerio", "El elemento de tierras raras más abundante."],
  [59, "Praseodimio", "Un lantánido verde que fortalece los imanes de tierras raras."],
  [60, "Neodimio", "El elemento detrás de los imanes más fuertes del mundo."],
  [61, "Prometio", "Un lantánido radiactivo que brilla débilmente en la oscuridad."],
  [62, "Samario", "Un lantánido usado en imanes resistentes al calor."],
  [63, "Europio", "Una tierra rara que brilla rojo y azul en pantallas."],
  [64, "Gadolinio", "Una tierra rara magnética usada en resonancias magnéticas."],
  [65, "Terbio", "Una tierra rara de brillo verde para pantallas vívidas."],
  [66, "Disprosio", "Un lantánido que mantiene los imanes operando en caliente."],
  [67, "Holmio", "El elemento con la personalidad magnética más fuerte."],
  [68, "Erbio", "Una tierra rara rosa que amplifica señales de internet."],
  [69, "Tulio", "El lantánido estable más raro."],
  [70, "Iterbio", "Una tierra rara blanda usada en los relojes más precisos."],
  [71, "Lutecio", "El lantánido más denso y más duro."],
  [72, "Hafnio", "Un metal inoxidable que absorbe neutrones."],
  [73, "Tántalo", "Un metal duro y biocompatible vital para la electrónica."],
  [74, "Wolframio", "El metal con el punto de fusión más alto de todos."],
  [75, "Renio", "Uno de los metales más raros y resistentes al calor."],
  [76, "Osmio", "El elemento natural más denso que existe."],
  [77, "Iridio", "El metal más resistente a la corrosión que se conoce."],
  [78, "Platino", "Un metal catalizador precioso y poco reactivo."],
  [79, "Oro", "El símbolo atemporal de la riqueza y un conductor soberbio."],
  [80, "Mercurio", "El único metal líquido a temperatura ambiente."],
  [81, "Talio", "Un metal pesado blando y altamente tóxico."],
  [82, "Plomo", "Un metal denso y blando usado desde la antigüedad."],
  [83, "Bismuto", "Un metal quebradizo que forma cristales arcoíris deslumbrantes."],
  [84, "Polonio", "Un metal intensamente radiactivo descubierto por Marie Curie."],
  [85, "Astato", "El elemento natural más raro de la Tierra."],
  [86, "Radón", "Un gas noble radiactivo que emana del suelo."],
  [87, "Francio", "Un metal alcalino intensamente radiactivo."],
  [88, "Radio", "Un metal radiactivo luminoso descubierto por los Curie."],
  [89, "Actinio", "Un metal radiactivo luminoso que abre los actínidos."],
  [90, "Torio", "Un metal radiactivo considerado para reactores de nueva generación."],
  [91, "Protactinio", "Un actínido raro, denso y radiactivo."],
  [92, "Uranio", "El metal pesado que alimenta reactores y armas nucleares."],
  [93, "Neptunio", "El primer elemento transuránico sintético."],
  [94, "Plutonio", "Un metal fisible en el corazón de la energía y armas nucleares."],
  [95, "Americio", "Un actínido sintético oculto en detectores de humo domésticos."],
  [96, "Curio", "Un metal radiactivo luminoso nombrado por Marie Curie."],
  [97, "Berkelio", "Un actínido sintético nombrado por Berkeley, California."],
  [98, "Californio", "Una potente fuente de neutrones pequeña y portátil."],
  [99, "Einstenio", "Un elemento sintético nacido en el primer ensayo de bomba H."],
  [100, "Fermio", "El elemento más pesado que puede formarse por captura de neutrones."],
  [101, "Mendelevio", "Un actínido sintético nombrado por el padre de la tabla periódica."],
  [102, "Nobelio", "Un actínido sintético de vida corta."],
  [103, "Laurencio", "El último actínido, nombrado por el inventor del ciclotrón Ernest Lawrence."],
  [104, "Rutherfordio", "El primer elemento transactínido «superpesado»."],
  [105, "Dubnio", "Un metal de transición sintético superpesado."],
  [106, "Seaborgio", "Un elemento superpesado nombrado por un científico entonces vivo."],
  [107, "Bohrio", "Un metal superpesado sintético."],
  [108, "Hassio", "Un elemento superpesado que se predice similar al osmio."],
  [109, "Meitnerio", "Un elemento sintético nombrado por la física Lise Meitner."],
  [110, "Darmstadtio", "Un elemento sintético superpesado."],
  [111, "Roentgenio", "Un elemento sintético predicho similar al oro."],
  [112, "Copernicio", "Un elemento superpesado que podría comportarse como gas noble."],
  [113, "Nihonio", "El primer elemento descubierto en Asia."],
  [114, "Flerovio", "Un elemento superpesado que podría ser un metal volátil."],
  [115, "Moscovio", "Un elemento sintético superpesado."],
  [116, "Livermorio", "Un elemento superpesado nombrado por un laboratorio de California."],
  [117, "Teneso", "El segundo elemento más pesado conocido, un halógeno sintético."],
  [118, "Oganesón", "El elemento más pesado jamás creado — un gas noble sintético."],
];

// ---------------------------------------------------------------------------
// French (fr) — Français
// ---------------------------------------------------------------------------
const FR: readonly Tuple[] = [
  [1, "Hydrogène", "L'élément le plus léger et le plus abondant de l'univers."],
  [2, "Hélium", "Un gaz noble superléger qui refuse de réagir."],
  [3, "Lithium", "Le métal le plus léger, assez tendre pour être coupé au couteau."],
  [4, "Béryllium", "Un métal léger et rigide qui est étonnamment toxique."],
  [5, "Bore", "Un métalloïde tenace qui aime se lier à l'oxygène."],
  [6, "Carbone", "L'élément de la vie — il construit tous les êtres vivants."],
  [7, "Azote", "Le gaz qui compose 78% de l'air que vous respirez."],
  [8, "Oxygène", "Le souffle de la vie et le champion de la combustion."],
  [9, "Fluor", "L'élément le plus réactif et électronégatif de tous."],
  [10, "Néon", "Un gaz inerte qui brille rouge-orange lorsqu'il est électrifié."],
  [11, "Sodium", "Un métal mou et argenté si réactif qu'il explose dans l'eau."],
  [12, "Magnésium", "Un métal léger qui brûle d'une lumière blanche éblouissante."],
  [13, "Aluminium", "Un métal léger et inoxydable, infiniment recyclable."],
  [14, "Silicium", "Le semi-conducteur qui alimente l'ère numérique."],
  [15, "Phosphore", "Un élément lumineux vital pour l'ADN, les os et l'énergie."],
  [16, "Soufre", "Un non-métal jaune célèbre pour son odeur d'œuf pourri."],
  [17, "Chlore", "Un gaz vert étouffant qui est un puissant désinfectant."],
  [18, "Argon", "Le gaz noble le plus abondant dans l'atmosphère terrestre."],
  [19, "Potassium", "Un métal réactif qui maintient le battement de votre cœur."],
  [20, "Calcium", "Le métal structurel des os, des dents et des coquillages."],
  [21, "Scandium", "Un métal de transition léger et rare utilisé en aéronautique."],
  [22, "Titane", "Un métal super-solide, léger et inoxydable."],
  [23, "Vanadium", "Un métal de transition dur aux composés magnifiquement colorés."],
  [24, "Chrome", "Un métal dur et brillant célèbre pour son fini miroir."],
  [25, "Manganèse", "Un métal fragile essentiel pour tremper l'acier."],
  [26, "Fer", "Le métal le plus utilisé de l'histoire et le cœur de la Terre."],
  [27, "Cobalt", "Un métal magnétique qui peint le monde en bleu profond."],
  [28, "Nickel", "Un métal résistant à la corrosion qui fabrique des pièces."],
  [29, "Cuivre", "Le métal rougeâtre qui câble le monde moderne."],
  [30, "Zinc", "Un métal bleuté qui se sacrifie pour stopper la rouille."],
  [31, "Gallium", "Un métal qui fond dans la chaleur de votre main."],
  [32, "Germanium", "Un semi-conducteur fragile qui a lancé l'électronique."],
  [33, "Arsenic", "Un poison notoire qui est aussi un semi-conducteur utile."],
  [34, "Sélénium", "Un oligo-élément vital mais toxique à haute dose."],
  [35, "Brome", "L'un des deux éléments liquides à température ambiante."],
  [36, "Krypton", "Un gaz noble qui parfois enfreint sa règle de non-réaction."],
  [37, "Rubidium", "Un métal mou hyper-réactif utilisé dans les horloges de précision."],
  [38, "Strontium", "Un métal qui colore les feux d'artifice en rouge cramoisi."],
  [39, "Yttrium", "Un métal de transition clé pour le rouge et les lasers."],
  [40, "Zirconium", "Un métal inoxydable qui affectionne les réacteurs nucléaires."],
  [41, "Niobium", "Un métal supraconducteur pour les plus grands aimants du monde."],
  [42, "Molybdène", "Un métal à haut point de fusion qui durcit l'acier."],
  [43, "Technétium", "Le premier élément artificiel — entièrement radioactif."],
  [44, "Ruthénium", "Un métal dur et rare du groupe du platine."],
  [45, "Rhodium", "L'un des métaux les plus rares et chers de la Terre."],
  [46, "Palladium", "Un métal qui absorbe d'énormes quantités d'hydrogène."],
  [47, "Argent", "Le meilleur conducteur électrique et le métal le plus brillant."],
  [48, "Cadmium", "Un métal toxique utilisé dans les pigments et batteries."],
  [49, "Indium", "Un métal mou dont dépend le monde des écrans tactiles."],
  [50, "Étain", "Un métal résistant à la corrosion utilisé depuis l'Âge du bronze."],
  [51, "Antimoine", "Un métalloïde fragile utilisé depuis l'Antiquité."],
  [52, "Tellure", "Un métalloïde rare qui rend les panneaux solaires efficaces."],
  [53, "Iode", "Un halogène violet sublimable vital pour la thyroïde."],
  [54, "Xénon", "Un gaz noble lourd qui produit des éclats brillants."],
  [55, "Césium", "Un métal ultra-réactif qui définit la seconde."],
  [56, "Baryum", "Un métal lourd dont les composés brillent en vert vif."],
  [57, "Lanthane", "Le premier lanthanide, nommé du grec « être caché »."],
  [58, "Cérium", "L'élément de terres rares le plus abondant."],
  [59, "Praséodyme", "Un lanthanide vert qui renforce les aimants de terres rares."],
  [60, "Néodyme", "L'élément derrière les aimants les plus puissants du monde."],
  [61, "Prométhium", "Un lanthanide radioactif qui luit faiblement dans l'obscurité."],
  [62, "Samarium", "Un lanthanide utilisé dans les aimants résistants à la chaleur."],
  [63, "Europium", "Une terre rare qui brille en rouge et bleu dans les écrans."],
  [64, "Gadolinium", "Une terre rare magnétique utilisée dans les IRM."],
  [65, "Terbium", "Une terre rare à éclat vert pour des écrans vifs."],
  [66, "Dysprosium", "Un lanthanide qui garde les aimants efficaces à chaud."],
  [67, "Holmium", "L'élément au caractère magnétique le plus fort."],
  [68, "Erbium", "Une terre rare rose qui amplifie les signaux internet."],
  [69, "Thulium", "Le lanthanide stable le plus rare."],
  [70, "Ytterbium", "Une terre rare molle utilisée dans les horloges les plus précises."],
  [71, "Lutécium", "Le lanthanide le plus dense et le plus dur."],
  [72, "Hafnium", "Un métal inoxydable qui absorbe les neutrons."],
  [73, "Tantale", "Un métal dur et biocompatible vital pour l'électronique."],
  [74, "Tungstène", "Le métal au point de fusion le plus élevé de tous."],
  [75, "Rhénium", "L'un des métaux les plus rares et résistants à la chaleur."],
  [76, "Osmium", "L'élément naturel le plus dense qui soit."],
  [77, "Iridium", "Le métal le plus résistant à la corrosion connu."],
  [78, "Platine", "Un métal catalyseur précieux et peu réactif."],
  [79, "Or", "Le symbole intemporel de la richesse et un excellent conducteur."],
  [80, "Mercure", "Le seul métal liquide à température ambiante."],
  [81, "Thallium", "Un métal lourd mou et hautement toxique."],
  [82, "Plomb", "Un métal dense et mou utilisé depuis l'Antiquité."],
  [83, "Bismuth", "Un métal fragile qui forme des cristaux arc-en-ciel éblouissants."],
  [84, "Polonium", "Un métal intensément radioactif découvert par Marie Curie."],
  [85, "Astate", "L'élément naturel le plus rare sur Terre."],
  [86, "Radon", "Un gaz noble radioactif qui suinte du sol."],
  [87, "Francium", "Un métal alcalin intensément radioactif."],
  [88, "Radium", "Un métal radioactif lumineux découvert par les Curie."],
  [89, "Actinium", "Un métal radioactif lumineux qui ouvre les actinides."],
  [90, "Thorium", "Un métal radioactif envisagé pour les réacteurs nouvelle génération."],
  [91, "Protactinium", "Un actinide rare, dense et radioactif."],
  [92, "Uranium", "Le métal lourd qui alimente réacteurs et armes nucléaires."],
  [93, "Neptunium", "Le premier élément transuranien synthétique."],
  [94, "Plutonium", "Un métal fissile au cœur de l'énergie et des armes nucléaires."],
  [95, "Américium", "Un actinide synthétique caché dans les détecteurs de fumée."],
  [96, "Curium", "Un métal radioactif lumineux nommé d'après Marie Curie."],
  [97, "Berkélium", "Un actinide synthétique nommé d'après Berkeley, Californie."],
  [98, "Californium", "Une puissante source de neutrons compacte et portable."],
  [99, "Einsteinium", "Un élément synthétique né du premier essai de bombe H."],
  [100, "Fermium", "L'élément le plus lourd formable par capture de neutrons."],
  [101, "Mendelévium", "Un actinide synthétique nommé d'après le père du tableau périodique."],
  [102, "Nobélium", "Un actinide synthétique à courte durée de vie."],
  [103, "Lawrencium", "Le dernier actinide, nommé d'après l'inventeur du cyclotron Ernest Lawrence."],
  [104, "Rutherfordium", "Le premier élément transactinide « superlourd »."],
  [105, "Dubnium", "Un métal de transition synthétique superlourd."],
  [106, "Seaborgium", "Un élément superlourd nommé d'après un scientifique alors vivant."],
  [107, "Bohrium", "Un métal superlourd synthétique."],
  [108, "Hassium", "Un élément superlourd prédit semblable à l'osmium."],
  [109, "Meitnérium", "Un élément synthétique nommé d'après la physicienne Lise Meitner."],
  [110, "Darmstadtium", "Un élément synthétique superlourd."],
  [111, "Roentgenium", "Un élément synthétique prédit semblable à l'or."],
  [112, "Copernicium", "Un élément superlourd qui pourrait se comporter comme un gaz noble."],
  [113, "Nihonium", "Le premier élément découvert en Asie."],
  [114, "Flérovium", "Un élément superlourd qui pourrait être un métal volatil."],
  [115, "Moscovium", "Un élément synthétique superlourd."],
  [116, "Livermorium", "Un élément superlourd nommé d'après un laboratoire californien."],
  [117, "Tennesse", "Le deuxième élément le plus lourd connu, un halogène synthétique."],
  [118, "Oganesson", "L'élément le plus lourd jamais créé — un gaz noble synthétique."],
];

// ---------------------------------------------------------------------------
// Assemble records. The `en` maps stay empty: getters fall back to
// `getElement(z)` from `@/lib/chem/elements` for the English locale.
// ---------------------------------------------------------------------------
const hiPair = buildPair(HI);
const esPair = buildPair(ES);
const frPair = buildPair(FR);

// Only en/hi/es/fr have element-name translations; every other locale falls
// back through the getters below, hence Partial.
export const ELEMENT_NAMES: Partial<Record<Locale, Record<number, string>>> = {
  en: {},
  hi: hiPair.names,
  es: esPair.names,
  fr: frPair.names,
};

export const ELEMENT_SUMMARIES: Partial<Record<Locale, Record<number, string>>> = {
  en: {},
  hi: hiPair.sums,
  es: esPair.sums,
  fr: frPair.sums,
};

/**
 * Returns the element name in the requested locale.
 * Falls back to the English `name` from `@/lib/chem/elements` when the
 * locale is "en" or when no translation is registered for that locale/z.
 */
export function getElementName(z: number, locale: Locale): string {
  if (locale !== "en") {
    const v = ELEMENT_NAMES[locale]?.[z];
    if (v) return v;
  }
  return getElement(z)?.name ?? `Element ${z}`;
}

/**
 * Returns a one-sentence element summary in the requested locale.
 * Falls back to the English `summary` from `@/lib/chem/elements` when the
 * locale is "en" or when no translation is registered for that locale/z.
 */
export function getElementSummary(z: number, locale: Locale): string {
  if (locale !== "en") {
    const v = ELEMENT_SUMMARIES[locale]?.[z];
    if (v) return v;
  }
  return getElement(z)?.summary ?? "";
}
