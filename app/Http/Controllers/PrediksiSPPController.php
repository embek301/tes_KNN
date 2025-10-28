<?php

namespace App\Http\Controllers;

use App\Models\PembayaranSPP;
use App\Models\SiswaKelas;
use App\Models\User;
use App\Services\KNNService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Carbon\Carbon;
use Barryvdh\DomPDF\Facade\Pdf;
use Maatwebsite\Excel\Facades\Excel;
use App\Exports\PrediksiSPPExport;
class PrediksiSPPController extends Controller
{
    protected $knnService;

    private $latePaymentsCache = [];
    private $averageDelayCache = [];

    public function __construct(KNNService $knnService)
    {
        $this->knnService = $knnService;
    }

    public function index()
    {
        $this->latePaymentsCache = [];
        $this->averageDelayCache = [];
        $pembayaranSPP = PembayaranSPP::with(['user', 'siswa.kelas'])
            ->orderBy('created_at', 'desc')
            ->get()
            ->map(function ($pembayaran) {
                // ✅ HITUNG ULANG untuk setiap pembayaran
                $jumlahTerlambat = $this->calculateLatePayments($pembayaran->user_id);
                $avgKeterlambatan = $this->calculateAverageDelay($pembayaran->user_id);

                return [
                    'id' => $pembayaran->id,
                    'user_id' => $pembayaran->user_id,
                    'siswa_id' => $pembayaran->user->id ?? null,
                    'siswa_nama' => $pembayaran->user->name ?? 'N/A',
                    'kelas' => $pembayaran->siswa->kelas->nama ?? 'N/A',
                    'bulan' => $pembayaran->bulan,
                    'tahun' => $pembayaran->tahun,
                    'jumlah_spp' => $pembayaran->jumlah_spp,
                    'tanggal_jatuh_tempo' => $pembayaran->tanggal_jatuh_tempo,
                    'tanggal_bayar' => $pembayaran->tanggal_bayar,
                    'status_bayar' => $pembayaran->status_bayar,
                    'jumlah_terlambat_sebelumnya' => $jumlahTerlambat, // ✅ DARI DATABASE
                    'rata_rata_keterlambatan' => $avgKeterlambatan, // ✅ DARI DATABASE
                    'pendapatan_orang_tua' => $pembayaran->pendapatan_orang_tua,
                    'jarak_rumah_sekolah' => $pembayaran->jarak_rumah_sekolah,
                    'prediksi_status' => $pembayaran->prediksi_status,
                    'confidence_score' => $pembayaran->confidence_score,
                    'knn_details' => $pembayaran->knn_details,
                    'no_telp_ortu' => $pembayaran->siswa->no_telp_orang_tua ?? null, // ✅ TAMBAHKAN NOMOR TELEPON
                    'created_at' => $pembayaran->created_at,
                    'updated_at' => $pembayaran->updated_at,
                ];
            });

        $stats = [
            'total_siswa' => User::whereHas('roles', function ($q) {
                $q->where('name', 'siswa');
            })->count(),
            'tepat_waktu' => PembayaranSPP::where('status_bayar', PembayaranSPP::STATUS_TEPAT_WAKTU)->count(),
            'terlambat' => PembayaranSPP::where('status_bayar', PembayaranSPP::STATUS_TERLAMBAT)->count(),
            'belum_bayar' => PembayaranSPP::where('status_bayar', PembayaranSPP::STATUS_BELUM_BAYAR)->count(),
            'total_tagihan' => PembayaranSPP::sum('jumlah_spp'),
            'total_terbayar' => PembayaranSPP::whereIn('status_bayar', [PembayaranSPP::STATUS_TEPAT_WAKTU, PembayaranSPP::STATUS_TERLAMBAT])->sum('jumlah_spp'),
        ];

        $users = User::whereHas('roles', function ($q) {
            $q->where('name', 'siswa');
        })->select('id', 'name', 'email')->get();

        $latePaymentData = $this->getLatePaymentAlert();

        // FIX: Ambil latest prediksi per user_id, bukan semua
        $latestPredictions = PembayaranSPP::select('user_id', 'prediksi_status', 'confidence_score', 'prediksi_dibuat')
            ->whereNotNull('prediksi_status')
            ->whereNotNull('prediksi_dibuat')
            ->orderBy('prediksi_dibuat', 'desc')
            ->get()
            ->groupBy('user_id')
            ->map(fn($predictions) => $predictions->first());

        $siswaAkanTepatWaktu = $latestPredictions->where('prediksi_status', PembayaranSPP::STATUS_TEPAT_WAKTU)->count();
        $siswaAkanTerlambat = $latestPredictions->where('prediksi_status', PembayaranSPP::STATUS_TERLAMBAT)->count();
        $siswaAkanTidakBayar = $latestPredictions->where('prediksi_status', PembayaranSPP::STATUS_BELUM_BAYAR)->count();

        $avgConfidence = $latestPredictions->avg('confidence_score');
        $avgConfidencePercent = $avgConfidence ? round($avgConfidence * 100, 2) : 0;

        $confirmedAccuracy = $this->calculateConfirmedAccuracy();

        $prediksi_stats = [
            'total_siswa_diprediksi' => $latestPredictions->count(),
            'siswa_belum_diprediksi' => $stats['total_siswa'] - $latestPredictions->count(),
            'akan_tepat_waktu' => $siswaAkanTepatWaktu,
            'akan_terlambat' => $siswaAkanTerlambat,
            'akan_tidak_bayar' => $siswaAkanTidakBayar,
            'akurasi_prediksi' => $confirmedAccuracy > 0 ? $confirmedAccuracy : $avgConfidencePercent,
            'avg_confidence' => $avgConfidencePercent,
        ];

        \Log::info('=== PREDIKSI STATS (Final) ===', [
            'total_diprediksi' => $prediksi_stats['total_siswa_diprediksi'],
            'tepat_waktu' => $siswaAkanTepatWaktu,
            'terlambat' => $siswaAkanTerlambat,
            'belum_bayar' => $siswaAkanTidakBayar,
            'akurasi' => $prediksi_stats['akurasi_prediksi'],
        ]);

        return Inertia::render('PrediksiSPP/Index', [
            'pembayaranSPP' => $pembayaranSPP,
            'stats' => $stats,
            'prediksi_stats' => $prediksi_stats,
            'users' => $users,
            'late_payment_alert' => $latePaymentData['late_payments'],
            'alert_stats' => $latePaymentData['alert_stats'],
        ]);
    }

