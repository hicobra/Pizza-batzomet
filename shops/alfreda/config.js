/* =====================================================================
   config.js — פיצה אלפרדה, מגדל העמק (אתר הדגמה).
   התפריט והמחירים מתוך התפריט המודפס של החנות.
   מה שלא מופיע בתפריט וסומן כאן "לדוגמה" – לאימות מול בעל העסק.
   ===================================================================== */

// מספר וואטסאפ (רלוונטי רק אם ordering.via = "whatsapp").
const WHATSAPP_NUMBER = "972500000000";

const P = "assets/img/"; // קיצור לנתיב התמונות

const CONFIG = {
  shop: {
    name: "פיצה אלפרדה",
    address: "הזית 1, מגדל העמק",
    phone: "04-845-8040",
    kosher: "כשר למהדרין",
    headline: "פיצה מהעמק <em>אל&nbsp;הלב</em>",
    tagline: "פיצות, קלצונה, פסטות, מוקפצים ומאפים, חם מהתנור. משלוחים במגדל העמק והסביבה.",
    description: "פיצה אלפרדה, מגדל העמק – פיצות, קלצונה, פסטות ומאפים. הזמנה אונליין (דמו).",
    deliveryLead: "משלוחים במגדל העמק והסביבה. מינימום הזמנה ודמי משלוח לפי אזור.",
    currency: "₪",
    lat: 32.676,
    lng: 35.241,
    timeZone: "Asia/Jerusalem",
  },

  // שעות: א׳–ה׳ לפי גוגל. שישי ומוצ״ש לא ידועים – לאימות.
  hours: {
    weekdays: { days: [0, 1, 2, 3, 4], open: "11:00", close: "23:30" },
    rows: [
      { label: "ראשון–חמישי", value: "11:00–23:30" },
      { label: "שישי ומוצאי שבת", value: "לפי עדכון החנות" },
    ],
  },

  menu: [
    {
      id: "pizzas",
      title: "פיצות",
      type: "pizza",
      sizeLabels: { personal: "אישית", family: "משפחתית" },
      sub: "מחיר אישית / משפחתית. כל תוספת 5 ₪.",
      // בתפריט: "כל תוספת: 5 שקלים". רשימת התוספות לדוגמה (מתוך המרכיבים שבתפריט).
      toppingTiers: [
        {
          id: "all",
          title: "תוספות",
          personal: 5,
          family: 5,
          options: ["זיתים ירוקים", "זיתים שחורים", "עגבניה", "בצל", "תירס", "פטריות", "פלפל חריף", "טונה", "בולגרית", "חצילים"],
        },
      ],
      items: [
        { id: "regular", name: "פיצה רגילה", desc: "רוטב פיצה, גבינה ומוצרלה", personal: 25, family: 40, img: P + "pizzas-classic.jpg" },
        { id: "greek", name: "פיצה יוונית", desc: "רוטב פיצה, צהובה, בולגרית, עגבניה וזיתים שחורים", personal: 25, family: 45, img: P + "pizzas-med.jpg" },
        { id: "cream", name: "פיצה מוקרמת", desc: "רוטב שמנת פטריות וצהובה", personal: 30, family: 50, img: P + "pizzas-alfredo.jpg" },
        { id: "pesto", name: "פיצה פסטו", desc: "רוטב פסטו, צהובה ובולגרית", personal: 25, family: 45, img: P + "pizzas-pesto.jpg" },
        { id: "alfreda", name: "פיצה אלפרדה", desc: "רוטב פיצה, צהובה, בולגרית, פלפל חריף וזעתר", personal: 25, family: 45, img: P + "pizzas-house.jpg" },
        { id: "garlic", name: "פיצה שום", desc: "חמאת שום, בולגרית, זעתר", personal: 25, family: 40, img: P + "breads-gfgarlic.jpg" },
        { id: "gf", name: "פיצה ללא גלוטן", price: 35, img: P + "pizzas-gf.jpg" },
      ],
    },
    {
      id: "calzone",
      layout: "list", // בלי תמונות בינתיים – להחלפה כשיהיו צילומים של החנות
      title: "קלצונה",
      iconAs: "pizzas",
      type: "simple",
      sizeLabels: { personal: "אישית", family: "משפחתית" },
      sub: "מחיר אישית / משפחתית.",
      items: [
        { id: "dairy", name: "קלצונה חלבי", desc: "חמאת שום, שמנת, זיתים ירוקים, עגבניה, בולגרית וצהובה", personal: 25, family: 40 },
        { id: "tuna", name: "קלצונה טונה", desc: "רוטב פיצה, צהובה, טונה, תירס וזיתים ירוקים", personal: 25, family: 40 },
        { id: "greek", name: "קלצונה יווני", desc: "רוטב פיצה, צהובה, בולגרית, עגבניה, זיתים שחורים", personal: 25, family: 40 },
        { id: "eggplant", name: "קלצונה חצילים", desc: "רוטב פסטו, חצילים, ביצה קשה, בולגרית, עגבניה וזיתים שחורים", personal: 25, family: 40 },
        { id: "alfredo", name: "קלצונה אלפרדו", desc: "חמאת שום, גבינות, פסטו, פלפל חריף, פטריות, תירס, זיתים ובצל", personal: 25, family: 50 },
      ],
    },
    {
      id: "pasta",
      title: "פסטות",
      type: "pasta",
      sub: "לבחירה: סוג הפסטה. אפשרות להקרמה.",
      pastaTypes: [
        { id: "spaghetti", name: "ספגטי", extra: 0 },
        { id: "penne", name: "פנה", extra: 0 },
        { id: "fettuccine", name: "פטוצ'יני", extra: 0 },
        { id: "gnocchi", name: "ניוקי", extra: 0 },
        { id: "rav-sweetpotato", name: "רביולי בטטה", extra: 0 },
        { id: "rav-cheese", name: "רביולי גבינה", extra: 0 },
        { id: "rav-chestnut", name: "רביולי ערמונים", extra: 0 },
      ],
      addons: [{ id: "gratin", name: "הקרמה", price: 10 }],
      items: [
        { id: "cream", name: "פסטה שמנת", desc: "שמנת פטריות", price: 40, img: P + "pasta-mushroom.jpg" },
        { id: "rose", name: "פסטה רוזה", desc: "רוטב עגבניות ושמנת פטריות, עשיר בטעמים", price: 40, img: P + "pasta-rose.jpg" },
        { id: "tomato", name: "פסטה עגבניות", desc: "רוטב עגבניות קלאסי", price: 40, img: P + "pasta-tomato.jpg" },
        { id: "pesto", name: "פסטה פסטו", desc: "רוטב שמנת פטריות ופסטו", price: 40, img: P + "pasta-pestocream.jpg" },
        { id: "alfredo", name: "פסטה אלפרדו", desc: "רוטב עגבניות, פלפל חריף, בולגרית", price: 40, img: P + "pasta-confit.jpg" },
      ],
    },
    {
      id: "salads",
      title: "סלטים",
      type: "simple",
      sub: "הסלטים מגיעים בליווי רטבים ולחם שום במתנה.",
      items: [
        { id: "greek", name: "סלט יווני", desc: "מלפפון, עגבניה, חסה, שרי, בולגרית וזיתים שחורים", price: 40, img: P + "salads-greek.jpg" },
        { id: "toast", name: "סלט טוסט", desc: "מלפפון, עגבניה, חסה, שרי, בצל, זיתים, ויניגרט, טוסט ובולגרית", price: 40 },
        { id: "halloumi", name: "סלט חלומי", desc: "מלפפון, עגבניה, חסה, שרי, פטריות, אגוזי מלך וגבינת חלומי", price: 40 },
        { id: "nicoise", name: "סלט ניסואז", desc: "מלפפון, עגבניה, חסה, שרי, טונה, ביצה קשה, תירס וזיתים", price: 40, img: P + "salads-tuna.jpg" },
      ],
    },
    {
      id: "sandwiches",
      layout: "list", // בלי תמונות בינתיים – להחלפה כשיהיו צילומים של החנות
      title: "כריכים",
      iconAs: "breads",
      type: "pasta", // פריט עם "סוג" לבחירה: כאן סוג הלחם
      typeLabel: "סוג הלחם",
      priceFrom: true,
      sub: "לבחירה: טוסט 30 ₪ · בגט 35 ₪ · פוקצ'ה 40 ₪.",
      // בתפריט שלושה מחירים לכל כריך: פוקצ'ה 40 / (האמצעי, 35) / טוסט 30. שם האמצעי לא קריא בצילום – "בגט" לאימות.
      pastaTypes: [
        { id: "toast", name: "טוסט", extra: 0 },
        { id: "baguette", name: "בגט", extra: 5 },
        { id: "focaccia", name: "פוקצ'ה", extra: 10 },
      ],
      items: [
        { id: "dairy", name: "כריך חלבי", desc: "חמאת שום, שמנת, זיתים ירוקים, עגבניה, בולגרית וצהובה", price: 30 },
        { id: "tuna", name: "כריך טונה", desc: "רוטב פיצה, צהובה, טונה, תירס וזיתים ירוקים", price: 30 },
        { id: "greek", name: "כריך יווני", desc: "רוטב פיצה, צהובה, בולגרית, עגבניה, זיתים שחורים", price: 30 },
        { id: "eggplant", name: "כריך חצילים", desc: "רוטב פסטו, חצילים, ביצה קשה, בולגרית, עגבניה וזיתים שחורים", price: 30 },
        { id: "alfreda", name: "כריך אלפרדה", desc: "חמאת שום, גבינות, פסטו, פלפל חריף, פטריות, תירס, זיתים ובצל", price: 30 },
      ],
    },
    {
      id: "stirfry",
      title: "מוקפצים",
      iconAs: "salads",
      type: "pasta", // בלי "סוג", רק תוספת
      sub: "אפשר להוסיף גבינת חלומי.",
      addons: [{ id: "halloumi", name: "גבינת חלומי", price: 10 }],
      items: [
        { id: "veg", name: "מוקפץ ירקות", desc: "בצל, פלפל, גזר, פטריות, תירס, כרוב לבן וכרוב סגול", price: 40 },
        { id: "alfreda", name: "מוקפץ אלפרדה", desc: "פטריות, בצל, גמבה, גזר ונבטים סינים", price: 40 },
        { id: "homefries", name: "הום פרייז", desc: "קוביות תפו\"א מוקפצות בצ'ילי מתוק ושומשום", price: 35 },
        { id: "gnocchi", name: "ניוקי מוקפץ פיקנטי", desc: "ניוקי תפו\"א, פלפל חריף, גמבה, בצל, פטריות ברוטב סויה צ'ילי", price: 40 },
      ],
    },
    {
      id: "pastries",
      layout: "list", // בלי תמונות בינתיים – להחלפה כשיהיו צילומים של החנות
      title: "מאפים",
      iconAs: "breads",
      type: "simple",
      sizeLabels: { personal: "אישי", family: "משפחתי" },
      sub: "המאפים מוגשים בליווי רוטב שום, אלף האיים וחריף.",
      items: [
        { id: "ziva", name: "זיווה", desc: "צהובה ובולגרית, בליווי רסק עגבניות, מלפפון חמוץ, ביצה קשה וחריף", price: 30 },
        { id: "zivapizza", name: "זיווה פיצה", desc: "רוטב פיצה, צהובה וזיתים", price: 30 },
        { id: "malawach", name: "מלוואח", desc: "בליווי רסק עגבניות, מלפפון חמוץ, ביצה קשה וחריף", price: 30 },
        { id: "malawachpizza", name: "מלוואח פיצה", desc: "רוטב פיצה וצהובה", price: 30 },
        { id: "garlicroll", name: "גליל שום", personal: 30, family: 45 },
        { id: "pizzaroll", name: "גליל פיצה", personal: 30, family: 45 },
        { id: "creamroll", name: "גליל שמנת", personal: 30, family: 45 },
        { id: "opentoast", name: "טוסט פתוח", personal: 40, family: 45 },
        { id: "knots", name: "שושני שום", price: 45 },
      ],
    },
    {
      id: "desserts",
      layout: "list", // בלי תמונות בינתיים – להחלפה כשיהיו צילומים של החנות
      title: "קינוחים",
      type: "simple",
      sizeLabels: { personal: "אישי", family: "משפחתי" },
      items: [
        { id: "nutella", name: "גליל נוטלה", personal: 30, family: 45 },
        { id: "zivachoc", name: "זיווה שוקולד", price: 30 },
      ],
    },
    {
      id: "drinks",
      title: "שתייה",
      type: "simple",
      compact: true,
      thumbs: true,
      // בתפריט: מים 8, פחיות 10, שתייה גדולה 15. סוגי המשקאות לדוגמה.
      items: [
        { id: "water", name: "מים", price: 8 },
        { id: "can-cola", name: "פחית קולה", price: 10 },
        { id: "can-zero", name: "פחית זירו", price: 10 },
        { id: "can-sprite", name: "פחית ספרייט", price: 10 },
        { id: "can-fanta", name: "פחית פנטה", price: 10 },
        { id: "big-cola", name: "קולה – בקבוק גדול", price: 15, img: P + "drinks-cola1l.jpg" },
        { id: "big-zero", name: "זירו – בקבוק גדול", price: 15, img: P + "drinks-zero1l.jpg" },
      ],
    },
  ],

  // מבצעים מהתפריט. ההנחה מחושבת אוטומטית בסל (על מחיר הבסיס; תוספות בתשלום רגיל).
  // "משפחתיות" – הנחה שלנו לפי המחירים (שתי אישיות עולות 50 ₪); לאימות.
  combos: [
    { id: "p2", title: "שתי פיצות", price: 70, desc: "שתי פיצות משפחתיות לבחירה", slots: [{ cat: "pizzas", size: "family" }, { cat: "pizzas", size: "family" }] },
    { id: "p3", title: "שלוש פיצות", price: 110, desc: "שלוש פיצות משפחתיות לבחירה", slots: [{ cat: "pizzas", size: "family" }, { cat: "pizzas", size: "family" }, { cat: "pizzas", size: "family" }] },
    { id: "meal", title: "סלט, פיצה ופסטה", price: 120, desc: "סלט, פיצה משפחתית ופסטה לבחירה", slots: [{ cat: "salads" }, { cat: "pizzas", size: "family" }, { cat: "pasta" }] },
  ],

  // אזורי משלוח. בתפריט: "משלוחים מגדל העמק והסביבה". הסכומים לדוגמה – בעל העסק מעדכן במסך הניהול.
  deliveryAreas: [
    { town: "מגדל העמק", min: 50, fee: 10, freeOver: null },
    { town: "יישובי הסביבה", min: 100, fee: 20, freeOver: null },
  ],

  pickup: { label: "איסוף עצמי", note: "ללא דמי משלוח וללא מינימום. איסוף מהזית 1, מגדל העמק." },

  addressField: { placeholder: "רחוב, מספר בית, קומה ודירה", hint: "", missing: "נא למלא כתובת למשלוח" },

  payment: [
    { id: "cash", label: "מזומן" },
    { id: "bit", label: "ביט" },
  ],

  ordering: { via: "site" },

  // אתר הדגמה: פס עליון שמבהיר שזו הצעה, והזמנות מתקבלות בכל שעה כדי שאפשר יהיה לנסות.
  demo: {
    alwaysOpen: true,
    banner: "הדגמה בלבד · הצעה לאתר הזמנות עבור פיצה אלפרדה. הזמנות מכאן לא מגיעות לחנות.",
  },

  kitchen: {
    pin: "1234",
    etaDelivery: 40,
    etaPickup: 25,
    warnAfterMin: 20,
    lateAfterMin: 35,
    sampleAddresses: ["הזית 12, קומה 2", "הגפן 4, דירה 7", "הרימון 9", "האלה 21, כניסה ב׳", "הנרקיס 3"],
    demoCats: ["calzone", "pasta", "salads", "pastries", "desserts", "drinks"],
  },
};
