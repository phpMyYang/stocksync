<?php

namespace App\Http\Controllers\Head;

use App\Http\Controllers\Controller;
use App\Models\SchoolYear;
use App\Models\SystemSetting;
use App\Services\Analytics\ReportExportService;
use App\Services\AuditLogger;
use App\Support\PhDate;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportController extends Controller
{
    public function index(Request $request, ReportExportService $service): Response
    {
        $type = $request->string('type', 'pos')->toString();
        $dateFrom = $request->string('date_from', now()->startOfMonth()->format('Y-m-d'))->toString();
        $dateTo = $request->string('date_to', now()->format('Y-m-d'))->toString();
        $activeSy = SchoolYear::query()->where('is_active', true)->first();
        $schoolYearId = $request->string('school_year_id', $activeSy?->id ?? '')->toString();

        $allowed = ['pos', 'inventory', 'ledger', 'requisitions', 'free_supplies'];
        $safeType = in_array($type, $allowed, true) ? $type : 'pos';

        $report = $service->build($safeType, $dateFrom, $dateTo, $schoolYearId ?: null, false);
        $settings = SystemSetting::query()
            ->whereIn('key', [
                'school_name',
                'school_logo',
                'receipt_header',
                'receipt_footer',
                'school_address',
                'school_mobile',
                'school_telephone',
                'school_email',
            ])
            ->pluck('value', 'key');

        return Inertia::render('head/reports/index', [
            'report' => $report,
            'filters' => [
                'type' => $safeType,
                'date_from' => $dateFrom,
                'date_to' => $dateTo,
                'school_year_id' => $schoolYearId,
            ],
            'schoolYears' => SchoolYear::query()->latest('starts_at')->get(['id', 'name', 'is_active']),
            'branding' => [
                'school_name' => $settings['school_name'] ?? 'StockSync Academy',
                'school_logo' => $settings['school_logo'] ?? null,
                'receipt_header' => $settings['receipt_header'] ?? '',
                'receipt_footer' => $settings['receipt_footer'] ?? '',
                'school_address' => $settings['school_address'] ?? '',
                'school_mobile' => $settings['school_mobile'] ?? '',
                'school_telephone' => $settings['school_telephone'] ?? '',
                'school_email' => $settings['school_email'] ?? '',
            ],
            'generatedAt' => PhDate::nowDateTime(),
        ]);
    }

    public function exportCsv(Request $request, ReportExportService $service): StreamedResponse
    {
        $type = $request->string('type', 'pos')->toString();
        $dateFrom = $request->string('date_from', now()->startOfMonth()->format('Y-m-d'))->toString();
        $dateTo = $request->string('date_to', now()->format('Y-m-d'))->toString();
        $schoolYearId = $request->string('school_year_id')->toString();

        $allowed = ['pos', 'inventory', 'ledger', 'requisitions', 'free_supplies'];
        $safeType = in_array($type, $allowed, true) ? $type : 'pos';

        $report = $service->build($safeType, $dateFrom, $dateTo, $schoolYearId ?: null, true);
        $filename = "stocksync_{$safeType}_report_".now()->format('Ymd_His').'.csv';

        AuditLogger::log('reports', 'exported_csv', "Exported {$report['title']} ({$dateFrom} to {$dateTo}).");

        return response()->streamDownload(function () use ($report) {
            $out = fopen('php://output', 'w');
            fputcsv($out, array_map(fn ($c) => $this->safeCsvCell($c), $report['columns']));
            foreach ($report['rows'] as $row) {
                fputcsv($out, array_map(fn ($cell) => $this->safeCsvCell($cell), $row));
            }
            fclose($out);
        }, $filename, ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    private function safeCsvCell(mixed $value): string
    {
        $str = (string) ($value ?? '');
        if ($str !== '' && preg_match('/^[=+\-@\t\r]/', $str) === 1) {
            // Allow plain negative numbers (e.g. -5, -12.50) while neutralizing formula payloads
            if (! preg_match('/^-\d+(\.\d+)?$/', $str)) {
                return "'".$str;
            }
        }

        return $str;
    }
}
