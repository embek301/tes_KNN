<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $this->call([
            RoleSeeder::class,
            UserSeeder::class,
            DataMasterSeeder::class,
            SiswaSeeder::class,           // Buat siswa tambahan (100 siswa)
            PembayaranSPPSeeder::class,   // Buat data pembayaran SPP
        ]);
    }
}
