import { useForm } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { AlertCircle, CheckCircle2, Calendar } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface PembayaranSPP {
    id: number;
    siswa_nama: string;
    jumlah_spp: number;
    bulan: string;
    tahun: number;
    tanggal_jatuh_tempo: string;
}

interface ConfirmPaymentFormProps {
    pembayaran: PembayaranSPP;
    onSuccess: () => void;
}

export default function ConfirmPaymentForm({ pembayaran, onSuccess }: ConfirmPaymentFormProps) {
    // Format tanggal dengan benar untuk input date
    const getFormattedToday = (): string => {
        const today = new Date();
        const year = today.getFullYear();
        const month = String(today.getMonth() + 1).padStart(2, '0');
        const day = String(today.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    };

    const today = getFormattedToday();
    const dueDate = new Date(pembayaran.tanggal_jatuh_tempo);
    const todayDate = new Date(today);
    const isLate = todayDate > dueDate;

    const { data, setData, post, processing, errors, reset } = useForm({
        tanggal_bayar: today,
        jumlah_dibayar: pembayaran.jumlah_spp,
        metode_bayar: 'tunai',
        keterangan_pembayaran: '',
    });

    const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedDate = e.target.value;
    setData('tanggal_bayar', selectedDate);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        // Validasi jumlah dibayar
        if (data.jumlah_dibayar <= 0) {
            toast.error('Jumlah dibayar harus lebih dari 0');
            return;
        }

        if (data.jumlah_dibayar > pembayaran.jumlah_spp) {
            toast.error('Jumlah dibayar tidak boleh melebihi jumlah SPP');
            return;
        }

        // Validasi tanggal bayar
        if (data.tanggal_bayar > today) {
            toast.error('Tanggal bayar tidak boleh melebihi hari ini');
            return;
        }

        if (!data.tanggal_bayar) {
            toast.error('Tanggal bayar wajib diisi');
            return;
        }

        post(route('pembayaran-spp.confirm', pembayaran.id), {
            onSuccess: () => {
                toast.success('Pembayaran berhasil dikonfirmasi');
                reset();
                onSuccess();
            },
            onError: (errors) => {
                console.error('Confirmation errors:', errors);
                
                // Handle specific error messages
                if (errors.error) {
                    toast.error(errors.error as string);
                } else if (errors.tanggal_bayar) {
                    toast.error(errors.tanggal_bayar as string);
                } else if (errors.jumlah_dibayar) {
                    toast.error(errors.jumlah_dibayar as string);
                } else if (errors.metode_bayar) {
                    toast.error(errors.metode_bayar as string);
                } else {
                    toast.error('Gagal mengkonfirmasi pembayaran. Silakan cek kembali data Anda.');
                }
            },
            preserveScroll: true,
        });
    };

    const formatRupiah = (amount: number) => {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0,
            maximumFractionDigits: 0,
        }).format(amount);
    };

    const sisaPembayaran = pembayaran.jumlah_spp - data.jumlah_dibayar;
    const isParcial = data.jumlah_dibayar < pembayaran.jumlah_spp;

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            {/* Detail Pembayaran */}
            <div className="rounded-lg bg-gradient-to-br from-blue-50 to-indigo-50 p-4 mb-4 border border-blue-200">
                <h4 className="font-semibold text-blue-900 mb-3 flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5" />
                    Detail Pembayaran
                </h4>
                <div className="text-sm space-y-2">
                    <div className="flex justify-between">
                        <span className="text-blue-700">Siswa:</span>
                        <span className="font-medium text-blue-900">{pembayaran.siswa_nama}</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-blue-700">Periode:</span>
                        <span className="font-medium text-blue-900">{pembayaran.bulan} {pembayaran.tahun}</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-blue-700">Jumlah SPP:</span>
                        <span className="font-semibold text-blue-900">{formatRupiah(pembayaran.jumlah_spp)}</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-blue-700">Jatuh Tempo:</span>
                        <span className="font-medium text-blue-900">
                            {new Date(pembayaran.tanggal_jatuh_tempo).toLocaleDateString('id-ID', {
                                day: 'numeric',
                                month: 'long',
                                year: 'numeric'
                            })}
                        </span>
                    </div>
                </div>
            </div>

            {/* Warning jika terlambat */}
            {isLate && (
                <Alert className="border-orange-200 bg-orange-50">
                    <AlertCircle className="h-4 w-4 text-orange-600" />
                    <AlertDescription className="text-orange-800">
                        Pembayaran ini melewati tanggal jatuh tempo. Status akan tercatat sebagai <strong>Terlambat</strong>.
                    </AlertDescription>
                </Alert>
            )}

            {/* Form Fields */}
            <div className="space-y-4">
                <div className="space-y-2">
                    <Label htmlFor="tanggal_bayar" className="text-sm font-medium">
                        Tanggal Bayar <span className="text-red-500">*</span>
                    </Label>
                    <div className="relative">
                        <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
                        <Input
                            id="tanggal_bayar"
                            type="date"
                            value={data.tanggal_bayar}
                            onChange={handleDateChange}
                            required
                            className={`pl-10 ${errors.tanggal_bayar ? 'border-red-500' : ''}`}
                        />
                    </div>
                    <div className="flex items-center gap-2 text-xs text-gray-500">
                        <span>Hari ini: {new Date(today).toLocaleDateString('id-ID')}</span>
                    </div>
                    {errors.tanggal_bayar && (
                        <p className="text-sm text-red-600 flex items-center gap-1">
                            <AlertCircle className="h-3 w-3" />
                            {errors.tanggal_bayar}
                        </p>
                    )}
                </div>

                <div className="space-y-2">
                    <Label htmlFor="jumlah_dibayar" className="text-sm font-medium">
                        Jumlah Dibayar <span className="text-red-500">*</span>
                    </Label>
                    <Input
                        id="jumlah_dibayar"
                        type="number"
                        value={data.jumlah_dibayar}
                        onChange={(e) => setData('jumlah_dibayar', parseFloat(e.target.value) || 0)}
                        min="0"
                        max={pembayaran.jumlah_spp}
                        step="1000"
                        required
                        className={errors.jumlah_dibayar ? 'border-red-500' : ''}
                    />
                    {errors.jumlah_dibayar && (
                        <p className="text-sm text-red-600 flex items-center gap-1">
                            <AlertCircle className="h-3 w-3" />
                            {errors.jumlah_dibayar}
                        </p>
                    )}
                    {isParcial && sisaPembayaran > 0 && (
                        <Alert className="border-amber-200 bg-amber-50 mt-2">
                            <AlertCircle className="h-4 w-4 text-amber-600" />
                            <AlertDescription className="text-amber-800 text-sm">
                                <strong>Pembayaran Parsial:</strong> Sisa pembayaran {formatRupiah(sisaPembayaran)}
                            </AlertDescription>
                        </Alert>
                    )}
                    {!isParcial && sisaPembayaran === 0 && (
                        <p className="text-sm text-green-600 flex items-center gap-1">
                            <CheckCircle2 className="h-3 w-3" />
                            Pembayaran lunas
                        </p>
                    )}
                </div>

                <div className="space-y-2">
                    <Label htmlFor="metode_bayar" className="text-sm font-medium">
                        Metode Pembayaran <span className="text-red-500">*</span>
                    </Label>
                    <Select
                        value={data.metode_bayar}
                        onValueChange={(value) => setData('metode_bayar', value)}
                        required
                    >
                        <SelectTrigger 
                            id="metode_bayar"
                            className={errors.metode_bayar ? 'border-red-500' : ''}
                        >
                            <SelectValue placeholder="Pilih metode pembayaran" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="tunai">Tunai</SelectItem>
                            <SelectItem value="transfer_bank">Transfer Bank</SelectItem>
                            <SelectItem value="e_wallet">E-Wallet (OVO/GoPay/DANA)</SelectItem>
                            <SelectItem value="kartu_debit">Kartu Debit/Kredit</SelectItem>
                            <SelectItem value="va">Virtual Account</SelectItem>
                        </SelectContent>
                    </Select>
                    {errors.metode_bayar && (
                        <p className="text-sm text-red-600 flex items-center gap-1">
                            <AlertCircle className="h-3 w-3" />
                            {errors.metode_bayar}
                        </p>
                    )}
                </div>

                <div className="space-y-2">
                    <Label htmlFor="keterangan_pembayaran" className="text-sm font-medium">
                        Keterangan (Opsional)
                    </Label>
                    <Textarea
                        id="keterangan_pembayaran"
                        value={data.keterangan_pembayaran}
                        onChange={(e) => setData('keterangan_pembayaran', e.target.value)}
                        placeholder="Contoh: Pembayaran via transfer Bank BCA, No. Rek 1234567890"
                        rows={3}
                        className={errors.keterangan_pembayaran ? 'border-red-500' : ''}
                    />
                    {errors.keterangan_pembayaran && (
                        <p className="text-sm text-red-600 flex items-center gap-1">
                            <AlertCircle className="h-3 w-3" />
                            {errors.keterangan_pembayaran}
                        </p>
                    )}
                    <p className="text-xs text-gray-500">
                        Tambahkan nomor transaksi atau informasi penting lainnya
                    </p>
                </div>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end gap-2 pt-4 border-t">
                <Button
                    type="button"
                    variant="outline"
                    onClick={onSuccess}
                    disabled={processing}
                >
                    Batal
                </Button>
                <Button
                    type="submit"
                    disabled={processing || data.jumlah_dibayar <= 0}
                    className="bg-green-600 hover:bg-green-700"
                >
                    {processing ? (
                        <>
                            <span className="animate-spin mr-2">⏳</span>
                            Memproses...
                        </>
                    ) : (
                        <>
                            <CheckCircle2 className="mr-2 h-4 w-4" />
                            Konfirmasi Pembayaran
                        </>
                    )}
                </Button>
            </div>
        </form>
    );
}