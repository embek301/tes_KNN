<?php

namespace App\Http\Controllers;

use App\Models\PembayaranSPP;
use App\Models\SiswaKelas;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Carbon\Carbon;
use Illuminate\Support\Facades\Log;

class PembayaranSPPController extends Controller
{
    /**
     * Display a listing of SPP payments.
     */
    public function index()
    {
        // Update status untuk pembayaran yang sudah jatuh tempo
       

        // Get next month for prediction display
        $nextMonth = Carbon::now()->addMonth();
        $bulanDepan = $this->getIndonesianMonth($nextMonth->format('F'));
        $tahunDepan = $nextMonth->year;

        $pembayaranSPP = PembayaranSPP::with(['user', 'siswa.kelas'])
            ->orderBy('tahun', 'desc')
            ->orderBy('bulan', 'desc')
            ->get()
            ->map(function ($pembayaran) {
                return [
                    'id' => $pembayaran->id,
                    'user_id' => $pembayaran->user_id,
                    'siswa_id' => $pembayaran->siswa->id ?? null,
                    'siswa_nama' => $pembayaran->user->name ?? 'N/A',
                    'kelas' => $pembayaran->siswa->kelas->nama ?? 'N/A',
                    'bulan' => $pembayaran->bulan,
                    'tahun' => $pembayaran->tahun,
                    'jumlah_spp' => $pembayaran->jumlah_spp,
                    'tanggal_jatuh_tempo' => $pembayaran->tanggal_jatuh_tempo,
                    'tanggal_bayar' => $pembayaran->tanggal_bayar,
                    'status_bayar' => $pembayaran->status_bayar,
                    'jumlah_dibayar' => $pembayaran->jumlah_dibayar,
                    'sisa_pembayaran' => $pembayaran->sisa_pembayaran,
                    'metode_bayar' => $pembayaran->metode_bayar,
                    'keterangan_pembayaran' => $pembayaran->keterangan_pembayaran,
                    'prediksi_status' => $pembayaran->prediksi_status,
                    'confidence_score' => $pembayaran->confidence_score,
                    'jumlah_terlambat_sebelumnya' => $this->calculateLatePayments($pembayaran->user_id),
                    'rata_rata_keterlambatan' => $this->calculateAverageDelay($pembayaran->user_id),
                    'pendapatan_orang_tua' => $pembayaran->pendapatan_orang_tua,
                    'jarak_rumah_sekolah' => $pembayaran->jarak_rumah_sekolah,
                    'transportasi' => $pembayaran->transportasi,
                    'jumlah_saudara' => $pembayaran->jumlah_saudara,
                    'kondisi_rumah' => $pembayaran->kondisi_rumah,
                    
                ];
            });

        // Get users with siswa role for the form, include siswa data
        $users = User::whereHas('roles', function($q) {
            $q->where('name', 'siswa');
        })
        ->with('siswaKelas')
        ->select('id', 'name', 'email')
        ->get()
        ->map(function($user) {
            // Ambil data siswa pertama (karena hasMany mengembalikan collection)
            $siswa = $user->siswaKelas->first();
            
            if ($siswa) {
                $pendapatanAyah = $siswa->pendapatan_ayah ?? 0;
                $pendapatanIbu = $siswa->pendapatan_ibu ?? 0;
                $totalPendapatan = $pendapatanAyah + $pendapatanIbu;
                
                return [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'siswa' => [
                        'pendapatan_orang_tua' => $totalPendapatan,
                        'jarak_rumah_sekolah' => $siswa->jarak_rumah_sekolah ?? 0,
                        'transportasi' => $siswa->transportasi,
                        'jumlah_saudara' => $siswa->jumlah_saudara,
                        'kondisi_rumah' => $siswa->kondisi_rumah,
                        'no_telp_orang_tua' => $siswa->no_telp_orang_tua,
                    ],
                ];
            }
            
            return [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'siswa' => null,
            ];
        });

        // Calculate statistics
        $stats = [
            'total_siswa' => User::whereHas('roles', function($q) {
                $q->where('name', 'siswa');
            })->count(),
            'tepat_waktu' => PembayaranSPP::where('status_bayar', 'tepat_waktu')->count(),
            'terlambat' => PembayaranSPP::where('status_bayar', 'terlambat')->count(),
            'belum_bayar' => PembayaranSPP::where('status_bayar', 'belum_bayar')->count(),
            'total_tagihan' => PembayaranSPP::sum('jumlah_spp'),
            'total_terbayar' => PembayaranSPP::whereIn('status_bayar', ['tepat_waktu', 'terlambat'])
                ->sum('jumlah_dibayar'),
        ];

        // Get next month alert data
        $nextMonthAlert = $this->getNextMonthAlert();

        return Inertia::render('PembayaranSPP/Index', [
            'pembayaranSPP' => $pembayaranSPP,
            'users' => $users,
            'stats' => $stats,
            'next_month_alert' => $nextMonthAlert,
        ]);
    }

