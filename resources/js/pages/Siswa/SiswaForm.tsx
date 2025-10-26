import { zodResolver } from '@hookform/resolvers/zod';
import { router } from '@inertiajs/react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface Kelas {
    id: number;
    nama: string;
    tahun_akademik: string;
}

interface Guru {
    id: number;
    nip: string;
    nama: string;
}

interface Siswa {
    id: number;
    user_id: number;
    kelas_id: number;
    wali_kelas_id?: number;
    nama: string;
    nis: string;
    nisn: string;
    jenis_kelamin: 'L' | 'P';
    tanggal_lahir: string;
    tempat_lahir: string;
    alamat: string;
    no_telp: string;
    email: string;
    nama_ayah: string;
    nama_ibu: string;
    nama_wali?: string;
    pekerjaan_ayah: string;
    pekerjaan_ibu: string;
    pekerjaan_wali?: string;
    pendapatan_ayah: number;
    pendapatan_ibu: number;
    pendapatan_wali?: number;
    pendapatan_orang_tua_total: number;
    no_telp_orang_tua: string;
    jarak_rumah_sekolah: number;
    transportasi: string;
    jumlah_saudara: number;
    urutan_anak: string;
    kondisi_rumah: string;
    status: 'aktif' | 'non-aktif' | 'lulus' | 'pindah';
    tanggal_masuk: string;
    tanggal_keluar?: string;
    keterangan?: string;
}

interface SiswaFormProps {
    siswa: Siswa | null;
    mode: 'create' | 'edit';
    kelas: Kelas[];
    guru: Guru[];
    onSuccess: () => void;
}

const siswaSchema = z.object({
    kelas_id: z.string().min(1, 'Kelas wajib dipilih'),
    wali_kelas_id: z.string().optional(),
    nama: z.string().min(1, 'Nama wajib diisi'),
    nis: z.string().min(1, 'NIS wajib diisi'),
    nisn: z.string().min(1, 'NISN wajib diisi'),
    jenis_kelamin: z.enum(['L', 'P'], { required_error: 'Jenis kelamin wajib dipilih' }),
    tanggal_lahir: z.string().min(1, 'Tanggal lahir wajib diisi'),
    tempat_lahir: z.string().min(1, 'Tempat lahir wajib diisi'),
    alamat: z.string().min(1, 'Alamat wajib diisi'),
    no_telp: z.string().min(1, 'No. telepon wajib diisi'),
    email: z.string().email('Format email tidak valid'),
    nama_ayah: z.string().min(1, 'Nama ayah wajib diisi'),
    nama_ibu: z.string().min(1, 'Nama ibu wajib diisi'),
    nama_wali: z.string().optional(),
    pekerjaan_ayah: z.string().min(1, 'Pekerjaan ayah wajib diisi'),
    pekerjaan_ibu: z.string().min(1, 'Pekerjaan ibu wajib diisi'),
    pekerjaan_wali: z.string().optional(),
    pendapatan_ayah: z.string().min(1, 'Pendapatan ayah wajib diisi'),
    pendapatan_ibu: z.string().min(1, 'Pendapatan ibu wajib diisi'),
    pendapatan_wali: z.string().optional(),
    no_telp_orang_tua: z.string().min(1, 'No. telepon orang tua wajib diisi'),
    jarak_rumah_sekolah: z.string().min(1, 'Jarak rumah-sekolah wajib diisi'),
    transportasi: z.string().min(1, 'Transportasi wajib diisi'),
    jumlah_saudara: z.string().min(1, 'Jumlah saudara wajib diisi'),
    urutan_anak: z.string().min(1, 'Urutan anak wajib diisi'),
    kondisi_rumah: z.string().min(1, 'Kondisi rumah wajib diisi'),
    status: z.enum(['aktif', 'non-aktif', 'lulus', 'pindah']),
    tanggal_masuk: z.string().min(1, 'Tanggal masuk wajib diisi'),
    tanggal_keluar: z.string().optional(),
    keterangan: z.string().optional(),
});

