<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up()
{
    Schema::table('tm_kelas', function (Blueprint $table) {
        $table->integer('kapasitas')->default(30);
        $table->boolean('aktif')->default(true);
    });
}

public function down()
{
    Schema::table('tm_kelas', function (Blueprint $table) {
        $table->dropColumn(['kapasitas', 'aktif']);
    });
}
};
