import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import AppLayout from '@/layouts/app-layout';
import { BreadcrumbItem, PageProps } from '@/types';
import { Head, usePage } from '@inertiajs/react';
import {
    Activity,
    AlertCircle,
    ArrowUpRight,
    BarChart4,
    BookOpen,
    CalendarDays,
    CheckCircle2,
    Clock,
    CreditCard,
    Lightbulb,
    School,
    Target,
    TrendingUp,
    Users,
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import DashboardGuruWaliSection from './DashboardGuruWaliSection';
import SiswaPaymentSection from './SiswaPaymentSection';

interface PembayaranHistory {
    periode: string;
    bulan: string;
    tahun: string;
    bulan_display: string;
    status_bayar: 'lunas' | 'bayar_terlambat' | 'tepat_waktu' | 'terlambat' | 'belum_bayar';
    tanggal_bayar: string | null;
    jumlah_dibayar: number;
    sisa_pembayaran: number;
}

// Interface untuk statistik status
interface StatusStats {
    aktif: number;
    tidak_aktif: number;
    lulus: number;
    pindah: number;
}

// Interface untuk statistik gender
interface GenderStats {
    laki_laki: number;
    perempuan: number;
}

// Interface untuk statistik SPP
interface SppStats {
    lunas: number;
    belum_bayar: number;
    total_siswa: number;
}

// Interface untuk periode pembayaran
interface PeriodePembayaran {
    bulan: string;
    tahun: number;
    value: string;
}

// Interface untuk data semua siswa (Kepala Sekolah)
interface SemuaSiswaData {
    total: number;
    statusStats: StatusStats;
    genderStats: GenderStats;
    sppStats: SppStats;
    daftarSiswa: SiswaData[];
    periodePembayaran: PeriodePembayaran[];
}

// Update DashboardProps interface - tambahkan setelah chartData:
interface DashboardProps extends PageProps {
    dashboardData?: {
        siswaWali: boolean | {
            total: number;
            statusStats: StatusStats;
            genderStats: GenderStats;
            sppStats: SppStats;
            daftarSiswa: SiswaData[];
            periodePembayaran: PeriodePembayaran[];
        };
        pembayaranTerbaru: 
            | {
                status: string;
                periode: string;
                jumlah: string;
                jatuh_tempo?: string;
            }
            | false
            | null
            | undefined;
        sppStats: any;
        prediksiPembayaran: any;
        
        // Data untuk Kepala Sekolah (semua siswa)
        semuaSiswa?: SemuaSiswaData;
        
        // Admin data
        totalUsers?: number;
        totalGuru?: number;
        evaluasiAktif?: number;
        evaluasiSelesai?: number;
        recentActivities?: Array<{
            type: string;
            message: string;
            time: string;
            icon: string;
        }>;
        
        // Guru data
        hasilEvaluasi?: number;
        rataRataNilai?: number;
        areaImprovement?: Array<{
            name: string;
            percentage: number;
            suggestion: string;
        }>;
        
        // Siswa data
        kelasSaya?: Array<{
            id: number;
            kelas: {
                id: number;
                nama: string;
                tahun_akademik: string;
            };
        }>;
        guruUntukEvaluasi?: Array<{
            id: number;
            nama_guru: string;
            mata_pelajaran: string;
            status_evaluasi: string;
        }>;
        statusPembayaran?: boolean;
        
        // Kepala Sekolah data
        rekomendasi?: number;
        guruPerhatian?: Array<{
            name: string;
            mata_pelajaran: string;
            nilai: number;
        }>;
        
        // Chart data
        chartData?: {
            perbandinganGuru?: Array<{ name: string; nilai: number }>;
            trendEvaluasi?: Array<{ bulan: string; nilai: number }>;
            trendNilai?: Array<{ bulan: string; nilai: number }>;
            kriteriaEvaluasi?: Array<{ name: string; nilai: number }>;
            evaluasiDistribution?: Array<{ name: string; value: number }>;
        };
    };
    auth: {
        user: {
            id: number;
            name: string;
            email: string;
            email_verified_at: string | null;
            created_at: string;
            updated_at: string;
            roles: { name: string }[];
        };
    };
}
// Modern color palette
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
    slate: '#64748b',
};

