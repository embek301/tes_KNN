<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\SiswaKelas;
use App\Models\PembayaranSPP;
use Carbon\Carbon;

class PembayaranSPPSeeder extends Seeder
{
    public function run()
    {
        PembayaranSPP::query()->delete();

        $siswaList = SiswaKelas::where('status', 'aktif')->get();

        if ($siswaList->isEmpty()) {
            $this->command->warn('Tidak ada data siswa. Jalankan SiswaSeeder terlebih dahulu.');
            return;
        }

        $bulanList = [
            'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
            'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
        ];

        $this->command->info("Generating SPP payment data for {$siswaList->count()} students...");

        // 🔥 FIX: Distribusi lebih realistis - MAYORITAS TEPAT WAKTU
        $totalSiswa = $siswaList->count();
        $tepatWaktuCount = (int)($totalSiswa * 0.65);  // 65% - MAYORITAS tepat waktu
        $terlambatCount = (int)($totalSiswa * 0.25);   // 25% - Kadang terlambat
        $belumBayarCount = $totalSiswa - $tepatWaktuCount - $terlambatCount; // 10% - Risiko tinggi

        $tepatWaktuSiswa = $siswaList->slice(0, $tepatWaktuCount);
        $terlambatSiswa = $siswaList->slice($tepatWaktuCount, $terlambatCount);
        $belumBayarSiswa = $siswaList->slice($tepatWaktuCount + $terlambatCount);

        $this->command->line('');
        $this->command->line('Target Distribution:');
        $this->command->line("- Tepat Waktu: {$tepatWaktuCount} siswa (65%)");
        $this->command->line("- Kadang Terlambat: {$terlambatCount} siswa (25%)");
        $this->command->line("- Risiko Tinggi: {$belumBayarCount} siswa (10%)");
        $this->command->line('');

        // KELOMPOK 1: SISWA TEPAT WAKTU (65%)
        $this->command->info('Creating payment history for TEPAT WAKTU students...');
        foreach ($tepatWaktuSiswa as $siswa) {
            $this->createPaymentHistoryTepatWaktu($siswa, $bulanList);
        }

        // KELOMPOK 2: SISWA KADANG TERLAMBAT (25%)
        $this->command->info('Creating payment history for KADANG TERLAMBAT students...');
        foreach ($terlambatSiswa as $siswa) {
            $this->createPaymentHistoryTerlambat($siswa, $bulanList);
        }

        // KELOMPOK 3: SISWA RISIKO TINGGI (10%)
        $this->command->info('Creating payment history for RISIKO TINGGI students...');
        foreach ($belumBayarSiswa as $siswa) {
            $this->createPaymentHistoryBelumBayar($siswa, $bulanList);
        }

        $totalPayments = PembayaranSPP::count();
        $actualTepatWaktu = PembayaranSPP::where('status_bayar', PembayaranSPP::STATUS_TEPAT_WAKTU)->count();
        $actualTerlambat = PembayaranSPP::where('status_bayar', PembayaranSPP::STATUS_TERLAMBAT)->count();
        $actualBelumBayar = PembayaranSPP::where('status_bayar', PembayaranSPP::STATUS_BELUM_BAYAR)->count();
        
        $this->command->line('');
        $this->command->info("✅ Successfully generated {$totalPayments} SPP payment records.");
        $this->command->line('');
        $this->command->line('Actual Distribution:');
        $this->command->line("- Tepat Waktu: {$actualTepatWaktu} records (" . round(($actualTepatWaktu/$totalPayments)*100, 1) . "%)");
        $this->command->line("- Terlambat: {$actualTerlambat} records (" . round(($actualTerlambat/$totalPayments)*100, 1) . "%)");
        $this->command->line("- Belum Bayar: {$actualBelumBayar} records (" . round(($actualBelumBayar/$totalPayments)*100, 1) . "%)");
    }

