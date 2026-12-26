<?php

use App\Services\BookingService;
use App\Support\Cms\CmsCache;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Each video appointment gets its own room, and the visitor says whether it is about a cabin or an investment.
 * A site that already has an administrator and never set its booking hours starts taking bookings, with that person as host.
 */
return new class extends Migration
{
    private const PRIVACY = [
        'Avec votre accord, il affiche aussi l’agenda de rendez-vous de Calendly, qui dépose ses propres cookies.' => 'Nos rendez-vous se prennent dans notre propre agenda. S’il est fermé, et avec votre accord, le site affiche celui de Calendly, qui dépose ses propres cookies. Les appels vidéo se tiennent sur Jitsi Meet (société 8x8), dans une page à part, selon ses propres règles de confidentialité.',
        'With your agreement, it also shows the Calendly booking calendar, which sets its own cookies.' => 'Appointments are booked in our own calendar. When it is closed, and with your agreement, the website shows the one of Calendly, which sets its own cookies. Video calls take place on Jitsi Meet (a service of 8x8), on a separate page, under its own privacy policy.',
        'Con su acuerdo, muestra también la agenda de citas de Calendly, que instala sus propias cookies.' => 'Las citas se reservan en nuestra propia agenda. Si está cerrada, y con su acuerdo, el sitio muestra la de Calendly, que instala sus propias cookies. Las videollamadas se realizan en Jitsi Meet (empresa 8x8), en una página aparte, según su propia política de privacidad.',
        'وبموافقتكم، يعرض أيضًا جدول المواعيد من Calendly الذي يضع ملفاته الخاصة.' => 'وتُحجز المواعيد في جدولنا الخاص. وإذا كان مغلقًا، يعرض الموقع بموافقتكم جدول Calendly الذي يضع ملفاته الخاصة. وتُجرى مكالمات الفيديو على Jitsi Meet (شركة 8x8) في صفحة مستقلة ووفق سياسة الخصوصية الخاصة بها.',
    ];

    public function up(): void
    {
        Schema::table('appointments', function (Blueprint $table) {
            $table->string('topic', 20)->default('project')->after('place'); // project | investment
            $table->string('video_link', 500)->nullable()->after('topic');
        });

        $this->openBooking();
        $this->rewrite(self::PRIVACY);
        CmsCache::bump();
    }

    public function down(): void
    {
        Schema::table('appointments', fn (Blueprint $table) => $table->dropColumn(['topic', 'video_link']));
        $this->rewrite(array_flip(self::PRIVACY));
        CmsCache::bump();
    }

    private function openBooking(): void
    {
        $host = DB::table('users')->where('role', 'admin')->where('is_active', true)->orderBy('id')->value('id');
        if (! $host) {
            return;
        }
        $config = ['enabled' => true, 'places' => ['phone', 'video'], 'host_ids' => [$host]] + BookingService::DEFAULTS;
        DB::table('settings')->insertOrIgnore([
            'key' => BookingService::SETTING, 'group' => 'booking', 'value' => json_encode($config, JSON_THROW_ON_ERROR),
            'is_translatable' => false, 'is_public' => false, 'created_at' => now(), 'updated_at' => now(),
        ]);
    }

    /** Privacy texts rewritten in the dashboard are left as they are. */
    private function rewrite(array $texts): void
    {
        foreach (DB::table('page_sections')->where('page', 'privacy')->get(['id', 'content']) as $row) {
            $old = json_decode((string) $row->content, true) ?: [];
            $new = $old;
            array_walk_recursive($new, function (&$value) use ($texts) {
                $value = is_string($value) ? strtr($value, $texts) : $value;
            });
            if ($new !== $old) {
                DB::table('page_sections')->where('id', $row->id)->update(['content' => json_encode($new, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR)]);
            }
        }
    }
};
