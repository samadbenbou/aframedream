<?php

namespace App\Services;

use App\Models\Contract;
use App\Models\Setting;
use App\Models\User;
use App\Notifications\StaffNotification;
use App\Services\Pdf\Brand;
use App\Services\Pdf\DocumentPdfService;
use App\Services\Pdf\MpdfFactory;
use App\Services\Pdf\PdfMarkdown;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;

class ContractService
{
    /** Words between double braces that a template may use. */
    public const FIELDS = ['name', 'address', 'national_id', 'ice', 'phone', 'email', 'job_title', 'pay', 'hire_date', 'project', 'amount', 'location', 'company', 'company_address', 'company_ice', 'date'];

    private const BLANK = '…………';

    public function __construct(private DocumentPdfService $documents) {}

    /**
     * Puts the details of the client, the project or the member of staff in the text. In a draft, today's date and
     * what is not known yet stay as {{fields}}, filled in by a later save; when it is sent, what is missing becomes dots.
     */
    public function fill(string $body, Contract $c, bool $final = false): string
    {
        $c->loadMissing(['client', 'clientProject', 'teamMember', 'supplier']);
        $l = $c->locale;
        $company = $this->documents->company($l);
        $party = $c->kind === 'employment' ? $c->teamMember : ($c->kind === 'supplier' ? $c->supplier : $c->client);
        $m = $c->teamMember;
        $p = $c->clientProject;
        $values = [
            'name' => $c->signer_name, 'address' => implode(', ', array_filter([$party?->address, $party?->city])), 'national_id' => $m?->national_id, 'ice' => $party?->ice,
            'phone' => $c->signer_phone, 'email' => $c->signer_email, 'job_title' => $m?->job_title,
            'pay' => $m?->pay_amount ? DocumentPdfService::money($m->pay_amount, 'MAD', $l) : null, 'hire_date' => $m?->hire_date ? DocumentPdfService::date($m->hire_date, $l) : null,
            'project' => $p?->name, 'amount' => $p?->budget ? DocumentPdfService::money($p->budget, $p->currency ?: 'MAD', $l) : null, 'location' => $p?->location,
            'company' => $company['name'], 'company_address' => $company['address'], 'company_ice' => $company['ice'],
            'date' => $final ? DocumentPdfService::date(now(config('site.timezone')), $l) : null,
        ];

        // In Arabic, a plain space inside a number makes "250 000" read as "000 250". A no-break space keeps it in order.
        if ($l === 'ar') {
            $body = (string) preg_replace('/(?<=\d) (?=\d)/u', "\u{00A0}", $body);
        }

        return (string) preg_replace_callback('/\{\{\s*([a-z_]+)\s*\}\}/', fn ($x) => array_key_exists($x[1], $values) ? (filled($values[$x[1]]) ? (string) $values[$x[1]] : ($final ? self::BLANK : $x[0])) : $x[0], $body);
    }

    public function send(Contract $contract): Contract
    {
        return $this->locked($contract, function (Contract $c) {
            abort_unless($c->status === 'draft', 409);
            $c->body = $this->fill((string) $c->body, $c, true);
            $c->forceFill(['status' => 'sent', 'sent_at' => now(), 'content_hash' => $c->hash()])->save();
        });
    }

    public function sign(Contract $contract, string $name, string $signature, ?string $ip, ?string $agent): Contract
    {
        $path = ImageStore::signature($signature, 'signatures');
        try {
            $signed = $this->locked($contract, function (Contract $c) use ($name, $path, $ip, $agent) {
                abort_unless($c->status === 'sent' && ! $c->isExpired() && hash_equals((string) $c->content_hash, $c->hash()), 409);
                $c->forceFill([
                    'status' => 'signed', 'signed_at' => now(), 'signed_name' => $name, 'signature_path' => $path,
                    'signer_ip' => $ip, 'signer_agent' => mb_substr((string) $agent, 0, 250),
                ])->save();
            });
        } catch (\Throwable $e) {
            Storage::disk('local')->delete($path);
            throw $e;
        }
        $this->tell($signed, 'contracts.signed');

        return $signed;
    }

