<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\PembayaranSPP;
use Illuminate\Support\Facades\DB;

class DebugSPPData extends Command
{
    protected $signature = 'spp:debug';
    protected $description = 'Debug SPP data distribution';

    public function handle()
    {
        $this->info('🔍 Analyzing SPP Data Distribution...');
        $this->newLine();
        
        // Total distribution
        $total = PembayaranSPP::count();
        $tepatWaktu = PembayaranSPP::where('status_bayar', 'tepat_waktu')->count();
        $terlambat = PembayaranSPP::where('status_bayar', 'terlambat')->count();
        $belumBayar = PembayaranSPP::where('status_bayar', 'belum_bayar')->count();
        
        $this->info('📊 OVERALL DISTRIBUTION:');
        $this->line("Total Payments: {$total}");
        $this->line("✅ Tepat Waktu: {$tepatWaktu} (" . round(($tepatWaktu/$total)*100, 1) . "%)");
        $this->line("⚠️  Terlambat: {$terlambat} (" . round(($terlambat/$total)*100, 1) . "%)");
        $this->line("🚨 Belum Bayar: {$belumBayar} (" . round(($belumBayar/$total)*100, 1) . "%)");
        
        $this->newLine();
        
        // Sample high-risk students
        $this->info('🔍 SAMPLE HIGH-RISK STUDENTS (with belum_bayar status):');
        $highRiskPayments = PembayaranSPP::where('status_bayar', 'belum_bayar')
            ->with('user')
            ->take(5)
            ->get();
            
        foreach ($highRiskPayments as $payment) {
            $this->line("\n👤 " . (isset($payment->user->name) ? $payment->user->name : 'N/A') . " - {$payment->bulan} {$payment->tahun}");
            
            // Get their history
            $history = $this->getStudentHistory($payment->user_id, $payment->bulan, $payment->tahun);
            $this->line("   History (6 bulan sebelumnya):");
            $this->line("   - Tepat Waktu: {$history['tepat']}");
            $this->line("   - Terlambat: {$history['terlambat']}");
            $this->line("   - Belum Bayar: {$history['belum_bayar']}");
            
            // Get ALL their payments
            $allPayments = PembayaranSPP::where('user_id', $payment->user_id)
                ->orderBy('tahun', 'desc')
                ->orderByRaw("FIELD(bulan, 'Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember') DESC")
                ->get();
                
            $this->line("   ALL Payments ({$allPayments->count()} total):");
            foreach ($allPayments as $p) {
                $statusIcon = $p->status_bayar === 'tepat_waktu' ? '✅' : 
                             ($p->status_bayar === 'terlambat' ? '⚠️' : '🚨');
                $this->line("     {$statusIcon} {$p->bulan} {$p->tahun}: {$p->status_bayar}");
            }
        }
        
        $this->newLine();
        
        // Check students with multiple belum_bayar
        $this->info('📈 STUDENTS WITH MULTIPLE BELUM_BAYAR:');
        $studentsWithBelumBayar = DB::table('pembayaran_spp')
            ->select('user_id', DB::raw('COUNT(*) as belum_bayar_count'))
            ->where('status_bayar', 'belum_bayar')
            ->groupBy('user_id')
            ->having('belum_bayar_count', '>=', 2)
            ->orderBy('belum_bayar_count', 'desc')
            ->limit(10)
            ->get();
            
        foreach ($studentsWithBelumBayar as $student) {
            $userName = \App\Models\User::find($student->user_id)?->name ?? 'Unknown';
            $this->line("  - {$userName}: {$student->belum_bayar_count} payments belum bayar");
        }
        
        return 0;
    }
    
    private function getStudentHistory($userId, $bulan, $tahun)
    {
        $bulanIndonesia = [
            'Januari' => 1, 'Februari' => 2, 'Maret' => 3, 'April' => 4,
            'Mei' => 5, 'Juni' => 6, 'Juli' => 7, 'Agustus' => 8,
            'September' => 9, 'Oktober' => 10, 'November' => 11, 'Desember' => 12
        ];

        $bulanNum = $bulanIndonesia[$bulan] ?? 1;
        $tahunTarget = $tahun;

        $terlambatCount = 0;
        $tepatCount = 0;
        $belumBayarCount = 0;

        for ($i = 1; $i <= 6; $i++) {
            $bulanSebelum = $bulanNum - $i;
            $tahunSebelum = $tahunTarget;

            if ($bulanSebelum <= 0) {
                $bulanSebelum += 12;
                $tahunSebelum -= 1;
            }

            $bulanKey = array_search($bulanSebelum, $bulanIndonesia);
            if ($bulanKey === false) continue;

            $payment = PembayaranSPP::where('user_id', $userId)
                ->where('bulan', $bulanKey)
                ->where('tahun', $tahunSebelum)
                ->first();

            if ($payment) {
                if ($payment->status_bayar === 'terlambat') $terlambatCount++;
                elseif ($payment->status_bayar === 'tepat_waktu') $tepatCount++;
                elseif ($payment->status_bayar === 'belum_bayar') $belumBayarCount++;
            }
        }

        return [
            'terlambat' => $terlambatCount,
            'tepat' => $tepatCount,
            'belum_bayar' => $belumBayarCount,
        ];
    }
}