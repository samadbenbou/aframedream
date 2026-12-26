<?php

use App\Models\BlogPost;
use App\Support\Cms\CmsCache;
use Illuminate\Database\Migrations\Migration;

/**
 * States the investor's share (10% of the profits) in the two articles that present the project, on a site that already
 * has them. An article whose text was rewritten in the admin, without the sentence it follows, is left as it is.
 */
return new class extends Migration
{
    private const SHARE = [
        'fr' => 'Dans ce projet, la part de l’investisseur est de **10 % des bénéfices**, sur une durée prévue de 15 ans. C’est une part de ce que le projet gagne réellement, pas un intérêt sur la somme investie : une année sans bénéfice ne verse rien, et aucun montant n’est garanti. L’accord signé fixe les conditions.',
        'ar' => 'في هذا المشروع، حصة المستثمر هي **10% من الأرباح**، على مدة متوقعة من 15 سنة. وهي حصة مما يربحه المشروع فعلًا، وليست فائدة على المبلغ المستثمر: السنة التي لا تحقق ربحًا لا يُوزَّع فيها شيء، ولا يوجد أي مبلغ مضمون. والاتفاق الموقّع هو الذي يحدد الشروط.',
        'en' => 'In this project, the investor’s share is **10% of the profits**, over a planned 15 years. It is a share of what the project really earns, not interest on the amount invested: a year without profit pays nothing, and no amount is guaranteed. The signed agreement sets the terms.',
        'es' => 'En este proyecto, la parte del inversor es el **10 % de los beneficios**, durante un plazo previsto de 15 años. Es una parte de lo que el proyecto gana de verdad, no un interés sobre la suma invertida: un año sin beneficios no reparte nada y ningún importe está garantizado. El acuerdo firmado fija las condiciones.',
    ];

    /** English address => the sentence that the paragraph follows. */
    private const AFTER = [
        'how-to-invest-in-morocco-from-the-gulf' => [
            'fr' => 'A-FRAME DREAM conçoit des cabanes en bois destinées à la location touristique, entre Marrakech et Essaouira.',
            'ar' => 'تصمم A-FRAME DREAM أكواخًا خشبية مخصصة للإيجار السياحي بين مراكش والصويرة.',
            'en' => 'A-FRAME DREAM designs wooden cabins for holiday rental between Marrakech and Essaouira.',
            'es' => 'A-FRAME DREAM diseña cabañas de madera para el alquiler turístico entre Marrakech y Esauira.',
        ],
        'riad-apartment-or-cabins-tourism-investment-morocco' => [
            'fr' => 'Nos cabanes vont de 6 × 6 m à 12 × 12 m.',
            'ar' => 'تتراوح مساحات أكواخنا بين 6 × 6 أمتار و12 × 12 مترًا.',
            'en' => 'Our cabins range from 6 × 6 m to 12 × 12 m.',
            'es' => 'Nuestras cabañas van de 6 × 6 m a 12 × 12 m.',
        ],
    ];

    public function up(): void
    {
        $this->replace(fn (string $sentence, string $share) => [$sentence.' ', "$sentence\n\n$share\n\n"]);
    }

    public function down(): void
    {
        $this->replace(fn (string $sentence, string $share) => ["$sentence\n\n$share\n\n", $sentence.' ']);
    }

    private function replace(Closure $change): void
    {
        foreach (self::AFTER as $slug => $sentences) {
            $post = BlogPost::query()->whereSlug($slug, 'en')->first();
            if (! $post) {
                continue;
            }
            $body = $post->body;
            foreach ($sentences as $locale => $sentence) {
                [$from, $to] = $change($sentence, self::SHARE[$locale]);
                $body[$locale] = str_replace($from, $to, $body[$locale] ?? '');
            }
            $post->update(['body' => array_filter($body)]);
        }
        CmsCache::bump();
    }
};
