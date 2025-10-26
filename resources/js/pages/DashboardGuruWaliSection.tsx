import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, GraduationCap, CheckCircle2, AlertCircle, UserCheck, BookOpen, Filter, Calendar } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

const COLORS = {
    primary: '#3b82f6',
    secondary: '#10b981',
    accent: '#f59e0b',
    purple: '#8b5cf6',
    pink: '#ec4899',
    indigo: '#6366f1',
    emerald: '#059669',
    orange: '#f97316',
    red: '#ef4444',
    slate: '#64748b'
};

const PIE_COLORS = [COLORS.primary, COLORS.pink, COLORS.secondary, COLORS.accent, COLORS.red];

interface PembayaranHistory {
    periode: string;
    bulan: string;
    tahun: number;
    bulan_display: string;
    status_bayar: string;
    tanggal_bayar: string | null;
    jumlah_dibayar: number;
    sisa_pembayaran: number;
}

interface Siswa {
    id: number;
    nama: string;
    nis: string;
    jenis_kelamin: string;
    kelas: string;
    status: string;
    status_pembayaran_bulan_ini: string;
    no_telp_orang_tua: string;
    alamat: string;
    pembayaran_history: PembayaranHistory[];
}

interface SiswaWaliData {
    total: number;
    statusStats: {
        aktif: number;
        tidak_aktif: number;
        lulus: number;
        pindah: number;
    };
    genderStats: {
        laki_laki: number;
        perempuan: number;
    };
    sppStats: {
        lunas: number;
        belum_bayar: number;
        total_siswa: number;
    };
    daftarSiswa: Siswa[];
    periodePembayaran: Array<{
        bulan: string;
        tahun: number;
        value: string;
    }>;
}

interface ChartData {
    genderDistribution?: Array<{ name: string; value: number }>;
    statusDistribution?: Array<{ name: string; value: number }>;
    pembayaranPerSiswa?: Array<{ status: string; jumlah: number }>;
}

interface Props {
    siswaWali?: SiswaWaliData;
    chartData?: ChartData;
}