    private function calculateConfirmedAccuracy(): float
    {
        $confirmedPredictions = PembayaranSPP::whereNotNull('prediksi_status')
            ->whereNotNull('tanggal_bayar')
            ->whereIn('status_bayar', [PembayaranSPP::STATUS_TEPAT_WAKTU, PembayaranSPP::STATUS_TERLAMBAT])
            ->get();

        if ($confirmedPredictions->isEmpty()) {
            return 0;
        }

        $correct = $confirmedPredictions->filter(function ($payment) {
            return $payment->prediksi_status === $payment->status_bayar;
        })->count();

        return round(($correct / $confirmedPredictions->count()) * 100, 2);
    }

    public function store(Request $request)
    {
        $request->validate([
            'user_id' => ['required', 'exists:users,id'],
            'bulan' => ['required', 'string'],
            'tahun' => ['required', 'integer', 'min:2020'],
            'jumlah_spp' => ['required', 'numeric', 'min:0'],
            'tanggal_jatuh_tempo' => ['required', 'date'],
            'tanggal_bayar' => ['nullable', 'date'],
            'status_bayar' => ['required', 'in:belum_bayar,terlambat,tepat_waktu'],
            'pendapatan_orang_tua' => ['required', 'numeric', 'min:0'],
            'jarak_rumah_sekolah' => ['required', 'numeric', 'min:0'],
        ]);

        $existingPayment = PembayaranSPP::where('user_id', $request->user_id)
            ->where('bulan', $request->bulan)
            ->where('tahun', $request->tahun)
            ->first();

        if ($existingPayment) {
            return back()->withErrors(['error' => 'Data pembayaran untuk siswa dan periode ini sudah ada']);
        }

        $data = $request->all();
        $data['sisa_pembayaran'] = $request->jumlah_spp - ($request->jumlah_dibayar ?? 0);

        $pembayaranSPP = PembayaranSPP::create($data);

        $trainingData = $this->getTrainingDataBulk();
        $this->runKNNPredictionForSingleOptimized($pembayaranSPP, $trainingData);

        return redirect()->route('prediksi-spp.index')
            ->with('message', 'Data pembayaran SPP berhasil ditambahkan dan diprediksi.');
    }

    public function update(Request $request, PembayaranSPP $pembayaranSPP)
    {
        $request->validate([
            'user_id' => ['required', 'exists:users,id'],
            'bulan' => ['required', 'string'],
            'tahun' => ['required', 'integer', 'min:2020'],
            'jumlah_spp' => ['required', 'numeric', 'min:0'],
            'tanggal_jatuh_tempo' => ['required', 'date'],
            'tanggal_bayar' => ['nullable', 'date'],
            'status_bayar' => ['required', 'in:belum_bayar,terlambat,tepat_waktu'],
            'pendapatan_orang_tua' => ['required', 'numeric', 'min:0'],
            'jarak_rumah_sekolah' => ['required', 'numeric', 'min:0'],
        ]);

        $existingPayment = PembayaranSPP::where('user_id', $request->user_id)
            ->where('bulan', $request->bulan)
            ->where('tahun', $request->tahun)
            ->where('id', '!=', $pembayaranSPP->id)
            ->first();

        if ($existingPayment) {
            return back()->withErrors(['error' => 'Data pembayaran untuk siswa dan periode ini sudah ada']);
        }

        $data = $request->all();
        $data['sisa_pembayaran'] = $request->jumlah_spp - ($request->jumlah_dibayar ?? 0);

        $pembayaranSPP->update($data);

        $this->runKNNPredictionForSingle($pembayaranSPP);

        return redirect()->route('prediksi-spp.index')
            ->with('message', 'Data pembayaran SPP berhasil diperbarui.');
    }

    public function confirmPayment(Request $request, PembayaranSPP $pembayaranSPP)
    {
        $request->validate([
            'tanggal_bayar' => ['required', 'date'],
            'jumlah_dibayar' => ['required', 'numeric', 'min:0'],
            'metode_bayar' => ['required', 'string', 'in:tunai,transfer_bank,e_wallet,kartu_debit,va'],
            'keterangan_pembayaran' => ['nullable', 'string', 'max:500'],
        ]);

        if (
            $pembayaranSPP->status_bayar !== PembayaranSPP::STATUS_BELUM_BAYAR &&
            $pembayaranSPP->status_bayar !== PembayaranSPP::STATUS_TERLAMBAT
        ) {
            return back()->withErrors(['error' => 'Pembayaran ini sudah dikonfirmasi sebelumnya']);
        }

        DB::beginTransaction();
        try {
            $dueDate = Carbon::parse($pembayaranSPP->tanggal_jatuh_tempo);
            $paymentDate = Carbon::parse($request->tanggal_bayar);

            $status = $paymentDate->lte($dueDate) ? PembayaranSPP::STATUS_TEPAT_WAKTU : PembayaranSPP::STATUS_TERLAMBAT;

            $sisaPembayaran = $pembayaranSPP->jumlah_spp - $request->jumlah_dibayar;

            $updateData = [
                'tanggal_bayar' => $request->tanggal_bayar,
                'jumlah_dibayar' => $request->jumlah_dibayar,
                'sisa_pembayaran' => $sisaPembayaran,
                'status_bayar' => $status,
                'metode_bayar' => $request->metode_bayar,
                'keterangan_pembayaran' => $request->keterangan_pembayaran,
            ];

            if ($sisaPembayaran <= 0) {
                $updateData['tanggal_lunas'] = $request->tanggal_bayar;
            }

            $pembayaranSPP->update($updateData);
            $this->updatePredictionAccuracy($pembayaranSPP);

            DB::commit();

            return redirect()->route('prediksi-spp.index')
                ->with('message', 'Pembayaran SPP berhasil dikonfirmasi.');
        } catch (\Exception $e) {
            DB::rollBack();
            \Log::error('Error confirming payment: ' . $e->getMessage());
            return back()->withErrors(['error' => 'Gagal mengkonfirmasi pembayaran: ' . $e->getMessage()]);
        }
    }

