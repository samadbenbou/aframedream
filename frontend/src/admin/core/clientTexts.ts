import type { Locale } from '@/lib/locales';

/** Ready-made messages for clients, in the client's language rather than the reader's. */
export const referralText: Record<Locale, (link: string, code: string) => string> = {
  fr: (link, code) => `Bonjour, voici votre code de parrainage A-FRAME DREAM : ${code}. Partagez ce lien avec vos proches : ${link}`,
  en: (link, code) => `Hello, here is your A-FRAME DREAM referral code: ${code}. Share this link with people you know: ${link}`,
  ar: (link, code) => `مرحبًا، هذا رمز الإحالة الخاص بكم لدى A-FRAME DREAM: ${code}. شاركوا هذا الرابط مع معارفكم: ${link}`,
  es: (link, code) => `Hola, este es su código de recomendación de A-FRAME DREAM: ${code}. Comparta este enlace con sus conocidos: ${link}`,
};

export const appointmentText: Record<Locale, (when: string, link: string, video?: string | null) => string> = {
  fr: (when, link, video) => `Bonjour, votre rendez-vous avec A-FRAME DREAM est prévu ${when} (heure du Maroc).${video ? ` Appel vidéo : ${video}` : ''}\nPour le déplacer ou l’annuler : ${link}`,
  en: (when, link, video) => `Hello, your appointment with A-FRAME DREAM is on ${when} (Morocco time).${video ? ` Video call: ${video}` : ''}\nTo move or cancel it: ${link}`,
  ar: (when, link, video) => `مرحبًا، موعدكم مع A-FRAME DREAM: ${when} (بتوقيت المغرب).${video ? ` مكالمة الفيديو: ${video}` : ''}\nلتغييره أو إلغائه: ${link}`,
  es: (when, link, video) => `Hola, su cita con A-FRAME DREAM es ${when} (hora de Marruecos).${video ? ` Videollamada: ${video}` : ''}\nPara cambiarla o cancelarla: ${link}`,
};
export const appointmentCancelledText: Record<Locale, (link: string) => string> = {
  fr: (link) => `Bonjour, nous devons annuler votre rendez-vous avec A-FRAME DREAM. Vous pouvez en choisir un autre ici : ${link}`,
  en: (link) => `Hello, we have to cancel your appointment with A-FRAME DREAM. You can choose another one here: ${link}`,
  ar: (link) => `مرحبًا، نضطر إلى إلغاء موعدكم مع A-FRAME DREAM. يمكنكم اختيار موعد آخر هنا: ${link}`,
  es: (link) => `Hola, tenemos que cancelar su cita con A-FRAME DREAM. Puede elegir otra aquí: ${link}`,
};
