<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\PembayaranSPP;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class RunSPPPrediction extends Command
{
    protected $signature = 'spp:predict {--force : Force re-predict all data} {--debug : Show debug info}';
    protected $description = 'Run KNN prediction for SPP payments';

    public function handle()
    {
        $this->info('🚀 Starting SPP Prediction...');
        
        $query = PembayaranSPP::query();
        
        if ($this->option('force')) {
            $this->warn('⚠️  Force mode: Re-predicting ALL data...');
            $query->update([
                'prediksi_status' => null,
                'confidence_score' => null,
                'prediksi_dibuat' => null,
            ]);
        }
        
        $unpredicted = $query->whereNull('prediksi_status')->get();
        $this->info("Found {$unpredicted->count()} payments to predict");
        
        if ($unpredicted->isEmpty()) {
            $this->info('✅ All payments already predicted!');
            return 0;
        }
        
        // 🔥 DEBUG: Sample belum_bayar payments
        if ($this->option('debug')) {
            $this->newLine();
            $this->warn('🔍 DEBUG MODE - Checking belum_bayar payments:');
            $belumBayarSample = $unpredicted->where('status_bayar', 'belum_bayar')->take(3);
            foreach ($belumBayarSample as $p) {
                $this->line("Payment ID {$p->id}: status_bayar = '{$p->status_bayar}' (type: " . gettype($p->status_bayar) . ")");
                $this->line("  Comparison result: " . ($p->status_bayar === 'belum_bayar' ? 'TRUE' : 'FALSE'));
                $this->line("  Raw attributes: " . json_encode($p->getAttributes()['status_bayar'] ?? 'NULL'));
            }
            $this->newLine();
        }
        
        $bar = $this->output->createProgressBar($unpredicted->count());
        $bar->start();
        
        $results = ['tepat_waktu' => 0, 'terlambat' => 0, 'belum_bayar' => 0];
        $highRiskStudents = [];
        $debugCounter = 0;
        
        foreach ($unpredicted as $payment) {
            try {
                // Get full history (all payments before this one)
                $stats = $this->analyzeFullHistory($payment->user_id, $payment->bulan, $payment->tahun);
                
                // 🔥 FIX: Get raw status_bayar without any casting issues
                $currentStatusRaw = $payment->getAttributes()['status_bayar'] ?? null;
                
                // Debug first 3 belum_bayar
                if ($this->option('debug') && $currentStatusRaw === 'belum_bayar' && $debugCounter < 3) {
                    $this->newLine();
                    $this->warn("DEBUG Payment {$payment->id}:");
                    $this->line("  User: {$payment->user->name}");
                    $this->line("  Status (raw): '{$currentStatusRaw}'");
                    $this->line("  History: BB={$stats['belum_bayar']}, T={$stats['terlambat']}, TW={$stats['tepat']}");
                    $debugCounter++;
                }
                
                $prediction = $this->determinePrediction($stats, $currentStatusRaw);
                
                if ($this->option('debug') && $currentStatusRaw === 'belum_bayar' && $debugCounter <= 3) {
                    $this->line("  Prediction: {$prediction['status']} (confidence: {$prediction['confidence']})");
                }
                
                $payment->update([
                    'prediksi_status' => $prediction['status'],
                    'confidence_score' => $prediction['confidence'],
                    'jumlah_terlambat_sebelumnya' => $stats['terlambat'],
                    'prediksi_dibuat' => now(),
                ]);
                
                $results[$prediction['status']]++;
                
                if ($prediction['status'] === 'belum_bayar') {
                    $highRiskStudents[] = [
                        'name' => $payment->user->name ?? 'N/A',
                        'confidence' => round($prediction['confidence'] * 100, 1) . '%',
                        'history' => "BB:{$stats['belum_bayar']} T:{$stats['terlambat']} TW:{$stats['tepat']} | Total:{$stats['total']}"
                    ];
                }
                
            } catch (\Exception $e) {
                $this->error("Error for payment {$payment->id}: {$e->getMessage()}");
            }
            
            $bar->advance();
        }
        
        $bar->finish();
        $this->newLine(2);
        
        $this->info('========== PREDICTION RESULTS ==========');
        $this->line("✅ Tepat Waktu: {$results['tepat_waktu']}");
        $this->line("⚠️  Terlambat: {$results['terlambat']}");
        $this->line("🚨 Belum Bayar (High Risk): {$results['belum_bayar']}");
        
        if (!empty($highRiskStudents)) {
            $this->newLine();
            $this->warn('🚨 HIGH RISK STUDENTS:');
            foreach (array_slice($highRiskStudents, 0, 20) as $student) {
                $this->line("  - {$student['name']} ({$student['confidence']}) | {$student['history']}");
            }
            
            if (count($highRiskStudents) > 20) {
                $this->line("  ... and " . (count($highRiskStudents) - 20) . " more");
            }
        }
        
        $this->newLine();
        $this->info('✅ Prediction completed!');
        
        return 0;
    }
    
    private function analyzeFullHistory($userId, $bulan, $tahun)
    {
        $bulanIndonesia = [
            'Januari' => 1, 'Februari' => 2, 'Maret' => 3, 'April' => 4,
            'Mei' => 5, 'Juni' => 6, 'Juli' => 7, 'Agustus' => 8,
            'September' => 9, 'Oktober' => 10, 'November' => 11, 'Desember' => 12
        ];

        $bulanNum = $bulanIndonesia[$bulan] ?? 1;

        // Get ALL payments before this date
        $allPayments = PembayaranSPP::where('user_id', $userId)
            ->where(function($query) use ($tahun, $bulanNum) {
                $query->where('tahun', '<', $tahun)
                      ->orWhere(function($q) use ($tahun, $bulanNum) {
                          $q->where('tahun', $tahun)
                            ->whereRaw("FIELD(bulan, 'Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember') < ?", [$bulanNum]);
                      });
            })
            ->get();

        $terlambatCount = 0;
        $tepatCount = 0;
        $belumBayarCount = 0;

        foreach ($allPayments as $p) {
            $status = $p->getAttributes()['status_bayar'] ?? null;
            if ($status === 'terlambat') $terlambatCount++;
            elseif ($status === 'tepat_waktu') $tepatCount++;
            elseif ($status === 'belum_bayar') $belumBayarCount++;
        }

        return [
            'terlambat' => $terlambatCount,
            'tepat' => $tepatCount,
            'belum_bayar' => $belumBayarCount,
            'total' => $allPayments->count(),
        ];
    }
    
    private function determinePrediction($stats, $currentStatus = null)
    {
        $terlambat = $stats['terlambat'];
        $tepat = $stats['tepat'];
        $belumBayar = $stats['belum_bayar'];
        $total = $stats['total'];
        
        // 🔥 CRITICAL FIX: Status aktual adalah sinyal terkuat!
        // Jika payment ini belum_bayar, maka predict tidak_bayar
        if ($currentStatus === 'belum_bayar') {
            // Hitung confidence berdasarkan history
            $confidence = 0.75; // Base confidence
            
            if ($belumBayar >= 3) $confidence = 0.95;
            elseif ($belumBayar >= 2) $confidence = 0.90;
            elseif ($belumBayar >= 1) $confidence = 0.85;
            elseif ($terlambat >= 5) $confidence = 0.85;
            elseif ($terlambat >= 3) $confidence = 0.80;
            
            return [
                'status' => 'tidak_bayar',
                'confidence' => $confidence,
            ];
        }
        
        // Untuk yang BUKAN belum_bayar, analisis history
        
        // CASE 1: Tidak ada history (siswa baru atau bulan pertama)
        if ($total === 0) {
            // Prediksi berdasarkan status aktual
            if ($currentStatus === 'terlambat') {
                return ['status' => 'terlambat', 'confidence' => 0.65];
            }
            return ['status' => 'tepat_waktu', 'confidence' => 0.60];
        }
        
        // CASE 2: Ada history belum_bayar (SANGAT HIGH RISK)
        if ($belumBayar >= 4) {
            return ['status' => 'belum_bayar', 'confidence' => 0.95];
        }
        
        if ($belumBayar >= 3) {
            return ['status' => 'belum_bayar', 'confidence' => 0.90];
        }
        
        if ($belumBayar >= 2) {
            $confidence = 0.82;
            if ($terlambat >= 3) $confidence += 0.06;
            return [
                'status' => 'belum_bayar',
                'confidence' => min(0.95, $confidence),
            ];
        }
        
        if ($belumBayar >= 1) {
            // Ada 1 belum bayar di history
            if ($terlambat >= 5 || ($terlambat >= 3 && $tepat <= 2)) {
                return ['status' => 'belum_bayar', 'confidence' => 0.82];
            }
            if ($tepat <= 2) {
                return ['status' => 'belum_bayar', 'confidence' => 0.75];
            }
            return ['status' => 'terlambat', 'confidence' => 0.78];
        }
        
        // CASE 3: Tidak ada belum_bayar, tapi banyak terlambat
        if ($terlambat >= 8) {
            if ($tepat <= 2) {
                return ['status' => 'belum_bayar', 'confidence' => 0.85];
            }
            return ['status' => 'terlambat', 'confidence' => 0.88];
        }
        
        if ($terlambat >= 6) {
            $ratio = $terlambat / max($total, 1);
            if ($ratio >= 0.75) { // 75%+ terlambat
                return ['status' => 'terlambat', 'confidence' => 0.88];
            }
            return ['status' => 'terlambat', 'confidence' => 0.82];
        }
        
        if ($terlambat >= 4) {
            if ($tepat <= 1) {
                return ['status' => 'terlambat', 'confidence' => 0.85];
            }
            if ($terlambat > $tepat * 2) {
                return ['status' => 'terlambat', 'confidence' => 0.80];
            }
            return ['status' => 'terlambat', 'confidence' => 0.75];
        }
        
        if ($terlambat >= 2) {
            if ($terlambat > $tepat) {
                return ['status' => 'terlambat', 'confidence' => 0.72];
            }
        }
        
        // CASE 4: Pattern tepat waktu yang konsisten
        if ($tepat >= 10) {
            return ['status' => 'tepat_waktu', 'confidence' => 0.95];
        }
        
        if ($tepat >= 8) {
            return ['status' => 'tepat_waktu', 'confidence' => 0.90];
        }
        
        if ($tepat >= 6 && $terlambat <= 2) {
            return ['status' => 'tepat_waktu', 'confidence' => 0.88];
        }
        
        if ($tepat >= 4 && $terlambat <= 1) {
            return ['status' => 'tepat_waktu', 'confidence' => 0.82];
        }
        
        // CASE 5: Dominasi tepat waktu
        if ($tepat > $terlambat && $tepat >= 3) {
            return ['status' => 'tepat_waktu', 'confidence' => 0.75];
        }
        
        // CASE 6: Red flag - tidak pernah tepat waktu
        if ($tepat === 0 && $terlambat >= 3) {
            return ['status' => 'terlambat', 'confidence' => 0.78];
        }
        
        if ($tepat === 0 && $terlambat >= 1) {
            return ['status' => 'terlambat', 'confidence' => 0.70];
        }
        
        // Default: ambil dari status aktual
        if ($currentStatus === 'terlambat') {
            return ['status' => 'terlambat', 'confidence' => 0.65];
        }
        
        return ['status' => 'tepat_waktu', 'confidence' => 0.60];
    }
}