    public function destroy(PembayaranSPP $pembayaranSPP)
    {
        $pembayaranSPP->delete();

        return redirect()->route('prediksi-spp.index')
            ->with('message', 'Data pembayaran SPP berhasil dihapus.');
    }

    /**
     * FIX: Analisis riwayat pembayaran 3 bulan sebelumnya dengan error handling
     */
    private function analyzePaymentHistory($userId, $bulan, $tahun): array
    {
        $bulanIndonesia = [
            'Januari' => 1,
            'Februari' => 2,
            'Maret' => 3,
            'April' => 4,
            'Mei' => 5,
            'Juni' => 6,
            'Juli' => 7,
            'Agustus' => 8,
            'September' => 9,
            'Oktober' => 10,
            'November' => 11,
            'Desember' => 12
        ];

        $bulanNum = $bulanIndonesia[$bulan] ?? 1;
        $tahunTarget = $tahun;

        $previousPayments = [];
        $terlambatCount = 0;
        $tepatlCount = 0;
        $belumBayarCount = 0;
        $totalDaysLate = 0;

        for ($i = 1; $i <= 3; $i++) {
            $bulanSebelum = $bulanNum - $i;
            $tahunSebelum = $tahunTarget;

            if ($bulanSebelum <= 0) {
                $bulanSebelum += 12;
                $tahunSebelum -= 1;
            }

            // FIX: Handle array_search return value properly
            $bulanKey = array_search($bulanSebelum, $bulanIndonesia);
            if ($bulanKey === false) {
                \Log::warning("Invalid bulan: {$bulanSebelum}");
                continue;
            }

            $payment = PembayaranSPP::where('user_id', $userId)
                ->where('bulan', $bulanKey)
                ->where('tahun', $tahunSebelum)
                ->first();

            if ($payment) {
                $previousPayments[] = [
                    'bulan' => $bulanKey,
                    'tahun' => $tahunSebelum,
                    'status' => $payment->status_bayar,
                    'tanggal_bayar' => $payment->tanggal_bayar,
                ];

                if ($payment->status_bayar === PembayaranSPP::STATUS_TERLAMBAT) {
                    $terlambatCount++;
                    if ($payment->tanggal_bayar && $payment->tanggal_jatuh_tempo) {
                        $daysLate = Carbon::parse($payment->tanggal_bayar)
                            ->diffInDays(Carbon::parse($payment->tanggal_jatuh_tempo), false);
                        $totalDaysLate += max(0, $daysLate);
                    }
                } elseif ($payment->status_bayar === PembayaranSPP::STATUS_TEPAT_WAKTU) {
                    $tepatlCount++;
                } elseif ($payment->status_bayar === PembayaranSPP::STATUS_BELUM_BAYAR) {
                    $belumBayarCount++;
                }
            }
        }

        $prediction = $this->determinePredictionFromHistory(
            $terlambatCount,
            $tepatlCount,
            $belumBayarCount,
            $totalDaysLate
        );

        return [
            'previous_payments' => $previousPayments,
            'terlambat_count' => $terlambatCount,
            'tepat_waktu_count' => $tepatlCount,
            'belum_bayar_count' => $belumBayarCount,
            'total_days_late' => $totalDaysLate,
            'avg_days_late' => $terlambatCount > 0 ? round($totalDaysLate / $terlambatCount, 1) : 0,
            'prediction' => $prediction['status'],
            'confidence' => $prediction['confidence'],
            'reason' => $prediction['reason'],
        ];
    }