export default function DashboardGuruWaliSection({ siswaWali, chartData }: Props) {
    const [selectedPeriode, setSelectedPeriode] = useState<string>('all');
    const [filterStatus, setFilterStatus] = useState<string>('all');

    if (!siswaWali || siswaWali.total === 0) {
        return (
            <div className="mb-8">
                <Card className="border-0 shadow-xl">
                    <CardContent className="p-8 text-center">
                        <div className="rounded-full bg-gray-100 p-4 inline-block mb-4">
                            <Users className="h-12 w-12 text-gray-400" />
                        </div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">Belum Ada Siswa Wali</h3>
                        <p className="text-gray-500">Anda belum ditugaskan sebagai wali kelas untuk siswa manapun.</p>
                    </CardContent>
                </Card>
            </div>
        );
    }

    const getStatusBadge = (status: string) => {
        const statusMap: Record<string, string> = {
            'aktif': 'bg-green-100 text-green-800',
            'tidak_aktif': 'bg-red-100 text-red-800',
            'lulus': 'bg-blue-100 text-blue-800',
            'pindah': 'bg-yellow-100 text-yellow-800',
        };
        return statusMap[status] || 'bg-gray-100 text-gray-800';
    };

    const getPembayaranBadge = (status: string) => {
        const statusMap: Record<string, string> = {
            'lunas': 'bg-green-100 text-green-700',
            'tepat_waktu': 'bg-green-100 text-green-700',
            'belum_bayar': 'bg-red-100 text-red-700',
            'terlambat': 'bg-yellow-100 text-yellow-700',
        };
        return statusMap[status] || 'bg-gray-100 text-gray-700';
    };

    const getStatusPembayaranText = (status: string) => {
        const statusMap: Record<string, string> = {
            'lunas': 'Lunas',
            'tepat_waktu': 'Tepat Waktu',
            'belum_bayar': 'Belum Bayar',
            'terlambat': 'Terlambat',
        };
        return statusMap[status] || status;
    };

    // Filter siswa berdasarkan periode dan status
   // Filter siswa berdasarkan periode dan status
    const filteredSiswa = siswaWali.daftarSiswa.filter(siswa => {
        // Filter status siswa
        if (filterStatus !== 'all' && siswa.status !== filterStatus) {
            return false;
        }

        // Filter periode pembayaran
        if (selectedPeriode !== 'all') {
            const pembayaran = siswa.pembayaran_history.find(p => p.periode === selectedPeriode);
            // Tampilkan siswa yang lunas, tepat_waktu, ATAU terlambat (karena sudah bayar meskipun terlambat)
            return pembayaran && (
                pembayaran.status_bayar === 'lunas' || 
                pembayaran.status_bayar === 'tepat_waktu' ||
                pembayaran.status_bayar === 'terlambat'
            );
        }

        return true;
    });

    return (
        <div className="mb-8 space-y-8">
            {/* Header Section */}
            <div className="rounded-lg bg-gradient-to-r from-indigo-50 to-purple-50 p-6 border border-indigo-100">
                <div className="flex items-center gap-4">
                    <div className="rounded-full bg-indigo-100 p-4">
                        <UserCheck className="h-8 w-8 text-indigo-600" />
                    </div>
                    <div>
                        <h2 className="text-2xl font-bold text-indigo-900">Data Siswa Wali Kelas</h2>
                        <p className="text-indigo-700 mt-1">Pantau perkembangan siswa yang Anda wali</p>
                    </div>
                </div>
            </div>

            {/* Stats Grid */}
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                <Card className="group relative overflow-hidden border-0 bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-xl transition-all duration-300 hover:shadow-2xl hover:scale-105">
                    <CardContent className="p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-blue-100 text-sm font-medium">Total Siswa Wali</p>
                                <p className="text-3xl font-bold">{siswaWali.total}</p>
                            </div>
                            <div className="rounded-full bg-white/20 p-3">
                                <Users className="h-6 w-6" />
                            </div>
                        </div>
                        <div className="mt-4 flex items-center text-xs text-blue-100">
                            <GraduationCap className="mr-1 h-3 w-3" />
                            Siswa di bawah bimbingan Anda
                        </div>
                    </CardContent>
                </Card>

                <Card className="group relative overflow-hidden border-0 bg-gradient-to-br from-green-500 to-emerald-600 text-white shadow-xl transition-all duration-300 hover:shadow-2xl hover:scale-105">
                    <CardContent className="p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-green-100 text-sm font-medium">Siswa Aktif</p>
                                <p className="text-3xl font-bold">{siswaWali.statusStats.aktif}</p>
                            </div>
                            <div className="rounded-full bg-white/20 p-3">
                                <CheckCircle2 className="h-6 w-6" />
                            </div>
                        </div>
                        <div className="mt-4 flex items-center text-xs text-green-100">
                            <BookOpen className="mr-1 h-3 w-3" />
                            Siswa dengan status aktif
                        </div>
                    </CardContent>
                </Card>

                <Card className="group relative overflow-hidden border-0 bg-gradient-to-br from-emerald-500 to-green-600 text-white shadow-xl transition-all duration-300 hover:shadow-2xl hover:scale-105">
                    <CardContent className="p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-emerald-100 text-sm font-medium">SPP Lunas (Bulan Ini)</p>
                                <p className="text-3xl font-bold">{siswaWali.sppStats.lunas}</p>
                            </div>
                            <div className="rounded-full bg-white/20 p-3">
                                <CheckCircle2 className="h-6 w-6" />
                            </div>
                        </div>
                        <div className="mt-4 flex items-center text-xs text-emerald-100">
                            <Users className="mr-1 h-3 w-3" />
                            Siswa yang sudah lunas
                        </div>
                    </CardContent>
                </Card>

                <Card className="group relative overflow-hidden border-0 bg-gradient-to-br from-red-500 to-red-600 text-white shadow-xl transition-all duration-300 hover:shadow-2xl hover:scale-105">
                    <CardContent className="p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-red-100 text-sm font-medium">Belum Bayar (Bulan Ini)</p>
                                <p className="text-3xl font-bold">{siswaWali.sppStats.belum_bayar}</p>
                            </div>
                            <div className="rounded-full bg-white/20 p-3">
                                <AlertCircle className="h-6 w-6" />
                            </div>
                        </div>
                        <div className="mt-4 flex items-center text-xs text-red-100">
                            <AlertCircle className="mr-1 h-3 w-3" />
                            Perlu tindak lanjut
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Charts Grid */}
            <div className="grid gap-8 lg:grid-cols-3">
                {/* Gender Distribution */}
                <Card className="border-0 shadow-xl">
                    <CardHeader className="border-b bg-gradient-to-r from-slate-50 to-gray-50">
                        <CardTitle className="flex items-center gap-3 text-lg">
                            <div className="rounded-lg bg-blue-100 p-2">
                                <Users className="h-5 w-5 text-blue-600" />
                            </div>
                            Distribusi Gender
                        </CardTitle>
                        <CardDescription>Perbandingan siswa laki-laki dan perempuan</CardDescription>
                    </CardHeader>
                    <CardContent className="p-6">
                        <ResponsiveContainer width="100%" height={250}>
                            <PieChart>
                                <Pie
                                    data={chartData?.genderDistribution || []}
                                    cx="50%"
                                    cy="50%"
                                    labelLine={false}
                                    label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                                    outerRadius={80}
                                    fill="#8884d8"
                                    dataKey="value"
                                >
                                    {chartData?.genderDistribution?.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip />
                            </PieChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>

                {/* Status Distribution */}
                <Card className="border-0 shadow-xl">
                    <CardHeader className="border-b bg-gradient-to-r from-slate-50 to-gray-50">
                        <CardTitle className="flex items-center gap-3 text-lg">
                            <div className="rounded-lg bg-purple-100 p-2">
                                <GraduationCap className="h-5 w-5 text-purple-600" />
                            </div>
                            Status Siswa
                        </CardTitle>
                        <CardDescription>Distribusi status siswa</CardDescription>
                    </CardHeader>
                    <CardContent className="p-6">
                        <ResponsiveContainer width="100%" height={250}>
                            <BarChart data={chartData?.statusDistribution || []}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                                <XAxis dataKey="name" fontSize={12} />
                                <YAxis fontSize={12} />
                                <Tooltip />
                                <Bar dataKey="value" fill={COLORS.purple} radius={[6, 6, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>

                {/* Pembayaran Distribution */}
                <Card className="border-0 shadow-xl">
                    <CardHeader className="border-b bg-gradient-to-r from-slate-50 to-gray-50">
                        <CardTitle className="flex items-center gap-3 text-lg">
                            <div className="rounded-lg bg-green-100 p-2">
                                <CheckCircle2 className="h-5 w-5 text-green-600" />
                            </div>
                            Status Pembayaran
                        </CardTitle>
                        <CardDescription>Status SPP siswa wali (Bulan Ini)</CardDescription>
                    </CardHeader>
                    <CardContent className="p-6">
                        <ResponsiveContainer width="100%" height={250}>
                            <BarChart data={chartData?.pembayaranPerSiswa || []}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                                <XAxis dataKey="status" fontSize={12} />
                                <YAxis fontSize={12} />
                                <Tooltip />
                                <Bar dataKey="jumlah" radius={[6, 6, 0, 0]}>
                                    {chartData?.pembayaranPerSiswa?.map((entry, index) => (
                                        <Cell 
                                            key={`cell-${index}`} 
                                            fill={
                                                entry.status === 'Lunas' ? COLORS.secondary : 
                                                entry.status === 'Belum Bayar' ? COLORS.red : 
                                                COLORS.accent
                                            } 
                                        />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>
            </div>

            {/* Daftar Siswa dengan Filter */}
            <Card className="border-0 shadow-xl">
                <CardHeader className="border-b bg-gradient-to-r from-slate-50 to-gray-50">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <div className="rounded-lg bg-indigo-100 p-2">
                                <Users className="h-5 w-5 text-indigo-600" />
                            </div>
                            <div>
                                <CardTitle className="text-lg">Daftar Siswa Wali Kelas</CardTitle>
                                <CardDescription>Detail lengkap siswa yang Anda wali dengan riwayat pembayaran</CardDescription>
                            </div>
                        </div>
                        
                        {/* Filters */}
                        <div className="flex flex-wrap gap-3">
                            <div className="flex items-center gap-2">
                                <Filter className="h-4 w-4 text-gray-500" />
                                <select
                                    value={filterStatus}
                                    onChange={(e) => setFilterStatus(e.target.value)}
                                    className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                >
                                    <option value="all">Semua Status</option>
                                    <option value="aktif">Aktif</option>
                                    <option value="tidak_aktif">Tidak Aktif</option>
                                    <option value="lulus">Lulus</option>
                                    <option value="pindah">Pindah</option>
                                </select>
                            </div>
                            
                            <div className="flex items-center gap-2">
                                <Calendar className="h-4 w-4 text-gray-500" />
                                <select
                                    value={selectedPeriode}
                                    onChange={(e) => setSelectedPeriode(e.target.value)}
                                    className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                >
                                    <option value="all">Semua Periode</option>
                                    {siswaWali.periodePembayaran?.map((periode) => (
                                        <option key={periode.value} value={periode.value}>
                                            {periode.bulan} {periode.tahun}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    {filteredSiswa.length === 0 ? (
                        <div className="p-8 text-center">
                            <div className="rounded-full bg-gray-100 p-4 inline-block mb-4">
                                <Users className="h-8 w-8 text-gray-400" />
                            </div>
                            <p className="text-gray-500">Tidak ada siswa yang sesuai dengan filter</p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-gray-50 border-b">
                                    <tr>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            Siswa
                                        </th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            NIS
                                        </th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            Kelas
                                        </th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            Status
                                        </th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            Riwayat Pembayaran (6 Bulan)
                                        </th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            Kontak Ortu
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200">
                                    {filteredSiswa.map((siswa) => (
                                        <tr key={siswa.id} className="hover:bg-gray-50 transition-colors">
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="flex items-center">
                                                    <div className={`rounded-full p-2 ${
                                                        siswa.jenis_kelamin === 'L' ? 'bg-blue-100' : 'bg-pink-100'
                                                    }`}>
                                                        <GraduationCap className={`h-4 w-4 ${
                                                            siswa.jenis_kelamin === 'L' ? 'text-blue-600' : 'text-pink-600'
                                                        }`} />
                                                    </div>
                                                    <div className="ml-3">
                                                        <p className="text-sm font-medium text-gray-900">{siswa.nama}</p>
                                                        <p className="text-xs text-gray-500">{siswa.jenis_kelamin === 'L' ? 'Laki-laki' : 'Perempuan'}</p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <p className="text-sm text-gray-900 font-mono">{siswa.nis}</p>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <Badge variant="outline" className="bg-indigo-50 text-indigo-700">
                                                    {siswa.kelas}
                                                </Badge>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <Badge className={getStatusBadge(siswa.status)}>
                                                    {siswa.status.charAt(0).toUpperCase() + siswa.status.slice(1).replace('_', ' ')}
                                                </Badge>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex flex-wrap gap-2">
                                                    {siswa.pembayaran_history.map((pembayaran, idx) => (
                                                        <div 
                                                            key={idx}
                                                            className="group relative"
                                                        >
                                                            <div className={`w-12 h-12 rounded-lg flex items-center justify-center text-xs font-medium transition-all cursor-pointer ${
                                                                pembayaran.status_bayar === 'lunas' || pembayaran.status_bayar === 'tepat_waktu'
                                                                    ? 'bg-green-100 text-green-700 hover:bg-green-200' 
                                                                    : pembayaran.status_bayar === 'terlambat'
                                                                    ? 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200'
                                                                    : 'bg-red-100 text-red-700 hover:bg-red-200'
                                                            }`}>
                                                                {pembayaran.status_bayar === 'lunas' || pembayaran.status_bayar === 'tepat_waktu' || pembayaran.status_bayar === 'terlambat' ? '✓' : '✗'}
                                                            </div>
                                                            
                                                            {/* Tooltip */}
                                                            <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 hidden group-hover:block z-[9999]">
                                                                <div className="bg-gray-900 text-white text-xs rounded-lg p-3 shadow-2xl whitespace-nowrap">
                                                                    <p className="font-semibold mb-1.5 text-white">{pembayaran.bulan_display}</p>
                                                                    <div className="space-y-0.5 text-gray-200">
                                                                        <p>Status: <span className="font-medium text-white">{getStatusPembayaranText(pembayaran.status_bayar)}</span></p>
                                                                        {pembayaran.tanggal_bayar && (
                                                                            <p>Dibayar: <span className="font-medium text-white">{pembayaran.tanggal_bayar}</span></p>
                                                                        )}
                                                                        {(pembayaran.status_bayar === 'lunas' || pembayaran.status_bayar === 'tepat_waktu' || pembayaran.status_bayar === 'terlambat') && (
                                                                            <p>Jumlah: <span className="font-medium text-white">Rp {pembayaran.jumlah_dibayar.toLocaleString('id-ID')}</span></p>
                                                                        )}
                                                                    </div>
                                                                    <div className="absolute top-full left-1/2 transform -translate-x-1/2">
                                                                        <div className="border-[6px] border-transparent border-t-gray-900"></div>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                            
                                                            <p className="text-xs text-center mt-1 text-gray-600">
                                                                {pembayaran.bulan.substring(0, 3)}
                                                            </p>
                                                        </div>
                                                    ))}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <a 
                                                    href={`https://wa.me/${siswa.no_telp_orang_tua.replace(/^0/, '62')}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="text-sm text-blue-600 hover:text-blue-800 hover:underline flex items-center gap-1"
                                                >
                                                    <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                                                        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
                                                    </svg>
                                                    {siswa.no_telp_orang_tua}
                                                </a>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                    
                    {/* Summary */}
                    <div className="border-t bg-gray-50 px-6 py-4">
                        <div className="flex items-center justify-between text-sm">
                            <p className="text-gray-600">
                                Menampilkan <span className="font-semibold text-gray-900">{filteredSiswa.length}</span> dari{' '}
                                <span className="font-semibold text-gray-900">{siswaWali.total}</span> siswa
                            </p>
                            <div className="flex items-center gap-4 text-xs">
                                <div className="flex items-center gap-2">
                                    <div className="w-4 h-4 rounded bg-green-100"></div>
                                    <span className="text-gray-600">Lunas/Tepat Waktu</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <div className="w-4 h-4 rounded bg-yellow-100"></div>
                                    <span className="text-gray-600">Terlambat</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <div className="w-4 h-4 rounded bg-red-100"></div>
                                    <span className="text-gray-600">Belum Bayar</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}