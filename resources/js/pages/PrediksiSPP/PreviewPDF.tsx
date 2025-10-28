import { Head, router } from '@inertiajs/react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import AppLayout from '@/layouts/app-layout';
import { Download, FileText, Printer, X } from 'lucide-react';

interface PembayaranSPP {
    id: number;
    siswa_nama: string;
    kelas: string;
    bulan: string;
    tahun: number;
    jumlah_spp: number;
    status_bayar: string;
    prediksi_status?: string;
    confidence_score?: number;
    jumlah_terlambat_sebelumnya: number;
    rata_rata_keterlambatan: number;
}

interface Stats {
    total_siswa: number;
    tepat_waktu: number;
    terlambat: number;
    belum_bayar: number;
}

interface PrediksiStats {
    akan_tepat_waktu: number;
    akan_terlambat: number;
    akan_tidak_bayar: number;
    akurasi_prediksi: number;
}

interface PreviewPDFProps {
    pembayaranSPP: PembayaranSPP[];
    stats: Stats;
    prediksi_stats: PrediksiStats;
    generated_at: string;
}

export default function PreviewPDF({ pembayaranSPP, stats, prediksi_stats, generated_at }: PreviewPDFProps) {
    const handleDownload = () => {
    // Force download via new window
    const downloadUrl = '/prediksi-spp/export-pdf';
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = 'laporan-prediksi-spp.pdf';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
};

    const handlePrint = () => {
        window.print();
    };

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'tepat_waktu':
                return <Badge className="bg-green-100 text-green-800 text-xs">Tepat Waktu</Badge>;
            case 'terlambat':
                return <Badge className="bg-yellow-100 text-yellow-800 text-xs">Terlambat</Badge>;
            case 'belum_bayar':
                return <Badge className="bg-red-100 text-red-800 text-xs">Belum Bayar</Badge>;
            default:
                return <Badge variant="outline" className="text-xs">Unknown</Badge>;
        }
    };

    const getPredictionBadge = (prediksi?: string, confidence?: number) => {
        if (!prediksi) return <Badge variant="outline" className="bg-gray-100 text-xs">Belum Diprediksi</Badge>;
        const confidenceText = confidence ? ` (${(confidence * 100).toFixed(1)}%)` : '';
        switch (prediksi) {
            case 'tepat_waktu':
                return <Badge className="bg-blue-100 text-blue-800 text-xs">Tepat Waktu{confidenceText}</Badge>;
            case 'terlambat':
                return <Badge className="bg-orange-100 text-orange-800 text-xs">Terlambat{confidenceText}</Badge>;
            case 'belum_bayar':
                return <Badge className="bg-red-100 text-red-800 text-xs">Risiko Tinggi{confidenceText}</Badge>;
            default:
                return null;
        }
    };

    return (
        <AppLayout breadcrumbs={[
            { title: 'Dashboard', href: '/dashboard' },
            { title: 'Prediksi SPP', href: '/prediksi-spp' },
            { title: 'Preview PDF', href: '/prediksi-spp/preview-pdf' }
        ]}>
            <Head title="Preview PDF - Laporan Prediksi SPP" />

            <div className="space-y-6 p-4">
                {/* Action Buttons */}
                <div className="no-print flex items-center justify-between rounded-lg bg-gradient-to-r from-blue-600 to-purple-600 p-4 shadow-lg">
                    <div className="flex items-center gap-3">
                        <FileText className="h-8 w-8 text-white" />
                        <div className="text-white">
                            <h2 className="text-xl font-bold">Preview Laporan PDF</h2>
                            <p className="text-sm opacity-90">Review sebelum mengunduh laporan</p>
                        </div>
                    </div>
                    <div className="flex gap-2">
                        <Button
                            variant="secondary"
                            onClick={() => router.visit('/prediksi-spp')}
                            className="gap-2"
                        >
                            <X className="h-4 w-4" />
                            Tutup
                        </Button>
                        
                        <Button
                            onClick={handleDownload}
                            className="gap-2 bg-white text-purple-600 hover:bg-gray-100"
                        >
                            <Download className="h-4 w-4" />
                            Download PDF
                        </Button>
                    </div>
                </div>

                {/* PDF Preview Content */}
                <Card className="print-content mx-auto max-w-7xl shadow-xl">
                    <CardHeader className="border-b-4 border-purple-600 bg-gradient-to-r from-blue-50 to-purple-50">
                        <div className="text-center">
                            <CardTitle className="text-3xl font-bold text-purple-600">
                                📊 LAPORAN PREDIKSI PEMBAYARAN SPP
                            </CardTitle>
                            <CardDescription className="mt-2 text-lg">
                                <strong>SMP Penida</strong>
                            </CardDescription>
                            <p className="mt-1 text-sm text-gray-600">
                                Analisis Prediksi menggunakan Algoritma K-Nearest Neighbors (KNN)
                            </p>
                            <p className="mt-1 text-xs text-gray-500">
                                Digenerate pada: {generated_at}
                            </p>
                        </div>
                    </CardHeader>

                    <CardContent className="space-y-6 p-6">
                        {/* Statistics Cards */}
                        <div className="grid grid-cols-4 gap-4">
                            <div className="rounded-lg border-2 bg-gradient-to-br from-blue-50 to-blue-100 p-4 text-center">
                                <h3 className="mb-2 text-sm font-semibold text-gray-700">Total Siswa</h3>
                                <div className="text-4xl font-bold text-blue-600">{stats.total_siswa}</div>
                            </div>
                            <div className="rounded-lg border-2 bg-gradient-to-br from-green-50 to-green-100 p-4 text-center">
                                <h3 className="mb-2 text-sm font-semibold text-gray-700">Tepat Waktu</h3>
                                <div className="text-4xl font-bold text-green-600">{stats.tepat_waktu}</div>
                            </div>
                            <div className="rounded-lg border-2 bg-gradient-to-br from-yellow-50 to-yellow-100 p-4 text-center">
                                <h3 className="mb-2 text-sm font-semibold text-gray-700">Terlambat</h3>
                                <div className="text-4xl font-bold text-yellow-600">{stats.terlambat}</div>
                            </div>
                            <div className="rounded-lg border-2 bg-gradient-to-br from-red-50 to-red-100 p-4 text-center">
                                <h3 className="mb-2 text-sm font-semibold text-gray-700">Belum Bayar</h3>
                                <div className="text-4xl font-bold text-red-600">{stats.belum_bayar}</div>
                            </div>
                        </div>

                        {/* Prediction Statistics */}
                        <div className="rounded-lg border-l-4 border-purple-600 bg-purple-50 p-4">
                            <h2 className="mb-3 text-xl font-bold text-purple-600">📈 Statistik Prediksi KNN</h2>
                            <div className="grid grid-cols-4 gap-4">
                                <div>
                                    <strong className="text-sm text-gray-700">Akan Tepat Waktu:</strong>
                                    <p className="text-2xl font-bold text-green-600">{prediksi_stats.akan_tepat_waktu}</p>
                                    <p className="text-xs text-gray-500">siswa</p>
                                </div>
                                <div>
                                    <strong className="text-sm text-gray-700">Akan Terlambat:</strong>
                                    <p className="text-2xl font-bold text-orange-600">{prediksi_stats.akan_terlambat}</p>
                                    <p className="text-xs text-gray-500">siswa</p>
                                </div>
                                <div>
                                    <strong className="text-sm text-gray-700">Risiko Tidak Bayar:</strong>
                                    <p className="text-2xl font-bold text-red-600">{prediksi_stats.akan_tidak_bayar}</p>
                                    <p className="text-xs text-gray-500">siswa</p>
                                </div>
                                <div>
                                    <strong className="text-sm text-gray-700">Akurasi Prediksi:</strong>
                                    <p className="text-2xl font-bold text-blue-600">{prediksi_stats.akurasi_prediksi.toFixed(2)}%</p>
                                    <p className="text-xs text-gray-500">confidence</p>
                                </div>
                            </div>
                        </div>

                        {/* Data Table */}
                        <div className="overflow-hidden rounded-lg border">
                            <table className="w-full border-collapse text-sm">
                                <thead>
                                    <tr className="bg-purple-600 text-white">
                                        <th className="border p-2 text-left">No</th>
                                        <th className="border p-2 text-left">Nama Siswa</th>
                                        <th className="border p-2 text-left">Kelas</th>
                                        <th className="border p-2 text-left">Periode</th>
                                        <th className="border p-2 text-right">Jumlah SPP</th>
                                        <th className="border p-2 text-center">Status Bayar</th>
                                        <th className="border p-2 text-center">Prediksi KNN</th>
                                        <th className="border p-2 text-center">Terlambat</th>
                                        <th className="border p-2 text-center">Avg Delay</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {pembayaranSPP.map((pembayaran, index) => (
                                        <tr key={index} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                                            <td className="border p-2">{index + 1}</td>
                                            <td className="border p-2 font-medium">{pembayaran.siswa_nama}</td>
                                            <td className="border p-2">{pembayaran.kelas}</td>
                                            <td className="border p-2">{pembayaran.bulan} {pembayaran.tahun}</td>
                                            <td className="border p-2 text-right">
                                                Rp {pembayaran.jumlah_spp.toLocaleString('id-ID')}
                                            </td>
                                            <td className="border p-2 text-center">
                                                {getStatusBadge(pembayaran.status_bayar)}
                                            </td>
                                            <td className="border p-2 text-center">
                                                {getPredictionBadge(pembayaran.prediksi_status, pembayaran.confidence_score)}
                                            </td>
                                            <td className="border p-2 text-center">
                                                <span className={pembayaran.jumlah_terlambat_sebelumnya > 3 ? 'font-bold text-red-600' : ''}>
                                                    {pembayaran.jumlah_terlambat_sebelumnya}x
                                                </span>
                                            </td>
                                            <td className="border p-2 text-center">
                                                <span className={pembayaran.rata_rata_keterlambatan > 7 ? 'font-bold text-red-600' : ''}>
                                                    {pembayaran.rata_rata_keterlambatan.toFixed(1)} hari
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Footer */}
                        <div className="border-t-2 border-gray-300 pt-4 text-center">
                            <p className="font-semibold text-gray-700">
                                Laporan Prediksi Pembayaran SPP - SMP Penida
                            </p>
                            <p className="text-xs text-gray-500">
                                Dokumen ini digenerate secara otomatis oleh sistem prediksi KNN
                            </p>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Print Styles */}
            <style>{`
                @media print {
                    .no-print {
                        display: none !important;
                    }
                    body {
                        print-color-adjust: exact;
                        -webkit-print-color-adjust: exact;
                    }
                    .print-content {
                        box-shadow: none !important;
                        margin: 0 !important;
                        max-width: 100% !important;
                    }
                }
            `}</style>
        </AppLayout>
    );
}