    /**
     * FIX: Tentukan prediksi berdasarkan riwayat pembayaran dengan logic yang benar
     */
    private function determinePredictionFromHistory(
        int $terlambatCount,
        int $tepatCount,
        int $belumBayarCount,
        int $totalDaysLate = 0
    ): array {
        $totalData = $terlambatCount + $tepatCount + $belumBayarCount;
        $avgDaysLate = $terlambatCount > 0 ? $totalDaysLate / $terlambatCount : 0;

        // ============ PRIORITAS 1: BELUM BAYAR ============
        if ($belumBayarCount >= 1) {
            $confidence = 0.70 + (min($belumBayarCount, 3) * 0.08);
            return [
                'status' => PembayaranSPP::STATUS_BELUM_BAYAR,
                'confidence' => min(0.95, $confidence),
                'reason' => 'Siswa memiliki riwayat belum bayar ' . $belumBayarCount . ' dari 3 bulan terakhir. Risiko tinggi!'
            ];
        }

        // ============ PRIORITAS 2: TERLAMBAT KRONIS ============
        if ($terlambatCount >= 2 && $tepatCount === 0) {
            return [
                'status' => PembayaranSPP::STATUS_TERLAMBAT,
                'confidence' => 0.85,
                'reason' => 'Riwayat buruk: ' . $terlambatCount . 'x terlambat tanpa pembayaran tepat waktu'
            ];
        }

        if ($terlambatCount >= 2 && $avgDaysLate > 14) {
            return [
                'status' => PembayaranSPP::STATUS_TERLAMBAT,
                'confidence' => 0.80,
                'reason' => 'Terlambat kronis: ' . $terlambatCount . 'x dengan rata-rata ' . round($avgDaysLate, 1) . ' hari'
            ];
        }

        if ($terlambatCount === 3) {
            $confidence = $avgDaysLate > 30 ? 0.88 : 0.85;
            return [
                'status' => PembayaranSPP::STATUS_TERLAMBAT,
                'confidence' => $confidence,
                'reason' => 'Siswa terlambat 3 bulan berturut-turut dengan pola sangat konsisten buruk.'
            ];
        }

        if ($terlambatCount === 2 && $tepatCount >= 1) {
            return [
                'status' => PembayaranSPP::STATUS_TERLAMBAT,
                'confidence' => 0.78,
                'reason' => 'Siswa terlambat 2 dari 3 bulan. Pola pembayaran tidak stabil.'
            ];
        }

        if ($terlambatCount === 1) {
            return [
                'status' => PembayaranSPP::STATUS_TERLAMBAT,
                'confidence' => 0.65,
                'reason' => 'Siswa kadang terlambat. Monitor terus perkembangannya.'
            ];
        }

        // ============ PRIORITAS 3: TEPAT WAKTU ============
        if ($tepatCount === 3) {
            return [
                'status' => PembayaranSPP::STATUS_TEPAT_WAKTU,
                'confidence' => 0.95,
                'reason' => '✅ Siswa tepat waktu 3 bulan berturut-turut. Sangat konsisten.'
            ];
        }

        if ($tepatCount === 2) {
            return [
                'status' => PembayaranSPP::STATUS_TEPAT_WAKTU,
                'confidence' => 0.85,
                'reason' => 'Siswa umumnya tepat waktu (2/3 bulan). Pola pembayaran baik.'
            ];
        }

        if ($tepatCount === 1) {
            return [
                'status' => PembayaranSPP::STATUS_TEPAT_WAKTU,
                'confidence' => 0.60,
                'reason' => 'Siswa pernah tepat waktu. Data belum cukup untuk assessment lengkap.'
            ];
        }

        // ============ DEFAULT: DATA KOSONG ============
        return [
            'status' => PembayaranSPP::STATUS_BELUM_BAYAR,
            'confidence' => 0.65,
            'reason' => 'Tidak ada riwayat pembayaran yang jelas. Berisiko tinggi tidak bayar.'
        ];
    }

    /**
     * Run KNN prediction dengan history-based analysis sebagai prioritas
     */
    public function runPrediction()
    {
        try {
            DB::beginTransaction();

            $this->latePaymentsCache = [];
            $this->averageDelayCache = [];

            // FIX: Hanya ambil data yang benar-benar belum diprediksi
            $unpredictedPayments = PembayaranSPP::whereNull('prediksi_status')
                ->get();

            \Log::info('=== MULAI PREDIKSI ===', [
                'total_unpredicted' => $unpredictedPayments->count(),
            ]);

            $trainingData = $this->getTrainingDataBulk();

            $hasTepatWaktu = !empty($trainingData['tepat_waktu']);
            $hasTerlambat = !empty($trainingData['terlambat']);
            $hasBelumBayar = !empty($trainingData['belum_bayar']);

            \Log::info('=== TRAINING DATA ===', [
                'tepat_waktu_count' => count($trainingData['tepat_waktu']),
                'terlambat_count' => count($trainingData['terlambat']),
                'belum_bayar_count' => count($trainingData['belum_bayar']),
            ]);

            $categoriesWithData = ($hasTepatWaktu ? 1 : 0) + ($hasTerlambat ? 1 : 0) + ($hasBelumBayar ? 1 : 0);

            if ($categoriesWithData === 0) {
                DB::rollback();
                return back()->withErrors(['error' => 'Data training kosong. Jalankan seeder terlebih dahulu atau konfirmasi beberapa pembayaran.']);
            }

            $warningMessage = '';
            if ($categoriesWithData < 3) {
                $missing = [];
                if (!$hasTepatWaktu)
                    $missing[] = 'tepat_waktu';
                if (!$hasTerlambat)
                    $missing[] = 'terlambat';
                if (!$hasBelumBayar)
                    $missing[] = 'belum_bayar';
                $warningMessage = " Catatan: Kategori " . implode(', ', $missing) . " tidak punya training data.";
            }

            $predictedCount = 0;
            $predictionResults = [
                'tepat_waktu' => 0,
                'terlambat' => 0,
                'belum_bayar' => 0,
            ];

            foreach ($unpredictedPayments as $payment) {
                try {
                    $historyAnalysis = $this->analyzePaymentHistory(
                        $payment->user_id,
                        $payment->bulan,
                        $payment->tahun
                    );

                    $result = $this->runPredictionWithHistory($payment, $historyAnalysis, $trainingData);
                    if ($result) {
                        $predictedCount++;
                        $payment->refresh();
                        if ($payment->prediksi_status) {
                            $predictionResults[$payment->prediksi_status]++;
                        }
                    } else {
                        \Log::warning("Failed to predict payment {$payment->id}");
                    }
                } catch (\Exception $e) {
                    \Log::error("Prediction loop error for payment {$payment->id}: " . $e->getMessage());
                }
            }

            DB::commit();

            $this->latePaymentsCache = [];
            $this->averageDelayCache = [];

            \Log::info('=== HASIL PREDIKSI ===', [
                'total_predicted' => $predictedCount,
                'distribusi' => $predictionResults,
            ]);

            $message = "Prediksi KNN berhasil untuk {$predictedCount} data. Distribusi: " .
                "Tepat Waktu ({$predictionResults['tepat_waktu']}), " .
                "Terlambat ({$predictionResults['terlambat']}), " .
                "Belum Bayar ({$predictionResults['belum_bayar']})" .
                $warningMessage;

            return redirect()->route('prediksi-spp.index')
                ->with('message', $message);

        } catch (\Exception $e) {
            DB::rollback();
            \Log::error('Prediction Error: ' . $e->getMessage(), [
                'trace' => $e->getTraceAsString()
            ]);
            return back()->withErrors(['error' => 'Error: ' . $e->getMessage()]);
        }
    }

