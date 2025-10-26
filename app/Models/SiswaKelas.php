<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class SiswaKelas extends Model
{
    use HasFactory;

    protected $table = 'siswa';

    protected $fillable = [
        'user_id',
        'kelas_id',
        'wali_kelas_id',
        'nama',
        'nis',
        'nisn',
        'jenis_kelamin',
        'tanggal_lahir',
        'tempat_lahir',
        'alamat',
        'no_telp',
        'email',
        'nama_ayah',
        'nama_ibu',
        'nama_wali',
        'pekerjaan_ayah',
        'pekerjaan_ibu',
        'pekerjaan_wali',
        'pendapatan_ayah',
        'pendapatan_ibu',
        'pendapatan_wali',
        'pendapatan_orang_tua_total',
        'no_telp_orang_tua',
        'jarak_rumah_sekolah',
        'transportasi',
        'jumlah_saudara',
        'urutan_anak',
        'kondisi_rumah',
        'status',
        'tanggal_masuk',
        'tanggal_keluar',
        'keterangan',
    ];

    protected $casts = [
        'tanggal_lahir' => 'date',
        'tanggal_masuk' => 'date',
        'tanggal_keluar' => 'date',
        'pendapatan_ayah' => 'decimal:2',
        'pendapatan_ibu' => 'decimal:2',
        'pendapatan_wali' => 'decimal:2',
        'pendapatan_orang_tua_total' => 'decimal:2',
        'jarak_rumah_sekolah' => 'decimal:2',
    ];

    // Relasi ke User
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    // Relasi ke Kelas
    public function kelas(): BelongsTo
    {
        return $this->belongsTo(Kelas::class, 'kelas_id');
    }
    
    // Relasi ke Wali Kelas (Guru) - DIPERBAIKI: Hapus with('user')
    public function waliKelas(): BelongsTo
    {
        return $this->belongsTo(Guru::class, 'wali_kelas_id');
    }
    
    // Relasi ke Pembayaran SPP
    public function pembayaranSPP(): HasMany
    {
        return $this->hasMany(PembayaranSPP::class, 'user_id', 'user_id');
    }

    // Scope untuk filter berdasarkan status
    public function scopeAktif($query)
    {
        return $query->where('status', 'aktif');
    }

    // Scope untuk filter berdasarkan kelas
    public function scopeKelas($query, $kelasId)
    {
        return $query->where('kelas_id', $kelasId);
    }

    // Accessor untuk statistik pembayaran
    public function getStatistikPembayaranAttribute()
    {
        $totalPembayaran = $this->pembayaranSPP()->count();
        $tepatWaktu = $this->pembayaranSPP()->where('status_bayar', 'lunas')->count();
        $terlambat = $this->pembayaranSPP()->where('status_bayar', 'terlambat')->count();
        
        return [
            'total' => $totalPembayaran,
            'tepat_waktu' => $tepatWaktu,
            'terlambat' => $terlambat,
            'persentase_tepat_waktu' => $totalPembayaran > 0 ? ($tepatWaktu / $totalPembayaran) * 100 : 0,
        ];
    }

    // Accessor untuk nama kelas
    public function getNamaKelasAttribute()
    {
        return $this->kelas->nama ?? 'Tidak Ada Kelas';
    }
}