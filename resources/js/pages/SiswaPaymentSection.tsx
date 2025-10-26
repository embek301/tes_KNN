// File: resources/js/Pages/dashboard/SiswaPaymentSection.jsx

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { 
    BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, 
    CartesianGrid, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer 
} from 'recharts';
import { CreditCard, TrendingUp, Calendar, AlertCircle, CheckCircle2, Clock } from 'lucide-react';

const COLORS = {
    lunas: '#10b981',
    terlambat: '#f59e0b',
    belum_bayar: '#ef4444',
    primary: '#3b82f6',
};

export default function SiswaPaymentSection({ dashboardData, auth }) {
    if (!dashboardData?.pembayaranHistory) return null;

    const {
        totalLunas = 0,
        totalTerlambat = 0,
        totalBelumBayar = 0,
        totalTunggakan = 0,
        rataRataTerlambat = 0,
        pembayaranHistory = [],
        kelasSaya = [],
        chartData = {}
    } = dashboardData;

    // Format data untuk pie chart
    const statusChartData = [
        { name: 'Lunas', value: totalLunas, fill: COLORS.lunas },
        { name: 'Terlambat', value: totalTerlambat, fill: COLORS.terlambat },
        { name: 'Belum Bayar', value: totalBelumBayar, fill: COLORS.belum_bayar }
    ].filter(item => item.value > 0);

    // Format data untuk trend line chart
    const trendData = pembayaranHistory.map(item => ({
        bulan: item.bulan,
        terlambat: item.terlambat,
        status: item.status
    }));

    const getStatusBadgeClass = (status) => {
        switch(status) {
            case 'lunas':
            case 'tepat_waktu':
                return 'bg-green-100 text-green-800';
            case 'terlambat':
            case 'bayar_terlambat':
                return 'bg-yellow-100 text-yellow-800';
            case 'belum_bayar':
                return 'bg-red-100 text-red-800';
            default:
                return 'bg-gray-100 text-gray-800';
        }
    };

    const getStatusLabel = (status) => {
        switch(status) {
            case 'lunas':
            case 'tepat_waktu':
                return 'Lunas';
            case 'terlambat':
            case 'bayar_terlambat':
                return 'Terlambat';
            case 'belum_bayar':
                return 'Belum Bayar';
            default:
                return status;
        }
    };

    return (
        <div className="space-y-8">
            {/* Alert jika ada tunggakan */}
            {totalTunggakan > 0 && (
                <Alert className="border-0 bg-gradient-to-r from-red-500 to-red-600 text-white shadow-xl">
                    <AlertCircle className="h-5 w-5" />
                    <AlertTitle className="text-white font-semibold text-lg">Perhatian: Ada Tunggakan Pembayaran</AlertTitle>
                    <AlertDescription className="text-red-50">
                        <div className="mt-2">
                            <p className="font-bold text-lg">Rp {totalTunggakan.toLocaleString('id-ID')}</p>
                            <p className="text-sm mt-1">Segera lakukan pembayaran untuk menghindari masalah administrasi</p>
                        </div>
                    </AlertDescription>
                </Alert>
            )}

            {/* Stats Grid */}
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                <Card className="group relative overflow-hidden border-0 bg-gradient-to-br from-green-500 to-emerald-600 text-white shadow-xl transition-all duration-300 hover:shadow-2xl hover:scale-105">
                    <CardContent className="p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-green-100 text-sm font-medium">Pembayaran Lunas</p>
                                <p className="text-3xl font-bold">{totalLunas}</p>
                            </div>
                            <div className="rounded-full bg-white/20 p-3">
                                <CheckCircle2 className="h-6 w-6" />
                            </div>
                        </div>
                        <div className="mt-4 flex items-center text-xs text-green-100">
                            <TrendingUp className="mr-1 h-3 w-3" />
                            Bulan yang sudah terbayar
                        </div>
                    </CardContent>
                </Card>

                <Card className="group relative overflow-hidden border-0 bg-gradient-to-br from-yellow-500 to-amber-600 text-white shadow-xl transition-all duration-300 hover:shadow-2xl hover:scale-105">
                    <CardContent className="p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-yellow-100 text-sm font-medium">Pembayaran Terlambat</p>
                                <p className="text-3xl font-bold">{totalTerlambat}</p>
                            </div>
                            <div className="rounded-full bg-white/20 p-3">
                                <Clock className="h-6 w-6" />
                            </div>
                        </div>
                        <div className="mt-4 flex items-center text-xs text-yellow-100">
                            <Calendar className="mr-1 h-3 w-3" />
                            Rata-rata {rataRataTerlambat.toFixed(1)} hari
                        </div>
                    </CardContent>
                </Card>

                <Card className="group relative overflow-hidden border-0 bg-gradient-to-br from-red-500 to-rose-600 text-white shadow-xl transition-all duration-300 hover:shadow-2xl hover:scale-105">
                    <CardContent className="p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-red-100 text-sm font-medium">Belum Dibayar</p>
                                <p className="text-3xl font-bold">{totalBelumBayar}</p>
                            </div>
                            <div className="rounded-full bg-white/20 p-3">
                                <AlertCircle className="h-6 w-6" />
                            </div>
                        </div>
                        <div className="mt-4 flex items-center text-xs text-red-100">
                            <Calendar className="mr-1 h-3 w-3" />
                            Bulan tertunggak
                        </div>
                    </CardContent>
                </Card>

                <Card className="group relative overflow-hidden border-0 bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-xl transition-all duration-300 hover:shadow-2xl hover:scale-105">
                    <CardContent className="p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-blue-100 text-sm font-medium">Total Tunggakan</p>
                                <p className="text-2xl font-bold">Rp {totalTunggakan.toLocaleString('id-ID')}</p>
                            </div>
                            <div className="rounded-full bg-white/20 p-3">
                                <CreditCard className="h-6 w-6" />
                            </div>
                        </div>
                        <div className="mt-4 flex items-center text-xs text-blue-100">
                            <AlertCircle className="mr-1 h-3 w-3" />
                            Total yang harus dibayar
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Charts Grid */}
            <div className="grid gap-8 lg:grid-cols-2">
                {/* Status Pembayaran Pie Chart */}
                <Card className="border-0 shadow-xl">
                    <CardHeader className="border-b bg-gradient-to-r from-slate-50 to-gray-50">
                        <CardTitle className="flex items-center gap-3 text-lg">
                            <div className="rounded-lg bg-purple-100 p-2">
                                <TrendingUp className="h-5 w-5 text-purple-600" />
                            </div>
                            Distribusi Status Pembayaran
                        </CardTitle>
                        <CardDescription>Persentase pembayaran 6 bulan terakhir</CardDescription>
                    </CardHeader>
                    <CardContent className="p-6">
                        <ResponsiveContainer width="100%" height={300}>
                            <PieChart>
                                <Pie
                                    data={statusChartData}
                                    cx="50%"
                                    cy="50%"
                                    labelLine={false}
                                    label={({ name, value }) => `${name}: ${value}`}
                                    outerRadius={100}
                                    fill="#8884d8"
                                    dataKey="value"
                                >
                                    {statusChartData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={entry.fill} />
                                    ))}
                                </Pie>
                                <Tooltip />
                            </PieChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>

                {/* Trend Keterlambatan */}
                <Card className="border-0 shadow-xl">
                    <CardHeader className="border-b bg-gradient-to-r from-slate-50 to-gray-50">
                        <CardTitle className="flex items-center gap-3 text-lg">
                            <div className="rounded-lg bg-amber-100 p-2">
                                <Calendar className="h-5 w-5 text-amber-600" />
                            </div>
                            Trend Keterlambatan Pembayaran
                        </CardTitle>
                        <CardDescription>Jumlah hari keterlambatan per bulan</CardDescription>
                    </CardHeader>
                    <CardContent className="p-6">
                        <ResponsiveContainer width="100%" height={300}>
                            <LineChart data={trendData}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                                <XAxis dataKey="bulan" />
                                <YAxis />
                                <Tooltip />
                                <Legend />
                                <Line 
                                    type="monotone" 
                                    dataKey="terlambat" 
                                    stroke={COLORS.terlambat}
                                    name="Hari Terlambat"
                                    strokeWidth={2}
                                    dot={{ fill: COLORS.terlambat, r: 4 }}
                                    activeDot={{ r: 6 }}
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>
            </div>

          
            

            {/* Informasi Siswa */}
            <Card className="border-0 shadow-xl bg-gradient-to-r from-blue-50 to-indigo-50">
                <CardContent className="p-6">
                    <div className="grid gap-6 md:grid-cols-3">
                        <div>
                            <p className="text-sm font-medium text-gray-600 mb-2">Nama Siswa</p>
                            <p className="text-lg font-semibold text-gray-900">{auth.user.name}</p>
                        </div>
                        <div>
                            <p className="text-sm font-medium text-gray-600 mb-2">Kelas</p>
                            <p className="text-lg font-semibold text-gray-900">
                                {kelasSaya?.[0]?.kelas.nama || 'Belum ada kelas'}
                            </p>
                        </div>
                        <div>
                            <p className="text-sm font-medium text-gray-600 mb-2">Tahun Akademik</p>
                            <p className="text-lg font-semibold text-gray-900">
                                {kelasSaya?.[0]?.kelas.tahun_akademik || '-'}
                            </p>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}