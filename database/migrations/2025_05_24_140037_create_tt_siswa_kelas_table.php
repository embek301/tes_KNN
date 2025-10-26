<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up()
    {
        Schema::create('siswa', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->foreignId('kelas_id')->nullable()->constrained('tm_kelas')->onDelete('set null');
            $table->string('nama', 100 );
            $table->string('nis', 20)->unique();
            $table->string('nisn', 20)->unique()->nullable();
            $table->enum('jenis_kelamin', ['L', 'P']);
            $table->date('tanggal_lahir')->nullable();
            $table->string('tempat_lahir', 50)->nullable();
            $table->text('alamat')->nullable();
            $table->string('no_telp', 15)->nullable();
            $table->string('email')->nullable();
            
            // Data Orang Tua/Wali
            $table->string('nama_ayah', 100)->nullable();
            $table->string('nama_ibu', 100)->nullable();
            $table->string('nama_wali', 100)->nullable();
            $table->string('pekerjaan_ayah', 50)->nullable();
            $table->string('pekerjaan_ibu', 50)->nullable();
            $table->string('pekerjaan_wali', 50)->nullable();
            $table->decimal('pendapatan_ayah', 15, 2)->default(0);
            $table->decimal('pendapatan_ibu', 15, 2)->default(0);
            $table->decimal('pendapatan_wali', 15, 2)->default(0);
            $table->decimal('pendapatan_orang_tua_total', 15, 2)->default(0);
            $table->string('no_telp_orang_tua', 15)->nullable();
            
            // Data untuk Prediksi KNN
            $table->decimal('jarak_rumah_sekolah', 8, 2)->default(0);
            $table->string('transportasi', 20)->default('jalan_kaki');
            $table->integer('jumlah_saudara')->default(0);
            $table->enum('urutan_anak', ['1', '2', '3', '4', '5', 'lebih_dari_5'])->default('1');
            $table->string('kondisi_rumah', 20)->default('milik_sendiri');
            
            $table->enum('status', ['aktif', 'tidak_aktif', 'lulus', 'pindah', 'keluar'])->default('aktif');
            $table->date('tanggal_masuk')->nullable();
            $table->date('tanggal_keluar')->nullable();
            $table->text('keterangan')->nullable();
            
            $table->timestamps();
            
            // Indexes
            $table->index(['kelas_id', 'status']);
            $table->index('status');
            $table->index('nis');
            $table->index('nisn');
            $table->index('nama');
            $table->index('user_id');
        });
    }

    public function down()
    {
        Schema::dropIfExists('siswa');
    }
};
