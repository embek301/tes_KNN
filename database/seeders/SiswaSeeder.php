<?php

namespace Database\Seeders;

use App\Models\SiswaKelas;
use Illuminate\Database\Seeder;
use App\Models\User;
use App\Models\Kelas;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Spatie\Permission\Models\Role;

class SiswaSeeder extends Seeder
{
    public function run()
    {
        // Hapus data sebelumnya untuk menghindari duplikasi
        DB::statement('SET FOREIGN_KEY_CHECKS=0');
        
        // Hapus data siswa terlebih dahulu
        SiswaKelas::truncate();
        
        // Hapus user siswa yang sudah ada
        $siswaRole = Role::where('name', 'siswa')->first();
        if ($siswaRole) {
            $siswaUsers = $siswaRole->users;
            foreach ($siswaUsers as $user) {
                $user->delete();
            }
        }
        
        DB::statement('SET FOREIGN_KEY_CHECKS=1');
        
        $faker = \Faker\Factory::create('id_ID');
        
        // Pastikan role siswa ada
        if (!Role::where('name', 'siswa')->exists()) {
            Role::create(['name' => 'siswa']);
        }
        
        // Get atau buat kelas
        $kelasList = Kelas::all();
        if ($kelasList->isEmpty()) {
            $kelasList = collect([
                Kelas::create(['nama' => 'VII-A', 'tahun_akademik' => '2024/2025']),
                Kelas::create(['nama' => 'VII-B', 'tahun_akademik' => '2024/2025']),
                Kelas::create(['nama' => 'VIII-A', 'tahun_akademik' => '2024/2025']),
                Kelas::create(['nama' => 'VIII-B', 'tahun_akademik' => '2024/2025']),
                Kelas::create(['nama' => 'IX-A', 'tahun_akademik' => '2024/2025']),
            ]);
        }
        
        $pekerjaanList = [
            'PNS', 'TNI/Polri', 'Karyawan Swasta', 'Wiraswasta', 'Petani', 'Pedagang',
            'Guru', 'Dokter', 'Perawat', 'Buruh', 'Supir', 'Tukang', 'Nelayan', 
            'Tidak Bekerja', 'Pensiunan', 'Ibu Rumah Tangga'
        ];
        
        $transportasiList = ['jalan_kaki', 'sepeda', 'motor', 'mobil', 'angkot'];
        $kondisiRumahList = ['milik_sendiri', 'kontrak', 'kos', 'menumpang'];
        
        // Generate 50 siswa
        for ($i = 1; $i <= 50; $i++) {
            try {
                // Nama siswa tanpa gelar
                $namaSiswa = $faker->firstName . ' ' . $faker->lastName;

                // Buat user account
                $user = User::create([
                    'name' => $namaSiswa,
                    'email' => $faker->unique()->safeEmail,
                    'password' => Hash::make('password123'),
                ]);
                
                // Assign role siswa
                $user->assignRole('siswa');
                
                // Data orang tua
                $pekerjaanAyah = $faker->randomElement($pekerjaanList);
                $pekerjaanIbu = $faker->randomElement($pekerjaanList);
                $pendapatanAyah = $this->generatePendapatan($pekerjaanAyah, $faker);
                $pendapatanIbu = $this->generatePendapatan($pekerjaanIbu, $faker);
                
                // Data wali (opsional)
                $hasWali = $faker->boolean(30); // 30% punya wali
                $namaWali = $hasWali ? $faker->firstName . ' ' . $faker->lastName : '';
                $pekerjaanWali = $hasWali ? $faker->randomElement($pekerjaanList) : 'Tidak Bekerja';
                $pendapatanWali = $hasWali ? $this->generatePendapatan($pekerjaanWali, $faker) : 0;
                
                // Pilih kelas random
                $randomKelas = $kelasList->random();
                
                // Buat data siswa
                $siswaData = [
                    'user_id' => $user->id,
                    'kelas_id' => $randomKelas->id,
                    'nama' => $namaSiswa,
                    'nis' => str_pad($i, 8, '0', STR_PAD_LEFT),
                    'nisn' => $faker->unique()->numerify('##########'),
                    'jenis_kelamin' => $faker->randomElement(['L', 'P']),
                    'tanggal_lahir' => $faker->dateTimeBetween('-15 years', '-12 years')->format('Y-m-d'),
                    'tempat_lahir' => $faker->city,
                    'alamat' => $faker->address,
                    'no_telp' => $this->generatePhoneNumber($faker),
                    'email' => $user->email,
                    
                    // Data Orang Tua
                    'nama_ayah' => $faker->firstName('male') . ' ' . $faker->lastName,
                    'nama_ibu' => $faker->firstName('female') . ' ' . $faker->lastName,
                    'nama_wali' => $namaWali,
                    'pekerjaan_ayah' => $pekerjaanAyah,
                    'pekerjaan_ibu' => $pekerjaanIbu,
                    'pekerjaan_wali' => $pekerjaanWali,
                    'pendapatan_ayah' => $pendapatanAyah,
                    'pendapatan_ibu' => $pendapatanIbu,
                    'pendapatan_wali' => $pendapatanWali,
                    'pendapatan_orang_tua_total' => $pendapatanAyah + $pendapatanIbu + $pendapatanWali,
                    'no_telp_orang_tua' => $this->generatePhoneNumber($faker),
                    
                    // Data untuk KNN
                    'jarak_rumah_sekolah' => $faker->randomFloat(2, 0.5, 20),
                    'transportasi' => $faker->randomElement($transportasiList),
                    'jumlah_saudara' => $faker->numberBetween(0, 6),
                    'urutan_anak' => $faker->randomElement(['1', '2', '3', '4', '5', 'lebih_dari_5']),
                    'kondisi_rumah' => $faker->randomElement($kondisiRumahList),
                    
                    'status' => 'aktif',
                    'tanggal_masuk' => $faker->dateTimeBetween('-2 years', '-1 year')->format('Y-m-d'),
                    'tanggal_keluar' => null,
                    'keterangan' => null,
                ];
                
                SiswaKelas::create($siswaData);
                
            } catch (\Exception $e) {
                $this->command->error("Error creating student {$i}: " . $e->getMessage());
                continue;
            }
        }
        
        $this->command->info('Successfully created 50 SMP students with their user accounts.');
    }
    
    private function generatePendapatan($pekerjaan, $faker)
    {
        switch ($pekerjaan) {
            case 'PNS':
            case 'TNI/Polri':
                return $faker->numberBetween(3000000, 8000000);
            case 'Dokter':
                return $faker->numberBetween(8000000, 25000000);
            case 'Guru':
                return $faker->numberBetween(2500000, 6000000);
            case 'Karyawan Swasta':
                return $faker->numberBetween(2000000, 12000000);
            case 'Wiraswasta':
            case 'Pedagang':
                return $faker->numberBetween(1500000, 15000000);
            case 'Petani':
            case 'Nelayan':
                return $faker->numberBetween(1000000, 4000000);
            case 'Buruh':
            case 'Supir':
            case 'Tukang':
                return $faker->numberBetween(1500000, 5000000);
            case 'Pensiunan':
                return $faker->numberBetween(2000000, 6000000);
            case 'Tidak Bekerja':
            case 'Ibu Rumah Tangga':
                return 0;
            default:
                return $faker->numberBetween(1000000, 5000000);
        }
    }
    
    private function generatePhoneNumber($faker)
    {
        return $faker->numerify('08##########');
    }
}