export default function SiswaForm({ siswa, mode, kelas, guru, onSuccess }: SiswaFormProps) {
    const [isSubmitting, setIsSubmitting] = useState(false);

    const form = useForm<z.infer<typeof siswaSchema>>({
        resolver: zodResolver(siswaSchema),
        defaultValues: {
            nama: siswa?.nama || '',
            nis: siswa?.nis || '',
            nisn: siswa?.nisn || '',
            jenis_kelamin: siswa?.jenis_kelamin || 'L',
            tanggal_lahir: siswa?.tanggal_lahir || '',
            tempat_lahir: siswa?.tempat_lahir || '',
            alamat: siswa?.alamat || '',
            no_telp: siswa?.no_telp || '',
            email: siswa?.email || '',
            kelas_id: siswa?.kelas_id?.toString() || '',
            wali_kelas_id: siswa?.wali_kelas_id?.toString() || '',
            nama_ayah: siswa?.nama_ayah || '',
            nama_ibu: siswa?.nama_ibu || '',
            nama_wali: siswa?.nama_wali || '',
            pekerjaan_ayah: siswa?.pekerjaan_ayah || '',
            pekerjaan_ibu: siswa?.pekerjaan_ibu || '',
            pekerjaan_wali: siswa?.pekerjaan_wali || '',
            pendapatan_ayah: siswa?.pendapatan_ayah?.toString() || '0',
            pendapatan_ibu: siswa?.pendapatan_ibu?.toString() || '0',
            pendapatan_wali: siswa?.pendapatan_wali?.toString() || '0',
            no_telp_orang_tua: siswa?.no_telp_orang_tua || '',
            jarak_rumah_sekolah: siswa?.jarak_rumah_sekolah?.toString() || '0',
            transportasi: siswa?.transportasi || '',
            jumlah_saudara: siswa?.jumlah_saudara?.toString() || '0',
            urutan_anak: siswa?.urutan_anak?.toString() || '1',
            kondisi_rumah: siswa?.kondisi_rumah || '',
            status: siswa?.status || 'aktif',
            tanggal_masuk: siswa?.tanggal_masuk || '',
            tanggal_keluar: siswa?.tanggal_keluar || '',
            keterangan: siswa?.keterangan || '',
        },
    });

    const onSubmit = (data: z.infer<typeof siswaSchema>) => {
        setIsSubmitting(true);

        const totalPendapatan = 
            parseFloat(data.pendapatan_ayah || '0') + 
            parseFloat(data.pendapatan_ibu || '0') + 
            parseFloat(data.pendapatan_wali || '0');

        // PERBAIKAN: Convert empty string to undefined untuk wali_kelas_id
        const formData = {
            ...data,
            wali_kelas_id: data.wali_kelas_id && data.wali_kelas_id !== '' 
                ? data.wali_kelas_id 
                : undefined,
            pendapatan_orang_tua_total: totalPendapatan,
        };

        console.log('Submitting data:', formData);

        const routeName = mode === 'create' ? 'siswa.store' : 'siswa.update';
        const routeParams = mode === 'create' ? undefined : siswa!.id;

        router.visit(route(routeName, routeParams), {
            method: mode === 'create' ? 'post' : 'patch',
            data: formData,
            preserveScroll: true,
            onSuccess: () => {
                toast.success(mode === 'create' ? 'Data siswa berhasil ditambahkan' : 'Data siswa berhasil diperbarui');
                setIsSubmitting(false);
                onSuccess();
            },
            onError: (errors) => {
                setIsSubmitting(false);
                
                console.error('Submission errors:', errors);
                
                Object.entries(errors).forEach(([key, value]) => {
                    if (form.getValues(key as any) !== undefined) {
                        form.setError(key as any, { 
                            type: 'manual', 
                            message: Array.isArray(value) ? value[0] : value as string 
                        });
                    }
                });
                
                const errorMessages = Object.values(errors).flat();
                errorMessages.forEach((msg) => {
                    toast.error(msg as string);
                });
            },
            onFinish: () => {
                setIsSubmitting(false);
            }
        });
    };

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)}>
                <Tabs defaultValue="personal" className="w-full">
                    <TabsList className="grid w-full grid-cols-4">
                        <TabsTrigger value="personal">Data Pribadi</TabsTrigger>
                        <TabsTrigger value="kontak">Kontak</TabsTrigger>
                        <TabsTrigger value="orangtua">Orang Tua</TabsTrigger>
                        <TabsTrigger value="lainnya">Lainnya</TabsTrigger>
                    </TabsList>

                    {/* Tab Data Pribadi */}
                    <TabsContent value="personal" className="space-y-4 mt-4">
                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="nama"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Nama Lengkap *</FormLabel>
                                        <FormControl>
                                            <Input 
                                                id="nama" 
                                                placeholder="Nama lengkap siswa" 
                                                {...field} 
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="jenis_kelamin"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Jenis Kelamin *</FormLabel>
                                        <Select value={field.value} onValueChange={field.onChange}>
                                            <FormControl>
                                                <SelectTrigger id="jenis_kelamin">
                                                    <SelectValue placeholder="Pilih jenis kelamin" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="L">Laki-laki</SelectItem>
                                                <SelectItem value="P">Perempuan</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="nis"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>NIS *</FormLabel>
                                        <FormControl>
                                            <Input 
                                                id="nis" 
                                                placeholder="Nomor Induk Siswa" 
                                                {...field} 
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="nisn"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>NISN *</FormLabel>
                                        <FormControl>
                                            <Input 
                                                id="nisn" 
                                                placeholder="Nomor Induk Siswa Nasional" 
                                                {...field} 
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="tempat_lahir"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Tempat Lahir *</FormLabel>
                                        <FormControl>
                                            <Input 
                                                id="tempat_lahir" 
                                                placeholder="Kota tempat lahir" 
                                                {...field} 
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="tanggal_lahir"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Tanggal Lahir *</FormLabel>
                                        <FormControl>
                                            <Input 
                                                id="tanggal_lahir" 
                                                type="date" 
                                                {...field} 
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="kelas_id"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Kelas *</FormLabel>
                                        <Select value={field.value} onValueChange={field.onChange}>
                                            <FormControl>
                                                <SelectTrigger id="kelas_id">
                                                    <SelectValue placeholder="Pilih kelas" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                {kelas.map((item) => (
                                                    <SelectItem key={item.id} value={item.id.toString()}>
                                                        {item.nama} - {item.tahun_akademik}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="wali_kelas_id"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Wali Kelas</FormLabel>
                                        <Select 
                                            value={field.value || "none"} 
                                            onValueChange={(value) => {
                                                field.onChange(value === "none" ? "" : value);
                                            }}
                                        >
                                            <FormControl>
                                                <SelectTrigger id="wali_kelas_id">
                                                    <SelectValue placeholder="Pilih wali kelas" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="none">Tidak ada</SelectItem>
                                                {guru.map((item) => (
                                                    <SelectItem key={item.id} value={item.id.toString()}>
                                                        {item.nama} ({item.nip})
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        <FormDescription className="text-xs">
                                            Opsional - Pilih guru sebagai wali kelas
                                        </FormDescription>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="status"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Status *</FormLabel>
                                        <Select value={field.value} onValueChange={field.onChange}>
                                            <FormControl>
                                                <SelectTrigger id="status">
                                                    <SelectValue placeholder="Pilih status" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="aktif">Aktif</SelectItem>
                                                <SelectItem value="non-aktif">Non-Aktif</SelectItem>
                                                <SelectItem value="lulus">Lulus</SelectItem>
                                                <SelectItem value="pindah">Pindah</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>
                    </TabsContent>

                    {/* Tab Kontak */}
                    <TabsContent value="kontak" className="space-y-4 mt-4">
                        <FormField
                            control={form.control}
                            name="alamat"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Alamat Lengkap *</FormLabel>
                                    <FormControl>
                                        <Textarea 
                                            id="alamat" 
                                            placeholder="Alamat lengkap siswa" 
                                            rows={3} 
                                            {...field} 
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="no_telp"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>No. Telepon Siswa *</FormLabel>
                                        <FormControl>
                                            <Input 
                                                id="no_telp" 
                                                placeholder="08xxxxxxxxxx" 
                                                {...field} 
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="email"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Email *</FormLabel>
                                        <FormControl>
                                            <Input 
                                                id="email" 
                                                type="email" 
                                                placeholder="email@example.com" 
                                                {...field} 
                                            />
                                        </FormControl>
                                        <FormDescription className="text-xs">Email untuk login sistem</FormDescription>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="no_telp_orang_tua"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>No. Telepon Orang Tua *</FormLabel>
                                        <FormControl>
                                            <Input 
                                                id="no_telp_orang_tua" 
                                                placeholder="08xxxxxxxxxx" 
                                                {...field} 
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="jarak_rumah_sekolah"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Jarak Rumah-Sekolah (km) *</FormLabel>
                                        <FormControl>
                                            <Input 
                                                id="jarak_rumah_sekolah" 
                                                type="number" 
                                                step="0.1" 
                                                placeholder="0.0" 
                                                {...field} 
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="transportasi"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Transportasi *</FormLabel>
                                        <FormControl>
                                            <Input 
                                                id="transportasi" 
                                                placeholder="Jalan kaki, motor, mobil, dll" 
                                                {...field} 
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="kondisi_rumah"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Kondisi Rumah *</FormLabel>
                                        <FormControl>
                                            <Input 
                                                id="kondisi_rumah" 
                                                placeholder="Milik sendiri, kontrak, dll" 
                                                {...field} 
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>
                    </TabsContent>

                    {/* Tab Orang Tua */}
                    <TabsContent value="orangtua" className="space-y-4 mt-4">
                        <div className="space-y-4">
                            <h4 className="font-medium text-sm">Data Ayah</h4>
                            <div className="grid grid-cols-3 gap-4">
                                <FormField
                                    control={form.control}
                                    name="nama_ayah"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Nama Ayah *</FormLabel>
                                            <FormControl>
                                                <Input 
                                                    id="nama_ayah" 
                                                    placeholder="Nama lengkap ayah" 
                                                    {...field} 
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />

                                <FormField
                                    control={form.control}
                                    name="pekerjaan_ayah"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Pekerjaan *</FormLabel>
                                            <FormControl>
                                                <Input 
                                                    id="pekerjaan_ayah" 
                                                    placeholder="Pekerjaan ayah" 
                                                    {...field} 
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />

                                <FormField
                                    control={form.control}
                                    name="pendapatan_ayah"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Pendapatan (Rp) *</FormLabel>
                                            <FormControl>
                                                <Input 
                                                    id="pendapatan_ayah" 
                                                    type="number" 
                                                    placeholder="0" 
                                                    {...field} 
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>
                        </div>

                        <div className="space-y-4">
                            <h4 className="font-medium text-sm">Data Ibu</h4>
                            <div className="grid grid-cols-3 gap-4">
                                <FormField
                                    control={form.control}
                                    name="nama_ibu"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Nama Ibu *</FormLabel>
                                            <FormControl>
                                                <Input 
                                                    id="nama_ibu" 
                                                    placeholder="Nama lengkap ibu" 
                                                    {...field} 
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />

                                <FormField
                                    control={form.control}
                                    name="pekerjaan_ibu"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Pekerjaan *</FormLabel>
                                            <FormControl>
                                                <Input 
                                                    id="pekerjaan_ibu" 
                                                    placeholder="Pekerjaan ibu" 
                                                    {...field} 
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />

                                <FormField
                                    control={form.control}
                                    name="pendapatan_ibu"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Pendapatan (Rp) *</FormLabel>
                                            <FormControl>
                                                <Input 
                                                    id="pendapatan_ibu" 
                                                    type="number" 
                                                    placeholder="0" 
                                                    {...field} 
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>
                        </div>

                        <div className="space-y-4">
                            <h4 className="font-medium text-sm">Data Wali (Opsional)</h4>
                            <div className="grid grid-cols-3 gap-4">
                                <FormField
                                    control={form.control}
                                    name="nama_wali"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Nama Wali</FormLabel>
                                            <FormControl>
                                                <Input 
                                                    id="nama_wali" 
                                                    placeholder="Nama lengkap wali" 
                                                    {...field} 
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />

                                <FormField
                                    control={form.control}
                                    name="pekerjaan_wali"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Pekerjaan</FormLabel>
                                            <FormControl>
                                                <Input 
                                                    id="pekerjaan_wali" 
                                                    placeholder="Pekerjaan wali" 
                                                    {...field} 
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />

                                <FormField
                                    control={form.control}
                                    name="pendapatan_wali"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Pendapatan (Rp)</FormLabel>
                                            <FormControl>
                                                <Input 
                                                    id="pendapatan_wali" 
                                                    type="number" 
                                                    placeholder="0" 
                                                    {...field} 
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>
                        </div>
                    </TabsContent>

                    {/* Tab Lainnya */}
                    <TabsContent value="lainnya" className="space-y-4 mt-4">
                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="jumlah_saudara"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Jumlah Saudara *</FormLabel>
                                        <FormControl>
                                            <Input 
                                                id="jumlah_saudara" 
                                                type="number" 
                                                placeholder="0" 
                                                {...field} 
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="urutan_anak"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Urutan Anak *</FormLabel>
                                        <FormControl>
                                            <Input 
                                                id="urutan_anak" 
                                                placeholder="1, 2, 3, dll" 
                                                {...field} 
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="tanggal_masuk"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Tanggal Masuk *</FormLabel>
                                        <FormControl>
                                            <Input 
                                                id="tanggal_masuk" 
                                                type="date" 
                                                {...field} 
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="tanggal_keluar"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Tanggal Keluar (Jika Ada)</FormLabel>
                                        <FormControl>
                                            <Input 
                                                id="tanggal_keluar" 
                                                type="date" 
                                                {...field} 
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        <FormField
                            control={form.control}
                            name="keterangan"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Keterangan</FormLabel>
                                    <FormControl>
                                        <Textarea 
                                            id="keterangan" 
                                            placeholder="Keterangan tambahan..." 
                                            rows={4} 
                                            {...field} 
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                    </TabsContent>
                </Tabs>

                <div className="flex justify-end gap-3 pt-4 border-t mt-6">
                    <Button type="button" variant="outline" onClick={() => onSuccess()} disabled={isSubmitting}>
                        Batal
                    </Button>
                    <Button type="submit" disabled={isSubmitting} className="bg-blue-600 hover:bg-blue-700">
                        {isSubmitting ? 'Memproses...' : mode === 'create' ? 'Tambah Siswa' : 'Perbarui Data'}
                    </Button>
                </div>
            </form>
        </Form>
    );
}