    /**
     * Store a newly created SPP payment.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'user_id' => ['required', 'exists:users,id'],
            'bulan' => ['required', 'string'],
            'tahun' => ['required', 'integer', 'min:2020'],
            'jumlah_spp' => ['required', 'numeric', 'min:0'],
            'tanggal_jatuh_tempo' => ['required', 'date'],
            'tanggal_bayar' => ['nullable', 'date'],
            'status_bayar' => ['required', 'in:belum_bayar,terlambat,tepat_waktu'],
            'jumlah_dibayar' => ['nullable', 'numeric', 'min:0'],
            'metode_bayar' => ['nullable', 'string'],
            'keterangan_pembayaran' => ['nullable', 'string'],
            'pendapatan_orang_tua' => ['required', 'numeric', 'min:0'],
            'jarak_rumah_sekolah' => ['required', 'numeric', 'min:0'],
            'transportasi' => ['nullable', 'string'],
            'jumlah_saudara' => ['nullable', 'integer', 'min:0'],
            'kondisi_rumah' => ['nullable', 'string'],
        ]);

        // Check if payment already exists
        $existingPayment = PembayaranSPP::where('user_id', $validated['user_id'])
            ->where('bulan', $validated['bulan'])
            ->where('tahun', $validated['tahun'])
            ->first();

        if ($existingPayment) {
            return back()->withErrors(['error' => 'Data pembayaran untuk siswa dan periode ini sudah ada']);
        }

        // Get siswa data to populate fields
        $siswa = SiswaKelas::where('user_id', $validated['user_id'])->first();

        DB::beginTransaction();
        try {
            // Create payment record
            $pembayaran = PembayaranSPP::create([
                'user_id' => $validated['user_id'],
                'bulan' => $validated['bulan'],
                'tahun' => $validated['tahun'],
                'jumlah_spp' => $validated['jumlah_spp'],
                'tanggal_jatuh_tempo' => $validated['tanggal_jatuh_tempo'],
                'tanggal_bayar' => $validated['tanggal_bayar'],
                'status_bayar' => $validated['status_bayar'],
                'jumlah_dibayar' => $validated['jumlah_dibayar'] ?? 0,
                'sisa_pembayaran' => $validated['jumlah_spp'] - ($validated['jumlah_dibayar'] ?? 0),
                'metode_bayar' => $validated['metode_bayar'],
                'keterangan_pembayaran' => $validated['keterangan_pembayaran'],
                'pendapatan_orang_tua' => $validated['pendapatan_orang_tua'],
                'jarak_rumah_sekolah' => $validated['jarak_rumah_sekolah'],
                'transportasi' => $validated['transportasi'] ?? ($siswa->transportasi ?? null),
                'jumlah_saudara' => $validated['jumlah_saudara'] ?? ($siswa->jumlah_saudara ?? null),
                'kondisi_rumah' => $validated['kondisi_rumah'] ?? ($siswa->kondisi_rumah ?? null),
                'jumlah_terlambat_sebelumnya' => $this->calculateLatePayments($validated['user_id']),
                'rata_rata_keterlambatan' => $this->calculateAverageDelay($validated['user_id']),
            ]);

            DB::commit();

            return redirect()->route('pembayaran-spp.index')
                ->with('message', 'Data pembayaran SPP berhasil ditambahkan');
        } catch (\Exception $e) {
            DB::rollBack();
            return back()->withErrors(['error' => 'Gagal menambahkan data pembayaran: ' . $e->getMessage()]);
        }
    }

    /**
     * Update the specified SPP payment.
     */
    public function update(Request $request, PembayaranSPP $pembayaranSPP)
    {
        $validated = $request->validate([
            'user_id' => ['required', 'exists:users,id'],
            'bulan' => ['required', 'string'],
            'tahun' => ['required', 'integer', 'min:2020'],
            'jumlah_spp' => ['required', 'numeric', 'min:0'],
            'tanggal_jatuh_tempo' => ['required', 'date'],
            'tanggal_bayar' => ['nullable', 'date'],
            'status_bayar' => ['required', 'in:belum_bayar,terlambat,tepat_waktu'],
            'jumlah_dibayar' => ['nullable', 'numeric', 'min:0'],
            'metode_bayar' => ['nullable', 'string'],
            'keterangan_pembayaran' => ['nullable', 'string'],
            'pendapatan_orang_tua' => ['required', 'numeric', 'min:0'],
            'jarak_rumah_sekolah' => ['required', 'numeric', 'min:0'],
            'transportasi' => ['nullable', 'string'],
            'jumlah_saudara' => ['nullable', 'integer', 'min:0'],
            'kondisi_rumah' => ['nullable', 'string'],
        ]);

        // Check duplicate (excluding current record)
        $existingPayment = PembayaranSPP::where('user_id', $validated['user_id'])
            ->where('bulan', $validated['bulan'])
            ->where('tahun', $validated['tahun'])
            ->where('id', '!=', $pembayaranSPP->id)
            ->first();

        if ($existingPayment) {
            return back()->withErrors(['error' => 'Data pembayaran untuk siswa dan periode ini sudah ada']);
        }

        DB::beginTransaction();
        try {
            $pembayaranSPP->update([
                'user_id' => $validated['user_id'],
                'bulan' => $validated['bulan'],
                'tahun' => $validated['tahun'],
                'jumlah_spp' => $validated['jumlah_spp'],
                'tanggal_jatuh_tempo' => $validated['tanggal_jatuh_tempo'],
                'tanggal_bayar' => $validated['tanggal_bayar'],
                'status_bayar' => $validated['status_bayar'],
                'jumlah_dibayar' => $validated['jumlah_dibayar'] ?? 0,
                'sisa_pembayaran' => $validated['jumlah_spp'] - ($validated['jumlah_dibayar'] ?? 0),
                'metode_bayar' => $validated['metode_bayar'],
                'keterangan_pembayaran' => $validated['keterangan_pembayaran'],
                'pendapatan_orang_tua' => $validated['pendapatan_orang_tua'],
                'jarak_rumah_sekolah' => $validated['jarak_rumah_sekolah'],
                'transportasi' => $validated['transportasi'],
                'jumlah_saudara' => $validated['jumlah_saudara'],
                'kondisi_rumah' => $validated['kondisi_rumah'],
                'jumlah_terlambat_sebelumnya' => $this->calculateLatePayments($validated['user_id']),
                'rata_rata_keterlambatan' => $this->calculateAverageDelay($validated['user_id']),
            ]);

            DB::commit();

            return redirect()->route('pembayaran-spp.index')
                ->with('message', 'Data pembayaran SPP berhasil diperbarui');
        } catch (\Exception $e) {
            DB::rollBack();
            return back()->withErrors(['error' => 'Gagal memperbarui data pembayaran: ' . $e->getMessage()]);
        }
    }

