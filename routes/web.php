<?php

use App\Http\Controllers\Auth\AuthenticatedSessionController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\Guru\EvaluasiRekanController;
use App\Http\Controllers\GuruController;
use App\Http\Controllers\HasilEvaluasiController;
use App\Http\Controllers\Kepsek\EvaluasiFormController;
use App\Http\Controllers\KriteriaController;
use App\Http\Controllers\MataPelajaranController;
use App\Http\Controllers\PeriodeEvaluasiController;
use App\Http\Controllers\RekomendasiController;
use App\Http\Controllers\SiswaController;
use App\Http\Controllers\UserController;
use App\Http\Controllers\PrediksiSPPController;
use App\Http\Controllers\PembayaranSPPController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use Illuminate\Support\Facades\DB;

Route::redirect('/', '/dashboard')->name('home');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('/dashboard', [DashboardController::class, 'index'])->name('dashboard');

    Route::prefix('hasil-evaluasi')->group(function () {
        Route::get('', [HasilEvaluasiController::class, 'index'])->name('hasil-evaluasi.index');
        Route::get('/{hasilEvaluasi}/detail', [HasilEvaluasiController::class, 'detail'])->name('hasil-evaluasi.detail');
        Route::post('calculate', [HasilEvaluasiController::class, 'calculateAndSave'])
            ->name('hasil-evaluasi.calculate');
    });
    Route::get('/hasil-evaluasi/{hasilEvaluasi}/export', [HasilEvaluasiController::class, 'export'])->name('hasil-evaluasi.export');
    Route::get('/hasil-evaluasi/export-all', [HasilEvaluasiController::class, 'exportAll'])->name('hasil-evaluasi.export-all');

    Route::prefix('guru')->group(function () {
        Route::get('', [GuruController::class, 'index'])->name('guru.index');
        Route::post('', [GuruController::class, 'store'])->name('guru.store');
        Route::post('{guru}', [GuruController::class, 'update'])->name('guru.update');
        Route::put('{guru}/toggle-active', [GuruController::class, 'toggleActive'])->name('guru.toggle-active');
        Route::delete('{guru}', [GuruController::class, 'destroy'])->name('guru.destroy');
    });

    Route::middleware(['role:admin'])->group(function () {
        Route::prefix('admin')->group(function () {
            Route::prefix('users')->group(function () {
                Route::get('', [UserController::class, 'index'])->name('users.index');
                Route::post('', [UserController::class, 'store'])->name('users.store');
                Route::post('update/{user}', [UserController::class, 'update'])->name('users.update');
                Route::post('{user}/toggle-active', [UserController::class, 'toggleActive'])->name('users.toggle-active');
            });

            Route::prefix('kelas')->group(function () {
                Route::get('', [App\Http\Controllers\KelasController::class, 'index'])->name('kelas.index');
                Route::post('', [App\Http\Controllers\KelasController::class, 'store'])->name('kelas.store');
                Route::get('{kela}', [App\Http\Controllers\KelasController::class, 'show'])->name('kelas.show');
                Route::post('{kela}/update', [App\Http\Controllers\KelasController::class, 'update'])->name('kelas.update');
                Route::delete('{kela}/delete', [App\Http\Controllers\KelasController::class, 'destroy'])->name('kelas.destroy');
            });

            Route::prefix('siswa')->group(function () {
                Route::get('', [SiswaController::class, 'index'])->name('siswa.index');
                Route::post('', [SiswaController::class, 'store'])->name('siswa.store');
                Route::patch('/{siswa}', [SiswaController::class, 'update'])->name('siswa.update');
                Route::delete('/{siswa}', [SiswaController::class, 'destroy'])->name('siswa.destroy');
                Route::patch('/{siswa}/toggle-active', [SiswaController::class, 'toggleActive'])->name('siswa.toggleActive');
                Route::patch('/{siswa}/reset-password', [SiswaController::class, 'resetPassword'])->name('siswa.resetPassword');
            });

            Route::prefix('mata-pelajaran')->group(function () {
                Route::get('', [MataPelajaranController::class, 'index'])->name('mata-pelajaran.index');
                Route::post('', [MataPelajaranController::class, 'store'])->name('mata-pelajaran.store');
                Route::post('/{mataPelajaran}', [MataPelajaranController::class, 'update'])->name('mata-pelajaran.update');
                Route::put('/{mataPelajaran}/toggle-active', [MataPelajaranController::class, 'toggleActive'])->name('mata-pelajaran.toggle-active');
                Route::delete('/{mataPelajaran}', [MataPelajaranController::class, 'destroy'])->name('mata-pelajaran.destroy');
            });

            Route::prefix('periode-evaluasi')->group(function () {
                Route::get('', [PeriodeEvaluasiController::class, 'index'])->name('periode-evaluasi.index');
                Route::post('', [PeriodeEvaluasiController::class, 'store'])->name('periode-evaluasi.store');
                Route::put('/{periodeEvaluasi}', [PeriodeEvaluasiController::class, 'update'])->name('periode-evaluasi.update');
                Route::put('/{periodeEvaluasi}/change-status', [PeriodeEvaluasiController::class, 'changeStatus'])->name('periode-evaluasi.change-status');
                Route::delete('/{periodeEvaluasi}', [PeriodeEvaluasiController::class, 'destroy'])->name('periode-evaluasi.destroy');
                Route::get('/{periodeEvaluasi}/summary', [PeriodeEvaluasiController::class, 'getSummary'])->name('periode-evaluasi.summary');
            });

            Route::prefix('kriteria')->group(function () {
                Route::get('', [KriteriaController::class, 'index'])->name('kriteria.index');
                Route::post('', [KriteriaController::class, 'store'])->name('kriteria.store');
                Route::put('/{kriteria}', [KriteriaController::class, 'update'])->name('kriteria.update');
                Route::put('/{kriteria}/toggle-active', [KriteriaController::class, 'toggleActive'])->name('kriteria.toggle-active');
                Route::delete('/{kriteria}', [KriteriaController::class, 'destroy'])->name('kriteria.destroy');
            });
        });
        Route::prefix('debug')->middleware(['auth'])->group(function () {
    
    // 6. Cek detail siswa berisiko tinggi
    Route::get('/high-risk-students', function () {
        $highRiskStudents = App\Models\PembayaranSPP::with(['user'])
            ->select('user_id', 'bulan', 'tahun', 'status_bayar', 'prediksi_status', 'confidence_score')
            ->whereNotNull('prediksi_status')
            ->where('prediksi_status', 'belum_bayar')
            ->orderBy('confidence_score', 'desc')
            ->get()
            ->groupBy('user_id')
            ->map(function ($payments, $userId) {
                $siswa = $payments->first()->user;
                return [
                    'user_id' => $userId,
                    'nama' => $siswa->name ?? 'N/A',
                    'total_predictions' => $payments->count(),
                    'avg_confidence' => round($payments->avg('confidence_score'), 3),
                    'latest_prediction' => $payments->sortByDesc('tahun')->first()->only(['bulan', 'tahun', 'prediksi_status', 'confidence_score']),
                ];
            })
            ->values();
        
        return response()->json([
            'message' => 'Siswa Berisiko Tinggi (Prediksi: belum_bayar)',
            'total' => $highRiskStudents->count(),
            'students' => $highRiskStudents,
        ]);
    });

    // 7. Cek history analysis untuk siswa tertentu
    Route::get('/history-analysis/{userId}', function ($userId) {
        $bulanIndonesia = [
            'Januari' => 1, 'Februari' => 2, 'Maret' => 3, 'April' => 4,
            'Mei' => 5, 'Juni' => 6, 'Juli' => 7, 'Agustus' => 8,
            'September' => 9, 'Oktober' => 10, 'November' => 11, 'Desember' => 12
        ];

        $payments = App\Models\PembayaranSPP::where('user_id', $userId)
            ->orderBy('tahun', 'desc')
            ->orderByRaw("FIELD(bulan, 'Desember', 'November', 'Oktober', 'September', 'Agustus', 'Juli', 'Juni', 'Mei', 'April', 'Maret', 'Februari', 'Januari')")
            ->limit(6)
            ->get()
            ->map(function ($p) {
                return [
                    'bulan' => $p->bulan,
                    'tahun' => $p->tahun,
                    'status_bayar' => $p->status_bayar,
                    'prediksi_status' => $p->prediksi_status,
                    'confidence' => $p->confidence_score,
                    'tanggal_bayar' => $p->tanggal_bayar,
                ];
            });

        $stats = [
            'tepat_waktu' => $payments->where('status_bayar', 'tepat_waktu')->count(),
            'terlambat' => $payments->where('status_bayar', 'terlambat')->count(),
            'belum_bayar' => $payments->where('status_bayar', 'belum_bayar')->count(),
        ];

        return response()->json([
            'user_id' => $userId,
            'nama' => App\Models\User::find($userId)->name ?? 'N/A',
            'last_6_months' => $payments,
            'statistics' => $stats,
        ]);
    });

    // 8. Compare predictions vs actual
    Route::get('/accuracy-check', function () {
        $confirmed = App\Models\PembayaranSPP::with(['user'])
            ->whereNotNull('prediksi_status')
            ->whereNotNull('tanggal_bayar')
            ->whereIn('status_bayar', ['tepat_waktu', 'terlambat', 'belum_bayar'])
            ->get()
            ->map(function ($p) {
                $match = $p->prediksi_status === $p->status_bayar;
                return [
                    'siswa' => $p->user->name ?? 'N/A',
                    'bulan' => $p->bulan,
                    'tahun' => $p->tahun,
                    'prediksi' => $p->prediksi_status,
                    'actual' => $p->status_bayar,
                    'match' => $match,
                    'confidence' => $p->confidence_score,
                ];
            });

        $totalConfirmed = $confirmed->count();
        $correctPredictions = $confirmed->where('match', true)->count();
        $accuracy = $totalConfirmed > 0 ? round(($correctPredictions / $totalConfirmed) * 100, 2) : 0;

        return response()->json([
            'message' => 'Accuracy Check (Confirmed Payments)',
            'total_confirmed' => $totalConfirmed,
            'correct_predictions' => $correctPredictions,
            'accuracy' => $accuracy . '%',
            'sample_data' => $confirmed->take(20),
        ]);
    });

    // 9. Reset & Rerun prediction (Web version)
    Route::get('/reset-and-predict', function () {
        try {
            // Reset
            DB::table('pembayaran_spp')->update([
                'prediksi_status' => null,
                'confidence_score' => null,
                'knn_details' => null,
                'prediksi_dibuat' => null
            ]);

            // Rerun
            $controller = app(App\Http\Controllers\PrediksiSPPController::class);
            $controller->runPrediction();

            // Get new stats
            $stats = [
                'tepat_waktu' => DB::table('pembayaran_spp')->where('prediksi_status', 'tepat_waktu')->count(),
                'terlambat' => DB::table('pembayaran_spp')->where('prediksi_status', 'terlambat')->count(),
                'belum_bayar' => DB::table('pembayaran_spp')->where('prediksi_status', 'belum_bayar')->count(),
            ];

            return response()->json([
                'message' => 'Reset & Prediction Complete!',
                'new_stats' => $stats,
                'redirect_to' => route('prediksi-spp.index'),
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ], 500);
        }
    });

    // 10. Export debug data
    Route::get('/export-debug-data', function () {
        $data = [
            'timestamp' => now()->toDateTimeString(),
            'distribution' => [
                'predictions' => [
                    'tepat_waktu' => DB::table('pembayaran_spp')->where('prediksi_status', 'tepat_waktu')->count(),
                    'terlambat' => DB::table('pembayaran_spp')->where('prediksi_status', 'terlambat')->count(),
                    'belum_bayar' => DB::table('pembayaran_spp')->where('prediksi_status', 'belum_bayar')->count(),
                ],
                'actual' => [
                    'tepat_waktu' => DB::table('pembayaran_spp')->where('status_bayar', 'tepat_waktu')->count(),
                    'terlambat' => DB::table('pembayaran_spp')->where('status_bayar', 'terlambat')->count(),
                    'belum_bayar' => DB::table('pembayaran_spp')->where('status_bayar', 'belum_bayar')->count(),
                ],
            ],
            'sample_high_risk' => DB::table('pembayaran_spp')
                ->where('prediksi_status', 'belum_bayar')
                ->orderBy('confidence_score', 'desc')
                ->limit(10)
                ->get(),
        ];

        return response()->json($data)
            ->header('Content-Disposition', 'attachment; filename="debug_data_' . date('Ymd_His') . '.json"');
    });
});
// Tambahkan route debug ini di web.php

Route::get('/debug/why-no-belum-bayar', function () {
    // Ambil 10 siswa yang punya status_bayar = 'belum_bayar' di database
    $siswaWithBelumBayar = DB::table('pembayaran_spp')
        ->select('user_id', DB::raw('COUNT(*) as total_belum_bayar'))
        ->where('status_bayar', 'belum_bayar')
        ->groupBy('user_id')
        ->orderByDesc('total_belum_bayar')
        ->limit(10)
        ->get();

    $analysis = [];

    foreach ($siswaWithBelumBayar as $siswa) {
        // Ambil 6 bulan terakhir
        $last6Months = DB::table('pembayaran_spp')
            ->where('user_id', $siswa->user_id)
            ->orderBy('tahun', 'desc')
            ->orderByRaw("FIELD(bulan, 'Oktober', 'September', 'Agustus', 'Juli', 'Juni', 'Mei', 'April', 'Maret', 'Februari', 'Januari', 'Desember', 'November')")
            ->limit(6)
            ->get();

        $tepatCount = $last6Months->where('status_bayar', 'tepat_waktu')->count();
        $terlambatCount = $last6Months->where('status_bayar', 'terlambat')->count();
        $belumBayarCount = $last6Months->where('status_bayar', 'belum_bayar')->count();

        // Cek apa ada yang sudah diprediksi
        $predicted = $last6Months->whereNotNull('prediksi_status')->first();

        $analysis[] = [
            'user_id' => $siswa->user_id,
            'nama' => DB::table('users')->where('id', $siswa->user_id)->value('name'),
            'total_belum_bayar_all_time' => $siswa->total_belum_bayar,
            'last_6_months_stats' => [
                'tepat_waktu' => $tepatCount,
                'terlambat' => $terlambatCount,
                'belum_bayar' => $belumBayarCount,
            ],
            'sudah_diprediksi' => $predicted ? [
                'bulan' => $predicted->bulan,
                'prediksi_status' => $predicted->prediksi_status,
                'confidence' => $predicted->confidence_score,
            ] : 'BELUM',
            'diagnosis' => $belumBayarCount === 0 
                ? '❌ MASALAH: Tidak ada belum_bayar di 6 bulan terakhir (di luar window!)' 
                : ($belumBayarCount >= 1 
                    ? '✅ ADA belum_bayar di window, seharusnya terdeteksi' 
                    : '⚠️ Unclear'),
        ];
    }

    // Summary
    $totalBelumBayarInDB = DB::table('pembayaran_spp')->where('status_bayar', 'belum_bayar')->count();
    $totalPredictedBelumBayar = DB::table('pembayaran_spp')->where('prediksi_status', 'belum_bayar')->count();

    // Cari siswa dengan belum_bayar di bulan 0-6 (Oktober 2025 mundur)
    $currentMonth = date('n'); // 10 untuk Oktober
    $currentYear = date('Y');  // 2025
    
    $recentBelumBayar = DB::table('pembayaran_spp')
        ->where('status_bayar', 'belum_bayar')
        ->where(function($q) use ($currentYear) {
            $q->where('tahun', '>=', $currentYear - 1);
        })
        ->whereIn('bulan', ['April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober'])
        ->count();

    return response()->json([
        'summary' => [
            'total_belum_bayar_in_database' => $totalBelumBayarInDB,
            'total_predicted_belum_bayar' => $totalPredictedBelumBayar,
            'recent_belum_bayar_last_6_months' => $recentBelumBayar,
            'gap' => $totalBelumBayarInDB - $totalPredictedBelumBayar,
        ],
        'sample_analysis' => $analysis,
        'recommendation' => $recentBelumBayar === 0 
            ? '🔴 PROBLEM: Tidak ada data belum_bayar di 6 bulan terakhir. Seeder pattern salah! Jalankan reseed dengan pattern yang benar.'
            : '🟡 Ada data belum_bayar tapi tidak terdeteksi. Logic prediction perlu diperbaiki.'
    ]);
});

// Tambahan: Cek distribusi per bulan
Route::get('/debug/distribution-by-month', function () {
    $distribution = DB::table('pembayaran_spp')
        ->select('bulan', 'tahun', 'status_bayar', DB::raw('COUNT(*) as total'))
        ->groupBy('bulan', 'tahun', 'status_bayar')
        ->orderBy('tahun', 'desc')
        ->orderByRaw("FIELD(bulan, 'Oktober', 'September', 'Agustus', 'Juli', 'Juni', 'Mei', 'April', 'Maret', 'Februari', 'Januari', 'Desember', 'November')")
        ->get()
        ->groupBy(function($item) {
            return $item->bulan . ' ' . $item->tahun;
        });

    return response()->json([
        'message' => 'Distribution per Month',
        'data' => $distribution,
    ]);
});
    });

    Route::middleware(['role:kepala_sekolah'])->group(function () {
        Route::prefix('kepsek')->group(function () {
            Route::get('/evaluasi-form', [EvaluasiFormController::class, 'index'])->name('kepsek.evaluasi-form.index');
            Route::get('/evaluasi-form/create/{guruId}', [EvaluasiFormController::class, 'create'])->name('kepsek.evaluasi-form.create');
            Route::post('/evaluasi-form', [EvaluasiFormController::class, 'store'])->name('kepsek.evaluasi-form.store');
            Route::get('/evaluasi-form/{id}', [EvaluasiFormController::class, 'show'])->name('kepsek.evaluasi-form.show');
            Route::get('/evaluasi-form/{id}/edit', [EvaluasiFormController::class, 'edit'])->name('kepsek.evaluasi-form.edit');
            Route::put('/evaluasi-form/{id}', [EvaluasiFormController::class, 'update'])->name('kepsek.evaluasi-form.update');
            Route::get('/evaluasi-form/{id}/export', [EvaluasiFormController::class, 'export'])->name('kepsek.evaluasi-form.export');

            Route::prefix('rekomendasi')->group(function () {
                Route::get('', [RekomendasiController::class, 'index'])->name('rekomendasi.index');
                Route::get('/create', [RekomendasiController::class, 'create'])->name('rekomendasi.create');
                Route::post('', [RekomendasiController::class, 'store'])->name('rekomendasi.store');
                Route::get('/{rekomendasi}', [RekomendasiController::class, 'show'])->name('rekomendasi.show');
                Route::get('/{rekomendasi}/edit', [RekomendasiController::class, 'edit'])->name('rekomendasi.edit');
                Route::put('/{rekomendasi}', [RekomendasiController::class, 'update'])->name('rekomendasi.update');
                Route::put('/{rekomendasi}/change-status', [RekomendasiController::class, 'changeStatus'])->name('rekomendasi.change-status');
                Route::delete('/{rekomendasi}', [RekomendasiController::class, 'destroy'])->name('rekomendasi.destroy');
            });
        });
    });

    Route::middleware(['role:guru'])->group(function () {
        Route::get('/evaluasi-rekan', [EvaluasiRekanController::class, 'index'])
            ->name('evaluasi-rekan.index');
        Route::get('/evaluasi-rekan/create/{guruId}', [EvaluasiRekanController::class, 'create'])
            ->name('evaluasi-rekan.create');
        Route::post('/evaluasi-rekan', [EvaluasiRekanController::class, 'store'])
            ->name('evaluasi-rekan.store');
        Route::get('/evaluasi-rekan/{id}', [EvaluasiRekanController::class, 'show'])
            ->name('evaluasi-rekan.show');
        Route::get('/evaluasi-rekan/{id}/edit', [EvaluasiRekanController::class, 'edit'])
            ->name('evaluasi-rekan.edit');
        Route::put('/evaluasi-rekan/{id}', [EvaluasiRekanController::class, 'update'])
            ->name('evaluasi-rekan.update');
        Route::get('/hasil-evaluasi-saya', [App\Http\Controllers\Guru\HasilEvaluasiController::class, 'index'])
            ->name('hasil-evaluasi-saya.index');
        Route::get('/hasil-evaluasi-saya/{id}', [App\Http\Controllers\Guru\HasilEvaluasiController::class, 'show'])
            ->name('hasil-evaluasi-saya.show');
    });

    Route::middleware(['auth', 'role:siswa'])->prefix('evaluasi-guru')->name('evaluasi-guru.')->group(function () {
        Route::get('/', [App\Http\Controllers\Siswa\EvaluasiGuruController::class, 'index'])->name('index');
        Route::get('/create/{guruId}', [App\Http\Controllers\Siswa\EvaluasiGuruController::class, 'create'])->name('create');
        Route::post('/', [App\Http\Controllers\Siswa\EvaluasiGuruController::class, 'store'])->name('store');
        Route::get('/{id}', [App\Http\Controllers\Siswa\EvaluasiGuruController::class, 'show'])->name('show');
        Route::get('/{id}/edit', [App\Http\Controllers\Siswa\EvaluasiGuruController::class, 'edit'])->name('edit');
        Route::put('/{id}', [App\Http\Controllers\Siswa\EvaluasiGuruController::class, 'update'])->name('update');
        Route::get('/{id}/export', [App\Http\Controllers\Siswa\EvaluasiGuruController::class, 'export'])->name('export');
        Route::get('/guru/{guruId}', [App\Http\Controllers\Siswa\EvaluasiGuruController::class, 'viewByGuru'])->name('view-by-guru');
    });

    // ============================================================
    // 🔥 ROUTES PEMBAYARAN & PREDIKSI SPP (UPDATED)
    // ============================================================
    
    // Routes untuk Admin & Kepala Sekolah
    Route::middleware(['auth', 'role:admin,kepala_sekolah'])->group(function () {
        
        // Pembayaran SPP Management (CRUD dasar)
        Route::prefix('pembayaran-spp')->name('pembayaran-spp.')->group(function () {
            Route::get('/', [PembayaranSPPController::class, 'index'])->name('index');
            Route::post('/', [PembayaranSPPController::class, 'store'])->name('store');
            Route::patch('/{pembayaranSPP}', [PembayaranSPPController::class, 'update'])->name('update');
            Route::delete('/{pembayaranSPP}', [PembayaranSPPController::class, 'destroy'])->name('destroy');
            Route::post('/{pembayaranSPP}/confirm', [PembayaranSPPController::class, 'confirmPayment'])->name('confirm');
        });

        // Prediksi SPP dengan KNN (Main Features)
        Route::prefix('prediksi-spp')->name('prediksi-spp.')->group(function () {
            Route::get('/', [PrediksiSPPController::class, 'index'])->name('index');
            Route::post('/', [PrediksiSPPController::class, 'store'])->name('store');
            Route::put('/{pembayaranSPP}', [PrediksiSPPController::class, 'update'])->name('update');
            Route::delete('/{pembayaranSPP}', [PrediksiSPPController::class, 'destroy'])->name('destroy');
            
            // 🔥 CORE PREDICTION FEATURES
            Route::post('/run-prediction', [PrediksiSPPController::class, 'runPrediction'])->name('run-prediction');
            Route::post('/{pembayaranSPP}/confirm', [PrediksiSPPController::class, 'confirmPayment'])->name('confirm');
             Route::get('/preview-pdf', [PrediksiSPPController::class, 'previewPDF'])->name('preview-pdf');
            Route::get('/export-pdf', [PrediksiSPPController::class, 'exportPDF'])->name('export-pdf');
            Route::get('/export-excel', [PrediksiSPPController::class, 'exportExcel'])->name('export-excel');
            // Export & Reports (opsional)
            Route::get('/export-predictions', [PrediksiSPPController::class, 'exportPredictions'])->name('export-predictions');
            Route::get('/accuracy-report', [PrediksiSPPController::class, 'accuracyReport'])->name('accuracy-report');
        });

        // ============================================================
        // 🔧 DEBUG ROUTES (UNTUK DEVELOPMENT - HAPUS DI PRODUCTION!)
        // ============================================================
        Route::prefix('debug')->group(function () {
            
            // 1. Cek distribusi status_bayar
            Route::get('/status-bayar', function () {
                $distribusi = App\Models\PembayaranSPP::select('status_bayar', DB::raw('count(*) as total'))
                    ->groupBy('status_bayar')
                    ->get();
                
                return response()->json([
                    'message' => 'Distribusi Status Bayar',
                    'data' => $distribusi,
                    'total' => App\Models\PembayaranSPP::count()
                ]);
            });

            // 2. Cek distribusi prediksi_status
            Route::get('/prediksi-status', function () {
                $distribusi = App\Models\PembayaranSPP::select('prediksi_status', DB::raw('count(*) as total'))
                    ->whereNotNull('prediksi_status')
                    ->groupBy('prediksi_status')
                    ->get();
                
                $belumDiprediksi = App\Models\PembayaranSPP::whereNull('prediksi_status')->count();
                
                return response()->json([
                    'message' => 'Distribusi Prediksi Status',
                    'data' => $distribusi,
                    'belum_diprediksi' => $belumDiprediksi,
                    'total' => App\Models\PembayaranSPP::count()
                ]);
            });

            // 3. Force prediction (reset & rerun)
            Route::get('/force-predict', function () {
                App\Models\PembayaranSPP::query()->update([
                    'prediksi_status' => null,
                    'confidence_score' => null,
                    'knn_details' => null,
                ]);
                
                $controller = app(PrediksiSPPController::class);
                return $controller->runPrediction();
            });

            // 4. Sample data
            Route::get('/sample-data', function () {
                $samples = App\Models\PembayaranSPP::with(['user'])
                    ->limit(10)
                    ->get()
                    ->map(function ($p) {
                        return [
                            'id' => $p->id,
                            'siswa' => $p->user->name ?? 'N/A',
                            'bulan' => $p->bulan,
                            'tahun' => $p->tahun,
                            'status_bayar' => $p->status_bayar,
                            'prediksi_status' => $p->prediksi_status,
                            'confidence_score' => $p->confidence_score,
                        ];
                    });
                
                return response()->json([
                    'message' => 'Sample 10 Data Pertama',
                    'data' => $samples
                ]);
            });

            // 5. Training data check
            Route::get('/training-data', function () {
                return response()->json([
                    'message' => 'Training Data Availability',
                    'tepat_waktu' => App\Models\PembayaranSPP::where('status_bayar', 'tepat_waktu')->count(),
                    'terlambat' => App\Models\PembayaranSPP::where('status_bayar', 'terlambat')->count(),
                    'belum_bayar' => App\Models\PembayaranSPP::where('status_bayar', 'belum_bayar')->count(),
                ]);
            });
        });
    });

    // Routes untuk Siswa
    Route::middleware(['auth', 'role:siswa'])->group(function () {
        Route::get('/pembayaran-spp-saya', [PembayaranSPPController::class, 'mySPP'])->name('pembayaran-spp.my');
    });
});

require __DIR__ . '/settings.php';
require __DIR__ . '/auth.php';

Route::get('/inactive-account', [AuthenticatedSessionController::class, 'inactiveAccount'])
    ->name('inactive-account');