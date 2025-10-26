<?php

namespace Database\Factories;

use App\Models\PembayaranSPP;
use App\Models\SiswaKelas;
use Illuminate\Database\Eloquent\Factories\Factory;
use Carbon\Carbon;

class PembayaranSPPFactory extends Factory
{
    protected $model = PembayaranSPP::class;

    public function definition()
    {
        $bulanList = [
            'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
            'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
        ];

        $tanggalJatuhTempo = $this->faker->dateTimeBetween('-6 months', '+3 months');
        $statusBayar = $this->faker->randomElement(['belum_bayar', 'terlambat', 'tepat_waktu']);
        
        // Generate tanggal bayar berdasarkan status
        $tanggalBayar = null;
        if ($statusBayar !== 'belum_bayar') {
            if ($statusBayar === 'tepat_waktu') {
                $tanggalBayar = $this->faker->dateTimeBetween(
                    Carbon::instance($tanggalJatuhTempo)->subDays(10),
                    $tanggalJatuhTempo
                );
            } else { // terlambat
                $tanggalBayar = $this->faker->dateTimeBetween(
                    $tanggalJatuhTempo,
                    Carbon::instance($tanggalJatuhTempo)->addDays(60)
                );
            }
        }

        return [
            'siswa_id' => SiswaKelas::factory(),
            'bulan' => $this->faker->randomElement($bulanList),
            'tahun' => $this->faker->numberBetween(2022, 2024),
            'jumlah_spp' => $this->faker->randomFloat(2, 300000, 1500000),
            'tanggal_jatuh_tempo' => $tanggalJatuhTempo,
            'tanggal_bayar' => $tanggalBayar,
            'status_bayar' => $statusBayar,
            'pendapatan_orang_tua' => $this->faker->randomFloat(2, 2000000, 15000000),
            'jarak_rumah_sekolah' => $this->faker->randomFloat(2, 0.5, 50),
        ];
    }

    public function belumBayar()
    {
        return $this->state(function (array $attributes) {
            return [
                'status_bayar' => 'belum_bayar',
                'tanggal_bayar' => null,
            ];
        });
    }

    public function tepatWaktu()
    {
        return $this->state(function (array $attributes) {
            $tanggalJatuhTempo = Carbon::parse($attributes['tanggal_jatuh_tempo']);
            
            return [
                'status_bayar' => 'tepat_waktu',
                'tanggal_bayar' => $this->faker->dateTimeBetween(
                    $tanggalJatuhTempo->copy()->subDays(10),
                    $tanggalJatuhTempo
                ),
            ];
        });
    }

    public function terlambat()
    {
        return $this->state(function (array $attributes) {
            $tanggalJatuhTempo = Carbon::parse($attributes['tanggal_jatuh_tempo']);
            
            return [
                'status_bayar' => 'terlambat',
                'tanggal_bayar' => $this->faker->dateTimeBetween(
                    $tanggalJatuhTempo,
                    $tanggalJatuhTempo->copy()->addDays(60)
                ),
            ];
        });
    }
}