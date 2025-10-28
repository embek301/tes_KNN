<?php

namespace App\Exports;

use App\Models\PembayaranSPP;
use App\Models\User;
use Carbon\Carbon;
use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;
use Maatwebsite\Excel\Concerns\WithStyles;
use Maatwebsite\Excel\Concerns\WithTitle;
use Maatwebsite\Excel\Concerns\ShouldAutoSize;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Style\Color;
use PhpOffice\PhpSpreadsheet\Style\Alignment;

class PrediksiSPPExport implements FromCollection, WithHeadings, WithMapping, WithStyles, WithTitle, ShouldAutoSize
{
    public function collection()
    {
        return PembayaranSPP::with(['user', 'siswa.kelas'])
            ->orderBy('created_at', 'desc')
            ->get();
    }

    public function headings(): array
    {
        return [
            'No',
            'Nama Siswa',
            'Kelas',
            'Periode (Bulan)',
            'Tahun',
            'Jumlah SPP',
            'Status Bayar',
            'Prediksi Status',
            'Confidence Score (%)',
            'Jumlah Terlambat',
            'Rata-rata Keterlambatan (hari)',
            'Pendapatan Orang Tua',
            'Jarak Rumah-Sekolah (km)',
            'Tanggal Jatuh Tempo',
            'Tanggal Bayar',
        ];
    }

    public function map($pembayaran): array
    {
        static $no = 0;
        $no++;

        // Hitung faktor risiko
        $jumlahTerlambat = PembayaranSPP::where('user_id', $pembayaran->user_id)
            ->where('status_bayar', PembayaranSPP::STATUS_TERLAMBAT)
            ->count();

        $latePayments = PembayaranSPP::where('user_id', $pembayaran->user_id)
            ->where('status_bayar', PembayaranSPP::STATUS_TERLAMBAT)
            ->whereNotNull('tanggal_bayar')
            ->whereNotNull('tanggal_jatuh_tempo')
            ->get();

        $avgDelay = 0;
        if ($latePayments->isNotEmpty()) {
            $totalDelay = 0;
            foreach ($latePayments as $payment) {
                $dueDate = Carbon::parse($payment->tanggal_jatuh_tempo);
                $paymentDate = Carbon::parse($payment->tanggal_bayar);
                if ($paymentDate->gt($dueDate)) {
                    $totalDelay += $dueDate->diffInDays($paymentDate);
                }
            }
            $avgDelay = round($totalDelay / $latePayments->count(), 2);
        }

        return [
            $no,
            $pembayaran->user->name ?? 'N/A',
            $pembayaran->siswa->kelas->nama ?? 'N/A',
            $pembayaran->bulan,
            $pembayaran->tahun,
            $pembayaran->jumlah_spp,
            $this->getStatusLabel($pembayaran->status_bayar),
            $pembayaran->prediksi_status ? $this->getStatusLabel($pembayaran->prediksi_status) : 'Belum Diprediksi',
            $pembayaran->confidence_score ? round($pembayaran->confidence_score * 100, 2) : 0,
            $jumlahTerlambat,
            $avgDelay,
            $pembayaran->pendapatan_orang_tua ?? 0,
            $pembayaran->jarak_rumah_sekolah ?? 0,
            $pembayaran->tanggal_jatuh_tempo ? Carbon::parse($pembayaran->tanggal_jatuh_tempo)->format('d/m/Y') : '-',
            $pembayaran->tanggal_bayar ? Carbon::parse($pembayaran->tanggal_bayar)->format('d/m/Y') : '-',
        ];
    }

    public function styles(Worksheet $sheet)
    {
        return [
            1 => [
                'font' => ['bold' => true, 'color' => ['rgb' => 'FFFFFF']],
                'fill' => [
                    'fillType' => Fill::FILL_SOLID,
                    'startColor' => ['rgb' => '4F46E5']
                ],
                'alignment' => [
                    'horizontal' => Alignment::HORIZONTAL_CENTER,
                    'vertical' => Alignment::VERTICAL_CENTER,
                ],
            ],
        ];
    }

    public function title(): string
    {
        return 'Laporan Prediksi SPP';
    }

    private function getStatusLabel($status): string
    {
        return match($status) {
            'tepat_waktu' => 'Tepat Waktu',
            'terlambat' => 'Terlambat',
            'belum_bayar' => 'Belum Bayar',
            default => $status,
        };
    }
}