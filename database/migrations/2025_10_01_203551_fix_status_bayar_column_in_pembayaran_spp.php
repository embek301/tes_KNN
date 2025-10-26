<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // Ubah kolom status_bayar ke VARCHAR dulu untuk menghindari error enum
        Schema::table('pembayaran_spp', function (Blueprint $table) {
            $table->string('status_bayar', 50)->change();
        });

        // Update nilai yang mungkin ada
        DB::table('pembayaran_spp')
            ->whereNotIn('status_bayar', ['belum_bayar', 'terlambat', 'tepat_waktu'])
            ->update(['status_bayar' => 'belum_bayar']);

        // Sekarang ubah ke enum yang benar
        DB::statement("ALTER TABLE `pembayaran_spp` MODIFY `status_bayar` ENUM('belum_bayar', 'terlambat', 'tepat_waktu') NOT NULL DEFAULT 'belum_bayar'");
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('pembayaran_spp', function (Blueprint $table) {
            $table->string('status_bayar', 50)->change();
        });
    }
};