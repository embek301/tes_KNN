<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up()
    {
        Schema::create('prediction_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('pembayaran_spp_id')->constrained('pembayaran_spp')->onDelete('cascade');
            
            // Prediksi
            $table->enum('predicted_class', ['tepat_waktu', 'terlambat', 'tidak_bayar', 'butuh_perhatian']);
            $table->decimal('confidence_score', 5, 4);
            $table->integer('k_neighbors')->default(5);
            $table->json('features_used'); // Features yang digunakan untuk prediksi
            $table->json('nearest_neighbors'); // Data K nearest neighbors
            
            // Hasil Aktual (diisi setelah pembayaran terjadi)
            $table->enum('actual_class', ['tepat_waktu', 'terlambat', 'tidak_bayar', 'butuh_perhatian'])->nullable();
            $table->boolean('is_correct')->nullable();
            $table->integer('days_difference')->nullable(); // Selisih hari prediksi vs aktual
            
            // Metadata
            $table->string('algorithm_version', 10)->default('1.0');
            $table->json('model_parameters')->nullable(); // Parameter model yang digunakan
            $table->timestamp('predicted_at');
            $table->timestamp('validated_at')->nullable();
            
            $table->timestamps();
            
            // Indexes
            $table->index('pembayaran_spp_id');
            $table->index(['predicted_class', 'is_correct']);
            $table->index('predicted_at');
            $table->index('algorithm_version');
        });
    }

    public function down()
    {
        Schema::dropIfExists('prediction_logs');
    }
};