<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Models\Guru;
use App\Models\SiswaKelas;
use App\Models\PeriodeEvaluasi;
use App\Models\HasilEvaluasi;
use App\Models\Evaluasi;
use App\Models\Kriteria;
use App\Models\Kelas;
use App\Models\DetailEvaluasi;
use App\Models\PembayaranSPP;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Carbon\Carbon;

class DashboardController extends Controller
{
    public function index()
    {
        $user = Auth::user();
        $roles = $user->roles->pluck('name')->toArray();
        
        $dashboardData = [];
        
        if (in_array('admin', $roles)) {
            $dashboardData = $this->getAdminData();
        } elseif (in_array('kepala_sekolah', $roles)) {
            $dashboardData = $this->getKepalaSekolahData();
        } elseif (in_array('guru', $roles)) {
            $dashboardData = $this->getGuruData($user);
        } elseif (in_array('siswa', $roles)) {
            $dashboardData = $this->getSiswaData($user);
        }
        
        return Inertia::render('dashboard', [
            'dashboardData' => $dashboardData
        ]);
    }
    
    private function getAdminData()
    {
        // Statistics
        $totalUsers = User::count();
        $totalGuru = Guru::count();
        $evaluasiAktif = PeriodeEvaluasi::where('status', 'aktif')->count();
        $evaluasiSelesai = PeriodeEvaluasi::where('status', 'selesai')->count();
        
        // Prediksi Pembayaran - Siswa dengan Kategori Risiko menggunakan PembayaranSPP
        $siswaRisiko = DB::table('pembayaran_spp as ps')
            ->join('users as u', 'ps.user_id', '=', 'u.id')
            ->leftJoin('siswa as s', 'u.id', '=', 's.user_id')
            ->leftJoin('tm_kelas as k', 's.kelas_id', '=', 'k.id')
            ->select(
                'u.name as nama',
                'k.nama as kelas',
                'ps.status_bayar',
                'ps.prediksi_status',
                'ps.confidence_score',
                DB::raw('MAX(ps.tanggal_bayar) as terakhir_bayar'),
                DB::raw('DATEDIFF(NOW(), MAX(ps.tanggal_bayar)) as hari_sejak_bayar'),
                DB::raw('COUNT(ps.id) as total_transaksi')
            )
            ->groupBy('u.id', 'u.name', 'k.nama', 'ps.status_bayar', 'ps.prediksi_status', 'ps.confidence_score')
            ->get()
            ->map(function ($item) {
                // Logika prediksi risiko berdasarkan data PembayaranSPP
                $kategori = 'rendah';
                $alasan = 'Pembayaran lancar dan tepat waktu';
                
                if ($item->status_bayar === 'belum_bayar' || $item->prediksi_status === 'belum_bayar') {
                    $kategori = 'tinggi';
                    $alasan = 'Prediksi berisiko atau belum melakukan pembayaran';
                } elseif ($item->hari_sejak_bayar > 60) {
                    $kategori = 'tinggi';
                    $alasan = 'Tidak ada pembayaran dalam 2 bulan terakhir';
                } elseif ($item->hari_sejak_bayar > 30) {
                    $kategori = 'sedang';
                    $alasan = 'Pembayaran terakhir lebih dari 1 bulan';
                } elseif ($item->total_transaksi < 2) {
                    $kategori = 'sedang';
                    $alasan = 'Riwayat pembayaran terbatas';
                }
                
                return [
                    'nama' => $item->nama,
                    'kelas' => $item->kelas,
                    'kategori_risiko' => $kategori,
                    'alasan' => $alasan,
                    'confidence_score' => $item->confidence_score,
                    'prediksi_status' => $item->prediksi_status
                ];
            })
            ->sortByDesc(function($item) {
                // Sorting: tinggi > sedang > rendah
                if ($item['kategori_risiko'] === 'tinggi') return 3;
                if ($item['kategori_risiko'] === 'sedang') return 2;
                return 1;
            })
            ->values()
            ->take(10);
        
        // Statistik per Kelas berdasarkan PembayaranSPP
        $statistikPerKelas = DB::table('pembayaran_spp as ps')
            ->join('users as u', 'ps.user_id', '=', 'u.id')
            ->join('siswa as s', 'u.id', '=', 's.user_id')
            ->join('tm_kelas as k', 's.kelas_id', '=', 'k.id')
            ->select(
                'k.nama as kelas',
                DB::raw('SUM(CASE 
                    WHEN ps.status_bayar = "belum_bayar" OR ps.prediksi_status = "belum_bayar" OR DATEDIFF(NOW(), ps.tanggal_bayar) > 60 THEN 1 
                    ELSE 0 
                END) as tinggi'),
                DB::raw('SUM(CASE 
                    WHEN ps.status_bayar IN ("lunas", "bayar_terlambat", "tepat_waktu", "terlambat") AND DATEDIFF(NOW(), ps.tanggal_bayar) BETWEEN 30 AND 60 THEN 1 
                    ELSE 0 
                END) as sedang'),
                DB::raw('SUM(CASE 
                    WHEN ps.status_bayar IN ("lunas", "bayar_terlambat", "tepat_waktu", "terlambat") AND DATEDIFF(NOW(), ps.tanggal_bayar) < 30 THEN 1 
                    ELSE 0 
                END) as rendah')
            )
            ->groupBy('k.id', 'k.nama')
            ->get();
        
        // Riwayat Pembayaran Terkini menggunakan PembayaranSPP
        $riwayatPembayaran = PembayaranSPP::with(['user', 'siswa.kelas'])
            ->select(
                'user_id',
                'status_bayar',
                'tanggal_bayar',
                'jumlah_spp',
                'jumlah_dibayar',
                'sisa_pembayaran',
                'bulan',
                'tahun'
            )
            ->whereIn('id', function($query) {
                $query->select(DB::raw('MAX(id)'))
                    ->from('pembayaran_spp')
                    ->groupBy('user_id');
            })
            ->orderBy('tanggal_bayar', 'desc')
            ->limit(10)
            ->get()
            ->map(function ($item) {
                $status = 'lunas';
                if ($item->status_bayar === 'belum_bayar') {
                    $status = 'belum_bayar';
                } elseif ($item->sisa_pembayaran > 0) {
                    $status = 'terlambat';
                }
                
                return [
                    'nama' => $item->siswa_name,
                    'kelas' => $item->kelas_name,
                    'terakhir_bayar' => $item->tanggal_bayar ? Carbon::parse($item->tanggal_bayar)->format('d M Y') : '-',
                    'tunggakan' => 'Rp ' . number_format((float) $item->sisa_pembayaran, 0, ',', '.'),
                    'status' => $status,
                    'periode' => $item->bulan . ' ' . $item->tahun
                ];
            });
        
        // Statistik Pembayaran SPP - PERUBAHAN: Tambahkan 'terlambat' ke status lunas
        $sppStats = [
            'total_lunas' => PembayaranSPP::whereIn('status_bayar', ['lunas', 'bayar_terlambat', 'tepat_waktu', 'terlambat'])->count(),
            'total_belum_bayar' => PembayaranSPP::where('status_bayar', 'belum_bayar')->count(),
            'total_berisiko' => PembayaranSPP::where('prediksi_status', 'belum_bayar')->count(),
            'total_pendapatan' => PembayaranSPP::whereIn('status_bayar', ['lunas', 'bayar_terlambat', 'tepat_waktu', 'terlambat'])->sum('jumlah_dibayar')
        ];
        
        // Recent activities
        $recentActivities = [
            [
                'type' => 'pembayaran_baru',
                'message' => 'Pembayaran SPP baru tercatat',
                'time' => PembayaranSPP::latest()->first()?->created_at?->diffForHumans() ?? '1 hari yang lalu',
                'icon' => 'dollar-sign'
            ],
            [
                'type' => 'periode_created',
                'message' => 'Periode Evaluasi baru dibuat',
                'time' => PeriodeEvaluasi::latest()->first()?->created_at?->diffForHumans() ?? '2 hari yang lalu',
                'icon' => 'calendar'
            ],
            [
                'type' => 'guru_added',
                'message' => 'Guru baru ditambahkan ke sistem',
                'time' => Guru::latest()->first()?->created_at?->diffForhumans() ?? '3 hari yang lalu',
                'icon' => 'user'
            ]
        ];
        
        return [
            'totalUsers' => $totalUsers,
            'totalGuru' => $totalGuru,
            'evaluasiAktif' => $evaluasiAktif,
            'evaluasiSelesai' => $evaluasiSelesai,
            'sppStats' => $sppStats,
            'prediksiPembayaran' => [
                'siswaRisiko' => $siswaRisiko,
                'statistikPerKelas' => $statistikPerKelas,
                'riwayatPembayaran' => $riwayatPembayaran
            ],
            'recentActivities' => $recentActivities
        ];
    }
    
