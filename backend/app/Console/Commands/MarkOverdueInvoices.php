<?php

namespace App\Console\Commands;

use App\Models\Invoice;
use Illuminate\Console\Command;

class MarkOverdueInvoices extends Command
{
    protected $signature = 'invoices:mark-overdue';

    protected $description = 'Flag issued invoices whose due date has passed as overdue';

    public function handle(): int
    {
        $count = Invoice::query()->where('status', 'issued')->whereNotNull('due_date')
            ->whereDate('due_date', '<', now()->toDateString())->update(['status' => 'overdue']);
        $this->info("$count invoice(s) marked overdue.");

        return self::SUCCESS;
    }
}