    /**
     * FIX: Jalankan prediksi dengan history-based + stratified KNN
     */
    private function runPredictionWithHistory(
        PembayaranSPP $payment,
        array $historyAnalysis,
        array $trainingData
    ): bool {
        try {
            // ✅ CLEAR CACHE untuk user ini
            unset($this->averageDelayCache[$payment->user_id]);
            unset($this->latePaymentsCache[$payment->user_id]);

            $daysSinceDue = Carbon::parse($payment->tanggal_jatuh_tempo)
                ->diffInDays(Carbon::now(), false);

            // ✅ HITUNG ULANG dengan cache yang fresh
            $jumlahTerlambat = $this->getCachedLatePayments($payment->user_id);
            $avgKeterlambatan = $this->getCachedAverageDelay($payment->user_id);

            \Log::info('=== CALCULATING FEATURES ===', [
                'user_id' => $payment->user_id,
                'jumlah_terlambat' => $jumlahTerlambat,
                'rata_rata_keterlambatan' => $avgKeterlambatan,
            ]);

            $features = [
                'jumlah_terlambat_sebelumnya' => $jumlahTerlambat,
                'rata_rata_keterlambatan' => $avgKeterlambatan,
                'pendapatan_orang_tua' => $payment->pendapatan_orang_tua ?? 0,
                'jarak_rumah_sekolah' => $payment->jarak_rumah_sekolah ?? 0,
                'jumlah_spp' => $payment->jumlah_spp ?? 0,
                'hari_sejak_jatuh_tempo' => $daysSinceDue,
            ];

            $knnPredictions = [];

            if (!empty($trainingData['tepat_waktu'])) {
                $filteredTepat = array_filter(
                    $trainingData['tepat_waktu'],
                    fn($item) => $item['id'] !== $payment->id
                );
                if (count($filteredTepat) >= 3) {
                    $knnPredictions['tepat_waktu'] = $this->knnService->predict(
                        $features,
                        array_values($filteredTepat),
                        min(5, count($filteredTepat))
                    );
                }
            }

            if (!empty($trainingData['terlambat'])) {
                $filteredTerlambat = array_filter(
                    $trainingData['terlambat'],
                    fn($item) => $item['id'] !== $payment->id
                );
                if (count($filteredTerlambat) >= 3) {
                    $knnPredictions['terlambat'] = $this->knnService->predict(
                        $features,
                        array_values($filteredTerlambat),
                        min(5, count($filteredTerlambat))
                    );
                }
            }

            if (!empty($trainingData['belum_bayar'])) {
                $filteredBelum = array_filter(
                    $trainingData['belum_bayar'],
                    fn($item) => $item['id'] !== $payment->id
                );
                if (count($filteredBelum) >= 3) {
                    $knnPredictions['belum_bayar'] = $this->knnService->predict(
                        $features,
                        array_values($filteredBelum),
                        min(5, count($filteredBelum))
                    );
                }
            }

            $finalPrediction = $this->combineHistoryAndStratifiedKNN(
                $historyAnalysis,
                $knnPredictions
            );

            // FIX: Log detail setiap prediksi
            \Log::info('=== PREDIKSI INDIVIDUAL ===', [
                'payment_id' => $payment->id,
                'siswa' => $payment->user->name ?? 'Unknown',
                'bulan' => $payment->bulan,
                'tahun' => $payment->tahun,
                'status_bayar_actual' => $payment->status_bayar,
                'history_prediction' => $historyAnalysis['prediction'],
                'history_confidence' => $historyAnalysis['confidence'],
                'knn_predictions' => [
                    'tepat_waktu' => isset($knnPredictions['tepat_waktu']) ? $knnPredictions['tepat_waktu']['class'] : 'N/A',
                    'terlambat' => isset($knnPredictions['terlambat']) ? $knnPredictions['terlambat']['class'] : 'N/A',
                    'belum_bayar' => isset($knnPredictions['belum_bayar']) ? $knnPredictions['belum_bayar']['class'] : 'N/A',
                ],
                'final_prediction' => $finalPrediction['class'],
                'final_confidence' => round($finalPrediction['confidence'], 3),
            ]);

            $payment->update([
                'prediksi_status' => $finalPrediction['class'],
                'confidence_score' => $finalPrediction['confidence'],
                'knn_details' => [
                    'stratified_knn_votes' => $knnPredictions,
                    'history_analysis' => $historyAnalysis,
                    'reasoning' => $finalPrediction['reasoning']
                ],
                'prediksi_dibuat' => now(),
                'jumlah_terlambat_sebelumnya' => $features['jumlah_terlambat_sebelumnya'],
                'rata_rata_keterlambatan' => $features['rata_rata_keterlambatan'], // ✅ NILAI SUDAH BENAR
            ]);

            return true;

        } catch (\Exception $e) {
            \Log::error('KNN Prediction Error: ' . $e->getMessage());
            return false;
        }
    }

