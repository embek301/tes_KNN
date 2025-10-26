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
    Schema::table('tm_guru', function (Blueprint $table) {
        $table->text('alamat')->nullable();
        $table->string('no_telp', 15)->nullable();
        $table->enum('status', ['aktif', 'non-aktif'])->default('aktif');
        $table->boolean('aktif')->default(true);
    });
}

public function down()
{
    Schema::table('tm_guru', function (Blueprint $table) {
        $table->dropColumn(['alamat', 'no_telp', 'status', 'aktif']);
    });
}
};
