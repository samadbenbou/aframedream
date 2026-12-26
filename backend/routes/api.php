<?php

use App\Http\Controllers\Api\Admin;
use App\Http\Controllers\Api\Auth\AuthController;
use App\Http\Controllers\Api\Auth\PasswordResetController;
use App\Http\Controllers\Api\Public;
use App\Services\Assistant\AssistantKeys;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| A-FRAME DREAM API — v1
|--------------------------------------------------------------------------
| Contract documented in docs/API.md. Public endpoints resolve the locale from ?locale= (fr|ar|en|es),
| the X-Locale header or Accept-Language. Admin endpoints use Sanctum SPA cookie authentication.
*/

Route::prefix('v1')->middleware('locale')->group(function () {

    /* ---------------- Public website ---------------- */
    Route::get('site', [Public\SiteController::class, 'show']);
    Route::get('pages/{page}', [Public\PageController::class, 'show'])->where('page', '[a-z_]+');
    Route::get('services', [Public\ServiceController::class, 'index']);
    Route::get('services/{slug}', [Public\ServiceController::class, 'show']);
    Route::get('projects', [Public\ProjectController::class, 'index']);
    Route::get('projects/{slug}', [Public\ProjectController::class, 'show']);
    Route::get('blog', [Public\BlogController::class, 'index']);
    Route::get('blog/categories', [Public\BlogController::class, 'categories']);
    Route::get('blog/{slug}', [Public\BlogController::class, 'show']);
    Route::get('faqs', [Public\FaqController::class, 'index']);
    Route::get('gallery', [Public\GalleryController::class, 'index']);
    Route::get('collections/{group}', [Public\CollectionController::class, 'show'])->where('group', '[a-z_]+');

    // Lead capture (rate-limited)
    Route::middleware('throttle:public-forms')->group(function () {
        Route::post('leads', [Public\LeadController::class, 'store']);
        Route::post('investment-guide/request', [Public\InvestmentGuideController::class, 'request']);
    });
    Route::get('daily-tasks', Public\DailyTasksController::class)->middleware('throttle:6,1');
    // Public half of the key with which this server signs its requests to the assistant's Worker
    Route::get('assistant/key', fn (AssistantKeys $keys) => response()->json(['data' => ['public_key' => $keys->publicKey()]]))->middleware('throttle:60,1');
    Route::get('investment-guide/availability', [Public\InvestmentGuideController::class, 'availability']);
    Route::get('investment-guide/download/{token}', [Public\InvestmentGuideController::class, 'download'])
        ->where('token', '[A-Za-z0-9]{40,80}')->name('guide.download')->middleware('throttle:30,1');

    // Unsubscribe link of our e-mails
    Route::middleware('throttle:30,1')->where(['token' => '[A-Za-z0-9]{48}'])->group(function () {
        Route::get('email/{token}', [Public\EmailPreferenceController::class, 'show'])->name('email.preferences');
        Route::post('email/{token}', [Public\EmailPreferenceController::class, 'update']);
    });

    // Support tickets of clients (the token is the key to one ticket)
    Route::get('booking', [Public\BookingController::class, 'show'])->middleware('throttle:chat');
    Route::post('booking', [Public\BookingController::class, 'store'])->middleware('throttle:public-forms');
    Route::middleware('throttle:chat')->where(['token' => '[A-Za-z0-9]{48}'])->group(function () {
        Route::get('booking/{token}', [Public\BookingController::class, 'appointment']);
        Route::post('booking/{token}/move', [Public\BookingController::class, 'move']);
        Route::post('booking/{token}/cancel', [Public\BookingController::class, 'cancel']);
        Route::get('booking/{token}/calendar.ics', [Public\BookingController::class, 'calendar']);
    });

    Route::post('support/tickets', [Public\SupportController::class, 'store'])->middleware('throttle:public-forms');
    Route::middleware('throttle:chat')->where(['token' => '[A-Za-z0-9]{48}'])->group(function () {
        Route::get('support/tickets/{token}', [Public\SupportController::class, 'show']);
        Route::post('support/tickets/{token}/messages', [Public\SupportController::class, 'reply']);
    });

    // Contracts to sign and business cards of the team (the token is the key)
    Route::middleware('throttle:chat')->group(function () {
        Route::get('signature/{token}', [Public\SignatureController::class, 'show']);
        Route::post('signature/{token}', [Public\SignatureController::class, 'sign']);
        Route::post('signature/{token}/decline', [Public\SignatureController::class, 'decline']);
        Route::get('signature/{token}/pdf', [Public\SignatureController::class, 'pdf']);
        Route::get('cards/{token}', [Public\CardController::class, 'show']);
        Route::get('cards/{token}/photo', [Public\CardController::class, 'photo']);
        Route::get('cards/{token}/contact.vcf', [Public\CardController::class, 'contact']);
    });

    // Visitor live chat
    Route::middleware('throttle:chat')->group(function () {
        Route::post('chat/conversations', [Public\ChatController::class, 'start']);
        Route::get('chat/conversations/{token}', [Public\ChatController::class, 'show']);
        Route::post('chat/conversations/{token}/messages', [Public\ChatController::class, 'send']);
        Route::post('chat/conversations/{token}/read', [Public\ChatController::class, 'markRead']);
    });

    /* ---------------- Authentication (Sanctum SPA) ---------------- */
    Route::post('auth/login', [AuthController::class, 'login'])->middleware('throttle:login');
    Route::post('auth/forgot-password', [PasswordResetController::class, 'forgot'])->middleware('throttle:login');
    Route::post('auth/reset-password', [PasswordResetController::class, 'reset'])->middleware('throttle:login');
    Route::middleware('auth:sanctum')->group(function () {
        Route::post('auth/logout', [AuthController::class, 'logout']);
        Route::get('auth/me', [AuthController::class, 'me']);
        Route::put('auth/me', [AuthController::class, 'update']);
        Route::post('auth/me/photo', [AuthController::class, 'storePhoto']);
        Route::delete('auth/me/photo', [AuthController::class, 'destroyPhoto']);
        Route::put('auth/password', [AuthController::class, 'password']);
    });

    /* ---------------- Admin dashboard ---------------- */
    Route::prefix('admin')->middleware(['auth:sanctum', 'active'])->group(function () {
        Route::get('meta', [Admin\MetaController::class, 'show']);   // enums, roles, options for forms
        Route::get('dashboard', [Admin\DashboardController::class, 'show'])->middleware('ability:dashboard.view');
        Route::get('users/{user}/photo', [Admin\UserController::class, 'photo'])->whereNumber('user');
        Route::get('search', [Admin\SearchController::class, 'search']);

        Route::get('push', [Admin\PushController::class, 'index']);
        Route::post('push', [Admin\PushController::class, 'store']);
        Route::post('push/forget', [Admin\PushController::class, 'forget']);
        Route::post('push/test', [Admin\PushController::class, 'test'])->middleware('throttle:6,1');
        Route::delete('push/{id}', [Admin\PushController::class, 'destroy'])->whereNumber('id');
        Route::prefix('assistant')->middleware('throttle:assistant')->group(function () {
            Route::post('/', [Admin\AssistantController::class, 'ask']);
            Route::post('lines', [Admin\AssistantController::class, 'lines']);
            Route::post('transcribe', [Admin\AssistantController::class, 'transcribe']);
        });
        Route::get('notifications', [Admin\NotificationController::class, 'index']);
        Route::post('notifications/read-all', [Admin\NotificationController::class, 'readAll']);
        Route::post('notifications/{id}/read', [Admin\NotificationController::class, 'read']);

        // Calendar and tasks (who may open or edit each record is decided in the controllers)
        Route::middleware('ability:planning.manage')->group(function () {
            Route::get('booking-settings', [Admin\AppointmentController::class, 'settings']);
            Route::put('booking-settings', [Admin\AppointmentController::class, 'updateSettings']);
        });
        Route::middleware('ability:planning.use')->group(function () {
            Route::get('calendar', [Admin\CalendarController::class, 'index']);
            Route::get('calendar-events/{calendarEvent}', [Admin\CalendarController::class, 'show']);
            Route::post('calendar-events', [Admin\CalendarController::class, 'store']);
            Route::put('calendar-events/{calendarEvent}', [Admin\CalendarController::class, 'update']);
            Route::delete('calendar-events/{calendarEvent}', [Admin\CalendarController::class, 'destroy']);
            Route::apiResource('tasks', Admin\TaskController::class);
        });

        // Own staff record, for everyone whose account is linked to one
        Route::get('my-space', [Admin\MySpaceController::class, 'show']);
        Route::post('my-space/leave', [Admin\MySpaceController::class, 'requestLeave']);
        Route::post('my-space/leave/{leaveRequest}/cancel', [Admin\MySpaceController::class, 'cancelLeave']);
        Route::get('my-space/documents/{teamDocument}', [Admin\MySpaceController::class, 'document']);
        Route::post('my-space/expenses', [Admin\MySpaceController::class, 'submitExpense']);
        Route::delete('my-space/expenses/{expense}', [Admin\MySpaceController::class, 'cancelExpense']);
        Route::get('my-space/expenses/{expense}/receipt', [Admin\MySpaceController::class, 'expenseReceipt']);

        // Contracts: the ability depends on the kind of contract, checked in the controller
        Route::get('contract-templates', [Admin\ContractController::class, 'templates']);
        Route::post('contract-templates', [Admin\ContractController::class, 'storeTemplate']);
        Route::put('contract-templates/{contractTemplate}', [Admin\ContractController::class, 'updateTemplate']);
        Route::delete('contract-templates/{contractTemplate}', [Admin\ContractController::class, 'destroyTemplate']);
        Route::apiResource('contracts', Admin\ContractController::class);
        Route::post('contracts/{contract}/send', [Admin\ContractController::class, 'send']);
        Route::post('contracts/{contract}/cancel', [Admin\ContractController::class, 'cancel']);
        Route::post('contracts/{contract}/duplicate', [Admin\ContractController::class, 'duplicate']);
        Route::post('contracts/{contract}/sign', [Admin\ContractController::class, 'companySign']);
        Route::get('contracts/{contract}/pdf', [Admin\ContractController::class, 'pdf']);

        // Messages between staff (members only, checked in the controller)
        Route::get('badges', [Admin\StaffMessageController::class, 'badges']);
        Route::middleware('ability:messages.use')->group(function () {
            Route::get('staff-threads', [Admin\StaffMessageController::class, 'index']);
            Route::post('staff-threads', [Admin\StaffMessageController::class, 'store']);
            Route::get('staff-threads/{staffThread}', [Admin\StaffMessageController::class, 'show']);
            Route::put('staff-threads/{staffThread}', [Admin\StaffMessageController::class, 'update']);
            Route::post('staff-threads/{staffThread}/leave', [Admin\StaffMessageController::class, 'leave']);
            Route::post('staff-threads/{staffThread}/messages', [Admin\StaffMessageController::class, 'send']);
            Route::post('staff-threads/{staffThread}/read', [Admin\StaffMessageController::class, 'read']);
            Route::delete('staff-messages/{staffMessage}', [Admin\StaffMessageController::class, 'destroyMessage']);
        });

        // Support tickets
        Route::middleware('ability:tickets.manage')->group(function () {
            Route::apiResource('tickets', Admin\TicketController::class);
            Route::post('tickets/{ticket}/messages', [Admin\TicketController::class, 'reply']);
        });

        // CRM
        Route::middleware('ability:crm.view')->group(function () {
            Route::get('leads/export', [Admin\LeadController::class, 'export'])->middleware('ability:crm.export');
            Route::get('leads', [Admin\LeadController::class, 'index']);
            Route::get('leads/{lead}', [Admin\LeadController::class, 'show']);
            Route::get('clients/matches', [Admin\ClientController::class, 'matches']);
            Route::get('clients', [Admin\ClientController::class, 'index']);
            Route::get('clients/{client}', [Admin\ClientController::class, 'show']);
            Route::get('clients/{client}/pdf', [Admin\ClientController::class, 'pdf']);
            Route::get('appointments', [Admin\AppointmentController::class, 'index']);
            Route::get('referrals', [Admin\ReferralController::class, 'index']);
            Route::get('client-projects', [Admin\ClientProjectController::class, 'index']);
            Route::get('client-projects/{clientProject}', [Admin\ClientProjectController::class, 'show']);
        });
        Route::middleware('ability:crm.manage')->group(function () {
            Route::post('leads', [Admin\LeadController::class, 'store']);
            Route::put('leads/{lead}', [Admin\LeadController::class, 'update']);
            Route::delete('leads/{lead}', [Admin\LeadController::class, 'destroy']);
            Route::post('leads/{lead}/activities', [Admin\LeadController::class, 'addActivity']);
            Route::post('leads/{lead}/convert', [Admin\LeadController::class, 'convert']);
            Route::post('clients', [Admin\ClientController::class, 'store']);
            Route::post('clients/{client}/referral-code', [Admin\ReferralController::class, 'code']);
            Route::put('referrals/{referral}', [Admin\ReferralController::class, 'update']);
            Route::post('referrals/{referral}/pay', [Admin\ReferralController::class, 'pay']);
            Route::put('clients/{client}', [Admin\ClientController::class, 'update']);
            Route::delete('clients/{client}', [Admin\ClientController::class, 'destroy']);
            Route::post('client-projects', [Admin\ClientProjectController::class, 'store']);
            Route::put('client-projects/{clientProject}', [Admin\ClientProjectController::class, 'update']);
            Route::delete('client-projects/{clientProject}', [Admin\ClientProjectController::class, 'destroy']);
        });

        // ERP — quotations
        Route::middleware('ability:quotes.view')->group(function () {
            Route::get('coupons', [Admin\CouponController::class, 'index']);
            Route::get('quotations', [Admin\QuotationController::class, 'index']);
            Route::get('quotations/{quotation}', [Admin\QuotationController::class, 'show']);
            Route::get('quotations/{quotation}/pdf', [Admin\QuotationController::class, 'pdf']);
            Route::get('quotations/{quotation}/print', [Admin\QuotationController::class, 'print']);
        });
        Route::middleware('ability:quotes.manage')->group(function () {
            Route::get('coupons/check', [Admin\CouponController::class, 'check']);
            Route::post('coupons', [Admin\CouponController::class, 'store']);
            Route::put('coupons/{coupon}', [Admin\CouponController::class, 'update']);
            Route::delete('coupons/{coupon}', [Admin\CouponController::class, 'destroy']);
            Route::post('quotations', [Admin\QuotationController::class, 'store']);
            Route::put('quotations/{quotation}', [Admin\QuotationController::class, 'update']);
            Route::delete('quotations/{quotation}', [Admin\QuotationController::class, 'destroy']);
            Route::post('quotations/{quotation}/status', [Admin\QuotationController::class, 'status']);
            Route::post('quotations/{quotation}/duplicate', [Admin\QuotationController::class, 'duplicate']);
            Route::post('quotations/{quotation}/send', [Admin\QuotationController::class, 'send']);
            Route::post('quotations/{quotation}/convert', [Admin\QuotationController::class, 'convert'])->middleware('ability:invoices.manage');
        });

        // ERP — invoices & payments
        Route::middleware('ability:invoices.view')->group(function () {
            Route::get('invoices', [Admin\InvoiceController::class, 'index']);
            Route::get('invoices/{invoice}', [Admin\InvoiceController::class, 'show']);
            Route::get('invoices/{invoice}/pdf', [Admin\InvoiceController::class, 'pdf']);
            Route::get('invoices/{invoice}/print', [Admin\InvoiceController::class, 'print']);
        });
        Route::middleware('ability:invoices.manage')->group(function () {
            Route::post('invoices', [Admin\InvoiceController::class, 'store']);
            Route::put('invoices/{invoice}', [Admin\InvoiceController::class, 'update']);
            Route::delete('invoices/{invoice}', [Admin\InvoiceController::class, 'destroy']);
            Route::post('invoices/{invoice}/issue', [Admin\InvoiceController::class, 'issue']);
            Route::post('invoices/{invoice}/cancel', [Admin\InvoiceController::class, 'cancel']);
            Route::post('invoices/{invoice}/send', [Admin\InvoiceController::class, 'send']);
            Route::post('invoices/{invoice}/payments', [Admin\PaymentController::class, 'store']);
            Route::delete('payments/{payment}', [Admin\PaymentController::class, 'destroy']);
        });

        // ERP — suppliers and the invoices they send
        Route::middleware('ability:purchases.view')->group(function () {
            Route::get('suppliers', [Admin\SupplierController::class, 'index']);
            Route::get('suppliers/{supplier}', [Admin\SupplierController::class, 'show']);
            Route::get('supplier-invoices', [Admin\SupplierInvoiceController::class, 'index']);
            Route::get('supplier-invoices/{supplierInvoice}', [Admin\SupplierInvoiceController::class, 'show']);
            Route::get('supplier-invoices/{supplierInvoice}/attachment', [Admin\SupplierInvoiceController::class, 'attachment']);
        });
        Route::middleware('ability:purchases.manage')->group(function () {
            Route::post('suppliers', [Admin\SupplierController::class, 'store']);
            Route::put('suppliers/{supplier}', [Admin\SupplierController::class, 'update']);
            Route::delete('suppliers/{supplier}', [Admin\SupplierController::class, 'destroy']);
            Route::post('supplier-invoices', [Admin\SupplierInvoiceController::class, 'store']);
            Route::put('supplier-invoices/{supplierInvoice}', [Admin\SupplierInvoiceController::class, 'update']);
            Route::post('supplier-invoices/{supplierInvoice}/cancel', [Admin\SupplierInvoiceController::class, 'cancel']);
            Route::post('supplier-invoices/{supplierInvoice}/attachment', [Admin\SupplierInvoiceController::class, 'attach']);
            Route::post('supplier-invoices/{supplierInvoice}/payments', [Admin\SupplierInvoiceController::class, 'pay']);
            Route::delete('supplier-payments/{supplierPayment}', [Admin\SupplierInvoiceController::class, 'destroyPayment']);
        });

        // Expenses, and the accounts made from every document
        Route::middleware('ability:expenses.view')->group(function () {
            Route::get('expenses', [Admin\ExpenseController::class, 'index']);
            Route::get('expenses/{expense}', [Admin\ExpenseController::class, 'show']);
            Route::get('expenses/{expense}/receipt', [Admin\ExpenseController::class, 'receipt']);
        });
        Route::middleware('ability:expenses.manage')->group(function () {
            Route::post('expenses', [Admin\ExpenseController::class, 'store']);
            Route::put('expenses/{expense}', [Admin\ExpenseController::class, 'update']);
            Route::delete('expenses/{expense}', [Admin\ExpenseController::class, 'destroy']);
            Route::post('expenses/{expense}/decide', [Admin\ExpenseController::class, 'decide']);
            Route::post('expenses/{expense}/reimburse', [Admin\ExpenseController::class, 'reimburse']);
            Route::post('expenses/{expense}/receipt', [Admin\ExpenseController::class, 'attach']);
        });
        Route::middleware('ability:accounting.view')->group(function () {
            Route::get('accounting', [Admin\AccountingController::class, 'show']);
            Route::get('accounting/export', [Admin\AccountingController::class, 'export']);
        });

        // Team (staff records; login accounts are "users" below)
        Route::middleware('ability:team.view')->group(function () {
            Route::get('team-members/{teamMember}/photo', [Admin\TeamFileController::class, 'photo']);
            Route::get('team-members/{teamMember}/documents', [Admin\TeamFileController::class, 'documents']);
            Route::get('team-documents/{teamDocument}', [Admin\TeamFileController::class, 'document']);
            Route::get('leave-requests', [Admin\LeaveController::class, 'index']);
        });
        Route::get('team-members', [Admin\TeamMemberController::class, 'index'])->middleware('ability:team.view');
        Route::middleware('ability:team.manage')->group(function () {
            Route::post('team-members', [Admin\TeamMemberController::class, 'store']);
            Route::put('team-members/{teamMember}', [Admin\TeamMemberController::class, 'update']);
            Route::delete('team-members/{teamMember}', [Admin\TeamMemberController::class, 'destroy']);
            Route::post('team-members/{teamMember}/photo', [Admin\TeamFileController::class, 'storePhoto']);
            Route::delete('team-members/{teamMember}/photo', [Admin\TeamFileController::class, 'destroyPhoto']);
            Route::put('team-members/{teamMember}/card', [Admin\TeamFileController::class, 'card']);
            Route::post('team-members/{teamMember}/documents', [Admin\TeamFileController::class, 'storeDocument']);
            Route::put('team-documents/{teamDocument}', [Admin\TeamFileController::class, 'updateDocument']);
            Route::delete('team-documents/{teamDocument}', [Admin\TeamFileController::class, 'destroyDocument']);
            Route::post('leave-requests', [Admin\LeaveController::class, 'store']);
            Route::post('leave-requests/{leaveRequest}/decide', [Admin\LeaveController::class, 'decide']);
        });

        // CMS
        Route::middleware('ability:cms.manage')->group(function () {
            Route::apiResource('services', Admin\ServiceController::class);
            Route::apiResource('projects', Admin\ProjectController::class);
            Route::apiResource('blog-posts', Admin\BlogPostController::class);
            Route::apiResource('blog-categories', Admin\BlogCategoryController::class)->except('show');
            Route::apiResource('faqs', Admin\FaqController::class)->except('show');
            Route::apiResource('gallery-items', Admin\GalleryItemController::class)->except('show');
            Route::get('collections', [Admin\CollectionItemController::class, 'groups']);
            Route::get('collections/{group}', [Admin\CollectionItemController::class, 'index']);
            Route::post('collections/{group}', [Admin\CollectionItemController::class, 'store']);
            Route::put('collection-items/{collectionItem}', [Admin\CollectionItemController::class, 'update']);
            Route::delete('collection-items/{collectionItem}', [Admin\CollectionItemController::class, 'destroy']);
            Route::post('reorder', [Admin\ReorderController::class, 'reorder']);
            Route::get('pages', [Admin\PageSectionController::class, 'pages']);
            Route::get('pages/{page}', [Admin\PageSectionController::class, 'index']);
            Route::put('page-sections/{pageSection}', [Admin\PageSectionController::class, 'update']);
            Route::get('media', [Admin\MediaController::class, 'index']);
            Route::post('media', [Admin\MediaController::class, 'store']);
            Route::put('media/{media}', [Admin\MediaController::class, 'update']);
            Route::delete('media/{media}', [Admin\MediaController::class, 'destroy']);
        });

        // Settings
        Route::get('settings', [Admin\SettingController::class, 'index'])->middleware('ability:settings.manage');
        Route::put('settings', [Admin\SettingController::class, 'update'])->middleware('ability:settings.manage');

        // Investment guides
        Route::middleware('ability:guides.manage')->group(function () {
            Route::get('investment-guides', [Admin\InvestmentGuideController::class, 'index']);
            Route::post('investment-guides', [Admin\InvestmentGuideController::class, 'store']);
            Route::put('investment-guides/{investmentGuide}', [Admin\InvestmentGuideController::class, 'update']);
            Route::post('investment-guides/{investmentGuide}/replace', [Admin\InvestmentGuideController::class, 'replace']);
            Route::delete('investment-guides/{investmentGuide}', [Admin\InvestmentGuideController::class, 'destroy']);
            Route::get('investment-guides/{investmentGuide}/file', [Admin\InvestmentGuideController::class, 'file']);
            Route::get('investment-guides-stats', [Admin\InvestmentGuideController::class, 'stats']);
            Route::post('investment-guides/generate', [Admin\InvestmentGuideController::class, 'generate']);
        });

        // Live chat
        Route::middleware('ability:chat.use')->group(function () {
            Route::get('conversations', [Admin\ConversationController::class, 'index']);
            Route::get('conversations/{conversation}', [Admin\ConversationController::class, 'show']);
            Route::put('conversations/{conversation}', [Admin\ConversationController::class, 'update']);
            Route::post('conversations/{conversation}/messages', [Admin\ConversationController::class, 'send']);
            Route::post('conversations/{conversation}/read', [Admin\ConversationController::class, 'markRead']);
            Route::post('conversations/{conversation}/lead', [Admin\ConversationController::class, 'createLead'])->middleware('ability:crm.manage');
        });

        // Users
        Route::post('users/{user}/access-link', [Admin\UserController::class, 'accessLink'])->middleware('ability:users.manage');
        Route::apiResource('users', Admin\UserController::class)->except('show')->middleware('ability:users.manage');
    });
});