    /**
     * Confirm payment for SPP.
     */
    public function confirmPayment(Request $request, PembayaranSPP $pembayaranSPP)
    {
        $validated = $request->validate([
            'tanggal_bayar' => ['required', 'date'],
            'jumlah_dibayar' => ['required', 'numeric', 'min:0', 'max:' . $pembayaranSPP->jumlah_spp],
            'metode_bayar' => ['required', 'string', 'in:tunai,transfer_bank,e_wallet,kartu_debit,va'],
            'keterangan_pembayaran' => ['nullable', 'string', 'max:500'],
        ]);

        // Check if already paid
        if ($pembayaranSPP->status_bayar !== 'belum_bayar' && $pembayaranSPP->status_bayar !== 'terlambat') {
            return back()->withErrors(['error' => 'Pembayaran ini sudah dikonfirmasi sebelumnya']);
        }

        DB::beginTransaction();
        try {
            // Determine status based on payment date vs due date
            $dueDate = Carbon::parse($pembayaranSPP->tanggal_jatuh_tempo);
            $paymentDate = Carbon::parse($validated['tanggal_bayar']);
            
            $status = $paymentDate->lte($dueDate) 
                ? PembayaranSPP::STATUS_TEPAT_WAKTU 
                : PembayaranSPP::STATUS_TERLAMBAT;

            $sisaPembayaran = $pembayaranSPP->jumlah_spp - $validated['jumlah_dibayar'];

            $updateData = [
                'tanggal_bayar' => $validated['tanggal_bayar'],
                'jumlah_dibayar' => $validated['jumlah_dibayar'],
                'sisa_pembayaran' => $sisaPembayaran,
                'status_bayar' => $status,
                'metode_bayar' => $validated['metode_bayar'],
                'keterangan_pembayaran' => $validated['keterangan_pembayaran'],
            ];

            // If fully paid, set tanggal_lunas
            if ($sisaPembayaran <= 0) {
                $updateData['tanggal_lunas'] = $validated['tanggal_bayar'];
            }

            $pembayaranSPP->update($updateData);

            // Recalculate historical data after payment
            $pembayaranSPP->update([
                'jumlah_terlambat_sebelumnya' => $this->calculateLatePayments($pembayaranSPP->user_id),
                'rata_rata_keterlambatan' => $this->calculateAverageDelay($pembayaranSPP->user_id),
            ]);

            DB::commit();

            return redirect()->route('pembayaran-spp.index')
                ->with('message', 'Pembayaran SPP berhasil dikonfirmasi');
        } catch (\Exception $e) {
            DB::rollBack();
            \Log::error('Error confirming payment: ' . $e->getMessage());
            return back()->withErrors(['error' => 'Gagal mengkonfirmasi pembayaran: ' . $e->getMessage()]);
        }
    }

