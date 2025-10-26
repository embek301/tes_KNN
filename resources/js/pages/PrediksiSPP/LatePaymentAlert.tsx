import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

import { 
    AlertTriangle, 
    TrendingDown, 
    Users, 
    DollarSign,
    Clock,
    Phone,
    Mail,
    Eye
} from 'lucide-react';

interface LatePayment {
    id: number;
    siswa_id: number;
    siswa_nama: string;
    kelas: string;
    jumlah_spp: number;
    tanggal_jatuh_tempo: string;
    prediksi_status: 'terlambat' | 'tidak_bayar';
    confidence_score: number;
    jumlah_terlambat_sebelumnya: number;
    rata_rata_keterlambatan: number;
    hari_tersisa: number;
    no_telp?: string;
    email?: string;

}

interface AlertStats {
    total_siswa_berisiko: number;
    total_tagihan_berisiko: number;
    akan_terlambat: number;
    berisiko_tidak_bayar: number;
    bulan: string;
    tahun: number;
}

interface LatePaymentAlertProps {
    latePayments: LatePayment[];
    alertStats: AlertStats;
    onViewDetail?: (payment: LatePayment) => void;
}

export default function LatePaymentAlert({ 
    latePayments = [], 
    alertStats,
    onViewDetail 
}: LatePaymentAlertProps) {
    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
        return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
    };

    const getRiskBadge = (prediksi: string, confidence: number) => {
        const confidenceText = `${(confidence * 100).toFixed(0)}%`;
        
        if (prediksi === 'tidak_bayar') {
            return (
                <Badge className="bg-red-100 text-red-800 border-red-300">
                    <AlertTriangle className="h-3 w-3 mr-1" />
                    Risiko Tinggi ({confidenceText})
                </Badge>
            );
        }
        return (
            <Badge className="bg-orange-100 text-orange-800 border-orange-300">
                <Clock className="h-3 w-3 mr-1" />
                Akan Terlambat ({confidenceText})
            </Badge>
        );
    };

    const getDaysLeftColor = (days: number) => {
        if (days < 0) return 'text-red-600 font-bold';
        if (days <= 3) return 'text-red-500 font-semibold';
        if (days <= 7) return 'text-orange-500 font-medium';
        return 'text-yellow-600';
    };

    const getDaysLeftText = (days: number) => {
        if (days < 0) return `${Math.abs(days)} hari terlambat`;
        if (days === 0) return 'Jatuh tempo hari ini';
        return `${days} hari lagi`;
    };

    if (latePayments.length === 0) {
        return (
            <Card className="border-green-200 bg-green-50">
                <CardContent className="p-6">
                    <div className="flex items-center gap-3">
                        <div className="rounded-full bg-green-100 p-3">
                            <svg 
                                className="h-6 w-6 text-green-600" 
                                fill="none" 
                                stroke="currentColor" 
                                viewBox="0 0 24 24"
                            >
                                <path 
                                    strokeLinecap="round" 
                                    strokeLinejoin="round" 
                                    strokeWidth={2} 
                                    d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" 
                                />
                            </svg>
                        </div>
                        <div>
                            <h3 className="font-semibold text-green-800">Semua Aman!</h3>
                            <p className="text-sm text-green-600">
                                Tidak ada siswa yang diprediksi terlambat bulan ini
                            </p>
                        </div>
                    </div>
                </CardContent>
            </Card>
        );
    }

    return (
        <div className="space-y-4">
            <Alert className="border-red-200 bg-red-50">
                <AlertTriangle className="h-5 w-5 text-red-600" />
                <AlertTitle className="text-red-800 font-bold">
                    Peringatan Pembayaran Bulan {alertStats.bulan} {alertStats.tahun}
                </AlertTitle>
                <AlertDescription className="text-red-700">
                    Terdapat {alertStats.total_siswa_berisiko} siswa yang diprediksi akan terlambat atau tidak membayar SPP
                </AlertDescription>
            </Alert>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card className="border-red-200 bg-red-50">
                    <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-xs font-medium text-red-600">Total Berisiko</p>
                                <h3 className="text-2xl font-bold text-red-800">
                                    {alertStats.total_siswa_berisiko}
                                </h3>
                            </div>
                            <div className="rounded-full bg-red-100 p-2">
                                <Users className="h-5 w-5 text-red-600" />
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-orange-200 bg-orange-50">
                    <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-xs font-medium text-orange-600">Akan Terlambat</p>
                                <h3 className="text-2xl font-bold text-orange-800">
                                    {alertStats.akan_terlambat}
                                </h3>
                            </div>
                            <div className="rounded-full bg-orange-100 p-2">
                                <Clock className="h-5 w-5 text-orange-600" />
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-rose-200 bg-rose-50">
                    <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-xs font-medium text-rose-600">Risiko Tidak Bayar</p>
                                <h3 className="text-2xl font-bold text-rose-800">
                                    {alertStats.berisiko_tidak_bayar}
                                </h3>
                            </div>
                            <div className="rounded-full bg-rose-100 p-2">
                                <TrendingDown className="h-5 w-5 text-rose-600" />
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-amber-200 bg-amber-50">
                    <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-xs font-medium text-amber-600">Total Tagihan</p>
                                <h3 className="text-lg font-bold text-amber-800">
                                    Rp {alertStats.total_tagihan_berisiko.toLocaleString('id-ID')}
                                </h3>
                            </div>
                            <div className="rounded-full bg-amber-100 p-2">
                                <DollarSign className="h-5 w-5 text-amber-600" />
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <AlertTriangle className="h-5 w-5 text-red-600" />
                        Daftar Siswa Berisiko
                    </CardTitle>
                    <CardDescription>
                        Siswa yang diprediksi akan terlambat atau tidak membayar SPP bulan ini
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="space-y-3">
                        {latePayments.map((payment) => (
                            <div 
                                key={payment.id}
                                className="border rounded-lg p-4 hover:bg-gray-50 transition-colors"
                            >
                                <div className="flex items-start justify-between">
                                    <div className="flex-1">
                                        <div className="flex items-center gap-3 mb-2">
                                            <h4 className="font-semibold text-gray-900">
                                                {payment.siswa_nama}
                                            </h4>
                                            <Badge variant="outline" className="text-xs">
                                                {payment.kelas}
                                            </Badge>
                                            {getRiskBadge(payment.prediksi_status, payment.confidence_score)}
                                        </div>
                                        
                                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                                            <div>
                                                <p className="text-gray-500 text-xs">Jumlah SPP</p>
                                                <p className="font-medium text-green-700">
                                                    Rp {payment.jumlah_spp.toLocaleString('id-ID')}
                                                </p>
                                            </div>
                                            
                                            <div>
                                                <p className="text-gray-500 text-xs">Jatuh Tempo</p>
                                                <p className="font-medium">
                                                    {formatDate(payment.tanggal_jatuh_tempo)}
                                                </p>
                                                <p className={`text-xs ${getDaysLeftColor(payment.hari_tersisa)}`}>
                                                    {getDaysLeftText(payment.hari_tersisa)}
                                                </p>
                                            </div>
                                            
                                            <div>
                                                <p className="text-gray-500 text-xs">Riwayat Terlambat</p>
                                                <p className={`font-medium ${payment.jumlah_terlambat_sebelumnya > 3 ? 'text-red-600' : 'text-gray-700'}`}>
                                                    {payment.jumlah_terlambat_sebelumnya}x
                                                </p>
                                            </div>
                                            
                                            <div>
                                                <p className="text-gray-500 text-xs">Avg Keterlambatan</p>
                                                <p className={`font-medium ${payment.rata_rata_keterlambatan > 7 ? 'text-red-600' : 'text-gray-700'}`}>
                                                    {Number(payment.rata_rata_keterlambatan || 0).toFixed(2)}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="mt-3 flex gap-2">
                                            <Button 
                                                size="sm" 
                                                variant="outline"
                                                className="text-xs"
                                                onClick={() => onViewDetail?.(payment)}
                                            >
                                                <Eye className="h-3 w-3 mr-1" />
                                                Lihat Detail
                                            </Button>
                                            <Button
  size="sm"
  variant="outline"
  className="text-xs text-blue-600 hover:text-blue-700"
  asChild
>
  <a
    href={`https://wa.me/${payment.no_telp?.replace(/^0/, '62')}?text=${encodeURIComponent(
      `Halo, ini pengingat pembayaran SPP untuk ${payment.siswa_nama}.`
    )}`}
    target="_blank"
    rel="noopener noreferrer"
  >
    <Phone className="h-3 w-3 mr-1" />
    Hubungi
  </a>
</Button>

<Button
  size="sm"
  variant="outline"
  className="text-xs text-green-600 hover:text-green-700"
  asChild
>
  <a
    href={`https://wa.me/${payment.no_telp?.replace(/^0/, '62')}?text=${encodeURIComponent(
      `Yth. Orang Tua/Wali ${payment.siswa_nama},\n\n` +
      `Kami informasikan bahwa pembayaran SPP sebesar Rp ${payment.jumlah_spp.toLocaleString('id-ID')} ` +
      `untuk bulan ${alertStats.bulan} ${alertStats.tahun} sudah ${payment.hari_tersisa < 0 ? 'terlambat' : 'mendekati jatuh tempo'}.\n` +
      `Mohon segera melakukan pelunasan agar tidak terjadi denda atau gangguan proses belajar.\n\n` +
      `Terima kasih.`
    )}`}
    target="_blank"
    rel="noopener noreferrer"
  >
    <Mail className="h-3 w-3 mr-1" />
    Kirim Reminder
  </a>
</Button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </CardContent>
            </Card>

            <Card className="border-blue-200 bg-blue-50">
                <CardHeader>
                    <CardTitle className="text-blue-800 text-sm">Rekomendasi Tindakan</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm text-blue-700">
                    <div className="flex items-start gap-2">
                        <div className="rounded-full bg-blue-100 p-1 mt-0.5">
                            <svg className="h-3 w-3" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                            </svg>
                        </div>
                        <p>Segera hubungi orang tua siswa dengan risiko tinggi untuk konfirmasi pembayaran</p>
                    </div>
                    <div className="flex items-start gap-2">
                        <div className="rounded-full bg-blue-100 p-1 mt-0.5">
                            <svg className="h-3 w-3" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                            </svg>
                        </div>
                        <p>Kirim pengingat pembayaran via WhatsApp atau email 3 hari sebelum jatuh tempo</p>
                    </div>
                    <div className="flex items-start gap-2">
                        <div className="rounded-full bg-blue-100 p-1 mt-0.5">
                            <svg className="h-3 w-3" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                            </svg>
                        </div>
                        <p>Tawarkan opsi cicilan atau keringanan bagi siswa dengan kesulitan finansial</p>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}