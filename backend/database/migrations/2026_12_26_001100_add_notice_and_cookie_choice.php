<?php

use App\Support\Cms\CmsCache;
use App\Support\Cms\SettingKeys;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * For a site that already has its content: adds the announcement above the header, explains the Calendly cookies in the
 * privacy policy, and switches off the booking section of the investment page (booking is now a dialog on every page).
 * Privacy texts rewritten in the dashboard are left as they are.
 */
return new class extends Migration
{
    private const PRIVACY = [
        'fr' => [
            'Le site utilise uniquement des cookies strictement nécessaires (session et sécurité des formulaires) et mémorise votre choix de langue dans votre navigateur. Aucun cookie publicitaire n’est utilisé.' => 'Le site utilise des cookies strictement nécessaires (session et sécurité des formulaires) et mémorise vos choix dans votre navigateur : langue, cookies, annonce fermée, conversation en cours. Avec votre accord, il affiche aussi l’agenda de rendez-vous de Calendly, qui dépose ses propres cookies. Vous pouvez changer d’avis à tout moment avec le lien « Gérer les cookies » en bas de chaque page. Nous n’utilisons aucun cookie publicitaire.',
            'Version du 1er décembre 2026' => 'Version du 26 décembre 2026',
        ],
        'en' => [
            'The website only uses strictly necessary cookies (session and form security) and remembers your language choice in your browser. No advertising cookies are used.' => 'The website uses strictly necessary cookies (session and form security) and remembers your choices in your browser: language, cookies, closed announcement, current conversation. With your agreement, it also shows the Calendly booking calendar, which sets its own cookies. You can change your mind at any time with the “Cookie settings” link at the bottom of every page. We do not use advertising cookies.',
            'Version of 1 December 2026' => 'Version of 26 December 2026',
        ],
        'es' => [
            'El sitio solo utiliza cookies estrictamente necesarias (sesión y seguridad de formularios) y recuerda su elección de idioma en su navegador. No se utilizan cookies publicitarias.' => 'El sitio utiliza cookies estrictamente necesarias (sesión y seguridad de formularios) y recuerda sus elecciones en su navegador: idioma, cookies, aviso cerrado, conversación en curso. Con su acuerdo, muestra también la agenda de citas de Calendly, que instala sus propias cookies. Puede cambiar de opinión en cualquier momento con el enlace «Configurar cookies» al pie de cada página. No utilizamos cookies publicitarias.',
            'Versión del 1 de diciembre de 2026' => 'Versión del 26 de diciembre de 2026',
        ],
        'ar' => [
            'لا يستعمل الموقع سوى ملفات تعريف الارتباط الضرورية تقنيًا (الجلسة وأمان الاستمارات)، ويحفظ اختياركم للّغة في متصفحكم. لا تُستعمل أي ملفات تعريف ارتباط إشهارية.' => 'يستعمل الموقع ملفات تعريف الارتباط الضرورية تقنيًا (الجلسة وأمان الاستمارات)، ويحفظ اختياراتكم في متصفحكم: اللغة، وملفات تعريف الارتباط، والإعلان المغلق، والمحادثة الجارية. وبموافقتكم، يعرض أيضًا جدول المواعيد من Calendly الذي يضع ملفاته الخاصة. ويمكنكم تغيير رأيكم في أي وقت عبر رابط «إعدادات ملفات الارتباط» أسفل كل صفحة. لا نستعمل أي ملفات تعريف ارتباط إشهارية.',
            'نسخة 1 دجنبر 2026' => 'نسخة 26 دجنبر 2026',
        ],
    ];

    public function up(): void
    {
        if (! DB::table('settings')->exists()) {
            return; // a new site gets everything from the seeders
        }

        $defaults = require database_path('seeders/content/settings.php');
        foreach (SettingKeys::definitions() as $key => [$group, $translatable, $public]) {
            if ($group === 'notice') {
                DB::table('settings')->insertOrIgnore([
                    'key' => $key, 'group' => $group, 'value' => json_encode($defaults[$key], JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR),
                    'is_translatable' => $translatable, 'is_public' => $public, 'created_at' => now(), 'updated_at' => now(),
                ]);
            }
        }

        DB::table('page_sections')->where('page', 'investment')->where('key', 'booking')->update(['is_active' => false]);

        $changed = false;
        foreach (DB::table('page_sections')->where('page', 'privacy')->get(['id', 'content', 'data']) as $row) {
            $old = json_decode((string) $row->content, true) ?: [];
            $new = $old;
            foreach (self::PRIVACY as $locale => $texts) {
                foreach ($new[$locale] ?? [] as $field => $value) {
                    $new[$locale][$field] = is_string($value) ? strtr($value, $texts) : $value;
                }
            }
            if ($new === $old) {
                continue;
            }
            $changed = true;
            $data = json_decode((string) $row->data, true) ?: [];
            if (($data['version'] ?? null) === '2026-12-01') {
                $data['version'] = '2026-12-26';
            }
            DB::table('page_sections')->where('id', $row->id)->update([
                'content' => json_encode($new, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR),
                'data' => json_encode($data, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR),
            ]);
        }
        if ($changed) {
            $version = DB::table('settings')->where('key', 'privacy.version');
            if (json_decode((string) $version->value('value'), true) === '2026-12-01') {
                $version->update(['value' => json_encode('2026-12-26')]);
            }
        }
        CmsCache::bump();
    }

    public function down(): void
    {
        DB::table('settings')->where('group', 'notice')->delete();
        DB::table('page_sections')->where('page', 'investment')->where('key', 'booking')->update(['is_active' => true]);
        CmsCache::bump();
    }
};