    /**
     * FIX: Kombinasi history (70%) + stratified KNN (30%) dengan prioritas history
     */
    private function combineHistoryAndStratifiedKNN(array $historyAnalysis, array $knnPredictions): array
    {
        $historyStatus = $historyAnalysis['prediction'];
        $historyConfidence = $historyAnalysis['confidence'];
        $hasKnnData = isset($knnPredictions[$historyStatus]);
        $knnConfidence = $knnPredictions[$historyStatus]['confidence'] ?? 0;

        // FIX: Jika history sangat kuat (>=0.85), ikuti history tanpa ragu
        if ($historyConfidence >= 0.85) {
            return [
                'class' => $historyStatus,
                'confidence' => min(0.99, $historyConfidence * 0.95),
                'reasoning' => $historyAnalysis['reason'] . ($hasKnnData ? ' (Validasi KNN OK)' : ' (Tanpa validasi KNN)')
            ];
        }

        // FIX: Jika ada KNN data dan keduanya setuju dengan confidence cukup
        if ($hasKnnData && $historyConfidence >= 0.70 && $knnConfidence >= 0.60) {
            $finalConfidence = ($historyConfidence * 0.7) + ($knnConfidence * 0.3);
            return [
                'class' => $historyStatus,
                'confidence' => min(0.99, $finalConfidence),
                'reasoning' => $historyAnalysis['reason'] . ' (History + KNN agree)'
            ];
        }

        // FIX: Jika tidak ada KNN data tapi history cukup confident
        if (!$hasKnnData && $historyConfidence >= 0.60) {
            return [
                'class' => $historyStatus,
                'confidence' => min(0.95, $historyConfidence * 0.85),
                'reasoning' => $historyAnalysis['reason'] . ' (History only, no KNN data)'
            ];
        }

        // DEFAULT: Selalu ikuti history analysis (karena sudah validated)
        return [
            'class' => $historyStatus,
            'confidence' => max(0.50, $historyConfidence),  // Minimal confidence 0.50
            'reasoning' => $historyAnalysis['reason']
        ];
    }

    /**
     * Get training data stratified by status
     */
    private function getTrainingDataBulk(): array
    {
        return [
            PembayaranSPP::STATUS_TEPAT_WAKTU => $this->getTrainingDataByStatus(PembayaranSPP::STATUS_TEPAT_WAKTU),
            PembayaranSPP::STATUS_TERLAMBAT => $this->getTrainingDataByStatus(PembayaranSPP::STATUS_TERLAMBAT),
            PembayaranSPP::STATUS_BELUM_BAYAR => $this->getTrainingDataByStatus(PembayaranSPP::STATUS_BELUM_BAYAR),
        ];
    }

    /**
     * Get training data untuk status tertentu
     */
    private function getTrainingDataByStatus(string $status): array
    {
        $trainingPayments = PembayaranSPP::where('status_bayar', $status)->get();

        $trainingData = [];
        foreach ($trainingPayments as $item) {
            $daysSinceDue = 0;
            if ($item->tanggal_bayar && $item->tanggal_jatuh_tempo) {
                $daysSinceDue = Carbon::parse($item->tanggal_jatuh_tempo)
                    ->diffInDays(Carbon::parse($item->tanggal_bayar), false);
            }

            $trainingData[] = [
                'id' => $item->id,
                'features' => [
                    'jumlah_terlambat_sebelumnya' => $this->getCachedLatePayments($item->user_id),
                    'rata_rata_keterlambatan' => $this->getCachedAverageDelay($item->user_id),
                    'pendapatan_orang_tua' => $item->pendapatan_orang_tua ?? 0,
                    'jarak_rumah_sekolah' => $item->jarak_rumah_sekolah ?? 0,
                    'jumlah_spp' => $item->jumlah_spp ?? 0,
                    'hari_sejak_jatuh_tempo' => $daysSinceDue,
                ],
                'class' => $status
            ];
        }

        return $trainingData;
    }

    private function getCachedLatePayments($userId): int
    {
        if (!isset($this->latePaymentsCache[$userId])) {
            $this->latePaymentsCache[$userId] = PembayaranSPP::where('user_id', $userId)
                ->where('status_bayar', PembayaranSPP::STATUS_TERLAMBAT)
                ->count();
        }
        return $this->latePaymentsCache[$userId];
    }

    private function getCachedAverageDelay($userId): float
    {
        if (!isset($this->averageDelayCache[$userId])) {
            $latePayments = PembayaranSPP::where('user_id', $userId)
                ->where('status_bayar', PembayaranSPP::STATUS_TERLAMBAT)
                ->whereNotNull('tanggal_bayar')
                ->whereNotNull('tanggal_jatuh_tempo')
                ->get();

            if ($latePayments->isEmpty()) {
                $this->averageDelayCache[$userId] = 0.0;
            } else {
                $totalDelay = 0;
                $validCount = 0;

                foreach ($latePayments as $payment) {
                    $dueDate = Carbon::parse($payment->tanggal_jatuh_tempo);
                    $paymentDate = Carbon::parse($payment->tanggal_bayar);

                    // ✅ FIX: Urutan yang benar - dari due ke paid
                    if ($paymentDate->gt($dueDate)) {
                        $daysLate = $dueDate->diffInDays($paymentDate); // ← KEY FIX!
                        $totalDelay += $daysLate;
                        $validCount++;

                        \Log::debug("Late Payment Detail", [
                            'payment_id' => $payment->id,
                            'user_id' => $userId,
                            'due_date' => $dueDate->toDateString(),
                            'payment_date' => $paymentDate->toDateString(),
                            'days_late' => $daysLate,
                        ]);
                    }
                }

                $avgDelay = $validCount > 0
                    ? round($totalDelay / $validCount, 2)
                    : 0.0;

                $this->averageDelayCache[$userId] = $avgDelay;

                \Log::info("Average Delay Calculated", [
                    'user_id' => $userId,
                    'total_late_payments' => $latePayments->count(),
                    'valid_count' => $validCount,
                    'total_delay_days' => $totalDelay,
                    'average_delay' => $avgDelay,
                ]);
            }
        }

        return $this->averageDelayCache[$userId];
    }

    private function calculateLatePayments($userId): int
    {
        return $this->getCachedLatePayments($userId);
    }

    private function calculateAverageDelay($userId): float
    {
        return $this->getCachedAverageDelay($userId);
    }