    /**
     * KELOMPOK 1: Siswa yang KONSISTEN TEPAT WAKTU (65%)
     * Pattern: Hampir selalu bayar tepat waktu, sangat jarang telat/skip
     */
    private function createPaymentHistoryTepatWaktu($siswa, $bulanList)
    {
        for ($monthOffset = 12; $monthOffset >= 0; $monthOffset--) {
            $targetDate = Carbon::now()->subMonths($monthOffset);
            $bulan = $bulanList[$targetDate->month - 1];
            $tahun = $targetDate->year;

            if ($this->paymentExists($siswa->user_id, $bulan, $tahun)) {
                continue;
            }

            $jumlahSPP = $this->getSPPAmount($siswa);
            $tanggalJatuhTempo = Carbon::create($tahun, $targetDate->month, 10);

            // 98% bayar tepat waktu, 2% belum bayar (sangat jarang)
            if (rand(1, 100) <= 98) {
                // Bayar 1-5 hari sebelum jatuh tempo (sangat disiplin)
                $tanggalBayar = $tanggalJatuhTempo->copy()->subDays(rand(1, 5));
                $status = PembayaranSPP::STATUS_TEPAT_WAKTU;
                $jumlahDibayar = $jumlahSPP;
                $metodeBayar = collect(['transfer_bank', 'e_wallet', 'tunai'])->random();
            } else {
                // 2% skip (sangat jarang, mungkin lupa)
                $tanggalBayar = null;
                $status = PembayaranSPP::STATUS_BELUM_BAYAR;
                $jumlahDibayar = 0;
                $metodeBayar = null;
            }

            PembayaranSPP::create([
                'user_id' => $siswa->user_id,
                'bulan' => $bulan,
                'tahun' => $tahun,
                'jumlah_spp' => $jumlahSPP,
                'tanggal_jatuh_tempo' => $tanggalJatuhTempo,
                'tanggal_bayar' => $tanggalBayar,
                'tanggal_lunas' => $tanggalBayar,
                'status_bayar' => $status,
                'jumlah_dibayar' => $jumlahDibayar,
                'sisa_pembayaran' => $jumlahSPP - $jumlahDibayar,
                'metode_bayar' => $metodeBayar,
                'keterangan_pembayaran' => $status === PembayaranSPP::STATUS_TEPAT_WAKTU ? 'Pembayaran tepat waktu' : null,
                'pendapatan_orang_tua' => $siswa->pendapatan_orang_tua_total ?? rand(6000000, 20000000), // Ekonomi stabil
                'jarak_rumah_sekolah' => $siswa->jarak_rumah_sekolah ?? rand(1, 8), // Dekat
                'transportasi' => $siswa->transportasi ?? collect(['Kendaraan pribadi', 'Antar jemput'])->random(),
                'jumlah_saudara' => $siswa->jumlah_saudara ?? rand(0, 2), // Sedikit tanggungan
                'kondisi_rumah' => $siswa->kondisi_rumah ?? 'Baik',
                'jumlah_terlambat_sebelumnya' => 0,
                'rata_rata_keterlambatan' => 0,
                'created_by' => 1,
            ]);
        }
    }

