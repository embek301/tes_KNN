import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CheckCircle, AlertTriangle, XCircle, Users, Target, TrendingUp } from 'lucide-react';

interface PrediksiStats {
    total_siswa_diprediksi: number;
    siswa_belum_diprediksi: number;
    akan_tepat_waktu: number;
    akan_terlambat: number;
    akan_tidak_bayar: number;
    akurasi_prediksi: number;
    avg_confidence: number;
}

interface Stats {
    total_siswa: number;
}

interface StatsCardsProps {
    stats: Stats;
    prediksi_stats: PrediksiStats;
}

export default function PrediksiStatsCards({ stats, prediksi_stats }: StatsCardsProps) {
    const safePrediksiStats = {
        total_siswa_diprediksi: prediksi_stats?.total_siswa_diprediksi ?? 0,
        siswa_belum_diprediksi: prediksi_stats?.siswa_belum_diprediksi ?? 0,
        akan_tepat_waktu: prediksi_stats?.akan_tepat_waktu ?? 0,
        akan_terlambat: prediksi_stats?.akan_terlambat ?? 0,
        akan_tidak_bayar: prediksi_stats?.akan_tidak_bayar ?? 0,
        akurasi_prediksi: prediksi_stats?.akurasi_prediksi ?? 0,
        avg_confidence: prediksi_stats?.avg_confidence ?? 0,
    };

    const safeStats = {
        total_siswa: stats?.total_siswa ?? 0,
    };

    // Hitung persentase
    const percentTepatWaktu = safePrediksiStats.total_siswa_diprediksi > 0 
        ? ((safePrediksiStats.akan_tepat_waktu / safePrediksiStats.total_siswa_diprediksi) * 100).toFixed(1)
        : 0;
    
    const percentTerlambat = safePrediksiStats.total_siswa_diprediksi > 0 
        ? ((safePrediksiStats.akan_terlambat / safePrediksiStats.total_siswa_diprediksi) * 100).toFixed(1)
        : 0;
    
    const percentTidakBayar = safePrediksiStats.total_siswa_diprediksi > 0 
        ? ((safePrediksiStats.akan_tidak_bayar / safePrediksiStats.total_siswa_diprediksi) * 100).toFixed(1)
        : 0;

    return (
        <div className="space-y-6">
            {/* Summary Card */}
            <Card className="border-2 border-purple-200 bg-gradient-to-br from-purple-50 via-blue-50 to-green-50 shadow-lg">
                <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                        <CardTitle className="flex items-center gap-2 text-lg font-semibold text-gray-800">
                            <Users className="h-6 w-6 text-purple-600" />
                            Ringkasan Prediksi Siswa
                        </CardTitle>
                        <Badge variant="outline" className="bg-white px-3 py-1 text-sm font-semibold">
                            Total {safeStats.total_siswa} Siswa
                        </Badge>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                        <div className="rounded-lg bg-white/80 p-3 shadow-sm">
                            <p className="text-xs font-medium text-gray-600">Sudah Diprediksi</p>
                            <p className="mt-1 text-2xl font-bold text-purple-600">
                                {safePrediksiStats.total_siswa_diprediksi}
                            </p>
                            <p className="mt-1 text-xs text-gray-500">siswa</p>
                        </div>
                        <div className="rounded-lg bg-white/80 p-3 shadow-sm">
                            <p className="text-xs font-medium text-gray-600">Belum Diprediksi</p>
                            <p className="mt-1 text-2xl font-bold text-orange-600">
                                {safePrediksiStats.siswa_belum_diprediksi}
                            </p>
                            <p className="mt-1 text-xs text-gray-500">siswa</p>
                        </div>
                        <div className="rounded-lg bg-white/80 p-3 shadow-sm">
                            <p className="text-xs font-medium text-gray-600">Akurasi Model</p>
                            <p className="mt-1 text-2xl font-bold text-blue-600">
                                {safePrediksiStats.akurasi_prediksi.toFixed(1)}%
                            </p>
                            <p className="mt-1 text-xs text-gray-500">tingkat akurasi</p>
                        </div>
                        <div className="rounded-lg bg-white/80 p-3 shadow-sm">
                            <p className="text-xs font-medium text-gray-600">Avg Confidence</p>
                            <p className="mt-1 text-2xl font-bold text-green-600">
                                {safePrediksiStats.avg_confidence.toFixed(1)}%
                            </p>
                            <p className="mt-1 text-xs text-gray-500">rata-rata</p>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Prediction Stats Cards */}
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                {/* Akan Tepat Waktu */}
                <Card className="group relative overflow-hidden border-l-4 border-l-green-500 shadow-lg transition-all hover:shadow-xl hover:scale-105">
                    <div className="absolute right-0 top-0 h-32 w-32 -translate-y-8 translate-x-8 rounded-full bg-green-100 opacity-20 transition-all group-hover:scale-150"></div>
                    <CardHeader className="pb-3">
                        <div className="flex items-center justify-between">
                            <CardTitle className="text-sm font-medium text-gray-600">
                                Siswa Akan Tepat Waktu
                            </CardTitle>
                            <div className="relative z-10 rounded-lg bg-green-100 p-2 shadow-sm">
                                <CheckCircle className="h-5 w-5 text-green-600" />
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="relative z-10">
                        <div className="flex items-end justify-between">
                            <div>
                                <div className="text-4xl font-bold text-gray-900">
                                    {safePrediksiStats.akan_tepat_waktu}
                                </div>
                                <p className="mt-1 text-sm font-medium text-green-600">
                                    {percentTepatWaktu}% dari total prediksi
                                </p>
                            </div>
                            <Badge className="bg-green-100 text-green-800 hover:bg-green-200">
                                Baik ✓
                            </Badge>
                        </div>
                        <div className="mt-3 h-2 w-full rounded-full bg-gray-200">
                            <div
                                className="h-2 rounded-full bg-gradient-to-r from-green-400 to-green-600 transition-all duration-500"
                                style={{ width: `${percentTepatWaktu}%` }}
                            ></div>
                        </div>
                        <p className="mt-2 text-xs text-gray-500">
                            Siswa dengan riwayat pembayaran konsisten dan baik
                        </p>
                    </CardContent>
                </Card>

                {/* Akan Terlambat */}
                <Card className="group relative overflow-hidden border-l-4 border-l-orange-500 shadow-lg transition-all hover:shadow-xl hover:scale-105">
                    <div className="absolute right-0 top-0 h-32 w-32 -translate-y-8 translate-x-8 rounded-full bg-orange-100 opacity-20 transition-all group-hover:scale-150"></div>
                    <CardHeader className="pb-3">
                        <div className="flex items-center justify-between">
                            <CardTitle className="text-sm font-medium text-gray-600">
                                Siswa Akan Terlambat
                            </CardTitle>
                            <div className="relative z-10 rounded-lg bg-orange-100 p-2 shadow-sm">
                                <AlertTriangle className="h-5 w-5 text-orange-600" />
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="relative z-10">
                        <div className="flex items-end justify-between">
                            <div>
                                <div className="text-4xl font-bold text-gray-900">
                                    {safePrediksiStats.akan_terlambat}
                                </div>
                                <p className="mt-1 text-sm font-medium text-orange-600">
                                    {percentTerlambat}% dari total prediksi
                                </p>
                            </div>
                            <Badge className="bg-orange-100 text-orange-800 hover:bg-orange-200">
                                Perlu Pantau
                            </Badge>
                        </div>
                        <div className="mt-3 h-2 w-full rounded-full bg-gray-200">
                            <div
                                className="h-2 rounded-full bg-gradient-to-r from-orange-400 to-orange-600 transition-all duration-500"
                                style={{ width: `${percentTerlambat}%` }}
                            ></div>
                        </div>
                        <p className="mt-2 text-xs text-gray-500">
                            Perlu reminder proaktif dan monitoring ketat
                        </p>
                    </CardContent>
                </Card>

                {/* Berisiko Tidak Bayar */}
                <Card className="group relative overflow-hidden border-l-4 border-l-red-500 shadow-lg transition-all hover:shadow-xl hover:scale-105">
                    <div className="absolute right-0 top-0 h-32 w-32 -translate-y-8 translate-x-8 rounded-full bg-red-100 opacity-20 transition-all group-hover:scale-150"></div>
                    <CardHeader className="pb-3">
                        <div className="flex items-center justify-between">
                            <CardTitle className="text-sm font-medium text-gray-600">
                                Siswa Berisiko Tinggi
                            </CardTitle>
                            <div className="relative z-10 rounded-lg bg-red-100 p-2 shadow-sm">
                                <XCircle className="h-5 w-5 text-red-600" />
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="relative z-10">
                        <div className="flex items-end justify-between">
                            <div>
                                <div className="text-4xl font-bold text-gray-900">
                                    {safePrediksiStats.akan_tidak_bayar}
                                </div>
                                <p className="mt-1 text-sm font-medium text-red-600">
                                    {percentTidakBayar}% dari total prediksi
                                </p>
                            </div>
                            <Badge className="bg-red-100 text-red-800 hover:bg-red-200">
                                Prioritas! ⚠️
                            </Badge>
                        </div>
                        <div className="mt-3 h-2 w-full rounded-full bg-gray-200">
                            <div
                                className="h-2 rounded-full bg-gradient-to-r from-red-400 to-red-600 transition-all duration-500"
                                style={{ width: `${percentTidakBayar}%` }}
                            ></div>
                        </div>
                        <p className="mt-2 text-xs text-gray-500">
                            Butuh penanganan khusus dan komunikasi intensif
                        </p>
                    </CardContent>
                </Card>
            </div>

            {/* Info Alert */}
            {safePrediksiStats.siswa_belum_diprediksi > 0 && (
                <Card className="border-l-4 border-l-yellow-500 bg-yellow-50">
                    <CardContent className="flex items-center gap-3 py-4">
                        <AlertTriangle className="h-5 w-5 flex-shrink-0 text-yellow-600" />
                        <div className="flex-1">
                            <p className="text-sm font-medium text-yellow-900">
                                Masih ada {safePrediksiStats.siswa_belum_diprediksi} siswa yang belum diprediksi
                            </p>
                            <p className="mt-1 text-xs text-yellow-700">
                                Klik tombol "Jalankan Prediksi KNN" untuk menganalisis semua siswa
                            </p>
                        </div>
                    </CardContent>
                </Card>
            )}

            {/* Distribution Chart Info */}
            {safePrediksiStats.total_siswa_diprediksi > 0 && (
                <Card className="border-2 border-blue-200 bg-gradient-to-r from-blue-50 to-purple-50">
                    <CardHeader className="pb-3">
                        <CardTitle className="flex items-center gap-2 text-base font-semibold">
                            <TrendingUp className="h-5 w-5 text-blue-600" />
                            Distribusi Prediksi Siswa
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-3">
                            {/* Tepat Waktu Bar */}
                            <div>
                                <div className="mb-1 flex items-center justify-between">
                                    <span className="text-sm font-medium text-gray-700">Tepat Waktu</span>
                                    <span className="text-sm font-bold text-green-600">
                                        {safePrediksiStats.akan_tepat_waktu} siswa ({percentTepatWaktu}%)
                                    </span>
                                </div>
                                <div className="h-3 w-full rounded-full bg-gray-200">
                                    <div
                                        className="h-3 rounded-full bg-green-500 transition-all duration-700"
                                        style={{ width: `${percentTepatWaktu}%` }}
                                    ></div>
                                </div>
                            </div>

                            {/* Terlambat Bar */}
                            <div>
                                <div className="mb-1 flex items-center justify-between">
                                    <span className="text-sm font-medium text-gray-700">Akan Terlambat</span>
                                    <span className="text-sm font-bold text-orange-600">
                                        {safePrediksiStats.akan_terlambat} siswa ({percentTerlambat}%)
                                    </span>
                                </div>
                                <div className="h-3 w-full rounded-full bg-gray-200">
                                    <div
                                        className="h-3 rounded-full bg-orange-500 transition-all duration-700"
                                        style={{ width: `${percentTerlambat}%` }}
                                    ></div>
                                </div>
                            </div>

                            {/* Tidak Bayar Bar */}
                            <div>
                                <div className="mb-1 flex items-center justify-between">
                                    <span className="text-sm font-medium text-gray-700">Berisiko Tinggi</span>
                                    <span className="text-sm font-bold text-red-600">
                                        {safePrediksiStats.akan_tidak_bayar} siswa ({percentTidakBayar}%)
                                    </span>
                                </div>
                                <div className="h-3 w-full rounded-full bg-gray-200">
                                    <div
                                        className="h-3 rounded-full bg-red-500 transition-all duration-700"
                                        style={{ width: `${percentTidakBayar}%` }}
                                    ></div>
                                </div>
                            </div>
                        </div>

                        <div className="mt-4 rounded-lg bg-white/60 p-3">
                            <div className="flex items-center justify-between text-xs text-gray-600">
                                <div className="flex items-center gap-2">
                                    <Target className="h-4 w-4 text-blue-600" />
                                    <span className="font-medium">Model Accuracy:</span>
                                </div>
                                <span className="font-bold text-blue-600">
                                    {safePrediksiStats.akurasi_prediksi.toFixed(1)}%
                                </span>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            )}
        </div>
    );
}