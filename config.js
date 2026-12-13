/* =====================================================================
   config.js — כל הנתונים של החנות במקום אחד.
   כדי להתאים לחנות אחרת: מחליפים את הקובץ הזה בלבד.
   ===================================================================== */

// ---------------------------------------------------------------------
// מספר הוואטסאפ שאליו נשלחת ההזמנה (בפורמט בינלאומי, ללא + וללא רווחים).
// לדמו: המספר של המציג. לאתר אמיתי: מספר החנות (97226239135).
// ---------------------------------------------------------------------
const WHATSAPP_NUMBER = "972500000000"; // TODO: החלף למספר שלך לפני הדמו

const CONFIG = {
  shop: {
    name: "פיצה בצומת",
    address: "צומת גבעת אסף / כביש 60",
    phone: "02-623-9135",
    kosher: "כשר למהדרין (מטה בנימין)",
    headline: "פיצה חמה מהצומת, <em>עד הדלת</em>", // כותרת ראשית (מותר <em> להדגשה)
    tagline: "פיצה, לחם שום ופסטה. משלוחים ליישובי בנימין ולבסיסים הסמוכים.",
    currency: "₪",
    // מיקום לחישוב שקיעה (מוצאי שבת). גבעת אסף בקירוב.
    lat: 31.93,
    lng: 35.25,
    timeZone: "Asia/Jerusalem",
  },

  // שעות פתיחה. weekday: 0=ראשון ... 6=שבת.
  hours: {
    weekdays: { days: [0, 1, 2, 3, 4], open: "11:30", close: "23:30", label: "א׳–ה׳ 11:30–23:30" },
    friday: { closed: true, label: "שישי: סגור" },
    motzeiShabbat: {
      // נפתח X דקות אחרי צאת השבת, עד שעת הסגירה.
      opensMinutesAfterShabbatEnds: 30,
      // צאת השבת = שקיעה + X דקות (מנהג ירושלים ~40 דק׳).
      shabbatEndsMinutesAfterSunset: 40,
      close: "23:30",
      label: "מוצ״ש: מחצי שעה אחרי צאת השבת עד 23:30",
    },
  },

  // תפריט. כל קטגוריה: id, title, icon, type, items.
  // type: "pizza" | "bread" | "pasta" | "simple"
  menu: [
    {
      id: "pizzas",
      title: "פיצות",
      icon: "🍕",
      type: "pizza",
      sizeLabels: { personal: "אישית", family: "משפחתית" },
      toppingTiers: [
        {
          id: "basic",
          title: "תוספות רגילות",
          personal: 3,
          family: 6,
          options: ["זיתים ירוקים", "עגבניות", "בצל", "תירס", "פלפל חריף", "פסטו"],
        },
        {
          id: "premium",
          title: "תוספות פרימיום",
          personal: 5,
          family: 10,
          options: [
            "זיתי קלמטה", "פלפל קלוי", "טונה", "חציל מטוגן", "בולגרית",
            "קוביות בטטה", "אקסטרה גבינה", "פטריות טריות", "שום קונפי", "עגבניות שרי קונפי",
          ],
        },
        { id: "goat", title: "גבינת עיזים", personal: 8, family: 16, options: ["גבינת עיזים"] },
      ],
      items: [
        { id: "classic", name: "פיצה קלאסית", desc: "רוטב פיצה, גבינת מוצרלה ותוספות לבחירה", personal: 24, family: 48 },
        { id: "alfredo", name: "פיצה אלפרדו", desc: "רוטב שמנת עשיר, גבינת מוצרלה ופטריות טריות", personal: 31, family: 59 },
        { id: "pesto", name: "פיצה פסטו", desc: "רוטב שמנת פסטו ירוק וגבינת מוצרלה", personal: 31, family: 59 },
        { id: "house", name: "פיצה הבית", desc: "רוטב קלאסי, מוצרלה, בולגרית, בצל וזיתי קלמטה", personal: 34, family: 59 },
        { id: "med", name: "פיצה ים תיכונית", desc: "רוטב קלאסי, מוצרלה, בולגרית, פלפלים קלויים, חצילים מטוגנים ונגיעות פסטו", personal: 36, family: 62 },
        { id: "goat", name: "פיצה עיזים", desc: "רוטב קלאסי, מוצרלה, גבינת עיזים, זיתי קלמטה ועגבניות מיובשות", personal: 36, family: 65 },
        { id: "confit", name: "פיצה קונפי", desc: "רוטב קלאסי, מוצרלה, בולגרית, שום קונפי, שרי קונפי ונגיעות פסטו", personal: 37, family: 65 },
        { id: "vegan", name: "פיצה טבעונית", note: "עלול להכיל חלב — נאפה באותו תנור", desc: "בצק, רוטב פיצה וגבינה טבעונית", personal: 27, family: 54 },
        { id: "gf", name: "פיצה ללא גלוטן", note: "עלול להכיל גלוטן — נאפה באותו תנור", desc: "אישית (מרובעת). רוטב פיצה, מוצרלה ותוספות לבחירה", single: 37, singleLabel: "אישית (מרובעת)" },
        { id: "spelt", name: "פיצה כוסמין", desc: "בצק כוסמין, רוטב פיצה, מוצרלה ותוספות לבחירה", single: 30, singleLabel: "אישית" },
      ],
    },
    {
      id: "breads",
      title: "לחם שום",
      icon: "🧄",
      type: "bread",
      sizeLabels: { personal: "אישי", family: "משפחתי" },
      // תוספת גבינה: בחירה אחת
      cheeseAddon: { title: "תוספת גבינה", options: ["גבינת מוצרלה", "גבינה בולגרית"], personal: 5, family: 10 },
      items: [
        { id: "garlic", name: "לחם שום", desc: "בצק מושלם, חמאת שום ירוקה ונגיעות שום קונפי", personal: 22, family: 36, cheese: true },
        { id: "housebread", name: "מאפה הבית", desc: "לחם שום ירוק, מעליו בולגרית, בצל וזיתי קלמטה", personal: 29, family: 45, cheese: false },
        { id: "gfgarlic", name: "לחם שום ללא גלוטן", note: "עלול להכיל גלוטן — נאפה באותו תנור", desc: "אישי (מרובע). חמאת שום ירוקה ונגיעות שום קונפי", single: 35, singleLabel: "אישי (מרובע)", cheese: true },
      ],
    },
    {
      id: "sides",
      title: "תוספות",
      icon: "🍟",
      type: "simple",
      items: [
        { id: "mash", name: "כדורי פירה (15 יחידות)", desc: "כדורי פירה זהובים, אפויים בתנור", price: 24 },
        { id: "wedges", name: "פוטטוס", desc: "פלחי תפוחי אדמה מתובלים, אפויים בתנור", price: 24 },
      ],
    },
    {
      id: "salads",
      title: "סלטים",
      icon: "🥗",
      type: "simple",
      items: [
        { id: "greek", name: "סלט יווני", desc: "חסה, מלפפון, עגבניה, בצל סגול, בולגרית, זיתי קלמטה", price: 40 },
        { id: "tuna", name: "סלט טונה", desc: "חסה, מלפפון, עגבניה, בצל סגול, תירס, טונה, זיתי קלמטה", price: 40 },
      ],
    },
    {
      id: "pasta",
      title: "פסטות",
      icon: "🍝",
      type: "pasta",
      pastaTypes: [
        { id: "penne", name: "פנה", extra: 0 },
        { id: "fettuccine", name: "פטוצ'יני", extra: 2 },
        { id: "ravioli", name: "רביולי גבינות", extra: 12 },
      ],
      addons: [
        { id: "gratin", name: "מוקרם", price: 8 },
        { id: "bulgarit", name: "בולגרית", price: 8 },
        { id: "parmesan", name: "פרמז'ן", price: 8 },
        { id: "goat", name: "גבינת עיזים", price: 12 },
        { id: "tuna", name: "טונה", price: 8 },
        { id: "mushrooms", name: "פטריות", price: 8 },
        { id: "hot", name: "פלפל חריף", price: 5 },
        { id: "sweetpotato", name: "קוביות בטטה", price: 5 },
        { id: "confitgarlic", name: "שום קונפי", price: 5 },
      ],
      items: [
        { id: "mushroom", name: "פסטה שמנת פטריות", desc: "רוטב שמנת קרמי עם פטריות", price: 40 },
        { id: "rose", name: "פסטה רוזה", desc: "שילוב של עגבניות ושמנת עדינה", price: 40 },
        { id: "pestocream", name: "פסטה שמנת פסטו", desc: "רוטב שמנת קרמי עם פסטו טרי", price: 40 },
        { id: "sweetpot", name: "פסטה שמנת בטטה", desc: "רוטב שמנת עם קוביות בטטה מטוגנות", price: 40 },
        { id: "tomato", name: "פסטה ברוטב עגבניות", desc: "רוטב עגבניות עשיר וסמיך", price: 40 },
        { id: "confit", name: "פסטה קונפי", desc: "רוטב עגבניות, נגיעות פסטו, שום ושרי קונפי", price: 45 },
        { id: "salmon", name: "פסטה שמנת סלמון", desc: "רוטב שמנת עם סלמון מעושן. לנוהגים לאכול דג עם חלב", price: 60 },
      ],
    },
    {
      id: "desserts",
      title: "קינוחים",
      icon: "🍫",
      type: "simple",
      items: [
        { id: "chocpizza", name: "פיצה שוקולד", desc: "בצק אישי פריך, שוקולד חלב אגוזי לוז ושוקולד לבן, שברי מקופלת", price: 28 },
        { id: "malabi", name: "מלבי", desc: "מלבי קרמי עם סירופ ורדים, אגוזים וקוקוס", price: 12 },
      ],
    },
    {
      id: "drinks",
      title: "שתייה",
      icon: "🥤",
      type: "simple",
      compact: true, // רשימה צפופה, "+" מוסיף ישר לסל
      thumbs: true,  // תמונה עגולה קטנה בכל שורה
      items: [
        { id: "cola1l", name: "קולה 1 ליטר", price: 12 },
        { id: "zero1l", name: "זירו 1 ליטר", price: 12 },
        { id: "fuze", name: "פיוזטי 0.5 ליטר", price: 10 },
        { id: "water", name: "מים 0.5 ליטר", price: 6 },
        { id: "can-cola", name: "פחית קולה", price: 8 },
        { id: "can-zero", name: "פחית זירו", price: 8 },
        { id: "can-fanta", name: "פחית פנטה", price: 8 },
        { id: "can-sprite", name: "פחית ספרייט", price: 8 },
        { id: "can-blu", name: "פחית BLU", price: 8 },
        { id: "can-xl", name: "פחית XL", price: 8 },
        { id: "soda", name: "סודה קטן", price: 8 },
        { id: "tropit", name: "טרופית", price: 2 },
      ],
    },
    {
      id: "sauces",
      title: "רטבים",
      icon: "🧴",
      type: "simple",
      compact: true,
      items: [
        { id: "pizzasauce", name: "ת. רוטב פיצה", price: 2 },
        { id: "thousand", name: "ת. רוטב אלף האיים", price: 1 },
        { id: "garlicsauce", name: "ת. רוטב שום", price: 1 },
        { id: "pestosauce", name: "ת. רוטב פסטו", price: 2 },
        { id: "tabasco", name: "טבסקו מיני", price: 5 },
      ],
    },
  ],

  // אזורי משלוח. min = מינימום הזמנה, fee = דמי משלוח, freeOver = משלוח חינם מעל (null = אין).
  deliveryAreas: [
    { town: "אדם (גבע בנימין)", min: 120, fee: 15, freeOver: null },
    { town: "אחיה", min: 200, fee: 25, freeOver: null },
    { town: "אש קודש", min: 200, fee: 25, freeOver: null },
    { town: "בית אל", min: 90, fee: 9, freeOver: 150 },
    { town: "בני אדם", min: 120, fee: 15, freeOver: null },
    { town: "גבעת הרואה", min: 170, fee: 25, freeOver: null },
    { town: "גבעת הראל", min: 170, fee: 25, freeOver: null },
    { town: "יחיש ציון", min: 90, fee: 9, freeOver: 150 },
    { town: "כוכב השחר", min: 200, fee: 25, freeOver: null },
    { town: "כוכב יעקב", min: 90, fee: 12, freeOver: 150 },
    { town: "מגרון", min: 90, fee: 9, freeOver: 150 },
    { town: "מעלה מכמש", min: 120, fee: 15, freeOver: null },
    { town: "מעלה לבונה", min: 200, fee: 25, freeOver: null },
    { town: "מצפה דני", min: 120, fee: 15, freeOver: null },
    { town: "נווה ארז", min: 140, fee: 15, freeOver: null },
    { town: "נוה צוף", min: 230, fee: 30, freeOver: null },
    { town: "עדי עד", min: 200, fee: 25, freeOver: null },
    { town: "עטרת", min: 200, fee: 25, freeOver: null },
    { town: "עלי", min: 200, fee: 25, freeOver: null },
    { town: "עמיחי", min: 200, fee: 25, freeOver: null },
    { town: "עופרה", min: 90, fee: 9, freeOver: 150 },
    { town: "פסגות", min: 90, fee: 9, freeOver: 150 },
    { town: "קידה", min: 200, fee: 25, freeOver: null },
    { town: "רימונים", min: 170, fee: 25, freeOver: null },
    { town: "שבות רחל", min: 170, fee: 25, freeOver: null },
    { town: "שילה", min: 170, fee: 25, freeOver: null },
    { town: "שער בנימין", min: 90, fee: 12, freeOver: 150 },
    { town: "תל ציון", min: 90, fee: 12, freeOver: 150 },
  ],

  pickup: { label: "איסוף עצמי", note: "ללא דמי משלוח וללא מינימום. איסוף מצומת גבעת אסף." },

  // המבצע המוצע בקופה. items = פריטים מהתפריט (categoryId/itemId + אופציות). price = מחיר המבצע.
  deal: {
    enabled: true,
    title: "משתלם: לחם שום + פחית",
    desc: "לחם שום אישי ופחית שתייה לבחירה",
    price: 27, // מחיר רגיל: 22 + 8 = 30
    items: [
      { categoryId: "breads", itemId: "garlic", size: "personal" },
      { categoryId: "drinks", itemId: "can-cola", chooseFrom: ["can-cola", "can-zero", "can-fanta", "can-sprite", "can-blu", "can-xl"] },
    ],
  },

  payment: [
    { id: "cash", label: "מזומן" },
    { id: "bit", label: "ביט" },
  ],

  // איך נשלחת הזמנה: "site" – נשמרת באתר ומופיעה במסך העובדים (ברירת מחדל);
  // "whatsapp" – בנוסף נפתחת הודעת וואטסאפ מוכנה למספר WHATSAPP_NUMBER.
  ordering: { via: "site" },

  // מצב דמו: כש-alwaysOpen פעיל, האתר מקבל הזמנות גם מחוץ לשעות הפעילות (כדי שאפשר יהיה להדגים בכל שעה).
  // אפשר להחליף גם ממסך העובדים (כפתור "שעות" בתחתית). לאתר אמיתי: false.
  demo: { alwaysOpen: true },

  // מסך עובדים (kitchen.html)
  kitchen: {
    pin: "1234",                 // קוד כניסה למסך (דמו)
    etaDelivery: 40,             // זמן משוער ברירת מחדל למשלוח (דק')
    etaPickup: 25,               // זמן משוער ברירת מחדל לאיסוף (דק')
    warnAfterMin: 20,            // הזמנה פעילה מעל X דקות – צהוב
    lateAfterMin: 35,            // מעל X דקות – אדום
  },
};