    /**
     * KELOMPOK 2: Siswa KADANG TERLAMBAT (25%)
     * Pattern: Mayoritas bayar (tepat waktu/terlambat), jarang skip
     */
    private function createPaymentHistoryTerlambat($siswa, $bulanList)
    {
        for ($monthOffset = 12; $monthOffset >= 0; $monthOffset--) {
            $targetDate = Carbon::now()->subMonths($monthOffset);
            $bulan = $bulanList[$targetDate->month - 1];
            $tahun = $targetDate->year;

            if ($this->paymentExists($siswa->user_id, $bulan, $tahun)) {
                continue;
            }

            $jumlahSPP = $this->getSPPAmount($siswa);
            $tanggalJatuhTempo = Carbon::create($tahun, $targetDate->month, 10);

            // 40% tepat waktu, 50% terlambat, 10% belum bayar
            $rand = rand(1, 100);
            
            if ($rand <= 40) {
                // 40% tepat waktu (masih sering tepat waktu)
                $tanggalBayar = $tanggalJatuhTempo->copy()->subDays(rand(0, 7));
                $status = PembayaranSPP::STATUS_TEPAT_WAKTU;
                $jumlahDibayar = $jumlahSPP;
                $metodeBayar = collect(['tunai', 'transfer_bank'])->random();
            } elseif ($rand <= 90) {
                // 50% terlambat (kadang-kadang telat)
                $hariTerlambat = rand(3, 25); // Tidak terlalu lama
                $tanggalBayar = $tanggalJatuhTempo->copy()->addDays($hariTerlambat);
                $status = PembayaranSPP::STATUS_TERLAMBAT;
                $jumlahDibayar = $jumlahSPP;
                $metodeBayar = 'tunai';
            } else {
                // 10% belum bayar (jarang skip)
                $tanggalBayar = null;
                $status = PembayaranSPP::STATUS_BELUM_BAYAR;
                $jumlahDibayar = 0;
                $metodeBayar = null;
            }

            $terlambatCount = PembayaranSPP::where('user_id', $siswa->user_id)
                ->where('status_bayar', PembayaranSPP::STATUS_TERLAMBAT)
                ->count();

            $avgDelay = $status === PembayaranSPP::STATUS_TERLAMBAT ? rand(5, 15) : 0;

            PembayaranSPP::create([
                'user_id' => $siswa->user_id,
                'bulan' => $bulan,
                'tahun' => $tahun,
                'jumlah_spp' => $jumlahSPP,
                'tanggal_jatuh_tempo' => $tanggalJatuhTempo,
                'tanggal_bayar' => $tanggalBayar,
                'tanggal_lunas' => $tanggalBayar,
                'status_bayar' => $status,
                'jumlah_dibayar' => $jumlahDibayar,
                'sisa_pembayaran' => $jumlahSPP - $jumlahDibayar,
                'metode_bayar' => $metodeBayar,
                'keterangan_pembayaran' => $status === PembayaranSPP::STATUS_TERLAMBAT ? 'Pembayaran terlambat' : null,
                'pendapatan_orang_tua' => $siswa->pendapatan_orang_tua_total ?? rand(3000000, 6000000), // Ekonomi menengah
                'jarak_rumah_sekolah' => $siswa->jarak_rumah_sekolah ?? rand(5, 15), // Jarak sedang
                'transportasi' => $siswa->transportasi ?? collect(['Kendaraan pribadi', 'Angkutan umum'])->random(),
                'jumlah_saudara' => $siswa->jumlah_saudara ?? rand(1, 3), // Tanggungan sedang
                'kondisi_rumah' => $siswa->kondisi_rumah ?? 'Sedang',
                'jumlah_terlambat_sebelumnya' => $terlambatCount,
                'rata_rata_keterlambatan' => $avgDelay,
                'created_by' => 1,
            ]);
        }
    }

