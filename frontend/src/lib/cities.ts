import type { Locale } from './locales';

/** Cities and towns a project can be in: "French name|Arabic name". The French name is the one stored, whatever the language of the visitor. */
const CITIES = `Agadir|أكادير
Aït Melloul|آيت ملول
Al Hoceïma|الحسيمة
Amizmiz|أمزميز
Arfoud|أرفود
Asilah|أصيلة
Asni|أسني
Azemmour|أزمور
Azilal|أزيلال
Azrou|أزرو
Ben Guerir|ابن جرير
Beni Mellal|بني ملال
Benslimane|بنسليمان
Berkane|بركان
Berrechid|برشيد
Bouarfa|بوعرفة
Boujdour|بوجدور
Boulemane|بولمان
Bouskoura|بوسكورة
Bouznika|بوزنيقة
Casablanca|الدار البيضاء
Chefchaouen|شفشاون
Chichaoua|شيشاوة
Dakhla|الداخلة
Dar Bouazza|دار بوعزة
Demnate|دمنات
Driouch|الدريوش
El Hajeb|الحاجب
El Jadida|الجديدة
El Kelaâ des Sraghna|قلعة السراغنة
Errachidia|الرشيدية
Essaouira|الصويرة
Fès|فاس
Figuig|فجيج
Fnideq|الفنيدق
Fquih Ben Salah|الفقيه بن صالح
Guelmim|كلميم
Guercif|جرسيف
Ifrane|إفران
Imlil|إمليل
Imouzzer Kandar|إيموزار كندر
Imsouane|إمسوان
Inezgane|إنزكان
Jerada|جرادة
Kénitra|القنيطرة
Khémisset|الخميسات
Khénifra|خنيفرة
Khouribga|خريبكة
Ksar El Kebir|القصر الكبير
Laâyoune|العيون
Larache|العرائش
Marrakech|مراكش
Martil|مرتيل
M'diq|المضيق
Mehdia|المهدية
Meknès|مكناس
Midelt|ميدلت
Mohammédia|المحمدية
Moulay Bousselham|مولاي بوسلهام
Moulay Idriss Zerhoun|مولاي إدريس زرهون
Nador|الناظور
Ouarzazate|ورزازات
Oued Zem|وادي زم
Ouezzane|وزان
Oujda|وجدة
Oukaïmeden|أوكايمدن
Ounagha|أوناغة
Ourika|أوريكة
Rabat|الرباط
Safi|آسفي
Saïdia|السعيدية
Salé|سلا
Sefrou|صفرو
Settat|سطات
Sidi Bennour|سيدي بنور
Sidi Ifni|سيدي إفني
Sidi Kacem|سيدي قاسم
Sidi Slimane|سيدي سليمان
Skhirat|الصخيرات
Smara|السمارة
Tafetachte|تافتاشت
Tafraout|تافراوت
Taghazout|تغازوت
Tahannaout|تحناوت
Tan-Tan|طانطان
Tanger|طنجة
Taounate|تاونات
Taourirt|تاوريرت
Taroudant|تارودانت
Tata|طاطا
Taza|تازة
Témara|تمارة
Tétouan|تطوان
Tiflet|تيفلت
Tinghir|تنغير
Tiznit|تيزنيت
Youssoufia|اليوسفية
Zagora|زاكورة`.split('\n').map((line) => line.split('|') as [string, string]);

/** Where English or Spanish has its own name. */
const OTHER_NAMES: Partial<Record<Locale, Record<string, string>>> = {
  en: { 'Fès': 'Fez', 'Marrakech': 'Marrakesh', 'Meknès': 'Meknes', 'Tanger': 'Tangier', 'Tétouan': 'Tetouan', 'Kénitra': 'Kenitra', 'Salé': 'Sale', 'Témara': 'Temara', 'Mohammédia': 'Mohammedia', 'Al Hoceïma': 'Al Hoceima' },
  es: { 'Fès': 'Fez', 'Meknès': 'Mequinez', 'Tanger': 'Tánger', 'Tétouan': 'Tetuán', 'Kénitra': 'Kenitra', 'Al Hoceïma': 'Alhucemas', 'Chefchaouen': 'Chauen', 'Essaouira': 'Esauira', 'Asilah': 'Arcila', 'Laâyoune': 'El Aaiún', 'Dakhla': 'Dajla' },
};

/** `value` is stored, `name` is shown. In alphabetical order of the language. */
export function cityOptions(locale: Locale): Array<{ value: string; name: string }> {
  return CITIES.map(([fr, ar]) => ({ value: fr, name: locale === 'ar' ? ar : OTHER_NAMES[locale]?.[fr] ?? fr })).sort((a, b) => a.name.localeCompare(b.name, locale));
}
