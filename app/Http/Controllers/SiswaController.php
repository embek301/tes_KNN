<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Models\Kelas;
use App\Models\Guru;
use App\Models\SiswaKelas;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class SiswaController extends Controller
{
    public function index()
    {
        $siswa = SiswaKelas::with([
            'kelas:id,nama,tahun_akademik',
            'user:id,name,email,is_active',
            'waliKelas.user:id,name' // Eager load wali kelas dengan user
        ])
        ->orderBy('nama', 'asc')
        ->get()
        ->map(function ($item) {
            return [
                'id' => $item->id,
                'user_id' => $item->user_id,
                'kelas_id' => $item->kelas_id,
                'wali_kelas_id' => $item->wali_kelas_id,
                'nama' => $item->nama,
                'nis' => $item->nis,
                'nisn' => $item->nisn,
                'jenis_kelamin' => $item->jenis_kelamin,
                'tanggal_lahir' => $item->tanggal_lahir,
                'tempat_lahir' => $item->tempat_lahir,
                'alamat' => $item->alamat,
                'no_telp' => $item->no_telp,
                'email' => $item->email,
                'nama_ayah' => $item->nama_ayah,
                'nama_ibu' => $item->nama_ibu,
                'nama_wali' => $item->nama_wali,
                'pekerjaan_ayah' => $item->pekerjaan_ayah,
                'pekerjaan_ibu' => $item->pekerjaan_ibu,
                'pekerjaan_wali' => $item->pekerjaan_wali,
                'pendapatan_ayah' => $item->pendapatan_ayah,
                'pendapatan_ibu' => $item->pendapatan_ibu,
                'pendapatan_wali' => $item->pendapatan_wali,
                'pendapatan_orang_tua_total' => $item->pendapatan_orang_tua_total,
                'no_telp_orang_tua' => $item->no_telp_orang_tua,
                'jarak_rumah_sekolah' => $item->jarak_rumah_sekolah,
                'transportasi' => $item->transportasi,
                'jumlah_saudara' => $item->jumlah_saudara,
                'urutan_anak' => $item->urutan_anak,
                'kondisi_rumah' => $item->kondisi_rumah,
                'status' => $item->status,
                'tanggal_masuk' => $item->tanggal_masuk,
                'tanggal_keluar' => $item->tanggal_keluar,
                'keterangan' => $item->keterangan,
                'user' => $item->user ? [
                    'id' => $item->user->id,
                    'name' => $item->user->name,
                    'email' => $item->user->email,
                    'is_active' => $item->user->is_active,
                ] : null,
                'kelas' => $item->kelas ? [
                    'id' => $item->kelas->id,
                    'nama' => $item->kelas->nama,
                    'tahun_akademik' => $item->kelas->tahun_akademik,
                ] : null,
                'wali_kelas' => $item->waliKelas && $item->waliKelas->user ? [
                    'id' => $item->waliKelas->id,
                    'nip' => $item->waliKelas->nip,
                    'nama' => $item->waliKelas->user->name,
                ] : null,
            ];
        });
        
        $kelas = Kelas::select('id', 'nama', 'tahun_akademik')
                    ->orderBy('nama', 'asc')
                    ->get();
        
        // Ambil data guru untuk dropdown wali kelas
        $guru = Guru::with('user:id,name')
                    ->get()
                    ->map(function ($item) {
                        return [
                            'id' => $item->id,
                            'nip' => $item->nip,
                            'nama' => $item->user->name ?? 'Unknown',
                        ];
                    });
        
        return Inertia::render('Siswa/index', [
            'siswa' => $siswa,
            'kelas' => $kelas,
            'guru' => $guru,
        ]);
    }

    public function store(Request $request)
    {
        try {
            Log::info('Store Siswa Request', ['data' => $request->all()]);
            
            // PERBAIKAN: Sanitize wali_kelas_id - convert empty string to null
            $requestData = $request->all();
            if (isset($requestData['wali_kelas_id']) && $requestData['wali_kelas_id'] === '') {
                $requestData['wali_kelas_id'] = null;
            }
            
            $validated = validator($requestData, [
                'kelas_id' => ['nullable', 'exists:tm_kelas,id'],
                'wali_kelas_id' => ['nullable', 'exists:tm_guru,id'],
                'nama' => ['required', 'string', 'max:100'],
                'nis' => ['required', 'string', 'max:20', 'unique:siswa,nis'],
                'nisn' => ['required', 'string', 'max:20', 'unique:siswa,nisn'],
                'jenis_kelamin' => ['required', 'in:L,P'],
                'tanggal_lahir' => ['required', 'date'],
                'tempat_lahir' => ['required', 'string', 'max:50'],
                'alamat' => ['required', 'string'],
                'no_telp' => ['required', 'string', 'max:15'],
                'email' => ['required', 'email', 'max:255', 'unique:users,email'],
                'nama_ayah' => ['required', 'string', 'max:100'],
                'nama_ibu' => ['required', 'string', 'max:100'],
                'nama_wali' => ['nullable', 'string', 'max:100'],
                'pekerjaan_ayah' => ['required', 'string', 'max:50'],
                'pekerjaan_ibu' => ['required', 'string', 'max:50'],
                'pekerjaan_wali' => ['nullable', 'string', 'max:50'],
                'pendapatan_ayah' => ['required', 'numeric', 'min:0'],
                'pendapatan_ibu' => ['required', 'numeric', 'min:0'],
                'pendapatan_wali' => ['nullable', 'numeric', 'min:0'],
                'pendapatan_orang_tua_total' => ['nullable', 'numeric', 'min:0'],
                'no_telp_orang_tua' => ['required', 'string', 'max:15'],
                'jarak_rumah_sekolah' => ['required', 'numeric', 'min:0'],
                'transportasi' => ['required', 'string', 'max:20'],
                'jumlah_saudara' => ['required', 'integer', 'min:0'],
                'urutan_anak' => ['required', 'string'],
                'kondisi_rumah' => ['required', 'string', 'max:20'],
                'status' => ['required', 'in:aktif,non-aktif,lulus,pindah'],
                'tanggal_masuk' => ['required', 'date'],
                'tanggal_keluar' => ['nullable', 'date', 'after:tanggal_masuk'],
                'keterangan' => ['nullable', 'string'],
            ])->validate();

            Log::info('Validation passed', ['validated' => $validated]);

            DB::beginTransaction();
            
            $statusDb = $validated['status'] === 'non-aktif' ? 'tidak_aktif' : $validated['status'];
            
            $user = User::create([
                'name' => $validated['nama'],
                'email' => $validated['email'],
                'password' => Hash::make('password'),
                'is_active' => $statusDb === 'aktif',
            ]);
            
            Log::info('User created', ['user_id' => $user->id]);
            
            $user->assignRole('siswa');
            
            Log::info('Role assigned');
            
            $siswa = SiswaKelas::create([
                'user_id' => $user->id,
                'kelas_id' => $validated['kelas_id'] ?? null,
                'wali_kelas_id' => $validated['wali_kelas_id'] ?? null,
                'nama' => $validated['nama'],
                'nis' => $validated['nis'],
                'nisn' => $validated['nisn'],
                'jenis_kelamin' => $validated['jenis_kelamin'],
                'tanggal_lahir' => $validated['tanggal_lahir'],
                'tempat_lahir' => $validated['tempat_lahir'],
                'alamat' => $validated['alamat'],
                'no_telp' => $validated['no_telp'],
                'email' => $validated['email'],
                'nama_ayah' => $validated['nama_ayah'],
                'nama_ibu' => $validated['nama_ibu'],
                'nama_wali' => $validated['nama_wali'] ?? null,
                'pekerjaan_ayah' => $validated['pekerjaan_ayah'],
                'pekerjaan_ibu' => $validated['pekerjaan_ibu'],
                'pekerjaan_wali' => $validated['pekerjaan_wali'] ?? null,
                'pendapatan_ayah' => $validated['pendapatan_ayah'],
                'pendapatan_ibu' => $validated['pendapatan_ibu'],
                'pendapatan_wali' => $validated['pendapatan_wali'] ?? 0,
                'pendapatan_orang_tua_total' => $validated['pendapatan_orang_tua_total'] ?? 0,
                'no_telp_orang_tua' => $validated['no_telp_orang_tua'],
                'jarak_rumah_sekolah' => $validated['jarak_rumah_sekolah'],
                'transportasi' => $validated['transportasi'],
                'jumlah_saudara' => $validated['jumlah_saudara'],
                'urutan_anak' => $validated['urutan_anak'],
                'kondisi_rumah' => $validated['kondisi_rumah'],
                'status' => $statusDb,
                'tanggal_masuk' => $validated['tanggal_masuk'],
                'tanggal_keluar' => $validated['tanggal_keluar'] ?? null,
                'keterangan' => $validated['keterangan'] ?? null,
            ]);
            
            Log::info('Siswa created', ['siswa_id' => $siswa->id]);
            
            DB::commit();
            
            Log::info('Transaction committed successfully');
            
            return redirect()->route('siswa.index')
                            ->with('message', 'Data siswa berhasil ditambahkan.');
                            
        } catch (\Illuminate\Validation\ValidationException $e) {
            DB::rollBack();
            Log::error('Validation failed', [
                'errors' => $e->errors(),
                'input' => $request->all()
            ]);
            
            $errorMessages = [];
            foreach ($e->errors() as $field => $messages) {
                $errorMessages[] = implode(', ', $messages);
            }
            
            return redirect()->back()
                            ->withErrors($e->errors())
                            ->with('error', 'Validasi gagal: ' . implode(' | ', $errorMessages))
                            ->withInput();
                            
        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Store siswa failed', [
                'error' => $e->getMessage(),
                'line' => $e->getLine(),
                'file' => $e->getFile(),
                'trace' => $e->getTraceAsString(),
                'input' => $request->all()
            ]);
            
            return redirect()->back()
                            ->with('error', 'Gagal menambahkan data siswa: ' . $e->getMessage())
                            ->withInput();
        }
    }

    public function update(Request $request, SiswaKelas $siswa)
    {
        try {
            Log::info('Update Siswa Request', [
                'siswa_id' => $siswa->id,
                'data' => $request->all()
            ]);
            
            // PERBAIKAN: Sanitize wali_kelas_id - convert empty string to null
            $requestData = $request->all();
            if (isset($requestData['wali_kelas_id']) && $requestData['wali_kelas_id'] === '') {
                $requestData['wali_kelas_id'] = null;
            }
            
            $validated = validator($requestData, [
                'kelas_id' => ['nullable', 'exists:tm_kelas,id'],
                'wali_kelas_id' => ['nullable', 'exists:tm_guru,id'],
                'nama' => ['required', 'string', 'max:100'],
                'nis' => ['required', 'string', 'max:20', Rule::unique('siswa', 'nis')->ignore($siswa->id)],
                'nisn' => ['required', 'string', 'max:20', Rule::unique('siswa', 'nisn')->ignore($siswa->id)],
                'jenis_kelamin' => ['required', 'in:L,P'],
                'tanggal_lahir' => ['required', 'date'],
                'tempat_lahir' => ['required', 'string', 'max:50'],
                'alamat' => ['required', 'string'],
                'no_telp' => ['required', 'string', 'max:15'],
                'email' => ['required', 'email', 'max:255', Rule::unique('users', 'email')->ignore($siswa->user_id)],
                'nama_ayah' => ['required', 'string', 'max:100'],
                'nama_ibu' => ['required', 'string', 'max:100'],
                'nama_wali' => ['nullable', 'string', 'max:100'],
                'pekerjaan_ayah' => ['required', 'string', 'max:50'],
                'pekerjaan_ibu' => ['required', 'string', 'max:50'],
                'pekerjaan_wali' => ['nullable', 'string', 'max:50'],
                'pendapatan_ayah' => ['required', 'numeric', 'min:0'],
                'pendapatan_ibu' => ['required', 'numeric', 'min:0'],
                'pendapatan_wali' => ['nullable', 'numeric', 'min:0'],
                'pendapatan_orang_tua_total' => ['nullable', 'numeric', 'min:0'],
                'no_telp_orang_tua' => ['required', 'string', 'max:15'],
                'jarak_rumah_sekolah' => ['required', 'numeric', 'min:0'],
                'transportasi' => ['required', 'string', 'max:20'],
                'jumlah_saudara' => ['required', 'integer', 'min:0'],
                'urutan_anak' => ['required', 'string'],
                'kondisi_rumah' => ['required', 'string', 'max:20'],
                'status' => ['required', 'in:aktif,non-aktif,lulus,pindah'],
                'tanggal_masuk' => ['required', 'date'],
                'tanggal_keluar' => ['nullable', 'date', 'after:tanggal_masuk'],
                'keterangan' => ['nullable', 'string'],
            ])->validate();

            Log::info('Validation passed for update');

            DB::beginTransaction();
            
            $statusDb = $validated['status'] === 'non-aktif' ? 'tidak_aktif' : $validated['status'];
            
            $siswa->user->update([
                'name' => $validated['nama'],
                'email' => $validated['email'],
                'is_active' => $statusDb === 'aktif',
            ]);
            
            Log::info('User updated');
            
            $siswa->update([
                'kelas_id' => $validated['kelas_id'] ?? null,
                'wali_kelas_id' => $validated['wali_kelas_id'] ?? null,
                'nama' => $validated['nama'],
                'nis' => $validated['nis'],
                'nisn' => $validated['nisn'],
                'jenis_kelamin' => $validated['jenis_kelamin'],
                'tanggal_lahir' => $validated['tanggal_lahir'],
                'tempat_lahir' => $validated['tempat_lahir'],
                'alamat' => $validated['alamat'],
                'no_telp' => $validated['no_telp'],
                'email' => $validated['email'],
                'nama_ayah' => $validated['nama_ayah'],
                'nama_ibu' => $validated['nama_ibu'],
                'nama_wali' => $validated['nama_wali'] ?? null,
                'pekerjaan_ayah' => $validated['pekerjaan_ayah'],
                'pekerjaan_ibu' => $validated['pekerjaan_ibu'],
                'pekerjaan_wali' => $validated['pekerjaan_wali'] ?? null,
                'pendapatan_ayah' => $validated['pendapatan_ayah'],
                'pendapatan_ibu' => $validated['pendapatan_ibu'],
                'pendapatan_wali' => $validated['pendapatan_wali'] ?? 0,
                'pendapatan_orang_tua_total' => $validated['pendapatan_orang_tua_total'] ?? 0,
                'no_telp_orang_tua' => $validated['no_telp_orang_tua'],
                'jarak_rumah_sekolah' => $validated['jarak_rumah_sekolah'],
                'transportasi' => $validated['transportasi'],
                'jumlah_saudara' => $validated['jumlah_saudara'],
                'urutan_anak' => $validated['urutan_anak'],
                'kondisi_rumah' => $validated['kondisi_rumah'],
                'status' => $statusDb,
                'tanggal_masuk' => $validated['tanggal_masuk'],
                'tanggal_keluar' => $validated['tanggal_keluar'] ?? null,
                'keterangan' => $validated['keterangan'] ?? null,
            ]);
            
            Log::info('Siswa updated');
            
            DB::commit();
            
            Log::info('Update transaction committed successfully');
            
            return redirect()->route('siswa.index')
                            ->with('message', 'Data siswa berhasil diperbarui.');
                            
        } catch (\Illuminate\Validation\ValidationException $e) {
            DB::rollBack();
            Log::error('Update validation failed', [
                'siswa_id' => $siswa->id,
                'errors' => $e->errors(),
                'input' => $request->all()
            ]);
            
            $errorMessages = [];
            foreach ($e->errors() as $field => $messages) {
                $errorMessages[] = implode(', ', $messages);
            }
            
            return redirect()->back()
                            ->withErrors($e->errors())
                            ->with('error', 'Validasi gagal: ' . implode(' | ', $errorMessages))
                            ->withInput();
                            
        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Update siswa failed', [
                'siswa_id' => $siswa->id,
                'error' => $e->getMessage(),
                'line' => $e->getLine(),
                'file' => $e->getFile(),
                'trace' => $e->getTraceAsString(),
                'input' => $request->all()
            ]);
            
            return redirect()->back()
                            ->with('error', 'Gagal memperbarui data siswa: ' . $e->getMessage())
                            ->withInput();
        }
    }

    public function destroy(SiswaKelas $siswa)
    {
        DB::beginTransaction();
        try {
            $user = $siswa->user;
            
            $siswa->delete();
            
            if ($user) {
                $user->delete();
            }
            
            DB::commit();
            
            return redirect()->route('siswa.index')
                            ->with('message', 'Data siswa berhasil dihapus.');
        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Delete siswa failed', ['error' => $e->getMessage()]);
            
            return redirect()->route('siswa.index')
                            ->with('error', 'Gagal menghapus data siswa: ' . $e->getMessage());
        }
    }

    public function toggleActive(SiswaKelas $siswa)
    {
        $newStatus = $siswa->status === 'aktif' ? 'tidak_aktif' : 'aktif';
        
        DB::beginTransaction();
        try {
            $siswa->update(['status' => $newStatus]);
            $siswa->user->update(['is_active' => $newStatus === 'aktif']);
            
            DB::commit();
            
            $message = $newStatus === 'aktif' ? 'diaktifkan' : 'dinonaktifkan';
            
            return redirect()->route('siswa.index')
                            ->with('message', "Akun siswa berhasil {$message}.");
        } catch (\Exception $e) {
            DB::rollBack();
            
            return redirect()->route('siswa.index')
                            ->with('error', 'Gagal mengubah status akun siswa.');
        }
    }

    public function resetPassword(SiswaKelas $siswa)
    {
        try {
            $siswa->user->update([
                'password' => Hash::make('password'),
            ]);
            
            return redirect()->route('siswa.index')
                            ->with('message', 'Password siswa berhasil direset ke default.');
        } catch (\Exception $e) {
            return redirect()->route('siswa.index')
                            ->with('error', 'Gagal mereset password siswa.');
        }
    }

    public function statistics()
    {
        $stats = [
            'total' => SiswaKelas::count(),
            'aktif' => SiswaKelas::where('status', 'aktif')->count(),
            'tidak_aktif' => SiswaKelas::where('status', 'tidak_aktif')->count(),
            'lulus' => SiswaKelas::where('status', 'lulus')->count(),
            'pindah' => SiswaKelas::where('status', 'pindah')->count(),
            'laki_laki' => SiswaKelas::where('jenis_kelamin', 'L')->count(),
            'perempuan' => SiswaKelas::where('jenis_kelamin', 'P')->count(),
        ];

        return response()->json($stats);
    }
}