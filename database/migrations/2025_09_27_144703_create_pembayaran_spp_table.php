<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up()
    {
        Schema::create('pembayaran_spp', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            
            // Periode Pembayaran
            $table->string('bulan', 20);
            $table->integer('tahun');
            $table->decimal('jumlah_spp', 15, 2);
            
            // Tanggal
            $table->date('tanggal_jatuh_tempo');
            $table->date('tanggal_bayar')->nullable();
            $table->date('tanggal_lunas')->nullable();
            
            // Status Pembayaran
            $table->enum('status_bayar', ['belum_bayar', 'sebagian', 'lunas', 'terlambat'])->default('belum_bayar');
            $table->decimal('jumlah_dibayar', 15, 2)->default(0);
            $table->decimal('sisa_pembayaran', 15, 2)->default(0);
            
            // Metode Pembayaran
            $table->string('metode_bayar', 20)->nullable();
            $table->string('no_transaksi', 50)->nullable();
            $table->text('keterangan_pembayaran')->nullable();
            
            // Features untuk KNN (copied dari siswa untuk performance)
            $table->decimal('pendapatan_orang_tua', 15, 2)->default(0);
            $table->decimal('jarak_rumah_sekolah', 8, 2)->default(0);
            $table->string('transportasi', 20)->default('jalan_kaki');
            $table->integer('jumlah_saudara')->default(0);
            $table->string('kondisi_rumah', 20)->default('milik_sendiri');
            $table->integer('jumlah_terlambat_sebelumnya')->default(0);
            $table->decimal('rata_rata_keterlambatan', 8, 2)->default(0);
            
            // Hasil Prediksi KNN
            $table->enum('prediksi_status', ['tepat_waktu', 'terlambat', 'tidak_bayar', 'butuh_perhatian'])->nullable();
            $table->decimal('confidence_score', 5, 4)->nullable();
            $table->json('knn_details')->nullable();
            $table->timestamp('prediksi_dibuat')->nullable();
            
            // Tracking
            $table->foreignId('created_by')->nullable()->constrained('users');
            $table->foreignId('updated_by')->nullable()->constrained('users');
            $table->timestamps();
            
            // Indexes
            $table->index(['user_id', 'bulan', 'tahun']);
            $table->index(['status_bayar', 'tanggal_jatuh_tempo']);
            $table->index('prediksi_status');
            $table->index('tanggal_jatuh_tempo');
            $table->index(['tahun', 'bulan']);
            
            // Unique constraint
            $table->unique(['user_id', 'bulan', 'tahun'], 'unique_siswa_periode');
        });
    }

    public function down()
    {
        Schema::dropIfExists('pembayaran_spp');
    }
};