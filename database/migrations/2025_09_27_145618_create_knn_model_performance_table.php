<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up()
    {
        Schema::create('knn_model_performance', function (Blueprint $table) {
            $table->id();
            
            // Model Info
            $table->string('model_version', 10);
            $table->integer('k_value');
            $table->json('feature_weights'); // Bobot untuk masing-masing feature
            $table->json('feature_importance'); // Importance score untuk features
            
            // Performance Metrics
            $table->decimal('overall_accuracy', 5, 4);
            $table->decimal('precision_tepat_waktu', 5, 4);
            $table->decimal('precision_terlambat', 5, 4);
            $table->decimal('precision_tidak_bayar', 5, 4);
            $table->decimal('recall_tepat_waktu', 5, 4);
            $table->decimal('recall_terlambat', 5, 4);
            $table->decimal('recall_tidak_bayar', 5, 4);
            $table->decimal('f1_score', 5, 4);
            
            // Cross Validation Results
            $table->json('cv_results'); // Hasil cross validation
            $table->integer('training_data_count');
            $table->integer('test_data_count');
            
            // Confusion Matrix
            $table->json('confusion_matrix');
            
            $table->timestamp('evaluated_at');
            $table->timestamps();
            
            // Indexes
            $table->index(['model_version', 'evaluated_at']);
            $table->index('overall_accuracy');
        });
    }

    public function down()
    {
        Schema::dropIfExists('knn_model_performance');
    }
};