    public function decline(Contract $contract, ?string $reason): Contract
    {
        $declined = $this->locked($contract, function (Contract $c) use ($reason) {
            abort_unless($c->status === 'sent', 409);
            $c->forceFill(['status' => 'declined', 'declined_at' => now(), 'decline_reason' => $reason])->save();
        });
        $this->tell($declined, 'contracts.declined');

        return $declined;
    }

    /** Signature of the company, before or after the other person's. */
    public function companySign(Contract $contract, User $user, string $signature): Contract
    {
        $path = ImageStore::signature($signature, 'signatures');
        try {
            return $this->locked($contract, function (Contract $c) use ($user, $path) {
                abort_unless(in_array($c->status, ['sent', 'signed'], true) && ! $c->company_signed_at, 409);
                $c->forceFill(['company_signed_by' => $user->id, 'company_signed_name' => $user->name, 'company_signed_at' => now(), 'company_signature_path' => $path])->save();
            });
        } catch (\Throwable $e) {
            Storage::disk('local')->delete($path);
            throw $e;
        }
    }

    public function pdf(Contract $c): string
    {
        $l = $c->locale;
        $rtl = $l === 'ar';
        $image = fn (?string $path) => $path && Storage::disk('local')->exists($path) ? 'data:image/png;base64,'.base64_encode((string) Storage::disk('local')->get($path)) : null;
        $mpdf = MpdfFactory::make($l);
        $mpdf->SetTitle($c->reference.' '.$c->title);
        if ($c->status !== 'signed') {
            $mpdf->SetWatermarkText(mb_strtoupper(__('afd.contracts.unsigned', [], $l)), 0.06);
            $mpdf->showWatermarkText = true;
        }
        $mpdf->WriteHTML(view('pdf.contract', [
            'c' => $c, 'l' => $l, 'rtl' => $rtl, 'start' => $rtl ? 'right' : 'left', 'end' => $rtl ? 'left' : 'right', 'forPdf' => true,
            'company' => $this->documents->company($l), 'logo' => Brand::logoForPdf(), 'arabicFont' => MpdfFactory::arabicFont(),
            'body' => PdfMarkdown::toHtml($this->spaced($c->body)), 'signature' => $image($c->signature_path), 'companySignature' => $image($c->company_signature_path),
            'at' => fn ($d) => $d?->copy()->setTimezone(config('site.timezone'))->format('d/m/Y H:i'),
            't' => fn (string $key, array $r = []) => __('afd.'.$key, $r, $l),
        ])->render());

        return $mpdf->Output('', 'S');
    }

    /** The PDF text reader splits on blank lines only: separate headings and lists from what touches them. */
    private function spaced(string $body): string
    {
        $body = (string) preg_replace('/^(#{1,4}\s.*)\n(?=\S)/m', "$1\n\n", str_replace("\r\n", "\n", $body));
        $body = (string) preg_replace('/^#\s/m', '## ', $body);
        $body = (string) preg_replace('/^((?!\s*(?:[-•]|\d+[.)])\s).+)\n(?=\s*(?:[-•]|\d+[.)])\s)/m', "$1\n\n", $body);

        return (string) preg_replace('/^(\s*(?:[-•]|\d+[.)])\s.*)\n(?=(?!\s*(?:[-•]|\d+[.)])\s)\S)/m', "$1\n\n", $body);
    }

    private function locked(Contract $contract, \Closure $change): Contract
    {
        return DB::transaction(function () use ($contract, $change) {
            $c = Contract::query()->lockForUpdate()->findOrFail($contract->id);
            $change($c);

            return $c;
        });
    }

    private function tell(Contract $c, string $key): void
    {
        $to = $c->creator?->is_active ? $c->creator : StaffDirectory::withAbility($c->kind === 'employment' ? 'team.manage' : 'contracts.manage');
        Notification::send($to, new StaffNotification('contract', $key, ['name' => $c->signer_name], $c->reference.' · '.$c->title, '/admin/contracts/'.$c->id));
    }

    public static function companyName(string $locale): string
    {
        return (string) (Setting::get('company.legal_name', null, $locale) ?: Setting::get('company.name', 'A-FRAME DREAM', $locale));
    }
}