    private function getKepalaSekolahData()
    {
        // === DATA SEMUA SISWA ===
        $totalSiswa = DB::table('siswa')->where('status', 'aktif')->count();
        
        // Data semua siswa aktif
        $semuaSiswaData = DB::table('siswa as s')
            ->join('tm_kelas as k', 's.kelas_id', '=', 'k.id')
            ->join('users as u', 's.user_id', '=', 'u.id')
            ->where('s.status', 'aktif')
            ->select(
                's.id',
                's.user_id',
                's.nama',
                's.nis',
                's.jenis_kelamin',
                's.status',
                's.no_telp_orang_tua',
                's.alamat',
                'k.nama as kelas_nama',
                'k.id as kelas_id',
                'k.tahun_akademik'
            )
            ->get();

        // Statistik status semua siswa
        $statusSemuaSiswa = [
            'aktif' => $semuaSiswaData->where('status', 'aktif')->count(),
            'tidak_aktif' => $semuaSiswaData->where('status', 'tidak_aktif')->count(),
            'lulus' => $semuaSiswaData->where('status', 'lulus')->count(),
            'pindah' => $semuaSiswaData->where('status', 'pindah')->count(),
        ];

        // Statistik gender semua siswa
        $genderSemuaSiswa = [
            'laki_laki' => $semuaSiswaData->where('jenis_kelamin', 'L')->count(),
            'perempuan' => $semuaSiswaData->where('jenis_kelamin', 'P')->count(),
        ];

        // Periode pembayaran tersedia (6 bulan terakhir)
        $periodePembayaran = [];
        $bulanIndonesia = [
            'January' => 'Januari', 'February' => 'Februari', 'March' => 'Maret',
            'April' => 'April', 'May' => 'Mei', 'June' => 'Juni',
            'July' => 'Juli', 'August' => 'Agustus', 'September' => 'September',
            'October' => 'Oktober', 'November' => 'November', 'December' => 'Desember',
        ];

        for ($i = 5; $i >= 0; $i--) {
            $date = Carbon::now()->subMonths($i);
            $bulan = $bulanIndonesia[$date->format('F')] ?? $date->format('F');
            
            $periodePembayaran[] = [
                'bulan' => $bulan,
                'tahun' => $date->year,
                'value' => $bulan . '_' . $date->year
            ];
        }

        // Get user IDs semua siswa
        $semuaSiswaIds = $semuaSiswaData->pluck('user_id')->toArray();

        // Statistik pembayaran SPP semua siswa untuk bulan berjalan
        $bulanSekarang = $bulanIndonesia[Carbon::now()->format('F')];
        $tahunSekarang = Carbon::now()->year;

        $pembayaranBulanIni = PembayaranSPP::whereIn('user_id', $semuaSiswaIds)
            ->where('bulan', $bulanSekarang)
            ->where('tahun', $tahunSekarang)
            ->get();

        // PERUBAHAN: Hitung siswa yang sudah lunas (termasuk terlambat)
        $siswaLunas = $pembayaranBulanIni->whereIn('status_bayar', ['lunas', 'bayar_terlambat', 'tepat_waktu', 'terlambat'])->count();

        $sppStatsSemuaSiswa = [
            'lunas' => $siswaLunas,
            'belum_bayar' => $totalSiswa - $siswaLunas,
            'total_siswa' => $totalSiswa
        ];

        // Ambil semua pembayaran dalam satu query untuk efisiensi
        $allPembayaran = PembayaranSPP::whereIn('user_id', $semuaSiswaIds)
            ->where('created_at', '>=', Carbon::now()->subMonths(6))
            ->select('user_id', 'bulan', 'tahun', 'status_bayar', 'tanggal_bayar', 'jumlah_dibayar', 'sisa_pembayaran')
            ->get()
            ->groupBy('user_id');

        // Daftar semua siswa dengan detail pembayaran per bulan
        $daftarSemuaSiswa = $semuaSiswaData->map(function ($siswa) use ($allPembayaran, $bulanSekarang, $tahunSekarang, $bulanIndonesia) {
            // Get pembayaran 6 bulan terakhir
            $pembayaranHistory = [];
            $userPembayaran = $allPembayaran->get($siswa->user_id, collect());

            for ($i = 5; $i >= 0; $i--) {
                $date = Carbon::now()->subMonths($i);
                $bulan = $bulanIndonesia[$date->format('F')];
                $tahun = $date->year;

                $pembayaran = $userPembayaran->first(function($p) use ($bulan, $tahun) {
                    return $p->bulan === $bulan && $p->tahun == $tahun;
                });

                $pembayaranHistory[] = [
                    'periode' => $bulan . '_' . $tahun,
                    'bulan' => $bulan,
                    'tahun' => $tahun,
                    'bulan_display' => $date->format('M Y'),
                    'status_bayar' => $pembayaran ? $pembayaran->status_bayar : 'belum_bayar',
                    'tanggal_bayar' => $pembayaran && $pembayaran->tanggal_bayar 
                        ? Carbon::parse($pembayaran->tanggal_bayar)->format('d M Y') 
                        : null,
                    'jumlah_dibayar' => $pembayaran ? $pembayaran->jumlah_dibayar : 0,
                    'sisa_pembayaran' => $pembayaran ? $pembayaran->sisa_pembayaran : 0,
                ];
            }

            // Pembayaran terbaru (bulan ini)
            $pembayaranTerbaru = $userPembayaran->first(function($p) use ($bulanSekarang, $tahunSekarang) {
                return $p->bulan === $bulanSekarang && $p->tahun == $tahunSekarang;
            });

            // PERUBAHAN: Tentukan status pembayaran dengan menambahkan 'terlambat'
            $statusPembayaran = 'belum_bayar';
            if ($pembayaranTerbaru && in_array($pembayaranTerbaru->status_bayar, ['lunas', 'bayar_terlambat', 'tepat_waktu', 'terlambat'])) {
                $statusPembayaran = $pembayaranTerbaru->status_bayar;
            }

            return [
                'id' => $siswa->id,
                'nama' => $siswa->nama,
                'nis' => $siswa->nis,
                'jenis_kelamin' => $siswa->jenis_kelamin,
                'kelas' => $siswa->kelas_nama,
                'status' => $siswa->status,
                'status_pembayaran_bulan_ini' => $statusPembayaran,
                'no_telp_orang_tua' => $siswa->no_telp_orang_tua,
                'alamat' => $siswa->alamat,
                'pembayaran_history' => $pembayaranHistory
            ];
        });

        return [
            // Data semua siswa
            'semuaSiswa' => [
                'total' => $totalSiswa,
                'statusStats' => $statusSemuaSiswa,
                'genderStats' => $genderSemuaSiswa,
                'sppStats' => $sppStatsSemuaSiswa,
                'daftarSiswa' => $daftarSemuaSiswa,
                'periodePembayaran' => $periodePembayaran
            ]
        ];
    }
    
