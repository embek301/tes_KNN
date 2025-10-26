import { zodResolver } from '@hookform/resolvers/zod';
import { router } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

interface User {
    id: number;
    name: string;
    email: string;
    siswa?: {
        pendapatan_orang_tua?: number;
        jarak_rumah_sekolah?: number;
        transportasi?: string;
        jumlah_saudara?: number;
        kondisi_rumah?: string;
    };
}

interface PembayaranSPP {
    id: number;
    user_id: number;
    bulan: string;
    tahun: number;
    jumlah_spp: number;
    tanggal_jatuh_tempo: string;
    tanggal_bayar?: string;
    status_bayar: 'belum_bayar' | 'terlambat' | 'tepat_waktu';
    jumlah_dibayar?: number;
    metode_bayar?: string;
    keterangan_pembayaran?: string;
    pendapatan_orang_tua: number;
    jarak_rumah_sekolah: number;
    transportasi?: string;
    jumlah_saudara?: number;
    kondisi_rumah?: string;
}

interface PembayaranSPPFormProps {
    pembayaran: PembayaranSPP | null;
    mode: 'create' | 'edit';
    users: User[];
    onSuccess: () => void;
}

const pembayaranSchema = z.object({
    user_id: z.string().min(1, 'Siswa wajib dipilih'),
    bulan: z.string().min(1, 'Bulan wajib dipilih'),
    tahun: z.string().min(1, 'Tahun wajib diisi'),
    jumlah_spp: z.string().min(1, 'Jumlah SPP wajib diisi'),
    tanggal_jatuh_tempo: z.string().min(1, 'Tanggal jatuh tempo wajib diisi'),
    tanggal_bayar: z.string().optional(),
    status_bayar: z.enum(['belum_bayar', 'terlambat', 'tepat_waktu']),
    jumlah_dibayar: z.string().optional(),
    metode_bayar: z.string().optional(),
    keterangan_pembayaran: z.string().optional(),
    pendapatan_orang_tua: z.string().min(1, 'Pendapatan orang tua wajib diisi'),
    jarak_rumah_sekolah: z.string().min(1, 'Jarak rumah-sekolah wajib diisi'),
    transportasi: z.string().optional(),
    jumlah_saudara: z.string().optional(),
    kondisi_rumah: z.string().optional(),
});

const bulanOptions = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

// Fungsi untuk mendapatkan tanggal terakhir dari bulan
const getLastDayOfMonth = (month: string, year: number): string => {
    const monthIndex = bulanOptions.indexOf(month);
    if (monthIndex === -1) return '';
    
    // Buat date untuk bulan berikutnya lalu mundur 1 hari
    const lastDay = new Date(year, monthIndex + 1, 0);
    
    // Format ke YYYY-MM-DD
    const yearStr = lastDay.getFullYear();
    const monthStr = String(lastDay.getMonth() + 1).padStart(2, '0');
    const dayStr = String(lastDay.getDate()).padStart(2, '0');
    
    return `${yearStr}-${monthStr}-${dayStr}`;
};

