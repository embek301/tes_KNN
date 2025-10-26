import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useForm, router } from '@inertiajs/react';
import { FormEventHandler, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Eye, Calculator, Users, DollarSign } from 'lucide-react';


interface PembayaranSPP {
    id: number;
    user_id: number;
    siswa_id?: number;
    siswa_nama: string;
    kelas: string;
    bulan: string;
    tahun: number;
    jumlah_spp: number;
    jumlah_dibayar?: number;
    sisa_pembayaran?: number;
    tanggal_jatuh_tempo: string;
    tanggal_bayar?: string;
    tanggal_lunas?: string;
    status_bayar: 'belum_bayar' | 'terlambat' | 'tepat_waktu';
    jumlah_terlambat_sebelumnya: number;
    rata_rata_keterlambatan: number;
    pendapatan_orang_tua: number;
    jarak_rumah_sekolah: number;
    prediksi_status?: 'tepat_waktu' | 'terlambat' | 'tidak_bayar';
    confidence_score?: number;
    knn_details?: {
        class_votes?: Record<string, number>;
        nearest_neighbors_count?: number;
    };
    created_at?: string;
    updated_at?: string;
}

interface User {
    id: number;
    name: string;
    email: string;
}

interface PrediksiSPPFormProps {
    mode: 'create' | 'edit' | 'predict';
    pembayaran?: PembayaranSPP | null;
    users?: User[];
    onClose: () => void;
    onSuccess: () => void;
}

interface PredictionDetails {
    features: Record<string, number>;
    prediction: {
        class: string;
        confidence: number;
    };
    nearest_neighbors: Array<{
        siswa_nama: string;
        class: string;
        distance: number;
        features: Record<string, number>;
    }>;
}

const BULAN_OPTIONS = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

const STATUS_OPTIONS = [
    { value: 'belum_bayar', label: 'Belum Bayar' },
    { value: 'terlambat', label: 'Terlambat' },
    { value: 'tepat_waktu', label: 'Tepat Waktu' }
];