    private function getGuruData($user)
    {
        $guru = Guru::where('user_id', $user->id)->first();
        
        if (!$guru) {
            return [
                'evaluasiAktif' => 0,
                'hasilEvaluasi' => 0,
                'rataRataNilai' => 0,
                'chartData' => [
                    'kriteriaEvaluasi' => [],
                    'trendNilai' => []
                ],
                'areaImprovement' => [],
                'siswaWali' => false
            ];
        }
        
        $evaluasiAktif = PeriodeEvaluasi::where('status', 'aktif')->count();
        $hasilEvaluasi = HasilEvaluasi::where('guru_id', $guru->id)->count();
        $rataRataNilai = HasilEvaluasi::where('guru_id', $guru->id)->avg('nilai_akhir') ?? 0;
        
        // Detail evaluasi per kriteria
        $kriteriaEvaluasi = DB::table('tt_detail_evaluasi as de')
            ->join('tm_kriteria as k', 'de.kriteria_id', '=', 'k.id')
            ->join('tt_evaluasi as e', 'de.evaluasi_id', '=', 'e.id')
            ->where('e.guru_id', $guru->id)
            ->select('k.nama', DB::raw('AVG(de.nilai) as avg_nilai'))
            ->groupBy('k.id', 'k.nama')
            ->get()
            ->map(function ($item) {
                return [
                    'name' => $item->nama,
                    'nilai' => round($item->avg_nilai, 2)
                ];
            });
        
        // Trend nilai 6 bulan terakhir
        $trendNilai = HasilEvaluasi::where('guru_id', $guru->id)
            ->select(
                DB::raw('MONTH(created_at) as bulan'),
                DB::raw('AVG(nilai_akhir) as avg_nilai')
            )
            ->where('created_at', '>=', Carbon::now()->subMonths(6))
            ->groupBy('bulan')
            ->orderBy('bulan')
            ->get()
            ->map(function ($item) {
                $monthNames = [
                    1 => 'Jan', 2 => 'Feb', 3 => 'Mar', 4 => 'Apr',
                    5 => 'May', 6 => 'Jun', 7 => 'Jul', 8 => 'Aug',
                    9 => 'Sep', 10 => 'Oct', 11 => 'Nov', 12 => 'Dec'
                ];
                return [
                    'bulan' => $monthNames[$item->bulan],
                    'nilai' => round($item->avg_nilai, 2)
                ];
            });
        
        // Area improvement - kriteria dengan nilai terendah
        $areaImprovement = DB::table('tt_detail_evaluasi as de')
            ->join('tm_kriteria as k', 'de.kriteria_id', '=', 'k.id')
            ->join('tt_evaluasi as e', 'de.evaluasi_id', '=', 'e.id')
            ->where('e.guru_id', $guru->id)
            ->select('k.nama', DB::raw('AVG(de.nilai) as avg_nilai'))
            ->groupBy('k.id', 'k.nama')
            ->orderBy('avg_nilai', 'asc')
            ->limit(3)
            ->get()
            ->map(function ($item) {
                return [
                    'name' => $item->nama,
                    'percentage' => round(($item->avg_nilai / 5) * 100, 0),
                    'suggestion' => $this->getImprovementSuggestion($item->nama)
                ];
            });
        
        // Data siswa wali kelas
        $totalSiswaWali = $guru->siswaWaliKelas()->where('status', 'aktif')->count();
        
        // Jika tidak ada siswa wali, kembalikan false
        if ($totalSiswaWali === 0) {
            return [
                'evaluasiAktif' => $evaluasiAktif,
                'hasilEvaluasi' => $hasilEvaluasi,
                'rataRataNilai' => round($rataRataNilai, 2),
                'chartData' => [
                    'kriteriaEvaluasi' => $kriteriaEvaluasi,
                    'trendNilai' => $trendNilai
                ],
                'areaImprovement' => $areaImprovement,
                'siswaWali' => false
            ];
        }
        
        // PERBAIKAN: Query siswa wali dengan raw query untuk performa lebih baik
        $siswaWaliData = DB::table('siswa as s')
            ->join('tm_kelas as k', 's.kelas_id', '=', 'k.id')
            ->join('users as u', 's.user_id', '=', 'u.id')
            ->where('s.wali_kelas_id', $guru->id)
            ->select(
                's.id',
                's.user_id',
                's.nama',
                's.nis',
                's.jenis_kelamin',
                's.status',
                's.no_telp_orang_tua',
                's.alamat',
                'k.nama as kelas_nama',
                'k.id as kelas_id',
                'k.tahun_akademik'
            )
            ->get();
        
        // Statistik status siswa wali
        $statusSiswaWali = [
            'aktif' => $siswaWaliData->where('status', 'aktif')->count(),
            'tidak_aktif' => $siswaWaliData->where('status', 'tidak_aktif')->count(),
            'lulus' => $siswaWaliData->where('status', 'lulus')->count(),
            'pindah' => $siswaWaliData->where('status', 'pindah')->count(),
        ];
        
        // Statistik gender siswa wali
        $genderSiswaWali = [
            'laki_laki' => $siswaWaliData->where('jenis_kelamin', 'L')->count(),
            'perempuan' => $siswaWaliData->where('jenis_kelamin', 'P')->count(),
        ];
        
        // Periode pembayaran tersedia (6 bulan terakhir)
        $periodePembayaran = [];
        $bulanIndonesia = [
            'January' => 'Januari', 'February' => 'Februari', 'March' => 'Maret',
            'April' => 'April', 'May' => 'Mei', 'June' => 'Juni',
            'July' => 'Juli', 'August' => 'Agustus', 'September' => 'September',
            'October' => 'Oktober', 'November' => 'November', 'December' => 'Desember',
        ];
        
        for ($i = 5; $i >= 0; $i--) {
            $date = Carbon::now()->subMonths($i);
            $bulan = $bulanIndonesia[$date->format('F')] ?? $date->format('F');
            
            $periodePembayaran[] = [
                'bulan' => $bulan,
                'tahun' => $date->year,
                'value' => $bulan . '_' . $date->year
            ];
        }
        
        // Get user IDs siswa wali
        $siswaWaliIds = $siswaWaliData->pluck('user_id')->toArray();
        
        // Statistik pembayaran SPP siswa wali untuk bulan berjalan
        $bulanSekarang = $bulanIndonesia[Carbon::now()->format('F')];
        $tahunSekarang = Carbon::now()->year;
        
        $pembayaranBulanIni = PembayaranSPP::whereIn('user_id', $siswaWaliIds)
            ->where('bulan', $bulanSekarang)
            ->where('tahun', $tahunSekarang)
            ->get();
        
        // PERUBAHAN: Hitung siswa yang sudah lunas (termasuk terlambat)
        $siswaLunas = $pembayaranBulanIni->whereIn('status_bayar', ['lunas', 'bayar_terlambat', 'tepat_waktu', 'terlambat'])->count();
        
        $sppStatsWali = [
            'lunas' => $siswaLunas,
            'belum_bayar' => $totalSiswaWali - $siswaLunas,
            'total_siswa' => $totalSiswaWali
        ];
        
        // Chart data untuk status pembayaran per siswa (bulan ini)
        $pembayaranPerSiswa = [
            ['status' => 'Lunas', 'jumlah' => $sppStatsWali['lunas']],
            ['status' => 'Belum Bayar', 'jumlah' => $sppStatsWali['belum_bayar']]
        ];
        
        // PERBAIKAN: Ambil semua pembayaran dalam satu query untuk efisiensi
        $allPembayaran = PembayaranSPP::whereIn('user_id', $siswaWaliIds)
            ->where('created_at', '>=', Carbon::now()->subMonths(6))
            ->select('user_id', 'bulan', 'tahun', 'status_bayar', 'tanggal_bayar', 'jumlah_dibayar', 'sisa_pembayaran')
            ->get()
            ->groupBy('user_id');
        
        // Daftar siswa wali dengan detail pembayaran per bulan
        $daftarSiswaWali = $siswaWaliData->map(function ($siswa) use ($allPembayaran, $bulanSekarang, $tahunSekarang, $bulanIndonesia) {
            // Get pembayaran 6 bulan terakhir
            $pembayaranHistory = [];
            $userPembayaran = $allPembayaran->get($siswa->user_id, collect());
            
            for ($i = 5; $i >= 0; $i--) {
                $date = Carbon::now()->subMonths($i);
                $bulan = $bulanIndonesia[$date->format('F')];
                $tahun = $date->year;
                
                $pembayaran = $userPembayaran->first(function($p) use ($bulan, $tahun) {
                    return $p->bulan === $bulan && $p->tahun == $tahun;
                });
                
                $pembayaranHistory[] = [
                    'periode' => $bulan . '_' . $tahun,
                    'bulan' => $bulan,
                    'tahun' => $tahun,
                    'bulan_display' => $date->format('M Y'),
                    'status_bayar' => $pembayaran ? $pembayaran->status_bayar : 'belum_bayar',
                    'tanggal_bayar' => $pembayaran && $pembayaran->tanggal_bayar 
                        ? Carbon::parse($pembayaran->tanggal_bayar)->format('d M Y') 
                        : null,
                    'jumlah_dibayar' => $pembayaran ? $pembayaran->jumlah_dibayar : 0,
                    'sisa_pembayaran' => $pembayaran ? $pembayaran->sisa_pembayaran : 0,
                ];
            }
            
            // Pembayaran terbaru (bulan ini)
            $pembayaranTerbaru = $userPembayaran->first(function($p) use ($bulanSekarang, $tahunSekarang) {
                return $p->bulan === $bulanSekarang && $p->tahun == $tahunSekarang;
            });
            
            // PERUBAHAN: Tentukan status pembayaran dengan menambahkan 'terlambat'
            $statusPembayaran = 'belum_bayar';
            if ($pembayaranTerbaru && in_array($pembayaranTerbaru->status_bayar, ['lunas', 'bayar_terlambat', 'tepat_waktu', 'terlambat'])) {
                $statusPembayaran = $pembayaranTerbaru->status_bayar;
            }
            
            return [
                'id' => $siswa->id,
                'nama' => $siswa->nama,
                'nis' => $siswa->nis,
                'jenis_kelamin' => $siswa->jenis_kelamin,
                'kelas' => $siswa->kelas_nama,
                'status' => $siswa->status,
                'status_pembayaran_bulan_ini' => $statusPembayaran,
                'no_telp_orang_tua' => $siswa->no_telp_orang_tua,
                'alamat' => $siswa->alamat,
                'pembayaran_history' => $pembayaranHistory
            ];
        });
        
        // Chart data untuk distribusi gender
        $genderDistribution = [
            ['name' => 'Laki-laki', 'value' => $genderSiswaWali['laki_laki']],
            ['name' => 'Perempuan', 'value' => $genderSiswaWali['perempuan']]
        ];
        
        // Chart data untuk status siswa
        $statusDistribution = [
            ['name' => 'Aktif', 'value' => $statusSiswaWali['aktif']],
            ['name' => 'Tidak Aktif', 'value' => $statusSiswaWali['tidak_aktif']],
            ['name' => 'Lulus', 'value' => $statusSiswaWali['lulus']],
            ['name' => 'Pindah', 'value' => $statusSiswaWali['pindah']]
        ];
        
        return [
            'evaluasiAktif' => $evaluasiAktif,
            'hasilEvaluasi' => $hasilEvaluasi,
            'rataRataNilai' => round($rataRataNilai, 2),
            'chartData' => [
                'kriteriaEvaluasi' => $kriteriaEvaluasi,
                'trendNilai' => $trendNilai,
                'genderDistribution' => $genderDistribution,
                'statusDistribution' => $statusDistribution,
                'pembayaranPerSiswa' => $pembayaranPerSiswa
            ],
            'areaImprovement' => $areaImprovement,
            'siswaWali' => [
                'total' => $totalSiswaWali,
                'statusStats' => $statusSiswaWali,
                'genderStats' => $genderSiswaWali,
                'sppStats' => $sppStatsWali,
                'daftarSiswa' => $daftarSiswaWali,
                'periodePembayaran' => $periodePembayaran
            ]
        ];
    }
    