export default function PembayaranSPPForm({ pembayaran, mode, users, onSuccess }: PembayaranSPPFormProps) {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isAutoFilled, setIsAutoFilled] = useState(false);

    // Fungsi untuk format rupiah
    const formatRupiah = (value: string | number): string => {
        if (!value) return '';
        const number = typeof value === 'string' ? parseFloat(value) : value;
        return new Intl.NumberFormat('id-ID').format(number);
    };

    // Fungsi untuk parse input rupiah (hapus formatting)
    const parseRupiah = (value: string): string => {
        return value.replace(/\./g, '');
    };

    const form = useForm<z.infer<typeof pembayaranSchema>>({
        resolver: zodResolver(pembayaranSchema),
        defaultValues: mode === 'create'
            ? {
                  user_id: '',
                  bulan: '',
                  tahun: new Date().getFullYear().toString(),
                  jumlah_spp: '350000',
                  tanggal_jatuh_tempo: '',
                  tanggal_bayar: '',
                  status_bayar: 'belum_bayar',
                  jumlah_dibayar: '',
                  metode_bayar: '',
                  keterangan_pembayaran: '',
                  pendapatan_orang_tua: '',
                  jarak_rumah_sekolah: '',
                  transportasi: '',
                  jumlah_saudara: '',
                  kondisi_rumah: '',
              }
            : {
                  user_id: pembayaran?.user_id.toString() || '',
                  bulan: pembayaran?.bulan || '',
                  tahun: pembayaran?.tahun.toString() || '',
                  jumlah_spp: pembayaran?.jumlah_spp.toString() || '',
                  tanggal_jatuh_tempo: pembayaran?.tanggal_jatuh_tempo || '',
                  tanggal_bayar: pembayaran?.tanggal_bayar || '',
                  status_bayar: pembayaran?.status_bayar || 'belum_bayar',
                  jumlah_dibayar: pembayaran?.jumlah_dibayar?.toString() || '',
                  metode_bayar: pembayaran?.metode_bayar || '',
                  keterangan_pembayaran: pembayaran?.keterangan_pembayaran || '',
                  pendapatan_orang_tua: pembayaran?.pendapatan_orang_tua.toString() || '',
                  jarak_rumah_sekolah: pembayaran?.jarak_rumah_sekolah.toString() || '',
                  transportasi: pembayaran?.transportasi || '',
                  jumlah_saudara: pembayaran?.jumlah_saudara?.toString() || '',
                  kondisi_rumah: pembayaran?.kondisi_rumah || '',
              },
    });

    // Auto-fill form when user is selected in create mode
    const handleUserChange = (userId: string) => {
        form.setValue('user_id', userId);
        
        if (mode === 'create') {
            const selectedUser = users.find(u => u.id.toString() === userId);
            if (selectedUser?.siswa) {
                // Auto-fill dari data siswa
                form.setValue('pendapatan_orang_tua', selectedUser.siswa.pendapatan_orang_tua?.toString() || '');
                form.setValue('jarak_rumah_sekolah', selectedUser.siswa.jarak_rumah_sekolah?.toString() || '');
                form.setValue('transportasi', selectedUser.siswa.transportasi || '');
                form.setValue('jumlah_saudara', selectedUser.siswa.jumlah_saudara?.toString() || '');
                form.setValue('kondisi_rumah', selectedUser.siswa.kondisi_rumah || '');
                setIsAutoFilled(true);
            } else {
                setIsAutoFilled(false);
            }
        }
    };

    // Update tanggal jatuh tempo otomatis ketika bulan atau tahun berubah
    const handleBulanChange = (bulan: string) => {
        form.setValue('bulan', bulan);
        const tahun = parseInt(form.getValues('tahun'));
        if (bulan && tahun) {
            const lastDay = getLastDayOfMonth(bulan, tahun);
            form.setValue('tanggal_jatuh_tempo', lastDay);
        }
    };

    const handleTahunChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const tahun = e.target.value;
        form.setValue('tahun', tahun);
        const bulan = form.getValues('bulan');
        if (bulan && tahun) {
            const lastDay = getLastDayOfMonth(bulan, parseInt(tahun));
            form.setValue('tanggal_jatuh_tempo', lastDay);
        }
    };

    useEffect(() => {
        if (pembayaran && mode === 'edit') {
            form.reset({
                user_id: pembayaran.user_id.toString(),
                bulan: pembayaran.bulan,
                tahun: pembayaran.tahun.toString(),
                jumlah_spp: pembayaran.jumlah_spp.toString(),
                tanggal_jatuh_tempo: pembayaran.tanggal_jatuh_tempo,
                tanggal_bayar: pembayaran.tanggal_bayar || '',
                status_bayar: pembayaran.status_bayar,
                jumlah_dibayar: pembayaran.jumlah_dibayar?.toString() || '',
                metode_bayar: pembayaran.metode_bayar || '',
                keterangan_pembayaran: pembayaran.keterangan_pembayaran || '',
                pendapatan_orang_tua: pembayaran.pendapatan_orang_tua.toString(),
                jarak_rumah_sekolah: pembayaran.jarak_rumah_sekolah.toString(),
                transportasi: pembayaran.transportasi || '',
                jumlah_saudara: pembayaran.jumlah_saudara?.toString() || '',
                kondisi_rumah: pembayaran.kondisi_rumah || '',
            });
            setIsAutoFilled(true);
        }
    }, [pembayaran, mode]);

    const onSubmit = (data: z.infer<typeof pembayaranSchema>) => {
        setIsSubmitting(true);

        const formData = {
            ...data,
            jumlah_spp: parseFloat(data.jumlah_spp),
            tahun: parseInt(data.tahun),
            jumlah_dibayar: data.jumlah_dibayar ? parseFloat(data.jumlah_dibayar) : null,
            pendapatan_orang_tua: parseFloat(data.pendapatan_orang_tua),
            jarak_rumah_sekolah: parseFloat(data.jarak_rumah_sekolah),
            jumlah_saudara: data.jumlah_saudara ? parseInt(data.jumlah_saudara) : null,
        };

        if (mode === 'create') {
            router.post(route('pembayaran-spp.store'), formData, {
                onSuccess: () => {
                    toast.success('Data pembayaran SPP berhasil ditambahkan');
                    onSuccess();
                    setIsSubmitting(false);
                },
                onError: (errors) => {
                    console.error('Validation errors:', errors);
                    Object.entries(errors).forEach(([key, value]) => {
                        if (key !== 'error') {
                            form.setError(key as any, { type: 'manual', message: value as string });
                        }
                    });
                    toast.error(errors.error || 'Gagal menambahkan data pembayaran');
                    setIsSubmitting(false);
                },
            });
        } else if (mode === 'edit' && pembayaran) {
            router.patch(route('pembayaran-spp.update', pembayaran.id), formData, {
                onSuccess: () => {
                    toast.success('Data pembayaran SPP berhasil diperbarui');
                    onSuccess();
                    setIsSubmitting(false);
                },
                onError: (errors) => {
                    console.error('Validation errors:', errors);
                    Object.entries(errors).forEach(([key, value]) => {
                        if (key !== 'error') {
                            form.setError(key as any, { type: 'manual', message: value as string });
                        }
                    });
                    toast.error(errors.error || 'Gagal memperbarui data pembayaran');
                    setIsSubmitting(false);
                },
            });
        }
    };

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                    <FormField
                        control={form.control}
                        name="user_id"
                        render={({ field }) => (
                            <FormItem className="col-span-2">
                                <FormLabel>Siswa *</FormLabel>
                                <Select 
                                    value={field.value} 
                                    onValueChange={handleUserChange}
                                    disabled={mode === 'edit'}
                                >
                                    <FormControl>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Pilih siswa" />
                                        </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                        {users.map((user) => (
                                            <SelectItem key={user.id} value={user.id.toString()}>
                                                {user.name} - {user.email}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <FormDescription className="text-xs">
                                    {mode === 'edit' 
                                        ? 'Siswa tidak dapat diubah setelah data dibuat'
                                        : isAutoFilled 
                                            ? '✓ Data siswa berhasil dimuat otomatis'
                                            : 'Pilih siswa untuk memuat data otomatis'
                                    }
                                </FormDescription>
                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    <FormField
                        control={form.control}
                        name="bulan"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Bulan *</FormLabel>
                                <Select 
                                    value={field.value} 
                                    onValueChange={handleBulanChange}
                                >
                                    <FormControl>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Pilih bulan" />
                                        </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                        {bulanOptions.map((bulan) => (
                                            <SelectItem key={bulan} value={bulan}>
                                                {bulan}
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
                        name="tahun"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Tahun *</FormLabel>
                                <FormControl>
                                    <Input 
                                        type="number" 
                                        placeholder="2024" 
                                        {...field} 
                                        onChange={handleTahunChange}
                                    />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    <FormField
                        control={form.control}
                        name="jumlah_spp"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Jumlah SPP *</FormLabel>
                                <FormControl>
                                    <div className="relative">
                                        <Input 
                                            type="text" 
                                            placeholder="Rp350.000" 
                                            value={`Rp${formatRupiah(field.value || '350000')}`}
                                            disabled
                                            className="bg-gray-100"
                                            readOnly
                                        />
                                    </div>
                                </FormControl>
                                <FormDescription className="text-xs">
                                    Jumlah SPP tetap Rp350.000
                                </FormDescription>
                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    <FormField
                        control={form.control}
                        name="tanggal_jatuh_tempo"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Tanggal Jatuh Tempo *</FormLabel>
                                <FormControl>
                                    <Input 
                                        type="date" 
                                        {...field}
                                        disabled
                                        className="bg-gray-100"
                                    />
                                </FormControl>
                                <FormDescription className="text-xs">
                                    Otomatis diset ke akhir bulan
                                </FormDescription>
                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    <FormField
                        control={form.control}
                        name="pendapatan_orang_tua"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Pendapatan Orang Tua *</FormLabel>
                                <FormControl>
                                    <div className="relative">
                                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">Rp</span>
                                        <Input 
                                            type="text" 
                                            placeholder="5.000.000" 
                                            value={field.value ? formatRupiah(field.value) : ''}
                                            onChange={(e) => {
                                                const value = parseRupiah(e.target.value);
                                                field.onChange(value);
                                            }}
                                            disabled={isAutoFilled}
                                            className={`pl-9 ${isAutoFilled ? 'bg-green-50 border-green-200' : ''}`}
                                        />
                                    </div>
                                </FormControl>
                                <FormDescription className="text-xs">
                                    {isAutoFilled ? '✓ Otomatis dari data siswa' : 'Untuk prediksi KNN'}
                                </FormDescription>
                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    <FormField
                        control={form.control}
                        name="jarak_rumah_sekolah"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Jarak Rumah-Sekolah *</FormLabel>
                                <FormControl>
                                    <div className="relative">
                                        <Input 
                                            type="text" 
                                            placeholder="5,5" 
                                            value={field.value ? field.value.toString().replace('.', ',') : ''}
                                            onChange={(e) => {
                                                const value = e.target.value.replace(',', '.');
                                                field.onChange(value);
                                            }}
                                            disabled={isAutoFilled}
                                            className={`pr-12 ${isAutoFilled ? 'bg-green-50 border-green-200' : ''}`}
                                        />
                                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500">km</span>
                                    </div>
                                </FormControl>
                                <FormDescription className="text-xs">
                                    {isAutoFilled ? '✓ Otomatis dari data siswa' : 'Untuk prediksi KNN'}
                                </FormDescription>
                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    <FormField
                        control={form.control}
                        name="transportasi"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Transportasi</FormLabel>
                                <FormControl>
                                    <Input 
                                        placeholder="Motor/Mobil/Jalan kaki" 
                                        {...field}
                                        disabled={isAutoFilled}
                                        className={isAutoFilled ? 'bg-green-50 border-green-200' : ''}
                                    />
                                </FormControl>
                                {isAutoFilled && (
                                    <FormDescription className="text-xs text-green-600">
                                        ✓ Otomatis dari data siswa
                                    </FormDescription>
                                )}
                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    <FormField
                        control={form.control}
                        name="jumlah_saudara"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Jumlah Saudara</FormLabel>
                                <FormControl>
                                    <Input 
                                        type="number" 
                                        placeholder="0" 
                                        {...field}
                                        disabled={isAutoFilled}
                                        className={isAutoFilled ? 'bg-green-50 border-green-200' : ''}
                                    />
                                </FormControl>
                                {isAutoFilled && (
                                    <FormDescription className="text-xs text-green-600">
                                        ✓ Otomatis dari data siswa
                                    </FormDescription>
                                )}
                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    <FormField
                        control={form.control}
                        name="kondisi_rumah"
                        render={({ field }) => (
                            <FormItem className="col-span-2">
                                <FormLabel>Kondisi Rumah</FormLabel>
                                <FormControl>
                                    <Input 
                                        placeholder="Milik sendiri/Kontrak" 
                                        {...field}
                                        disabled={isAutoFilled}
                                        className={isAutoFilled ? 'bg-green-50 border-green-200' : ''}
                                    />
                                </FormControl>
                                {isAutoFilled && (
                                    <FormDescription className="text-xs text-green-600">
                                        ✓ Otomatis dari data siswa
                                    </FormDescription>
                                )}
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                </div>

                <FormField
                    control={form.control}
                    name="keterangan_pembayaran"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Keterangan</FormLabel>
                            <FormControl>
                                <Textarea placeholder="Keterangan tambahan..." rows={3} {...field} />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                <div className="flex justify-end gap-3 pt-4 border-t">
                    <Button type="button" variant="outline" onClick={() => onSuccess()}>
                        Batal
                    </Button>
                    <Button type="submit" disabled={isSubmitting} className="bg-green-600 hover:bg-green-700">
                        {isSubmitting ? 'Memproses...' : mode === 'create' ? 'Tambah Pembayaran' : 'Perbarui Pembayaran'}
                    </Button>
                </div>
            </form>
        </Form>
    );
}