    /**
     * KELOMPOK 3: Siswa RISIKO TINGGI (10%)
     * Pattern: Sering skip, kalau bayar pun terlambat banget
     */
    private function createPaymentHistoryBelumBayar($siswa, $bulanList)
    {
        for ($monthOffset = 12; $monthOffset >= 0; $monthOffset--) {
            $targetDate = Carbon::now()->subMonths($monthOffset);
            $bulan = $bulanList[$targetDate->month - 1];
            $tahun = $targetDate->year;

            if ($this->paymentExists($siswa->user_id, $bulan, $tahun)) {
                continue;
            }

            $jumlahSPP = $this->getSPPAmount($siswa);
            $tanggalJatuhTempo = Carbon::create($tahun, $targetDate->month, 10);

            // Pattern memburuk dari waktu ke waktu
            if ($monthOffset >= 9) {
                // Bulan 12-9 (lebih lama): Masih ada yang bayar
                // 15% tepat waktu, 35% terlambat, 50% belum bayar
                $rand = rand(1, 100);
                if ($rand <= 15) {
                    $tanggalBayar = $tanggalJatuhTempo->copy()->subDays(rand(0, 3));
                    $status = PembayaranSPP::STATUS_TEPAT_WAKTU;
                    $jumlahDibayar = $jumlahSPP;
                    $metodeBayar = 'tunai';
                } elseif ($rand <= 50) {
                    $tanggalBayar = $tanggalJatuhTempo->copy()->addDays(rand(15, 45));
                    $status = PembayaranSPP::STATUS_TERLAMBAT;
                    $jumlahDibayar = $jumlahSPP;
                    $metodeBayar = 'tunai';
                } else {
                    $tanggalBayar = null;
                    $status = PembayaranSPP::STATUS_BELUM_BAYAR;
                    $jumlahDibayar = 0;
                    $metodeBayar = null;
                }
            } elseif ($monthOffset >= 4) {
                // Bulan 8-4: Kondisi memburuk
                // 5% tepat waktu, 25% terlambat, 70% belum bayar
                $rand = rand(1, 100);
                if ($rand <= 5) {
                    $tanggalBayar = $tanggalJatuhTempo->copy()->subDays(rand(0, 2));
                    $status = PembayaranSPP::STATUS_TEPAT_WAKTU;
                    $jumlahDibayar = $jumlahSPP;
                    $metodeBayar = 'tunai';
                } elseif ($rand <= 30) {
                    $tanggalBayar = $tanggalJatuhTempo->copy()->addDays(rand(20, 60));
                    $status = PembayaranSPP::STATUS_TERLAMBAT;
                    $jumlahDibayar = $jumlahSPP;
                    $metodeBayar = 'tunai';
                } else {
                    $tanggalBayar = null;
                    $status = PembayaranSPP::STATUS_BELUM_BAYAR;
                    $jumlahDibayar = 0;
                    $metodeBayar = null;
                }
            } else {
                // Bulan 3-0 (terbaru): KRITIS - hampir tidak ada yang bayar
                // 2% tepat waktu, 13% terlambat, 85% belum bayar
                $rand = rand(1, 100);
                if ($rand <= 2) {
                    $tanggalBayar = $tanggalJatuhTempo->copy()->subDays(rand(0, 1));
                    $status = PembayaranSPP::STATUS_TEPAT_WAKTU;
                    $jumlahDibayar = $jumlahSPP;
                    $metodeBayar = 'tunai';
                } elseif ($rand <= 15) {
                    $tanggalBayar = $tanggalJatuhTempo->copy()->addDays(rand(30, 90));
                    $status = PembayaranSPP::STATUS_TERLAMBAT;
                    $jumlahDibayar = $jumlahSPP;
                    $metodeBayar = 'tunai';
                } else {
                    $tanggalBayar = null;
                    $status = PembayaranSPP::STATUS_BELUM_BAYAR;
                    $jumlahDibayar = 0;
                    $metodeBayar = null;
                }
            }

            $terlambatCount = PembayaranSPP::where('user_id', $siswa->user_id)
                ->where('status_bayar', PembayaranSPP::STATUS_TERLAMBAT)
                ->count();

            $avgDelay = $status === PembayaranSPP::STATUS_TERLAMBAT ? rand(20, 45) : rand(10, 30);

            PembayaranSPP::create([
                'user_id' => $siswa->user_id,
                'bulan' => $bulan,
                'tahun' => $tahun,
                'jumlah_spp' => $jumlahSPP,
                'tanggal_jatuh_tempo' => $tanggalJatuhTempo,
                'tanggal_bayar' => $tanggalBayar,
                'tanggal_lunas' => $tanggalBayar,
                'status_bayar' => $status,
                'jumlah_dibayar' => $jumlahDibayar,
                'sisa_pembayaran' => $jumlahSPP - $jumlahDibayar,
                'metode_bayar' => $metodeBayar,
                'keterangan_pembayaran' => null,
                'pendapatan_orang_tua' => $siswa->pendapatan_orang_tua_total ?? rand(800000, 2500000), // Ekonomi lemah
                'jarak_rumah_sekolah' => $siswa->jarak_rumah_sekolah ?? rand(10, 30), // Jarak jauh
                'transportasi' => $siswa->transportasi ?? 'Angkutan umum',
                'jumlah_saudara' => $siswa->jumlah_saudara ?? rand(2, 5), // Banyak tanggungan
                'kondisi_rumah' => $siswa->kondisi_rumah ?? 'Kurang baik',
                'jumlah_terlambat_sebelumnya' => $terlambatCount,
                'rata_rata_keterlambatan' => $avgDelay,
                'created_by' => 1,
            ]);
        }
    }

    private function getSPPAmount($siswa)
    {
        $namaKelas = $siswa->kelas->nama ?? '';

        if (str_contains(strtoupper($namaKelas), 'X')) return 350000;
        if (str_contains(strtoupper($namaKelas), 'XI')) return 400000;
        if (str_contains(strtoupper($namaKelas), 'XII')) return 450000;

        return 350000;
    }

    private function paymentExists($userId, $bulan, $tahun)
    {
        return PembayaranSPP::where('user_id', $userId)
            ->where('bulan', $bulan)
            ->where('tahun', $tahun)
            ->exists();
    }
}