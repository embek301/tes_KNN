<?php

namespace Database\Seeders;

use App\Models\Kelas;
use App\Models\MataPelajaran;
use App\Models\Guru;
use App\Models\SiswaKelas; 
use App\Models\User;
use App\Models\Kriteria;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Spatie\Permission\Models\Role;

class DataMasterSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Pastikan roles ada
        $this->createRoles();
        
        // Buat users terlebih dahulu
        $this->createUsers();
        
        // Seed Mata Pelajaran
        $this->createMataPelajaran();
        
        // Seed Kelas
        $this->createKelas();
        
        // Seed Data Guru
        $this->createGuru();
        
        // Seed Data Siswa (termasuk assign ke kelas)
        $this->createSiswa();
        
        // Seed Kriteria Evaluasi
        $this->createKriteria();
    }
    
    private function createRoles()
    {
        $roles = ['admin', 'kepala_sekolah', 'guru', 'siswa'];
        
        foreach ($roles as $role) {
            if (!Role::where('name', $role)->exists()) {
                Role::create(['name' => $role]);
            }
        }
    }
    
    private function createUsers()
    {
        $users = [
            // Admin
            [
                'name' => 'Administrator',
                'email' => 'admin@sekolah.com',
                'password' => Hash::make('password123'),
                'role' => 'admin'
            ],
            
            // Kepala Sekolah
            [
                'name' => 'Dr. Soekarno',
                'email' => 'kepsek@sekolah.com',
                'password' => Hash::make('password123'),
                'role' => 'kepala_sekolah'
            ],
            
            // Guru
            [
                'name' => 'Budi Santoso',
                'email' => 'budi@sekolah.com',
                'password' => Hash::make('password123'),
                'role' => 'guru'
            ],
            [
                'name' => 'Siti Nurhaliza',
                'email' => 'siti@sekolah.com',
                'password' => Hash::make('password123'),
                'role' => 'guru'
            ],
            [
                'name' => 'Agus Salim',
                'email' => 'agus@sekolah.com',
                'password' => Hash::make('password123'),
                'role' => 'guru'
            ],
            
            // Siswa
            [
                'name' => 'Andi Pratama',
                'email' => 'andi@sekolah.com',
                'password' => Hash::make('password123'),
                'role' => 'siswa'
            ],
            [
                'name' => 'Dewi Sartika',
                'email' => 'dewi@sekolah.com',
                'password' => Hash::make('password123'),
                'role' => 'siswa'
            ],
            [
                'name' => 'Rudi Hartono',
                'email' => 'rudi@sekolah.com',
                'password' => Hash::make('password123'),
                'role' => 'siswa'
            ],
            [
                'name' => 'Lina Marlina',
                'email' => 'lina@sekolah.com',
                'password' => Hash::make('password123'),
                'role' => 'siswa'
            ],
            [
                'name' => 'Doni Setiawan',
                'email' => 'doni@sekolah.com',
                'password' => Hash::make('password123'),
                'role' => 'siswa'
            ],
        ];
        
        foreach ($users as $userData) {
            $role = $userData['role'];
            unset($userData['role']);
            
            // Cek apakah user sudah ada
            $existingUser = User::where('email', $userData['email'])->first();
            
            if (!$existingUser) {
                $user = User::create($userData);
                $user->assignRole($role);
                
                // Jika tabel users memiliki kolom status, update setelah create
                if (\Schema::hasColumn('users', 'status')) {
                    $user->update(['status' => 'active']);
                }
            } else {
                // Pastikan role sudah assign
                if (!$existingUser->hasRole($role)) {
                    $existingUser->assignRole($role);
                }
            }
        }
    }
    
    private function createMataPelajaran()
    {
        $mataPelajaran = [
            ['nama' => 'Matematika', 'kode' => 'MTK'],
            ['nama' => 'Bahasa Indonesia', 'kode' => 'BIN'],
            ['nama' => 'Bahasa Inggris', 'kode' => 'BIG'],
            ['nama' => 'IPA (Fisika)', 'kode' => 'FIS'],
            ['nama' => 'IPA (Kimia)', 'kode' => 'KIM'],
            ['nama' => 'IPA (Biologi)', 'kode' => 'BIO'],
            ['nama' => 'IPS (Sejarah)', 'kode' => 'SEJ'],
            ['nama' => 'IPS (Geografi)', 'kode' => 'GEO'],
            ['nama' => 'IPS (Ekonomi)', 'kode' => 'EKO'],
            ['nama' => 'Pendidikan Jasmani', 'kode' => 'PJK'],
        ];

        foreach ($mataPelajaran as $mp) {
            // Cek apakah mata pelajaran sudah ada
            if (!MataPelajaran::where('kode', $mp['kode'])->exists()) {
                $mataPelajaranObj = MataPelajaran::create($mp);
                
                // Set aktif jika kolom ada
                if (\Schema::hasColumn('mata_pelajaran', 'aktif') || \Schema::hasColumn('tm_mata_pelajaran', 'aktif')) {
                    $mataPelajaranObj->update(['aktif' => true]);
                }
            }
        }
    }
    
  private function createKelas()
{
    $kelas = [
        ['nama' => 'X-A', 'tahun_akademik' => '2024/2025'],
        ['nama' => 'X-B', 'tahun_akademik' => '2024/2025'],
        ['nama' => 'X-C', 'tahun_akademik' => '2024/2025'],
        ['nama' => 'XI-IPA-1', 'tahun_akademik' => '2024/2025'],
        ['nama' => 'XI-IPA-2', 'tahun_akademik' => '2024/2025'],
        ['nama' => 'XI-IPS-1', 'tahun_akademik' => '2024/2025'],
        ['nama' => 'XI-IPS-2', 'tahun_akademik' => '2024/2025'],
        ['nama' => 'XII-IPA-1', 'tahun_akademik' => '2024/2025'],
        ['nama' => 'XII-IPA-2', 'tahun_akademik' => '2024/2025'],
        ['nama' => 'XII-IPS-1', 'tahun_akademik' => '2024/2025'],
    ];

    foreach ($kelas as $k) {
        if (!Kelas::where('nama', $k['nama'])->exists()) {
            $kelasObj = Kelas::create([
                'nama' => $k['nama'],
                'tahun_akademik' => $k['tahun_akademik'],
                // Hapus field yang tidak ada di migration
                'kapasitas' => 30,
                 'aktif' => true,
            ]);
        }
    }
}
    
    private function createGuru()
    {
        $guruData = [
            [
                'user_id' => User::where('email', 'budi@sekolah.com')->first()->id,
                'nip' => '19850612200901',
                'mata_pelajaran_id' => MataPelajaran::where('kode', 'MTK')->first()->id,
                'tanggal_bergabung' => '2009-01-15',
                'alamat' => 'Jl. Pendidikan No. 1, Jakarta',
                'no_telp' => '081234567890',
            ],
            [
                'user_id' => User::where('email', 'siti@sekolah.com')->first()->id,
                'nip' => '19880823201101',
                'mata_pelajaran_id' => MataPelajaran::where('kode', 'BIN')->first()->id,
                'tanggal_bergabung' => '2011-01-10',
                'alamat' => 'Jl. Sastra No. 2, Jakarta',
                'no_telp' => '081234567891',
            ],
            [
                'user_id' => User::where('email', 'agus@sekolah.com')->first()->id,
                'nip' => '19770510200501',
                'mata_pelajaran_id' => MataPelajaran::where('kode', 'FIS')->first()->id,
                'tanggal_bergabung' => '2005-01-20',
                'alamat' => 'Jl. Sains No. 3, Jakarta',
                'no_telp' => '081234567892',
            ],
        ];

        foreach ($guruData as $g) {
            // Cek apakah guru sudah ada
            if (!Guru::where('user_id', $g['user_id'])->exists()) {
                $guru = Guru::create($g);
                
                // Jika tabel guru memiliki kolom status atau aktif, set setelah create
                if (\Schema::hasColumn('guru', 'status')) {
                    $guru->update(['status' => 'aktif']);
                }
                if (\Schema::hasColumn('guru', 'aktif')) {
                    $guru->update(['aktif' => true]);
                }
            }
        }
    }
    
    private function createSiswa()
    {
        $faker = \Faker\Factory::create('id_ID');
        
        $siswaData = [
            [
                'user_id' => User::where('email', 'andi@sekolah.com')->first()->id,
                'kelas_id' => Kelas::where('nama', 'X-A')->first()->id,
                'nama' => 'Andi Pratama',
                'nis' => '00000001',
                'nisn' => '1234567890',
                'jenis_kelamin' => 'L',
                'tanggal_lahir' => '2007-03-15',
                'tempat_lahir' => 'Jakarta',
                'alamat' => 'Jl. Merdeka No. 10, Jakarta',
                'no_telp' => '081111111111',
                'email' => 'andi@sekolah.com',
                
                // Data Orang Tua
                'nama_ayah' => 'Budi Pratama',
                'nama_ibu' => 'Sari Pratama',
                'pekerjaan_ayah' => 'Karyawan Swasta',
                'pekerjaan_ibu' => 'Guru',
                'pendapatan_ayah' => 5000000,
                'pendapatan_ibu' => 3500000,
                'pendapatan_orang_tua_total' => 8500000,
                'no_telp_orang_tua' => '081111111110',
                
                // Data KNN
                'jarak_rumah_sekolah' => 5.2,
                'transportasi' => 'motor',
                'jumlah_saudara' => 1,
                'urutan_anak' => '1',
                'kondisi_rumah' => 'milik_sendiri',
                
                'status' => 'aktif',
                'tanggal_masuk' => '2022-07-01',
            ],
            [
                'user_id' => User::where('email', 'dewi@sekolah.com')->first()->id,
                'kelas_id' => Kelas::where('nama', 'X-A')->first()->id,
                'nama' => 'Dewi Sartika',
                'nis' => '00000002',
                'nisn' => '1234567891',
                'jenis_kelamin' => 'P',
                'tanggal_lahir' => '2007-08-20',
                'tempat_lahir' => 'Bandung',
                'alamat' => 'Jl. Pahlawan No. 15, Jakarta',
                'no_telp' => '081111111112',
                'email' => 'dewi@sekolah.com',
                
                // Data Orang Tua
                'nama_ayah' => 'Ahmad Sartika',
                'nama_ibu' => 'Rina Sartika',
                'pekerjaan_ayah' => 'Wiraswasta',
                'pekerjaan_ibu' => 'Ibu Rumah Tangga',
                'pendapatan_ayah' => 7000000,
                'pendapatan_ibu' => 0,
                'pendapatan_orang_tua_total' => 7000000,
                'no_telp_orang_tua' => '081111111113',
                
                // Data KNN
                'jarak_rumah_sekolah' => 12.5,
                'transportasi' => 'angkot',
                'jumlah_saudara' => 2,
                'urutan_anak' => '2',
                'kondisi_rumah' => 'kontrak',
                
                'status' => 'aktif',
                'tanggal_masuk' => '2022-07-01',
            ],
            [
                'user_id' => User::where('email', 'rudi@sekolah.com')->first()->id,
                'kelas_id' => Kelas::where('nama', 'XI-IPA-1')->first()->id,
                'nama' => 'Rudi Hartono',
                'nis' => '00000003',
                'nisn' => '1234567892',
                'jenis_kelamin' => 'L',
                'tanggal_lahir' => '2006-12-10',
                'tempat_lahir' => 'Surabaya',
                'alamat' => 'Jl. Pemuda No. 25, Jakarta',
                'no_telp' => '081111111114',
                'email' => 'rudi@sekolah.com',
                
                // Data Orang Tua
                'nama_ayah' => 'Joko Hartono',
                'nama_ibu' => 'Sri Hartono',
                'pekerjaan_ayah' => 'PNS',
                'pekerjaan_ibu' => 'Karyawan Swasta',
                'pendapatan_ayah' => 4500000,
                'pendapatan_ibu' => 3000000,
                'pendapatan_orang_tua_total' => 7500000,
                'no_telp_orang_tua' => '081111111115',
                
                // Data KNN
                'jarak_rumah_sekolah' => 8.0,
                'transportasi' => 'motor',
                'jumlah_saudara' => 0,
                'urutan_anak' => '1',
                'kondisi_rumah' => 'milik_sendiri',
                
                'status' => 'aktif',
                'tanggal_masuk' => '2021-07-01',
            ],
            [
                'user_id' => User::where('email', 'lina@sekolah.com')->first()->id,
                'kelas_id' => Kelas::where('nama', 'XI-IPS-1')->first()->id,
                'nama' => 'Lina Marlina',
                'nis' => '00000004',
                'nisn' => '1234567893',
                'jenis_kelamin' => 'P',
                'tanggal_lahir' => '2006-05-18',
                'tempat_lahir' => 'Medan',
                'alamat' => 'Jl. Kartini No. 30, Jakarta',
                'no_telp' => '081111111116',
                'email' => 'lina@sekolah.com',
                
                // Data Orang Tua
                'nama_ayah' => 'Hasan Marlina',
                'nama_ibu' => 'Fatimah Marlina',
                'pekerjaan_ayah' => 'Pedagang',
                'pekerjaan_ibu' => 'Pedagang',
                'pendapatan_ayah' => 4000000,
                'pendapatan_ibu' => 2500000,
                'pendapatan_orang_tua_total' => 6500000,
                'no_telp_orang_tua' => '081111111117',
                
                // Data KNN
                'jarak_rumah_sekolah' => 15.8,
                'transportasi' => 'angkot',
                'jumlah_saudara' => 3,
                'urutan_anak' => '3',
                'kondisi_rumah' => 'kos',
                
                'status' => 'aktif',
                'tanggal_masuk' => '2021-07-01',
            ],
            [
                'user_id' => User::where('email', 'doni@sekolah.com')->first()->id,
                'kelas_id' => Kelas::where('nama', 'XII-IPA-1')->first()->id,
                'nama' => 'Doni Setiawan',
                'nis' => '00000005',
                'nisn' => '1234567894',
                'jenis_kelamin' => 'L',
                'tanggal_lahir' => '2005-11-25',
                'tempat_lahir' => 'Yogyakarta',
                'alamat' => 'Jl. Diponegoro No. 45, Jakarta',
                'no_telp' => '081111111118',
                'email' => 'doni@sekolah.com',
                
                // Data Orang Tua
                'nama_ayah' => 'Sugeng Setiawan',
                'nama_ibu' => 'Endang Setiawan',
                'pekerjaan_ayah' => 'Buruh',
                'pekerjaan_ibu' => 'Tukang Jahit',
                'pendapatan_ayah' => 2500000,
                'pendapatan_ibu' => 1500000,
                'pendapatan_orang_tua_total' => 4000000,
                'no_telp_orang_tua' => '081111111119',
                
                // Data KNN
                'jarak_rumah_sekolah' => 25.3,
                'transportasi' => 'angkot',
                'jumlah_saudara' => 4,
                'urutan_anak' => '2',
                'kondisi_rumah' => 'menumpang',
                
                'status' => 'aktif',
                'tanggal_masuk' => '2020-07-01',
            ],
        ];

        foreach ($siswaData as $s) {
            SiswaKelas::create($s);
        }
    }
    
    private function createKriteria()
    {
        $kriteria = [
            [
                'nama' => 'Kemampuan Mengajar',
                'deskripsi' => 'Kemampuan menyampaikan materi dengan jelas dan mudah dipahami',
                'bobot' => 0.25,
                'aktif' => true,
            ],
            [
                'nama' => 'Penguasaan Materi',
                'deskripsi' => 'Tingkat pemahaman dan penguasaan materi yang diajarkan',
                'bobot' => 0.25,
                'aktif' => true,
            ],
            [
                'nama' => 'Kedisiplinan',
                'deskripsi' => 'Ketepatan waktu dan kepatuhan terhadap tata tertib sekolah',
                'bobot' => 0.15,
                'aktif' => true,
            ],
            [
                'nama' => 'Interaksi dengan Siswa',
                'deskripsi' => 'Kemampuan berinteraksi dan membangun hubungan dengan siswa',
                'bobot' => 0.20,
                'aktif' => true,
            ],
            [
                'nama' => 'Pengembangan Diri',
                'deskripsi' => 'Upaya pengembangan diri dan inovasi dalam pengajaran',
                'bobot' => 0.15,
                'aktif' => true,
            ],
        ];

        foreach ($kriteria as $k) {
            Kriteria::create($k);
        }
    }
}