const CHART_COLORS = [COLORS.primary, COLORS.secondary, COLORS.accent, COLORS.purple, COLORS.pink];
// Update function signature untuk DashboardKepalaSekolahSection:
function DashboardKepalaSekolahSection({ 
    semuaSiswa, 
    chartData 
}: { 
    semuaSiswa: SemuaSiswaData | undefined; 
    chartData?: any;
}) {
    if (!semuaSiswa) return null;

    return (
        <div className="space-y-8">
            {/* Stats Grid untuk Semua Siswa */}
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                <Card className="group relative overflow-hidden border-0 bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-xl transition-all duration-300 hover:scale-105 hover:shadow-2xl">
                    <CardContent className="p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-blue-100">Total Siswa</p>
                                <p className="text-3xl font-bold">{semuaSiswa.total}</p>
                            </div>
                            <div className="rounded-full bg-white/20 p-3">
                                <Users className="h-6 w-6" />
                            </div>
                        </div>
                        <div className="mt-4 flex items-center text-xs text-blue-100">
                            <ArrowUpRight className="mr-1 h-3 w-3" />
                            Semua siswa aktif di sekolah
                        </div>
                    </CardContent>
                </Card>

                <Card className="group relative overflow-hidden border-0 bg-gradient-to-br from-emerald-500 to-emerald-600 text-white shadow-xl transition-all duration-300 hover:scale-105 hover:shadow-2xl">
                    <CardContent className="p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-emerald-100">Pembayaran Lunas</p>
                                <p className="text-3xl font-bold">{semuaSiswa.sppStats.lunas}</p>
                            </div>
                            <div className="rounded-full bg-white/20 p-3">
                                <CheckCircle2 className="h-6 w-6" />
                            </div>
                        </div>
                        <div className="mt-4 flex items-center text-xs text-emerald-100">
                            <Target className="mr-1 h-3 w-3" />
                            {((semuaSiswa.sppStats.lunas / semuaSiswa.total) * 100).toFixed(1)}% dari total siswa
                        </div>
                    </CardContent>
                </Card>

                <Card className="group relative overflow-hidden border-0 bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-xl transition-all duration-300 hover:scale-105 hover:shadow-2xl">
                    <CardContent className="p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-amber-100">Belum Bayar</p>
                                <p className="text-3xl font-bold">{semuaSiswa.sppStats.belum_bayar}</p>
                            </div>
                            <div className="rounded-full bg-white/20 p-3">
                                <AlertCircle className="h-6 w-6" />
                            </div>
                        </div>
                        <div className="mt-4 flex items-center text-xs text-amber-100">
                            <Clock className="mr-1 h-3 w-3" />
                            Perlu penanganan administrasi
                        </div>
                    </CardContent>
                </Card>

                <Card className="group relative overflow-hidden border-0 bg-gradient-to-br from-purple-500 to-purple-600 text-white shadow-xl transition-all duration-300 hover:scale-105 hover:shadow-2xl">
                    <CardContent className="p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-purple-100">Siswa Aktif</p>
                                <p className="text-3xl font-bold">{semuaSiswa.statusStats.aktif}</p>
                            </div>
                            <div className="rounded-full bg-white/20 p-3">
                                <School className="h-6 w-6" />
                            </div>
                        </div>
                        <div className="mt-4 flex items-center text-xs text-purple-100">
                            <Activity className="mr-1 h-3 w-3" />
                            Sedang aktif belajar
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Charts Section */}
            <div className="grid gap-8 lg:grid-cols-2">
                {/* Distribusi Status Pembayaran */}
                <Card className="border-0 shadow-xl">
                    <CardHeader className="border-b bg-gradient-to-r from-slate-50 to-gray-50">
                        <CardTitle className="flex items-center gap-3 text-lg">
                            <div className="rounded-lg bg-green-100 p-2">
                                <CreditCard className="h-5 w-5 text-green-600" />
                            </div>
                            Status Pembayaran SPP
                        </CardTitle>
                        <CardDescription>Distribusi status pembayaran semua siswa</CardDescription>
                    </CardHeader>
                    <CardContent className="p-6">
                        <ResponsiveContainer width="100%" height={300}>
                            <BarChart
                                data={[
                                    { name: 'Lunas', value: semuaSiswa.sppStats.lunas, fill: COLORS.secondary },
                                    { name: 'Belum Bayar', value: semuaSiswa.sppStats.belum_bayar, fill: COLORS.accent },
                                ]}
                            >
                                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                                <XAxis dataKey="name" />
                                <YAxis />
                                <Tooltip />
                                <Bar dataKey="value" radius={[6, 6, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>

                {/* Distribusi Gender */}
                <Card className="border-0 shadow-xl">
                    <CardHeader className="border-b bg-gradient-to-r from-slate-50 to-gray-50">
                        <CardTitle className="flex items-center gap-3 text-lg">
                            <div className="rounded-lg bg-blue-100 p-2">
                                <Users className="h-5 w-5 text-blue-600" />
                            </div>
                            Distribusi Gender Siswa
                        </CardTitle>
                        <CardDescription>Perbandingan jumlah siswa laki-laki dan perempuan</CardDescription>
                    </CardHeader>
                    <CardContent className="p-6">
                        <ResponsiveContainer width="100%" height={300}>
                            <BarChart
                                data={[
                                    { name: 'Laki-laki', value: semuaSiswa.genderStats.laki_laki, fill: COLORS.primary },
                                    { name: 'Perempuan', value: semuaSiswa.genderStats.perempuan, fill: COLORS.pink },
                                ]}
                            >
                                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                                <XAxis dataKey="name" />
                                <YAxis />
                                <Tooltip />
                                <Bar dataKey="value" radius={[6, 6, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>
            </div>

            {/* Daftar Semua Siswa */}
            <Card className="border-0 shadow-xl">
                <CardHeader className="border-b bg-gradient-to-r from-slate-50 to-gray-50">
                    <CardTitle className="flex items-center gap-3 text-lg">
                        <div className="rounded-lg bg-indigo-100 p-2">
                            <BookOpen className="h-5 w-5 text-indigo-600" />
                        </div>
                        Daftar Semua Siswa
                    </CardTitle>
                    <CardDescription>Data lengkap semua siswa beserta status pembayaran</CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium tracking-wider text-gray-500 uppercase">Nama Siswa</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium tracking-wider text-gray-500 uppercase">NIS</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium tracking-wider text-gray-500 uppercase">Kelas</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium tracking-wider text-gray-500 uppercase">Status</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium tracking-wider text-gray-500 uppercase">Pembayaran</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium tracking-wider text-gray-500 uppercase">
                                        No. Telp Orang Tua
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200 bg-white">
                                {semuaSiswa.daftarSiswa.map((siswa) => (
                                    <tr key={siswa.id} className="hover:bg-gray-50">
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="flex items-center">
                                                <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-blue-100">
                                                    <Users className="h-5 w-5 text-blue-600" />
                                                </div>
                                                <div className="ml-4">
                                                    <div className="text-sm font-medium text-gray-900">{siswa.nama}</div>
                                                    <div className="text-sm text-gray-500">
                                                        {siswa.jenis_kelamin === 'L' ? 'Laki-laki' : 'Perempuan'}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-sm whitespace-nowrap text-gray-900">{siswa.nis}</td>
                                        <td className="px-6 py-4 text-sm whitespace-nowrap text-gray-900">{siswa.kelas}</td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <Badge
                                                className={
                                                    siswa.status === 'aktif'
                                                        ? 'bg-green-100 text-green-800'
                                                        : siswa.status === 'tidak_aktif'
                                                          ? 'bg-red-100 text-red-800'
                                                          : siswa.status === 'lulus'
                                                            ? 'bg-blue-100 text-blue-800'
                                                            : 'bg-gray-100 text-gray-800'
                                                }
                                            >
                                                {siswa.status === 'aktif'
                                                    ? 'Aktif'
                                                    : siswa.status === 'tidak_aktif'
                                                      ? 'Tidak Aktif'
                                                      : siswa.status === 'lulus'
                                                        ? 'Lulus'
                                                        : 'Pindah'}
                                            </Badge>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <Badge
                                                className={
                                                    siswa.status_pembayaran_bulan_ini === 'lunas'
                                                        ? 'bg-green-100 text-green-800'
                                                        : siswa.status_pembayaran_bulan_ini === 'bayar_terlambat'
                                                          ? 'bg-yellow-100 text-yellow-800'
                                                          : siswa.status_pembayaran_bulan_ini === 'tepat_waktu'
                                                            ? 'bg-blue-100 text-blue-800'
                                                            : 'bg-red-100 text-red-800'
                                                }
                                            >
                                                {siswa.status_pembayaran_bulan_ini === 'lunas'
                                                    ? 'Lunas'
                                                    : siswa.status_pembayaran_bulan_ini === 'bayar_terlambat'
                                                      ? 'Terlambat'
                                                      : siswa.status_pembayaran_bulan_ini === 'tepat_waktu'
                                                        ? 'Tepat Waktu'
                                                        : 'Belum Bayar'}
                                            </Badge>
                                        </td>
                                        <td className="px-6 py-4 text-sm whitespace-nowrap text-gray-900">{siswa.no_telp_orang_tua || '-'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}

export default function Dashboard() {
    const { dashboardData, auth } = usePage<DashboardProps>().props;
    const roles = auth?.user?.roles?.map((role: { name: string }) => role.name) || [];

    const isAdmin = roles.includes('admin');
    const isKepalaSekolah = roles.includes('kepala_sekolah');
    const isGuru = roles.includes('guru');
    const isSiswa = roles.includes('siswa');

    const breadcrumbs: BreadcrumbItem[] = [
        {
            title: 'Dashboard',
            href: '/dashboard',
        },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Dashboard" />

            {/* Modern Hero Section */}
            <div className="relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-blue-600 via-purple-600 to-indigo-800"></div>
                <div className="absolute inset-0 bg-black/20"></div>
                <div className="relative px-6 py-16">
                    <div className="mx-auto max-w-7xl">
                        <div className="text-center">
                            <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl md:text-6xl">Selamat Datang, {auth.user.name}</h1>
                            <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-blue-100">
                                {isAdmin && 'Kelola dan pantau evaluasi guru dengan dashboard yang komprehensif dan real-time'}
                                {isKepalaSekolah && 'Pantau perkembangan semua siswa dan status pembayaran SPP secara keseluruhan'}
                                {isGuru && 'Lihat hasil evaluasi dan tingkatkan pengembangan diri dengan insight yang mendalam'}
                                {isSiswa && 'Berkontribusi untuk peningkatan kualitas pengajaran melalui evaluasi yang objektif'}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            <div className="mx-auto max-w-7xl px-6 py-8">
                {/* Dashboard Admin */}
                {isAdmin && dashboardData && (
                    <>
                        {/* Stats Grid untuk SPP */}
                        <div className="mb-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                            <Card className="group relative overflow-hidden border-0 bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-xl transition-all duration-300 hover:scale-105 hover:shadow-2xl">
                                <CardContent className="p-6">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="text-sm font-medium text-blue-100">Total Pengguna</p>
                                            <p className="text-3xl font-bold">{dashboardData.totalUsers}</p>
                                        </div>
                                        <div className="rounded-full bg-white/20 p-3">
                                            <Users className="h-6 w-6" />
                                        </div>
                                    </div>
                                    <div className="mt-4 flex items-center text-xs text-blue-100">
                                        <ArrowUpRight className="mr-1 h-3 w-3" />
                                        Pengguna aktif dalam sistem
                                    </div>
                                </CardContent>
                            </Card>

                            <Card className="group relative overflow-hidden border-0 bg-gradient-to-br from-emerald-500 to-emerald-600 text-white shadow-xl transition-all duration-300 hover:scale-105 hover:shadow-2xl">
                                <CardContent className="p-6">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="text-sm font-medium text-emerald-100">Pembayaran Lunas</p>
                                            <p className="text-3xl font-bold">{dashboardData.sppStats?.total_lunas || 0}</p>
                                        </div>
                                        <div className="rounded-full bg-white/20 p-3">
                                            <CheckCircle2 className="h-6 w-6" />
                                        </div>
                                    </div>
                                    <div className="mt-4 flex items-center text-xs text-emerald-100">
                                        <Target className="mr-1 h-3 w-3" />
                                        Siswa yang sudah lunas
                                    </div>
                                </CardContent>
                            </Card>

                            <Card className="group relative overflow-hidden border-0 bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-xl transition-all duration-300 hover:scale-105 hover:shadow-2xl">
                                <CardContent className="p-6">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="text-sm font-medium text-amber-100">Belum Bayar</p>
                                            <p className="text-3xl font-bold">{dashboardData.sppStats?.total_belum_bayar || 0}</p>
                                        </div>
                                        <div className="rounded-full bg-white/20 p-3">
                                            <AlertCircle className="h-6 w-6" />
                                        </div>
                                    </div>
                                    <div className="mt-4 flex items-center text-xs text-amber-100">
                                        <Clock className="mr-1 h-3 w-3" />
                                        Perlu penanganan
                                    </div>
                                </CardContent>
                            </Card>

                            <Card className="group relative overflow-hidden border-0 bg-gradient-to-br from-red-500 to-red-600 text-white shadow-xl transition-all duration-300 hover:scale-105 hover:shadow-2xl">
                                <CardContent className="p-6">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="text-sm font-medium text-red-100">Prediksi Berisiko</p>
                                            <p className="text-3xl font-bold">{dashboardData.sppStats?.total_berisiko || 0}</p>
                                        </div>
                                        <div className="rounded-full bg-white/20 p-3">
                                            <TrendingUp className="h-6 w-6" />
                                        </div>
                                    </div>
                                    <div className="mt-4 flex items-center text-xs text-red-100">
                                        <AlertCircle className="mr-1 h-3 w-3" />
                                        Berdasarkan ML model
                                    </div>
                                </CardContent>
                            </Card>
                        </div>

                        {/* Statistik Prediksi Per Kelas */}
                        <div className="mb-8">
                            <Card className="border-0 shadow-xl">
                                <CardHeader className="border-b bg-gradient-to-r from-slate-50 to-gray-50">
                                    <CardTitle className="flex items-center gap-3 text-lg">
                                        <div className="rounded-lg bg-indigo-100 p-2">
                                            <BarChart4 className="h-5 w-5 text-indigo-600" />
                                        </div>
                                        Statistik Prediksi Risiko Per Kelas
                                    </CardTitle>
                                    <CardDescription>Distribusi kategori risiko pembayaran berdasarkan kelas</CardDescription>
                                </CardHeader>
                                <CardContent className="p-6">
                                    <ResponsiveContainer width="100%" height={350}>
                                        <BarChart data={dashboardData.prediksiPembayaran?.statistikPerKelas || []}>
                                            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                                            <XAxis dataKey="kelas" fontSize={12} />
                                            <YAxis fontSize={12} />
                                            <Tooltip
                                                contentStyle={{
                                                    backgroundColor: '#fff',
                                                    borderRadius: '12px',
                                                    border: 'none',
                                                    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
                                                }}
                                            />
                                            <Bar dataKey="tinggi" fill={COLORS.red} name="Risiko Tinggi" radius={[6, 6, 0, 0]} />
                                            <Bar dataKey="sedang" fill={COLORS.accent} name="Risiko Sedang" radius={[6, 6, 0, 0]} />
                                            <Bar dataKey="rendah" fill={COLORS.secondary} name="Risiko Rendah" radius={[6, 6, 0, 0]} />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </CardContent>
                            </Card>
                        </div>

                        {/* Siswa Berisiko dan Riwayat Pembayaran */}
                        <div className="mb-8 grid gap-8 lg:grid-cols-2">
                            <Card className="border-0 shadow-xl">
                                <CardHeader className="border-b bg-gradient-to-r from-slate-50 to-gray-50">
                                    <CardTitle className="flex items-center gap-3 text-lg">
                                        <div className="rounded-lg bg-red-100 p-2">
                                            <AlertCircle className="h-5 w-5 text-red-600" />
                                        </div>
                                        Siswa dengan Risiko Tinggi
                                    </CardTitle>
                                    <CardDescription>Top 10 siswa yang memerlukan perhatian</CardDescription>
                                </CardHeader>
                                <CardContent className="p-0">
                                    <div className="max-h-96 divide-y divide-gray-100 overflow-y-auto">
                                        {dashboardData.prediksiPembayaran?.siswaRisiko?.map(
                                            (siswa: { nama: string; kelas: string; alasan: string; kategori_risiko: string }, index: number) => (
                                                <div key={index} className="flex items-center justify-between p-4 hover:bg-gray-50">
                                                    <div className="flex flex-1 items-center gap-3">
                                                        <div
                                                            className={`rounded-full p-2 ${
                                                                siswa.kategori_risiko === 'tinggi'
                                                                    ? 'bg-red-100'
                                                                    : siswa.kategori_risiko === 'sedang'
                                                                      ? 'bg-yellow-100'
                                                                      : 'bg-green-100'
                                                            }`}
                                                        >
                                                            <Users
                                                                className={`h-4 w-4 ${
                                                                    siswa.kategori_risiko === 'tinggi'
                                                                        ? 'text-red-600'
                                                                        : siswa.kategori_risiko === 'sedang'
                                                                          ? 'text-yellow-600'
                                                                          : 'text-green-600'
                                                                }`}
                                                            />
                                                        </div>
                                                        <div className="flex-1">
                                                            <p className="font-medium text-gray-900">{siswa.nama}</p>
                                                            <p className="text-xs text-gray-500">{siswa.kelas}</p>
                                                            <p className="mt-1 text-xs text-gray-400">{siswa.alasan}</p>
                                                        </div>
                                                    </div>
                                                    <Badge
                                                        className={`${
                                                            siswa.kategori_risiko === 'tinggi'
                                                                ? 'bg-red-100 text-red-700'
                                                                : siswa.kategori_risiko === 'sedang'
                                                                  ? 'bg-yellow-100 text-yellow-700'
                                                                  : 'bg-green-100 text-green-700'
                                                        }`}
                                                    >
                                                        {siswa.kategori_risiko.charAt(0).toUpperCase() + siswa.kategori_risiko.slice(1)}
                                                    </Badge>
                                                </div>
                                            ),
                                        )}
                                    </div>
                                </CardContent>
                            </Card>

                            <Card className="border-0 shadow-xl">
                                <CardHeader className="border-b bg-gradient-to-r from-slate-50 to-gray-50">
                                    <CardTitle className="flex items-center gap-3 text-lg">
                                        <div className="rounded-lg bg-purple-100 p-2">
                                            <CreditCard className="h-5 w-5 text-purple-600" />
                                        </div>
                                        Riwayat Pembayaran Terkini
                                    </CardTitle>
                                    <CardDescription>10 transaksi pembayaran terbaru</CardDescription>
                                </CardHeader>
                                <CardContent className="p-0">
                                    <div className="max-h-96 divide-y divide-gray-100 overflow-y-auto">
                                        {dashboardData.prediksiPembayaran?.riwayatPembayaran?.map(
                                            (
                                                item: {
                                                    nama: string;
                                                    kelas: string;
                                                    periode: string;
                                                    terakhir_bayar: string;
                                                    tunggakan: string;
                                                    status: string;
                                                },
                                                index: number,
                                            ) => (
                                                <div key={index} className="flex items-center justify-between p-4 hover:bg-gray-50">
                                                    <div className="flex flex-1 items-center gap-3">
                                                        <div
                                                            className={`rounded-full p-2 ${
                                                                item.status === 'lunas'
                                                                    ? 'bg-green-100'
                                                                    : item.status === 'terlambat'
                                                                      ? 'bg-yellow-100'
                                                                      : 'bg-red-100'
                                                            }`}
                                                        >
                                                            <CreditCard
                                                                className={`h-4 w-4 ${
                                                                    item.status === 'lunas'
                                                                        ? 'text-green-600'
                                                                        : item.status === 'terlambat'
                                                                          ? 'text-yellow-600'
                                                                          : 'text-red-600'
                                                                }`}
                                                            />
                                                        </div>
                                                        <div className="flex-1">
                                                            <p className="font-medium text-gray-900">{item.nama}</p>
                                                            <p className="text-xs text-gray-500">
                                                                {item.kelas} • {item.periode}
                                                            </p>
                                                            <p className="mt-1 text-xs text-gray-400">
                                                                Terakhir: {item.terakhir_bayar} • Tunggakan: {item.tunggakan}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <Badge
                                                        className={`${
                                                            item.status === 'lunas'
                                                                ? 'bg-green-100 text-green-700'
                                                                : item.status === 'terlambat'
                                                                  ? 'bg-yellow-100 text-yellow-700'
                                                                  : 'bg-red-100 text-red-700'
                                                        }`}
                                                    >
                                                        {item.status === 'lunas'
                                                            ? 'Lunas'
                                                            : item.status === 'terlambat'
                                                              ? 'Terlambat'
                                                              : 'Belum Bayar'}
                                                    </Badge>
                                                </div>
                                            ),
                                        )}
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    </>
                )}

                {/* Dashboard Kepala Sekolah */}
                {isKepalaSekolah && dashboardData && (
                    <DashboardKepalaSekolahSection semuaSiswa={dashboardData.semuaSiswa} chartData={dashboardData.chartData} />
                )}

                {/* Dashboard Guru */}
                {isGuru && dashboardData && (
                    <>
                        {dashboardData.siswaWali &&
                            typeof dashboardData.siswaWali === 'object' &&
                            'total' in dashboardData.siswaWali &&
                            dashboardData.siswaWali.total > 0 && (
                                <DashboardGuruWaliSection siswaWali={dashboardData.siswaWali} chartData={dashboardData.chartData} />
                            )}
                    </>
                )}

                {/* Dashboard Siswa */}
                {isSiswa && dashboardData && (
                    <>
                        {/* Jika Belum Bayar - Tampilkan Info Access Restricted */}
                        {dashboardData.statusPembayaran === false ? (
                            <div className="grid gap-8">
                                <Card className="overflow-hidden border-0 shadow-2xl">
                                    <div className="bg-gradient-to-r from-red-500 to-red-600 p-6">
                                        <div className="flex items-center gap-4 text-white">
                                            <div className="rounded-full bg-white/20 p-4">
                                                <CreditCard className="h-8 w-8" />
                                            </div>
                                            <div>
                                                <h2 className="text-2xl font-bold">Akses Terbatas</h2>
                                                <p className="text-red-100">Silakan selesaikan pembayaran untuk akses penuh</p>
                                            </div>
                                        </div>
                                    </div>
                                    <CardContent className="p-8">
                                        <div className="space-y-6">
                                            <div className="rounded-lg border-2 border-red-200 bg-red-50 p-6">
                                                <div className="flex items-start gap-4">
                                                    <div className="rounded-full bg-red-100 p-3">
                                                        <AlertCircle className="h-6 w-6 text-red-600" />
                                                    </div>
                                                    <div className="flex-1">
                                                        <h3 className="text-lg font-semibold text-red-900">Pembayaran Diperlukan</h3>
                                                        <p className="mt-2 text-red-700">
                                                            Untuk mengakses fitur sistem lainnya, mohon segera menyelesaikan pembayaran SPP Anda.
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="grid gap-4 sm:grid-cols-2">
                                                <div className="rounded-lg border bg-white p-6 shadow-sm">
                                                    <div className="mb-3 flex items-center gap-3">
                                                        <div className="rounded-lg bg-blue-100 p-2">
                                                            <Users className="h-5 w-5 text-blue-600" />
                                                        </div>
                                                        <h4 className="font-semibold text-gray-900">Nama Siswa</h4>
                                                    </div>
                                                    <p className="text-lg font-medium text-gray-700">{auth.user.name}</p>
                                                </div>

                                                <div className="rounded-lg border bg-white p-6 shadow-sm">
                                                    <div className="mb-3 flex items-center gap-3">
                                                        <div className="rounded-lg bg-purple-100 p-2">
                                                            <School className="h-5 w-5 text-purple-600" />
                                                        </div>
                                                        <h4 className="font-semibold text-gray-900">Kelas</h4>
                                                    </div>
                                                    <p className="text-lg font-medium text-gray-700">
                                                        {dashboardData.kelasSaya?.[0]?.kelas.nama || 'Belum ada kelas'}
                                                    </p>
                                                </div>

                                                <div className="rounded-lg border bg-white p-6 shadow-sm">
                                                    <div className="mb-3 flex items-center gap-3">
                                                        <div className="rounded-lg bg-red-100 p-2">
                                                            <Clock className="h-5 w-5 text-red-600" />
                                                        </div>
                                                        <h4 className="font-semibold text-gray-900">Status</h4>
                                                    </div>
                                                    <Badge className="bg-red-600 px-3 py-1 text-sm text-white hover:bg-red-700">Belum Lunas</Badge>
                                                </div>

                                                <div className="rounded-lg border bg-white p-6 shadow-sm">
                                                    <div className="mb-3 flex items-center gap-3">
                                                        <div className="rounded-lg bg-amber-100 p-2">
                                                            <CalendarDays className="h-5 w-5 text-amber-600" />
                                                        </div>
                                                        <h4 className="font-semibold text-gray-900">Tahun Akademik</h4>
                                                    </div>
                                                    <p className="text-lg font-medium text-gray-700">
                                                        {dashboardData.kelasSaya?.[0]?.kelas.tahun_akademik || '-'}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="rounded-lg border-2 border-blue-200 bg-blue-50 p-6">
                                                <div className="flex items-start gap-4">
                                                    <div className="rounded-full bg-blue-100 p-3">
                                                        <Lightbulb className="h-6 w-6 text-blue-600" />
                                                    </div>
                                                    <div className="flex-1">
                                                        <h3 className="mb-2 text-lg font-semibold text-blue-900">Langkah Selanjutnya</h3>
                                                        <ul className="space-y-2 text-blue-800">
                                                            <li className="flex items-start gap-2">
                                                                <CheckCircle2 className="mt-0.5 h-5 w-5 flex-shrink-0 text-blue-600" />
                                                                <span>Hubungi bagian administrasi untuk informasi tagihan</span>
                                                            </li>
                                                            <li className="flex items-start gap-2">
                                                                <CheckCircle2 className="mt-0.5 h-5 w-5 flex-shrink-0 text-blue-600" />
                                                                <span>Lakukan pembayaran sesuai nominal dan metode yang ditentukan</span>
                                                            </li>
                                                            <li className="flex items-start gap-2">
                                                                <CheckCircle2 className="mt-0.5 h-5 w-5 flex-shrink-0 text-blue-600" />
                                                                <span>Konfirmasi pembayaran ke admin untuk aktivasi akun</span>
                                                            </li>
                                                        </ul>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="rounded-lg bg-gradient-to-r from-indigo-500 to-purple-600 p-6 text-white">
                                                <div className="flex items-center justify-between">
                                                    <div>
                                                        <h3 className="mb-1 text-lg font-semibold">Butuh Bantuan?</h3>
                                                        <p className="text-indigo-100">
                                                            Hubungi administrator di{' '}
                                                            <a
                                                                href={`https://wa.me/6281324160264?text=Halo%20Admin%2C%20saya%20${encodeURIComponent(auth.user.name)}%20membutuhkan%20bantuan%20mengenai%20pembayaran%20SPP`}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="font-medium text-white underline hover:text-indigo-200"
                                                            >
                                                                WhatsApp
                                                            </a>
                                                        </p>
                                                    </div>
                                                    <div className="rounded-full bg-white/20 p-3">
                                                        <Users className="h-6 w-6" />
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            </div>
                        ) : (
                            <>
                                {/* Grafik Pembayaran SPP - DITAMPILKAN JIKA SUDAH BAYAR */}
                                <SiswaPaymentSection dashboardData={dashboardData} auth={auth} />
                            </>
                        )}
                    </>
                )}
            </div>
        </AppLayout>
    );
}