export default function PrediksiSPPForm({ 
    mode, 
    pembayaran = null, 
    users = [], 
    onClose, 
    onSuccess 
}: PrediksiSPPFormProps) {
    const [predictionDetails, setPredictionDetails] = useState<PredictionDetails | null>(null);
    const [loadingPrediction, setLoadingPrediction] = useState(false);

    const { data, setData, post, put, processing, errors, reset } = useForm({
        user_id: pembayaran?.user_id || '',
        bulan: pembayaran?.bulan || '',
        tahun: pembayaran?.tahun || new Date().getFullYear(),
        jumlah_spp: pembayaran?.jumlah_spp || 0,
        tanggal_jatuh_tempo: pembayaran?.tanggal_jatuh_tempo || '',
        tanggal_bayar: pembayaran?.tanggal_bayar || '',
        status_bayar: pembayaran?.status_bayar || 'belum_bayar',
        pendapatan_orang_tua: pembayaran?.pendapatan_orang_tua || 0,
        jarak_rumah_sekolah: pembayaran?.jarak_rumah_sekolah || 0,
    });

    // Load prediction details for 'predict' mode
    useEffect(() => {
        if (mode === 'predict' && pembayaran?.id) {
            setLoadingPrediction(true);
            fetch(route('spp.prediction-details', pembayaran.id))
                .then(response => response.json())
                .then(data => {
                    setPredictionDetails(data);
                })
                .catch(error => {
                    console.error('Error loading prediction details:', error);
                    toast.error('Gagal memuat detail prediksi');
                })
                .finally(() => {
                    setLoadingPrediction(false);
                });
        }
    }, [mode, pembayaran?.id]);

    const handleSubmit: FormEventHandler = (e) => {
        e.preventDefault();

        const submitData = {
            ...data,
            jumlah_spp: Number(data.jumlah_spp),
            tahun: Number(data.tahun),
            pendapatan_orang_tua: Number(data.pendapatan_orang_tua),
            jarak_rumah_sekolah: Number(data.jarak_rumah_sekolah),
        };

        if (mode === 'create') {
            post(route('spp.store'), {
                onSuccess: () => {
                    reset();
                    onSuccess();
                },
                onError: (errors) => {
                    console.error('Validation errors:', errors);
                },
            });
        } else if (mode === 'edit' && pembayaran?.id) {
            put(route('spp.update', pembayaran.id), {
                onSuccess: () => {
                    onSuccess();
                },
                onError: (errors) => {
                    console.error('Validation errors:', errors);
                },
            });
        }
    };

    // Helper functions
    const getPredictionBadge = (prediksi?: string, confidence?: number) => {
        if (!prediksi) return null;

        const confidenceText = confidence ? ` (${(confidence * 100).toFixed(1)}%)` : '';

        switch (prediksi) {
            case 'tepat_waktu':
                return <Badge className="bg-blue-100 text-blue-800">Akan Tepat Waktu{confidenceText}</Badge>;
            case 'terlambat':
                return <Badge className="bg-orange-100 text-orange-800">Akan Terlambat{confidenceText}</Badge>;
            case 'tidak_bayar':
                return <Badge className="bg-red-100 text-red-800">Berisiko Tidak Bayar{confidenceText}</Badge>;
            default:
                return null;
        }
    };

    const getClassBadge = (className: string) => {
        switch (className) {
            case 'tepat_waktu':
                return <Badge className="bg-green-100 text-green-800">Tepat Waktu</Badge>;
            case 'terlambat':
                return <Badge className="bg-yellow-100 text-yellow-800">Terlambat</Badge>;
            case 'tidak_bayar':
                return <Badge className="bg-red-100 text-red-800">Tidak Bayar</Badge>;
            default:
                return <Badge variant="outline">{className}</Badge>;
        }
    };

    if (mode === 'predict') {
        return (
            <div className="space-y-6">
                {loadingPrediction ? (
                    <div className="flex items-center justify-center p-8">
                        <div className="flex items-center gap-2">
                            <div className="h-4 w-4 animate-spin rounded-full border-2 border-blue-600 border-t-transparent"></div>
                            <span>Memuat detail prediksi...</span>
                        </div>
                    </div>
                ) : (
                    <>
                        {/* Student Info Card */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <Users className="h-5 w-5 text-blue-600" />
                                    Informasi Siswa
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <Label className="text-sm font-medium">Nama Siswa</Label>
                                        <p className="text-sm text-gray-700">{pembayaran?.siswa_nama}</p>
                                    </div>
                                    <div>
                                        <Label className="text-sm font-medium">Kelas</Label>
                                        <p className="text-sm text-gray-700">{pembayaran?.kelas}</p>
                                    </div>
                                    <div>
                                        <Label className="text-sm font-medium">Periode</Label>
                                        <p className="text-sm text-gray-700">{pembayaran?.bulan} {pembayaran?.tahun}</p>
                                    </div>
                                    <div>
                                        <Label className="text-sm font-medium">Jumlah SPP</Label>
                                        <p className="text-sm font-medium text-green-600">
                                            Rp {pembayaran?.jumlah_spp?.toLocaleString('id-ID')}
                                        </p>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Prediction Result */}
                        {pembayaran?.prediksi_status && (
                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2">
                                        <Calculator className="h-5 w-5 text-purple-600" />
                                        Hasil Prediksi KNN
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="text-center">
                                        {getPredictionBadge(pembayaran.prediksi_status, pembayaran.confidence_score)}
                                    </div>
                                    
                                    {pembayaran.knn_details && (
                                        <div className="space-y-2">
                                            <Label className="text-sm font-medium">Detail Klasifikasi:</Label>
                                            <div className="text-sm text-gray-600">
                                                <p>Jumlah tetangga terdekat: {pembayaran.knn_details.nearest_neighbors_count}</p>
                                                {pembayaran.knn_details.class_votes && (
                                                    <div className="mt-2">
                                                        <p className="font-medium">Voting hasil:</p>
                                                        <div className="flex gap-2 mt-1">
                                                            {Object.entries(pembayaran.knn_details.class_votes).map(([className, count]) => (
                                                                <div key={className} className="text-xs">
                                                                    {getClassBadge(className)} ({count})
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        )}

                        {/* Features Used for Prediction */}
                        {predictionDetails?.features && (
                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2">
                                        <Eye className="h-5 w-5 text-blue-600" />
                                        Fitur yang Digunakan
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="grid grid-cols-2 gap-4 text-sm">
                                        <div>
                                            <Label className="font-medium">Jumlah Terlambat Sebelumnya</Label>
                                            <p className="text-gray-700">{predictionDetails.features.jumlah_terlambat_sebelumnya}</p>
                                        </div>
                                        <div>
                                            <Label className="font-medium">Rata-rata Keterlambatan</Label>
                                            <p className="text-gray-700">{predictionDetails.features.rata_rata_keterlambatan?.toFixed(1)} hari</p>
                                        </div>
                                        <div>
                                            <Label className="font-medium">Pendapatan Orang Tua</Label>
                                            <p className="text-gray-700">Rp {predictionDetails.features.pendapatan_orang_tua?.toLocaleString('id-ID')}</p>
                                        </div>
                                        <div>
                                            <Label className="font-medium">Jarak Rumah-Sekolah</Label>
                                            <p className="text-gray-700">{predictionDetails.features.jarak_rumah_sekolah} km</p>
                                        </div>
                                        <div>
                                            <Label className="font-medium">Jumlah SPP</Label>
                                            <p className="text-gray-700">Rp {predictionDetails.features.jumlah_spp?.toLocaleString('id-ID')}</p>
                                        </div>
                                        <div>
                                            <Label className="font-medium">Hari Sejak Jatuh Tempo</Label>
                                            <p className="text-gray-700">{predictionDetails.features.hari_sejak_jatuh_tempo} hari</p>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        )}

                        {/* Nearest Neighbors */}
                        {predictionDetails?.nearest_neighbors && predictionDetails.nearest_neighbors.length > 0 && (
                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2">
                                        <Users className="h-5 w-5 text-green-600" />
                                        Siswa dengan Karakteristik Serupa
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="space-y-3">
                                        {predictionDetails.nearest_neighbors.map((neighbor, index) => (
                                            <div key={index} className="border rounded-lg p-3">
                                                <div className="flex justify-between items-start mb-2">
                                                    <div>
                                                        <p className="font-medium">{neighbor.siswa_nama}</p>
                                                        <p className="text-sm text-gray-500">Jarak: {neighbor.distance.toFixed(2)}</p>
                                                    </div>
                                                    {getClassBadge(neighbor.class)}
                                                </div>
                                                <div className="grid grid-cols-3 gap-2 text-xs text-gray-600">
                                                    <div>Terlambat: {neighbor.features.jumlah_terlambat_sebelumnya}x</div>
                                                    <div>Avg Delay: {neighbor.features.rata_rata_keterlambatan?.toFixed(1)}h</div>
                                                    <div>Jarak: {neighbor.features.jarak_rumah_sekolah}km</div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </CardContent>
                            </Card>
                        )}
                    </>
                )}

                <div className="flex justify-end">
                    <Button type="button" variant="outline" onClick={onClose}>
                        Tutup
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Left Column */}
                <div className="space-y-4">
                    <div>
                        <Label htmlFor="user_id">Pilih Siswa *</Label>
                        <Select value={String(data.user_id)} onValueChange={(value) => setData('user_id', value)}>
                            <SelectTrigger>
                                <SelectValue placeholder="Pilih siswa..." />
                            </SelectTrigger>
                            <SelectContent>
                                {users.map((user) => (
                                    <SelectItem key={user.id} value={String(user.id)}>
                                        {user.name} ({user.email})
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        {errors.user_id && <p className="text-sm text-red-600 mt-1">{errors.user_id}</p>}
                    </div>

                    <div>
                        <Label htmlFor="bulan">Bulan *</Label>
                        <Select value={data.bulan} onValueChange={(value) => setData('bulan', value)}>
                            <SelectTrigger>
                                <SelectValue placeholder="Pilih bulan..." />
                            </SelectTrigger>
                            <SelectContent>
                                {BULAN_OPTIONS.map((bulan) => (
                                    <SelectItem key={bulan} value={bulan}>
                                        {bulan}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        {errors.bulan && <p className="text-sm text-red-600 mt-1">{errors.bulan}</p>}
                    </div>

                    <div>
                        <Label htmlFor="tahun">Tahun *</Label>
                        <Input
                            id="tahun"
                            type="number"
                            value={data.tahun}
                            onChange={(e) => setData('tahun', Number(e.target.value))}
                            min="2020"
                            max="2030"
                        />
                        {errors.tahun && <p className="text-sm text-red-600 mt-1">{errors.tahun}</p>}
                    </div>

                    <div>
                        <Label htmlFor="jumlah_spp">Jumlah SPP *</Label>
                        <Input
                            id="jumlah_spp"
                            type="number"
                            value={data.jumlah_spp}
                            onChange={(e) => setData('jumlah_spp', Number(e.target.value))}
                            min="0"
                            step="1000"
                        />
                        {errors.jumlah_spp && <p className="text-sm text-red-600 mt-1">{errors.jumlah_spp}</p>}
                    </div>

                    <div>
                        <Label htmlFor="tanggal_jatuh_tempo">Tanggal Jatuh Tempo *</Label>
                        <Input
                            id="tanggal_jatuh_tempo"
                            type="date"
                            value={data.tanggal_jatuh_tempo}
                            onChange={(e) => setData('tanggal_jatuh_tempo', e.target.value)}
                        />
                        {errors.tanggal_jatuh_tempo && <p className="text-sm text-red-600 mt-1">{errors.tanggal_jatuh_tempo}</p>}
                    </div>
                </div>

                {/* Right Column */}
                <div className="space-y-4">
                    <div>
                        <Label htmlFor="status_bayar">Status Bayar *</Label>
                        <Select value={data.status_bayar} onValueChange={(value) => setData('status_bayar', value as 'belum_bayar' | 'terlambat' | 'tepat_waktu')}>
                            <SelectTrigger>
                                <SelectValue placeholder="Pilih status..." />
                            </SelectTrigger>
                            <SelectContent>
                                {STATUS_OPTIONS.map((status) => (
                                    <SelectItem key={status.value} value={status.value}>
                                        {status.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        {errors.status_bayar && <p className="text-sm text-red-600 mt-1">{errors.status_bayar}</p>}
                    </div>

                    {data.status_bayar !== 'belum_bayar' && (
                        <div>
                            <Label htmlFor="tanggal_bayar">Tanggal Bayar</Label>
                            <Input
                                id="tanggal_bayar"
                                type="date"
                                value={data.tanggal_bayar}
                                onChange={(e) => setData('tanggal_bayar', e.target.value)}
                            />
                            {errors.tanggal_bayar && <p className="text-sm text-red-600 mt-1">{errors.tanggal_bayar}</p>}
                        </div>
                    )}

                    <div>
                        <Label htmlFor="pendapatan_orang_tua">Pendapatan Orang Tua (Rp) *</Label>
                        <Input
                            id="pendapatan_orang_tua"
                            type="number"
                            value={data.pendapatan_orang_tua}
                            onChange={(e) => setData('pendapatan_orang_tua', Number(e.target.value))}
                            min="0"
                            step="100000"
                        />
                        {errors.pendapatan_orang_tua && <p className="text-sm text-red-600 mt-1">{errors.pendapatan_orang_tua}</p>}
                    </div>

                    <div>
                        <Label htmlFor="jarak_rumah_sekolah">Jarak Rumah-Sekolah (km) *</Label>
                        <Input
                            id="jarak_rumah_sekolah"
                            type="number"
                            value={data.jarak_rumah_sekolah}
                            onChange={(e) => setData('jarak_rumah_sekolah', Number(e.target.value))}
                            min="0"
                            step="0.1"
                        />
                        {errors.jarak_rumah_sekolah && <p className="text-sm text-red-600 mt-1">{errors.jarak_rumah_sekolah}</p>}
                    </div>
                </div>
            </div>

            <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={onClose}>
                    Batal
                </Button>
                <Button type="submit" disabled={processing}>
                    {processing ? (
                        <div className="flex items-center gap-2">
                            <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                            {mode === 'create' ? 'Menyimpan...' : 'Memperbarui...'}
                        </div>
                    ) : (
                        mode === 'create' ? 'Simpan' : 'Perbarui'
                    )}
                </Button>
            </div>
        </form>
    );
}