    private function getSiswaData($user)
{
    // Menggunakan PembayaranSPP untuk mendapatkan status pembayaran terbaru
    $pembayaranTerbaru = PembayaranSPP::where('user_id', $user->id)
        ->orderBy('created_at', 'desc')
        ->first();
    
    // Status pembayaran dianggap lunas jika salah satu dari: lunas, bayar_terlambat, tepat_waktu, terlambat
    $statusPembayaran = false;
    if ($pembayaranTerbaru && in_array($pembayaranTerbaru->status_bayar, ['lunas', 'bayar_terlambat', 'tepat_waktu', 'terlambat'])) {
        $statusPembayaran = true;
    }
    
    $evaluasiAktif = PeriodeEvaluasi::where('status', 'aktif')->count();
    
    // Mendapatkan kelas siswa
    $kelasSaya = DB::table('siswa as s')
        ->join('tm_kelas as k', 's.kelas_id', '=', 'k.id')
        ->where('s.user_id', $user->id)
        ->select('s.id', 'k.id as kelas_id', 'k.nama', 'k.tahun_akademik')
        ->get()
        ->map(function ($item) {
            return [
                'id' => $item->id,
                'kelas' => [
                    'id' => $item->kelas_id,
                    'nama' => $item->nama,
                    'tahun_akademik' => $item->tahun_akademik
                ]
            ];
        });
    
    // === BARU: Riwayat pembayaran 6 bulan untuk grafik ===
    $bulanIndonesia = [
        'January' => 'Januari', 'February' => 'Februari', 'March' => 'Maret',
        'April' => 'April', 'May' => 'Mei', 'June' => 'Juni',
        'July' => 'Juli', 'August' => 'Agustus', 'September' => 'September',
        'October' => 'Oktober', 'November' => 'November', 'December' => 'Desember',
    ];

    // Ambil semua pembayaran 6 bulan terakhir
    $semuaPembayaran = PembayaranSPP::where('user_id', $user->id)
        ->where('created_at', '>=', Carbon::now()->subMonths(6))
        ->select(
            'bulan',
            'tahun',
            'status_bayar',
            'tanggal_bayar',
            'tanggal_jatuh_tempo',
            'jumlah_spp',
            'jumlah_dibayar',
            'sisa_pembayaran'
        )
        ->orderBy('tahun', 'desc')
        ->orderByRaw("FIELD(bulan, 'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember') DESC")
        ->get(); // FIX: Pastikan ini return Collection, bukan array

    // Format untuk grafik dan riwayat
    $pembayaranHistory = [];
    $totalLunas = 0;
    $totalTerlambat = 0;
    $totalTunggakan = 0;
    $totalTerlambaatHari = 0;
    $jumlahTransaksiTerlambat = 0;

    // FIX: Convert to array untuk iterasi
    $pembayaranArray = $semuaPembayaran->toArray();

    for ($i = 5; $i >= 0; $i--) {
        $date = Carbon::now()->subMonths($i);
        $bulanName = $bulanIndonesia[$date->format('F')];
        $tahun = $date->year;

        // FIX: Cari dalam collection dengan closure
        $pembayaran = collect($pembayaranArray)->first(function($p) use ($bulanName, $tahun) {
            return $p['bulan'] === $bulanName && $p['tahun'] == $tahun;
        });

        if ($pembayaran) {
            // Hitung hari keterlambatan
            $hariTerlambat = 0;
            if (in_array($pembayaran['status_bayar'], ['terlambat', 'bayar_terlambat'])) {
                if ($pembayaran['tanggal_bayar'] && $pembayaran['tanggal_jatuh_tempo']) {
                    $bayarDate = Carbon::parse($pembayaran['tanggal_bayar']);
                    $dueDate = Carbon::parse($pembayaran['tanggal_jatuh_tempo']);
                    if ($bayarDate->gt($dueDate)) {
                        $hariTerlambat = $bayarDate->diffInDays($dueDate);
                        $totalTerlambaatHari += $hariTerlambat;
                        $jumlahTransaksiTerlambat++;
                    }
                }
            }

            // Update statistik
            if (in_array($pembayaran['status_bayar'], ['lunas', 'bayar_terlambat', 'tepat_waktu', 'terlambat'])) {
                $totalLunas++;
            }
            if (in_array($pembayaran['status_bayar'], ['terlambat', 'bayar_terlambat'])) {
                $totalTerlambat++;
            }
            if ($pembayaran['sisa_pembayaran'] > 0) {
                $totalTunggakan += $pembayaran['sisa_pembayaran'];
            }

            $pembayaranHistory[] = [
                'bulan' => $date->format('M'),
                'bulanFull' => $bulanName,
                'tahun' => $tahun,
                'status' => $pembayaran['status_bayar'],
                'tanggal_bayar' => $pembayaran['tanggal_bayar'] ? Carbon::parse($pembayaran['tanggal_bayar'])->format('d M Y') : null,
                'jumlah' => (float) $pembayaran['jumlah_spp'],
                'dibayar' => (float) $pembayaran['jumlah_dibayar'],
                'tunggakan' => (float) $pembayaran['sisa_pembayaran'],
                'terlambat' => $hariTerlambat
            ];
        } else {
            // Tidak ada data pembayaran bulan ini
            $pembayaranHistory[] = [
                'bulan' => $date->format('M'),
                'bulanFull' => $bulanName,
                'tahun' => $tahun,
                'status' => 'belum_bayar',
                'tanggal_bayar' => null,
                'jumlah' => 0,
                'dibayar' => 0,
                'tunggakan' => 0,
                'terlambat' => 0
            ];
        }
    }

    // Hitung rata-rata keterlambatan
    $rataRataTerlambat = $jumlahTransaksiTerlambat > 0 
        ? round($totalTerlambaatHari / $jumlahTransaksiTerlambat, 2) 
        : 0;

    // === Data untuk grafik status pembayaran ===
    $statusChart = [
        ['status' => 'lunas', 'count' => $totalLunas],
        ['status' => 'terlambat', 'count' => $totalTerlambat],
        ['status' => 'belum_bayar', 'count' => 6 - $totalLunas]
    ];

    // === Data trend keterlambatan (dari riwayat) ===
    // FIX: Gunakan array foreach untuk mapping
    $trendTerlambat = [];
    foreach ($pembayaranHistory as $item) {
        $trendTerlambat[] = [
            'bulan' => $item['bulan'],
            'terlambat' => $item['terlambat']
        ];
    }

    return [
        'statusPembayaran' => $statusPembayaran,
        'evaluasiAktif' => $evaluasiAktif,
        'kelasSaya' => $kelasSaya->toArray(), // FIX: Convert ke array untuk JSON response
        'pembayaranHistory' => $pembayaranHistory,
        'totalLunas' => $totalLunas,
        'totalTerlambat' => $totalTerlambat,
        'totalBelumBayar' => 6 - $totalLunas,
        'totalTunggakan' => (float) $totalTunggakan,
        'rataRataTerlambat' => $rataRataTerlambat,
        'pembayaranTerbaru' => $pembayaranTerbaru ? [
            'periode' => $pembayaranTerbaru->bulan . ' ' . $pembayaranTerbaru->tahun,
            'status' => $pembayaranTerbaru->status_bayar,
            'jumlah' => 'Rp ' . number_format($pembayaranTerbaru->jumlah_spp, 0, ',', '.'),
            'jatuh_tempo' => $pembayaranTerbaru->tanggal_jatuh_tempo ? Carbon::parse($pembayaranTerbaru->tanggal_jatuh_tempo)->format('d M Y') : '-'
        ] : null,
        'chartData' => [
            'statusChart' => $statusChart,
            'trendTerlambat' => $trendTerlambat
        ]
    ];
}
    
    private function getImprovementSuggestion($kriteria)
    {
        $suggestions = [
            'Kedisiplinan' => 'Tingkatkan kedisiplinan dalam kehadiran dan penyelesaian tugas',
            'Kemampuan Mengajar' => 'Variasikan metode pengajaran dan gunakan media pembelajaran interaktif',
            'Penguasaan Materi' => 'Perdalam penguasaan materi melalui studi lanjut dan pelatihan',
            'Interaksi dengan Siswa' => 'Tingkatkan komunikasi dan pendekatan personal dengan siswa',
            'Pengembangan Diri' => 'Ikuti pelatihan dan kembangkan metode pengajaran baru',
            'Komunikasi' => 'Tingkatkan kemampuan komunikasi dengan siswa dan rekan kerja',
            'Metodologi' => 'Kembangkan variasi metode pembelajaran yang lebih menarik',
            'Profesionalisme' => 'Tingkatkan sikap profesional dalam bekerja'
        ];
        
        return $suggestions[$kriteria] ?? 'Terus tingkatkan kualitas dalam aspek ini';
    }
}