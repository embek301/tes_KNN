<?php

namespace App\Http\Controllers;

use App\Models\Guru;
use App\Models\User;
use App\Models\MataPelajaran;
use App\Models\PembayaranSPP;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class GuruController extends Controller
{
    /**
     * Display a listing of guru.
     */
    public function index()
    {
        
        $guru = Guru::with([
            'user', 
            'mataPelajaran', 
            'siswaWaliKelas' => function($query) {
                $query->where('status', 'aktif');
            }
        ])->get();
        

        // Update bagian statistik pembayaran dalam method index()
        $guru->each(function($g) {
            // Ambil user_id dari semua siswa yang diwali oleh guru ini
            $siswaUserIds = $g->siswaWaliKelas->pluck('user_id')->toArray();
            
            if (count($siswaUserIds) > 0) {
                // Hitung statistik pembayaran SPP berdasarkan status_bayar
                // Ambil pembayaran SPP terbaru (bulan dan tahun terkini)
                $currentMonth = now()->month;
                $currentYear = now()->year;
                
                // Cek dulu data pembayaran bulan ini ada atau tidak
                $hasCurrentMonthData = PembayaranSPP::whereIn('user_id', $siswaUserIds)
                    ->where('bulan', $currentMonth)
                    ->where('tahun', $currentYear)
                    ->exists();
                
                if (!$hasCurrentMonthData) {
                    // Jika tidak ada data bulan ini, ambil bulan terakhir yang ada data
                    $latestPayment = PembayaranSPP::whereIn('user_id', $siswaUserIds)
                        ->orderBy('tahun', 'desc')
                        ->orderBy('bulan', 'desc')
                        ->first();
                    
                    if ($latestPayment) {
                        $currentMonth = $latestPayment->bulan;
                        $currentYear = $latestPayment->tahun;
                    }
                }
                
                // Gunakan konstanta dari model PembayaranSPP
                $statusBelumBayar = PembayaranSPP::STATUS_BELUM_BAYAR;
                $statusTerlambat = PembayaranSPP::STATUS_TERLAMBAT;
                $statusTepatWaktu = PembayaranSPP::STATUS_TEPAT_WAKTU;
                
                $statistikPembayaran = PembayaranSPP::whereIn('user_id', $siswaUserIds)
                    ->where('bulan', $currentMonth)
                    ->where('tahun', $currentYear)
                    ->select(
                        DB::raw('COUNT(*) as total_siswa'),
                        DB::raw("SUM(CASE WHEN status_bayar = '{$statusBelumBayar}' THEN 1 ELSE 0 END) as belum_bayar"),
                        DB::raw("SUM(CASE WHEN status_bayar = '{$statusTerlambat}' THEN 1 ELSE 0 END) as terlambat"),
                        DB::raw("SUM(CASE WHEN status_bayar = '{$statusTepatWaktu}' THEN 1 ELSE 0 END) as tepat_waktu"),
                        DB::raw("SUM(CASE WHEN status_bayar = '{$statusTepatWaktu}' THEN jumlah_dibayar ELSE 0 END) as total_bayar_tepat_waktu"),
                        DB::raw("SUM(CASE WHEN status_bayar = '{$statusTerlambat}' THEN jumlah_dibayar ELSE 0 END) as total_bayar_terlambat")
                    )
                    ->first();
                
                // Tambahkan informasi periode
                $g->periode_pembayaran = [
                    'bulan' => $currentMonth,
                    'tahun' => $currentYear,
                ];
                
                // Jika tidak ada data pembayaran untuk bulan ini, set semua ke 0
                if (!$statistikPembayaran || $statistikPembayaran->total_siswa == 0) {
                    $g->statistik_pembayaran = [
                        'total_siswa' => count($siswaUserIds),
                        'belum_bayar' => count($siswaUserIds), // Semua dianggap belum bayar
                        'terlambat' => 0,
                        'tepat_waktu' => 0,
                        'total_bayar_tepat_waktu' => 0,
                        'total_bayar_terlambat' => 0,
                    ];
                } else {
                    $g->statistik_pembayaran = [
                        'total_siswa' => count($siswaUserIds),
                        'belum_bayar' => (int) $statistikPembayaran->belum_bayar,
                        'terlambat' => (int) $statistikPembayaran->terlambat,
                        'tepat_waktu' => (int) $statistikPembayaran->tepat_waktu,
                        'total_bayar_tepat_waktu' => (float) $statistikPembayaran->total_bayar_tepat_waktu,
                        'total_bayar_terlambat' => (float) $statistikPembayaran->total_bayar_terlambat,
                    ];
                }
            } else {
                // Jika tidak ada siswa, set semua ke 0
                $g->statistik_pembayaran = [
                    'total_siswa' => 0,
                    'belum_bayar' => 0,
                    'terlambat' => 0,
                    'tepat_waktu' => 0,
                    'total_bayar_tepat_waktu' => 0,
                    'total_bayar_terlambat' => 0,
                ];
                $g->periode_pembayaran = null;
            }
        });
        
        $mataPelajaran = MataPelajaran::where('is_active', true)->get();
        
        return Inertia::render('Guru/index', [
            'guru' => $guru,
            'mataPelajaran' => $mataPelajaran,
        ]);
    }

    /**
     * Store a newly created guru in storage.
     */
    public function store(Request $request)
    {
        $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users,email'],
            'nip' => ['required', 'string', 'max:20', 'unique:tm_guru,nip'],
            'mata_pelajaran_id' => ['required', 'exists:tm_mata_pelajaran,id'],
            'tanggal_bergabung' => ['required', 'date'],
            'password' => ['required', 'string', 'min:8'],
        ]);

        // Buat user baru
        $user = User::create([
            'name' => $request->name,
            'email' => $request->email,
            'password' => Hash::make($request->password),
            'is_active' => true,
        ]);

        // Assign role guru
        $user->assignRole('guru');

        // Buat data guru
        $guru = Guru::create([
            'user_id' => $user->id,
            'nip' => $request->nip,
            'mata_pelajaran_id' => $request->mata_pelajaran_id,
            'tanggal_bergabung' => $request->tanggal_bergabung,
        ]);
        
        return redirect()->route('guru.index')
                        ->with('message', 'Data guru berhasil ditambahkan.');
    }

    /**
     * Update the specified guru in storage.
     */
    public function update(Request $request, Guru $guru)
    {
        $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', Rule::unique('users', 'email')->ignore($guru->user_id)],
            'nip' => ['required', 'string', 'max:20', Rule::unique('tm_guru', 'nip')->ignore($guru->id)],
            'mata_pelajaran_id' => ['required', 'exists:tm_mata_pelajaran,id'],
            'tanggal_bergabung' => ['required', 'date'],
            'password' => ['nullable', 'string', 'min:8'],
        ]);

        // Update user terkait
        $user = User::find($guru->user_id);
        $user->update([
            'name' => $request->name,
            'email' => $request->email,
        ]);

        // Jika ada password baru
        if ($request->password) {
            $user->update([
                'password' => Hash::make($request->password),
            ]);
        }

        // Update data guru
        $guru->update([
            'nip' => $request->nip,
            'mata_pelajaran_id' => $request->mata_pelajaran_id,
            'tanggal_bergabung' => $request->tanggal_bergabung,
        ]);
        
        return redirect()->route('guru.index')
                        ->with('message', 'Data guru berhasil diperbarui.');
    }

    /**
     * Toggle active status for user of the guru.
     */
    public function toggleActive(Guru $guru)
    {
        $user = User::find($guru->user_id);
        $user->update([
            'is_active' => !$user->is_active,
        ]);
        
        $status = $user->is_active ? 'diaktifkan' : 'dinonaktifkan';
        
        return redirect()->route('guru.index')
                        ->with('message', "Akun guru {$user->name} berhasil {$status}.");
    }

    /**
     * Remove the specified guru from storage.
     */
    public function destroy(Guru $guru)
    {
        // Periksa apakah guru adalah wali kelas dari siswa aktif
        $jumlahSiswaAktif = $guru->siswaWaliKelas()->where('status', 'aktif')->count();
        
        if ($jumlahSiswaAktif > 0) {
            return redirect()->route('guru.index')
                            ->with('error', "Guru tidak dapat dihapus karena masih menjadi wali kelas dari {$jumlahSiswaAktif} siswa aktif.");
        }
        
        // Simpan id user untuk dihapus setelah guru
        $userId = $guru->user_id;
        
        // Hapus guru
        $guru->delete();
        
        // Hapus user terkait
        User::destroy($userId);
        
        return redirect()->route('guru.index')
                        ->with('message', 'Data guru berhasil dihapus.');
    }
}