    private function calculatePredictionAccuracy(): float
    {
        $confirmedPredictions = PembayaranSPP::whereNotNull('prediksi_status')
            ->whereNotNull('status_bayar')
            ->whereIn('status_bayar', [
                PembayaranSPP::STATUS_TEPAT_WAKTU,
                PembayaranSPP::STATUS_TERLAMBAT,
                PembayaranSPP::STATUS_BELUM_BAYAR
            ])
            ->get();

        if ($confirmedPredictions->isNotEmpty()) {
            $correct = $confirmedPredictions->filter(function ($payment) {
                return $payment->prediksi_status === $payment->status_bayar;
            })->count();

            return round(($correct / $confirmedPredictions->count()) * 100, 2);
        }

        $allPredictions = PembayaranSPP::whereNotNull('prediksi_status')
            ->whereNotNull('confidence_score')
            ->get();

        if ($allPredictions->isEmpty()) {
            return 0;
        }

        $avgConfidence = $allPredictions->avg('confidence_score');
        return round($avgConfidence * 100, 2);
    }

    private function updatePredictionAccuracy(PembayaranSPP $pembayaranSPP): void
    {
        \Log::info('Payment confirmed', [
            'id' => $pembayaranSPP->id,
            'predicted' => $pembayaranSPP->prediksi_status,
            'actual' => $pembayaranSPP->status_bayar,
            'match' => $pembayaranSPP->prediksi_status === $pembayaranSPP->status_bayar
        ]);
    }

    private function getLatePaymentAlert(): array
    {
        $latePayments = PembayaranSPP::with(['user', 'siswa.kelas'])
            ->where('status_bayar', PembayaranSPP::STATUS_BELUM_BAYAR)
            ->where('tanggal_jatuh_tempo', '<', Carbon::now())
            ->get()
            ->map(function ($pembayaran) {
                $daysLate = Carbon::parse($pembayaran->tanggal_jatuh_tempo)
                    ->diffInDays(Carbon::now(), false);

                return [
                    'id' => $pembayaran->id,
                    'siswa_nama' => $pembayaran->user->name ?? 'N/A',
                    'kelas' => $pembayaran->siswa->kelas->nama ?? 'N/A',
                    'bulan' => $pembayaran->bulan,
                    'tahun' => $pembayaran->tahun,
                    'jumlah_spp' => $pembayaran->jumlah_spp,
                    'tanggal_jatuh_tempo' => $pembayaran->tanggal_jatuh_tempo,
                    'hari_terlambat' => $daysLate,
                    'prediksi_status' => $pembayaran->prediksi_status,
                ];
            });

        $alertStats = [
            'total_terlambat' => $latePayments->count(),
            'total_nilai_terlambat' => $latePayments->sum('jumlah_spp'),
            'terlambat_1_7_hari' => $latePayments->filter(fn($p) => $p['hari_terlambat'] <= 7)->count(),
            'terlambat_8_30_hari' => $latePayments->filter(fn($p) => $p['hari_terlambat'] > 7 && $p['hari_terlambat'] <= 30)->count(),
            'terlambat_lebih_30_hari' => $latePayments->filter(fn($p) => $p['hari_terlambat'] > 30)->count(),
        ];

        return [
            'late_payments' => $latePayments,
            'alert_stats' => $alertStats,
        ];
    }

    private function runKNNPredictionForSingleOptimized(PembayaranSPP $payment, array $trainingData): bool
    {
        try {
            $historyAnalysis = $this->analyzePaymentHistory(
                $payment->user_id,
                $payment->bulan,
                $payment->tahun
            );

            return $this->runPredictionWithHistory($payment, $historyAnalysis, $trainingData);
        } catch (\Exception $e) {
            \Log::error('KNN Prediction Error for Payment ' . $payment->id . ': ' . $e->getMessage());
            return false;
        }
    }