    /**
     * Remove the specified SPP payment.
     */
    public function destroy(PembayaranSPP $pembayaranSPP)
    {
        try {
            $pembayaranSPP->delete();

            return redirect()->route('pembayaran-spp.index')
                ->with('message', 'Data pembayaran SPP berhasil dihapus');
        } catch (\Exception $e) {
            return back()->withErrors(['error' => 'Gagal menghapus data pembayaran: ' . $e->getMessage()]);
        }
    }

    /**
     * Display SPP payments for logged-in student.
     */
    public function mySPP()
    {
        $userId = auth()->id();

        $pembayaranSPP = PembayaranSPP::with(['user', 'siswa.kelas'])
            ->where('user_id', $userId)
            ->orderBy('tahun', 'desc')
            ->orderBy('bulan', 'desc')
            ->get()
            ->map(function ($pembayaran) {
                return [
                    'id' => $pembayaran->id,
                    'bulan' => $pembayaran->bulan,
                    'tahun' => $pembayaran->tahun,
                    'jumlah_spp' => $pembayaran->jumlah_spp,
                    'tanggal_jatuh_tempo' => $pembayaran->tanggal_jatuh_tempo,
                    'tanggal_bayar' => $pembayaran->tanggal_bayar,
                    'status_bayar' => $pembayaran->status_bayar,
                    'jumlah_dibayar' => $pembayaran->jumlah_dibayar,
                    'sisa_pembayaran' => $pembayaran->sisa_pembayaran,
                    'metode_bayar' => $pembayaran->metode_bayar,
                ];
            });

        $stats = [
            'total_tagihan' => PembayaranSPP::where('user_id', $userId)->sum('jumlah_spp'),
            'total_terbayar' => PembayaranSPP::where('user_id', $userId)->sum('jumlah_dibayar'),
            'total_belum_bayar' => PembayaranSPP::where('user_id', $userId)
                ->where('status_bayar', 'belum_bayar')->count(),
        ];

        return Inertia::render('PembayaranSPP/MySPP', [
            'pembayaranSPP' => $pembayaranSPP,
            'stats' => $stats,
        ]);
    }

    /**
     * Calculate late payments count for a student.
     */
    private function calculateLatePayments($userId): int
    {
        return PembayaranSPP::where('user_id', $userId)
            ->where('status_bayar', 'terlambat')
            ->count();
    }

    /**
     * Calculate average delay in days for a student.
     */
    private function calculateAverageDelay($userId): float
    {
        $latePayments = PembayaranSPP::where('user_id', $userId)
            ->where('status_bayar', 'terlambat')
            ->whereNotNull('tanggal_bayar')
            ->whereNotNull('tanggal_jatuh_tempo')
            ->get();

        if ($latePayments->isEmpty()) {
            return 0.0;
        }

        $totalDelay = $latePayments->sum(function ($payment) {
            return Carbon::parse($payment->tanggal_bayar)
                ->diffInDays(Carbon::parse($payment->tanggal_jatuh_tempo), false);
        });

        return round($totalDelay / $latePayments->count(), 2);
    }

    /**
     * Get Indonesian month name from English month name.
     */
    private function getIndonesianMonth($englishMonth): string
    {
        $bulanIndonesia = [
            'January' => 'Januari',
            'February' => 'Februari',
            'March' => 'Maret',
            'April' => 'April',
            'May' => 'Mei',
            'June' => 'Juni',
            'July' => 'Juli',
            'August' => 'Agustus',
            'September' => 'September',
            'October' => 'Oktober',
            'November' => 'November',
            'December' => 'Desember'
        ];

        return $bulanIndonesia[$englishMonth] ?? $englishMonth;
    }

    /**
     * Get alert data for SPP payments due next month.
     */
    private function getNextMonthAlert()
    {
        $nextMonth = Carbon::now()->addMonth();
        $bulan = $this->getIndonesianMonth($nextMonth->format('F'));
        $tahun = $nextMonth->year;

        $duePayments = PembayaranSPP::with(['user'])
            ->where('bulan', $bulan)
            ->where('tahun', $tahun)
            ->where('status_bayar', 'belum_bayar')
            ->get();

        return [
            'bulan' => $bulan,
            'tahun' => $tahun,
            'jumlah_tagihan' => $duePayments->count(),
            'siswa' => $duePayments->map(function ($pembayaran) {
                return [
                    'id' => $pembayaran->user->id ?? null,
                    'name' => $pembayaran->user->name ?? 'N/A',
                    'jumlah_spp' => $pembayaran->jumlah_spp,
                ];
            }),
        ];
    }
}