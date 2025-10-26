<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Ganti enum values ke yang sesuai code
        Schema::table('pembayaran_spp', function (Blueprint $table) {
            $table->enum('prediksi_status', ['tepat_waktu', 'terlambat', 'belum_bayar'])
                ->nullable()
                ->change();
        });
    }

    public function down(): void
    {
        Schema::table('pembayaran_spp', function (Blueprint $table) {
            $table->enum('prediksi_status', ['tepat_waktu', 'terlambat', 'tidak_bayar', 'butuh_perhatian'])
                ->nullable()
                ->change();
        });
    }
};