    private function runKNNPredictionForSingle(PembayaranSPP $payment): bool
    {
        try {
            $trainingData = $this->getTrainingDataBulk();

            if (empty($trainingData['tepat_waktu']) && empty($trainingData['terlambat']) && empty($trainingData['belum_bayar'])) {
                return false;
            }

            $historyAnalysis = $this->analyzePaymentHistory(
                $payment->user_id,
                $payment->bulan,
                $payment->tahun
            );

            return $this->runPredictionWithHistory($payment, $historyAnalysis, $trainingData);
        } catch (\Exception $e) {
            \Log::error('KNN Prediction Error for Payment ' . $payment->id . ': ' . $e->getMessage());
            return false;
        }
    }
    /**
 * Preview PDF sebelum download
 */
public function previewPDF(Request $request)
{
    $pembayaranSPP = PembayaranSPP::with(['user', 'siswa.kelas'])
        ->orderBy('created_at', 'desc')
        ->get()
        ->map(function ($pembayaran) {
            $jumlahTerlambat = $this->calculateLatePayments($pembayaran->user_id);
            $avgKeterlambatan = $this->calculateAverageDelay($pembayaran->user_id);

            return [
                'id' => $pembayaran->id,
                'siswa_nama' => $pembayaran->user->name ?? 'N/A',
                'kelas' => $pembayaran->siswa->kelas->nama ?? 'N/A',
                'bulan' => $pembayaran->bulan,
                'tahun' => $pembayaran->tahun,
                'jumlah_spp' => $pembayaran->jumlah_spp,
                'status_bayar' => $pembayaran->status_bayar,
                'prediksi_status' => $pembayaran->prediksi_status,
                'confidence_score' => $pembayaran->confidence_score,
                'jumlah_terlambat_sebelumnya' => $jumlahTerlambat,
                'rata_rata_keterlambatan' => $avgKeterlambatan,
                'pendapatan_orang_tua' => $pembayaran->pendapatan_orang_tua,
                'jarak_rumah_sekolah' => $pembayaran->jarak_rumah_sekolah,
            ];
        });

    $stats = [
        'total_siswa' => User::whereHas('roles', function ($q) {
            $q->where('name', 'siswa');
        })->count(),
        'tepat_waktu' => PembayaranSPP::where('status_bayar', PembayaranSPP::STATUS_TEPAT_WAKTU)->count(),
        'terlambat' => PembayaranSPP::where('status_bayar', PembayaranSPP::STATUS_TERLAMBAT)->count(),
        'belum_bayar' => PembayaranSPP::where('status_bayar', PembayaranSPP::STATUS_BELUM_BAYAR)->count(),
        'total_tagihan' => PembayaranSPP::sum('jumlah_spp'),
        'total_terbayar' => PembayaranSPP::whereIn('status_bayar', [
            PembayaranSPP::STATUS_TEPAT_WAKTU, 
            PembayaranSPP::STATUS_TERLAMBAT
        ])->sum('jumlah_spp'),
    ];

    $latestPredictions = PembayaranSPP::select('user_id', 'prediksi_status', 'confidence_score', 'prediksi_dibuat')
        ->whereNotNull('prediksi_status')
        ->whereNotNull('prediksi_dibuat')
        ->orderBy('prediksi_dibuat', 'desc')
        ->get()
        ->groupBy('user_id')
        ->map(fn($predictions) => $predictions->first());

    $prediksi_stats = [
        'total_siswa_diprediksi' => $latestPredictions->count(),
        'akan_tepat_waktu' => $latestPredictions->where('prediksi_status', PembayaranSPP::STATUS_TEPAT_WAKTU)->count(),
        'akan_terlambat' => $latestPredictions->where('prediksi_status', PembayaranSPP::STATUS_TERLAMBAT)->count(),
        'akan_tidak_bayar' => $latestPredictions->where('prediksi_status', PembayaranSPP::STATUS_BELUM_BAYAR)->count(),
        'akurasi_prediksi' => $this->calculateConfirmedAccuracy(),
    ];

    return Inertia::render('PrediksiSPP/PreviewPDF', [
        'pembayaranSPP' => $pembayaranSPP,
        'stats' => $stats,
        'prediksi_stats' => $prediksi_stats,
        'generated_at' => now()->format('d/m/Y H:i:s'),
    ]);
}

/**
 * Download PDF
 */
public function exportPDF()
{
    try {
        $pembayaranSPP = PembayaranSPP::with(['user', 'siswa.kelas'])
            ->orderBy('created_at', 'desc')
            ->get()
            ->map(function ($pembayaran) {
                $jumlahTerlambat = $this->calculateLatePayments($pembayaran->user_id);
                $avgKeterlambatan = $this->calculateAverageDelay($pembayaran->user_id);

                return [
                    'siswa_nama' => $pembayaran->user->name ?? 'N/A',
                    'kelas' => $pembayaran->siswa->kelas->nama ?? 'N/A',
                    'bulan' => $pembayaran->bulan,
                    'tahun' => $pembayaran->tahun,
                    'jumlah_spp' => $pembayaran->jumlah_spp,
                    'status_bayar' => $pembayaran->status_bayar,
                    'prediksi_status' => $pembayaran->prediksi_status,
                    'confidence_score' => $pembayaran->confidence_score,
                    'jumlah_terlambat_sebelumnya' => $jumlahTerlambat,
                    'rata_rata_keterlambatan' => $avgKeterlambatan,
                ];
            });

        $stats = [
            'total_siswa' => User::whereHas('roles', function ($q) {
                $q->where('name', 'siswa');
            })->count(),
            'tepat_waktu' => PembayaranSPP::where('status_bayar', PembayaranSPP::STATUS_TEPAT_WAKTU)->count(),
            'terlambat' => PembayaranSPP::where('status_bayar', PembayaranSPP::STATUS_TERLAMBAT)->count(),
            'belum_bayar' => PembayaranSPP::where('status_bayar', PembayaranSPP::STATUS_BELUM_BAYAR)->count(),
        ];

        $latestPredictions = PembayaranSPP::select('user_id', 'prediksi_status')
            ->whereNotNull('prediksi_status')
            ->orderBy('prediksi_dibuat', 'desc')
            ->get()
            ->groupBy('user_id')
            ->map(fn($predictions) => $predictions->first());

        $prediksi_stats = [
            'akan_tepat_waktu' => $latestPredictions->where('prediksi_status', PembayaranSPP::STATUS_TEPAT_WAKTU)->count(),
            'akan_terlambat' => $latestPredictions->where('prediksi_status', PembayaranSPP::STATUS_TERLAMBAT)->count(),
            'akan_tidak_bayar' => $latestPredictions->where('prediksi_status', PembayaranSPP::STATUS_BELUM_BAYAR)->count(),
            'akurasi_prediksi' => $this->calculateConfirmedAccuracy(),
        ];

        $pdf = PDF::loadView('exports.prediksi-spp-pdf', [
            'pembayaranSPP' => $pembayaranSPP,
            'stats' => $stats,
            'prediksi_stats' => $prediksi_stats,
            'generated_at' => now()->format('d/m/Y H:i:s'),
        ]);

        $pdf->setPaper('a4', 'landscape');
        
        $filename = 'laporan-prediksi-spp-' . date('YmdHis') . '.pdf';
        
        // ✅ FIX: Return binary response with proper headers
        return response()->streamDownload(function() use ($pdf) {
            echo $pdf->output();
        }, $filename, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'attachment; filename="' . $filename . '"',
        ]);
        
    } catch (\Exception $e) {
        \Log::error('PDF Export Error: ' . $e->getMessage());
        return back()->withErrors(['error' => 'Gagal mengekspor PDF: ' . $e->getMessage()]);
    }
}

/**
 * Export Excel
 */
public function exportExcel()
{
    return Excel::download(
        new PrediksiSPPExport(), 
        'laporan-prediksi-spp-' . date('YmdHis') . '.xlsx'
    );
}
}