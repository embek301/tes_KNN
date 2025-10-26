<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Carbon\Carbon;

class PembayaranSPP extends Model
{
    use HasFactory;

    protected $table = 'pembayaran_spp';

    // Status constants
    const STATUS_BELUM_BAYAR = 'belum_bayar';
    const STATUS_TERLAMBAT = 'terlambat';
    const STATUS_TEPAT_WAKTU = 'tepat_waktu';

    protected $fillable = [
        'user_id',
        'bulan',
        'tahun',
        'jumlah_spp',
        'tanggal_jatuh_tempo',
        'tanggal_bayar',
        'tanggal_lunas',
        'status_bayar',
        'jumlah_dibayar',
        'sisa_pembayaran',
        'metode_bayar',
        'no_transaksi',
        'keterangan_pembayaran',
        'pendapatan_orang_tua',
        'jarak_rumah_sekolah',
        'transportasi',
        'jumlah_saudara',
        'kondisi_rumah',
        'jumlah_terlambat_sebelumnya',
        'rata_rata_keterlambatan',
        'prediksi_status',
        'confidence_score',
        'knn_details',
        'prediksi_dibuat',
        'created_by',
        'updated_by',
    ];

    // FIX: Proper casting untuk semua fields
    protected $casts = [
        'tanggal_jatuh_tempo' => 'date',
        'tanggal_bayar' => 'date',
        'tanggal_lunas' => 'date',
        'jumlah_spp' => 'decimal:2',
        'jumlah_dibayar' => 'decimal:2',
        'sisa_pembayaran' => 'decimal:2',
        'pendapatan_orang_tua' => 'decimal:2',
        'jarak_rumah_sekolah' => 'decimal:2',
        'rata_rata_keterlambatan' => 'float',  // FIX: Explicit float casting
        'jumlah_terlambat_sebelumnya' => 'integer',  // FIX: Explicit integer casting
        'confidence_score' => 'float',  // FIX: Explicit float casting
        'knn_details' => 'array',
        'prediksi_dibuat' => 'datetime',
        'status_bayar' => 'string',  // FIX: Explicit string casting
        'prediksi_status' => 'string',  // FIX: Explicit string casting
    ];

    // Default values
    protected $attributes = [
        'status_bayar' => self::STATUS_BELUM_BAYAR,
        'jumlah_dibayar' => 0,
        'sisa_pembayaran' => 0,
    ];

    // Relasi ke User (siswa yang login)
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    // Relasi ke SiswaKelas
    public function siswa(): BelongsTo
    {
        return $this->belongsTo(SiswaKelas::class, 'user_id', 'user_id');
    }

    public function getSiswaNameAttribute(): string
    {
        if ($this->relationLoaded('siswa') && $this->siswa) {
            return $this->siswa->nama ?? ($this->siswa->user->name ?? 'Unknown');
        }
        
        if ($this->relationLoaded('user') && $this->user) {
            return $this->user->name ?? 'Unknown';
        }
        
        return 'Unknown';
    }

    public function getKelasNameAttribute(): string
    {
        if ($this->relationLoaded('siswa') && $this->siswa?->relationLoaded('kelas')) {
            return $this->siswa->kelas?->nama ?? 'Unknown';
        }
        
        return 'Unknown';
    }

    public function getSiswaIdAttribute(): ?int
    {
        if ($this->relationLoaded('siswa') && $this->siswa) {
            return $this->siswa->id;
        }
        
        return null;
    }

    // Scope untuk siswa aktif
    public function scopeWithActiveSiswa($query)
    {
        return $query->whereHas('siswa', function($q) {
            $q->where('status', 'aktif');
        });
    }

    // Scope untuk filter berdasarkan status
    public function scopeStatusBayar($query, $status)
    {
        return $query->where('status_bayar', $status);
    }

    // Scope untuk filter berdasarkan periode
    public function scopePeriode($query, $bulan, $tahun)
    {
        return $query->where('bulan', $bulan)->where('tahun', $tahun);
    }

    // Scope untuk belum bayar yang sudah jatuh tempo
    public function scopeOverdue($query)
    {
        return $query->where('status_bayar', self::STATUS_BELUM_BAYAR)
            ->where('tanggal_jatuh_tempo', '<', now());
    }

    // Helper method untuk set status berdasarkan tanggal
    public function setStatusByDate($tanggalBayar, $tanggalJatuhTempo)
    {
        $paymentDate = Carbon::parse($tanggalBayar);
        $dueDate = Carbon::parse($tanggalJatuhTempo);
        
        $this->status_bayar = $paymentDate->lte($dueDate) 
            ? self::STATUS_TEPAT_WAKTU 
            : self::STATUS_TERLAMBAT;
        
        return $this;
    }

    // Tambahkan ke model PembayaranSPP
public function getHariTerlambatAttribute(): int
{
    if ($this->status_bayar !== self::STATUS_TERLAMBAT) {
        return 0;
    }
    
    if (!$this->tanggal_bayar || !$this->tanggal_jatuh_tempo) {
        return 0;
    }
    
    $dueDate = Carbon::parse($this->tanggal_jatuh_tempo);
    $paymentDate = Carbon::parse($this->tanggal_bayar);
    
    return $paymentDate->gt($dueDate) ? $paymentDate->diffInDays($dueDate) : 0;
}
}