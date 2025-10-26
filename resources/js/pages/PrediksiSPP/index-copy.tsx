import { Head, router } from '@inertiajs/react';
import {
    ColumnDef,
    ColumnFiltersState,
    SortingState,
    VisibilityState,
    flexRender,
    getCoreRowModel,
    getFilteredRowModel,
    getPaginationRowModel,
    getSortedRowModel,
    useReactTable,
} from '@tanstack/react-table';
import { format, isBefore, isAfter } from 'date-fns';
import { useEffect, useMemo, useState } from 'react';
import { Toaster, toast } from 'sonner';

import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
    DropdownMenu,
    DropdownMenuCheckboxItem,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import AppLayout from '@/layouts/app-layout';
import { BreadcrumbItem, PageProps } from '@/types';
import {
    TrendingUp,
    TrendingDown,
    AlertTriangle,
    CheckCircle,
    Clock,
    MoreHorizontal,
    PlusCircle,
    CreditCard,
    Users,
    DollarSign,
    Calendar,
    Eye,
    BarChart3,
    Calculator,
} from 'lucide-react';
import LatePaymentAlert from './LatePaymentAlert';
import PrediksiSPPForm from './PrediksiSPPForm';

// Tipe untuk Data Pembayaran SPP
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

// Props untuk komponen Prediksi SPP
interface PrediksiSPPIndexProps extends PageProps {
    pembayaranSPP: PembayaranSPP[];
    stats: {
        total_siswa: number;
        tepat_waktu: number;
        terlambat: number;
        belum_bayar: number;
        total_tagihan: number;
        total_terbayar: number;
    };
    prediksi_stats: {
        akan_tepat_waktu: number;
        akan_terlambat: number;
        akan_tidak_bayar: number;
        akurasi_prediksi: number;
    };
    users?: Array<{ id: number; name: string; email: string; }>; // Tambahkan ini
    late_payment_alert?: Array<{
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
    }>;
    alert_stats?: {
        total_siswa_berisiko: number;
        total_tagihan_berisiko: number;
        akan_terlambat: number;
        berisiko_tidak_bayar: number;
        bulan: string;
        tahun: number;
    };
    message?: string;
    error?: string;
}
    

export default function PrediksiSPPIndex({
    pembayaranSPP = [],
    stats,
    prediksi_stats,
    users = [], // Tambahkan ini
    late_payment_alert = [], // Tambahkan ini
    alert_stats, // Tambahkan ini
    message,
    error,
}: PrediksiSPPIndexProps) {
    const pembayaranSPPData = Array.isArray(pembayaranSPP) ? pembayaranSPP : [];

    const [sorting, setSorting] = useState<SortingState>([]);
    const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
    const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
    const [rowSelection, setRowSelection] = useState({});

    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [isAlertDialogOpen, setIsAlertDialogOpen] = useState(false);
    const [activePembayaran, setActivePembayaran] = useState<PembayaranSPP | null>(null);
    const [dialogMode, setDialogMode] = useState<'create' | 'edit' | 'predict'>('create');

    const [searchQuery, setSearchQuery] = useState('');
    const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');

    // Implementasi debounce
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearchQuery(searchQuery);
        }, 300);

        return () => {
            clearTimeout(timer);
        };
    }, [searchQuery]);

    // Tampilkan notifikasi
    useEffect(() => {
        if (message) {
            toast.success(message);
        }
        if (error) {
            toast.error(error);
        }
    }, [message, error]);

    // Fungsi untuk menjalankan prediksi KNN
    const handleRunPrediction = () => {
        router.post(
            route('spp.run-prediction'),
            {},
            {
                onSuccess: () => {
                    toast.success('Prediksi KNN berhasil dijalankan untuk semua data!');
                },
                onError: (errors: any) => {
                    toast.error(errors.error || 'Terjadi kesalahan saat menjalankan prediksi');
                },
            }
        );
    };

    // Fungsi untuk membuka dialog tambah pembayaran
    const handleAddPembayaran = () => {
        setActivePembayaran(null);
        setDialogMode('create');
        setIsDialogOpen(true);
    };

    // Fungsi untuk membuka dialog edit pembayaran
    const handleEditPembayaran = (pembayaran: PembayaranSPP) => {
        setActivePembayaran(pembayaran);
        setDialogMode('edit');
        setIsDialogOpen(true);
    };

    // Fungsi untuk melihat detail prediksi
    const handleViewPrediction = (pembayaran: PembayaranSPP) => {
        setActivePembayaran(pembayaran);
        setDialogMode('predict');
        setIsDialogOpen(true);
    };

    // Fungsi untuk konfirmasi pembayaran dengan jumlah_dibayar
    const handleConfirmPayment = (pembayaran: PembayaranSPP) => {
        const tanggalBayar = new Date().toISOString().split('T')[0];
        const isLate = isAfter(new Date(), new Date(pembayaran.tanggal_jatuh_tempo));

        router.put(
            route('spp.confirm-payment', pembayaran.id),
            {
                tanggal_bayar: tanggalBayar,
                jumlah_dibayar: pembayaran.jumlah_spp,
                status_bayar: isLate ? 'terlambat' : 'tepat_waktu',
            },
            {
                onSuccess: () => {
                    toast.success(`Pembayaran SPP ${pembayaran.siswa_nama} berhasil dikonfirmasi`);
                },
                onError: (errors: any) => {
                    toast.error(errors.error || 'Terjadi kesalahan saat mengkonfirmasi pembayaran');
                },
            }
        );
    };

    // Fungsi untuk menghapus data pembayaran
    const handleDeleteConfirm = (pembayaran: PembayaranSPP) => {
        setActivePembayaran(pembayaran);
        setIsAlertDialogOpen(true);
    };

    const handleDelete = () => {
        if (activePembayaran) {
            router.delete(route('spp.destroy', activePembayaran.id), {
                onSuccess: () => {
                    toast.success(`Data pembayaran ${activePembayaran.siswa_nama} berhasil dihapus`);
                    setIsAlertDialogOpen(false);
                },
                onError: (errors: any) => {
                    toast.error(errors.error || 'Terjadi kesalahan saat menghapus data pembayaran');
                    setIsAlertDialogOpen(false);
                },
            });
        }
    };

    // Helper function untuk status pembayaran
    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'tepat_waktu':
                return <Badge className="bg-green-100 text-green-800">Tepat Waktu</Badge>;
            case 'terlambat':
                return <Badge className="bg-yellow-100 text-yellow-800">Terlambat</Badge>;
            case 'belum_bayar':
                return <Badge className="bg-red-100 text-red-800">Belum Bayar</Badge>;
            default:
                return <Badge variant="outline">Unknown</Badge>;
        }
    };

    // Helper function untuk prediksi badge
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

    // Filter data berdasarkan search query
    const filteredData = useMemo(() => {
        if (!debouncedSearchQuery) return pembayaranSPPData;

        const query = debouncedSearchQuery.toLowerCase().trim();

        return pembayaranSPPData.filter((pembayaran) => {
            return (
                pembayaran.siswa_nama?.toLowerCase().includes(query) ||
                pembayaran.kelas?.toLowerCase().includes(query) ||
                pembayaran.bulan?.toLowerCase().includes(query) ||
                pembayaran.status_bayar?.toLowerCase().includes(query) ||
                pembayaran.prediksi_status?.toLowerCase().includes(query)
            );
        });
    }, [pembayaranSPPData, debouncedSearchQuery]);

    // Definisi kolom untuk tabel
    const columns: ColumnDef<PembayaranSPP>[] = [
        {
            id: 'select',
            header: ({ table }) => (
                <Checkbox
                    checked={table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && 'indeterminate')}
                    onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
                    aria-label="Pilih semua"
                    className="translate-y-[2px]"
                />
            ),
            cell: ({ row }) => (
                <Checkbox
                    checked={row.getIsSelected()}
                    onCheckedChange={(value) => row.toggleSelected(!!value)}
                    aria-label="Pilih baris"
                    className="translate-y-[2px]"
                />
            ),
            enableSorting: false,
            enableHiding: false,
        },
        {
            accessorKey: 'siswa_nama',
            header: 'Nama Siswa',
            cell: ({ row }) => (
                <div>
                    <div className="font-medium">{row.getValue('siswa_nama')}</div>
                    <div className="text-sm text-gray-500">{row.original.kelas}</div>
                </div>
            ),
        },
        {
            accessorKey: 'periode',
            header: 'Periode',
            cell: ({ row }) => {
                const bulan = row.original.bulan;
                const tahun = row.original.tahun;
                return (
                    <div className="flex items-center">
                        <Calendar className="mr-1 h-4 w-4 text-gray-500" />
                        {bulan} {tahun}
                    </div>
                );
            },
        },
        {
            accessorKey: 'jumlah_spp',
            header: 'Jumlah SPP',
            cell: ({ row }) => {
                const amount = row.getValue('jumlah_spp') as number;
                return (
                    <div className="flex items-center font-medium">
                        <DollarSign className="mr-1 h-4 w-4 text-green-600" />
                        Rp {amount.toLocaleString('id-ID')}
                    </div>
                );
            },
        },
        {
            accessorKey: 'tanggal_jatuh_tempo',
            header: 'Jatuh Tempo',
            cell: ({ row }) => {
                const date = row.getValue('tanggal_jatuh_tempo') as string;
                const isOverdue = isBefore(new Date(date), new Date()) && row.original.status_bayar === 'belum_bayar';

                return (
                    <div className={`flex items-center ${isOverdue ? 'text-red-600' : ''}`}>
                        <Clock className="mr-1 h-4 w-4" />
                        {format(new Date(date), 'dd MMM yyyy')}
                        {isOverdue && <AlertTriangle className="ml-1 h-4 w-4" />}
                    </div>
                );
            },
        },
        {
            accessorKey: 'status_bayar',
            header: 'Status Bayar',
            cell: ({ row }) => {
                const status = row.getValue('status_bayar') as string;
                return getStatusBadge(status);
            },
        },
        {
            accessorKey: 'prediksi_status',
            header: 'Prediksi KNN',
            cell: ({ row }) => {
                const prediksi = row.original.prediksi_status;
                const confidence = row.original.confidence_score;
                return getPredictionBadge(prediksi, confidence);
            },
        },
        {
            accessorKey: 'faktor_risiko',
            header: 'Faktor Risiko',
            cell: ({ row }) => {
                const terlambat = row.original.jumlah_terlambat_sebelumnya;
                const avgDelay = row.original.rata_rata_keterlambatan;

                return (
                    <div className="space-y-1">
                        <div className="text-xs">
                            <span className="text-gray-500">Terlambat: </span>
                            <span className={terlambat > 3 ? 'text-red-600 font-medium' : 'text-gray-700'}>
                                {terlambat}x
                            </span>
                        </div>
                        <div className="text-xs">
                            <span className="text-gray-500">Avg: </span>
                            <span className={avgDelay > 7 ? 'text-red-600 font-medium' : 'text-gray-700'}>
                                {avgDelay.toFixed(1)} hari
                            </span>
                        </div>
                    </div>
                );
            },
        },
        {
            id: 'actions',
            cell: ({ row }) => {
                const pembayaran = row.original;
                const isBelumBayar = pembayaran.status_bayar === 'belum_bayar';
                const hasPrediction = pembayaran.prediksi_status !== undefined;

                return (
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                                <span className="sr-only">Buka menu</span>
                                <MoreHorizontal className="h-4 w-4" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-[180px]">
                            <DropdownMenuLabel className="flex items-center gap-2">
                                <MoreHorizontal className="h-4 w-4" />
                                Tindakan
                            </DropdownMenuLabel>
                            <DropdownMenuSeparator />

                            {hasPrediction && (
                                <DropdownMenuItem
                                    onClick={() => handleViewPrediction(pembayaran)}
                                    className="flex cursor-pointer items-center gap-2"
                                >
                                    <Eye className="h-4 w-4 text-blue-600" />
                                    Lihat Prediksi
                                </DropdownMenuItem>
                            )}

                            <DropdownMenuItem
                                onClick={() => handleEditPembayaran(pembayaran)}
                                className="flex cursor-pointer items-center gap-2"
                            >
                                <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    width="16"
                                    height="16"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    className="text-blue-600"
                                >
                                    <path d="M12 20h9"></path>
                                    <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
                                </svg>
                                Edit
                            </DropdownMenuItem>

                            {isBelumBayar && (
                                <DropdownMenuItem
                                    onClick={() => handleConfirmPayment(pembayaran)}
                                    className="flex cursor-pointer items-center gap-2"
                                >
                                    <CheckCircle className="h-4 w-4 text-green-600" />
                                    Konfirmasi Bayar
                                </DropdownMenuItem>
                            )}

                            <DropdownMenuSeparator />

                            <DropdownMenuItem
                                onClick={() => handleDeleteConfirm(pembayaran)}
                                className="flex cursor-pointer items-center gap-2 text-red-600"
                            >
                                <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    width="16"
                                    height="16"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <polyline points="3,6 5,6 21,6"></polyline>
                                    <path d="m19,6v14c0,1-1,2-2,2H7c-1,0-2-1-2-2V6m3,0V4c0-1,1-2,2-2h4c0,1,1,2,2h4v2"></path>
                                    <line x1="10" y1="11" x2="10" y2="17"></line>
                                    <line x1="14" y1="11" x2="14" y2="17"></line>
                                </svg>
                                Hapus
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                );
            },
        },
    ];

    // Konfigurasi tabel
    const table = useReactTable({
        data: filteredData,
        columns,
        onSortingChange: setSorting,
        onColumnFiltersChange: setColumnFilters,
        getCoreRowModel: getCoreRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
        getSortedRowModel: getSortedRowModel(),
        getFilteredRowModel: getFilteredRowModel(),
        onColumnVisibilityChange: setColumnVisibility,
        onRowSelectionChange: setRowSelection,
        state: {
            sorting,
            columnFilters,
            columnVisibility,
            rowSelection,
        },
    });

    // Breadcrumbs
    const breadcrumbs: BreadcrumbItem[] = [
        {
            title: 'Dashboard',
            href: route('dashboard'),
        },
        {
            title: 'Prediksi SPP',
            href: route('spp.index'),
        },
    ];

    // Safe stats dengan default values
    const safeStats = {
        total_siswa: stats?.total_siswa ?? 0,
        tepat_waktu: stats?.tepat_waktu ?? 0,
        terlambat: stats?.terlambat ?? 0,
        belum_bayar: stats?.belum_bayar ?? 0,
        total_tagihan: stats?.total_tagihan ?? 0,
        total_terbayar: stats?.total_terbayar ?? 0,
    };

    const safePrediksiStats = {
        akan_tepat_waktu: prediksi_stats?.akan_tepat_waktu ?? 0,
        akan_terlambat: prediksi_stats?.akan_terlambat ?? 0,
        akan_tidak_bayar: prediksi_stats?.akan_tidak_bayar ?? 0,
        akurasi_prediksi: prediksi_stats?.akurasi_prediksi ?? 0,
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Prediksi Pembayaran SPP - KNN" />

            <Toaster position="top-right" richColors />

            <div className="p-4">
                {/* Header Section */}
                <div className="mb-6 rounded-lg bg-gradient-to-r from-green-50 to-blue-50 p-6">
                    <div className="mx-auto max-w-5xl">
                        <h1 className="text-2xl font-bold text-blue-800">Prediksi Pembayaran SPP</h1>
                        <p className="mt-2 text-blue-600">
                            Sistem prediksi pembayaran SPP menggunakan algoritma K-Nearest Neighbors (KNN)
                        </p>
                    </div>
                </div>
                 {alert_stats && (
                    <div className="mb-6">
                        <LatePaymentAlert 
                            latePayments={late_payment_alert}
                            alertStats={alert_stats}
                            onViewDetail={(payment) => {
                                // Find pembayaran by id and show detail
                                const pembayaran = pembayaranSPPData.find(p => p.id === payment.id);
                                if (pembayaran) {
                                    handleViewPrediction(pembayaran);
                                }
                            }}
                        />
                    </div>
                )}
                {/* Stats Cards */}
                <div className="mb-6 grid gap-4 md:grid-cols-4">
                    <Card className="bg-green-50">
                        <CardContent className="p-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-medium text-green-600">Tepat Waktu</p>
                                    <h3 className="text-2xl font-bold text-green-800">{safeStats.tepat_waktu}</h3>
                                </div>
                                <div className="rounded-full bg-green-100 p-3">
                                    <CheckCircle className="h-5 w-5 text-green-600" />
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="bg-yellow-50">
                        <CardContent className="p-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-medium text-yellow-600">Terlambat</p>
                                    <h3 className="text-2xl font-bold text-yellow-800">{safeStats.terlambat}</h3>
                                </div>
                                <div className="rounded-full bg-yellow-100 p-3">
                                    <Clock className="h-5 w-5 text-yellow-600" />
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="bg-red-50">
                        <CardContent className="p-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-medium text-red-600">Belum Bayar</p>
                                    <h3 className="text-2xl font-bold text-red-800">{safeStats.belum_bayar}</h3>
                                </div>
                                <div className="rounded-full bg-red-100 p-3">
                                    <AlertTriangle className="h-5 w-5 text-red-600" />
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="bg-blue-50">
                        <CardContent className="p-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-medium text-blue-600">Total Siswa</p>
                                    <h3 className="text-2xl font-bold text-blue-800">{safeStats.total_siswa}</h3>
                                </div>
                                <div className="rounded-full bg-blue-100 p-3">
                                    <Users className="h-5 w-5 text-blue-600" />
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Prediksi Stats Cards */}
                <div className="mb-6 grid gap-4 md:grid-cols-4">
                    <Card className="bg-indigo-50">
                        <CardContent className="p-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-medium text-indigo-600">Akurasi KNN</p>
                                    <h3 className="text-2xl font-bold text-indigo-800">
                                        {(safePrediksiStats.akurasi_prediksi * 100).toFixed(1)}%
                                    </h3>
                                </div>
                                <div className="rounded-full bg-indigo-100 p-3">
                                    <BarChart3 className="h-5 w-5 text-indigo-600" />
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="bg-cyan-50">
                        <CardContent className="p-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-medium text-cyan-600">Akan Tepat Waktu</p>
                                    <h3 className="text-2xl font-bold text-cyan-800">
                                        {safePrediksiStats.akan_tepat_waktu}
                                    </h3>
                                </div>
                                <div className="rounded-full bg-cyan-100 p-3">
                                    <TrendingUp className="h-5 w-5 text-cyan-600" />
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="bg-orange-50">
                        <CardContent className="p-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-medium text-orange-600">Akan Terlambat</p>
                                    <h3 className="text-2xl font-bold text-orange-800">
                                        {safePrediksiStats.akan_terlambat}
                                    </h3>
                                </div>
                                <div className="rounded-full bg-orange-100 p-3">
                                    <TrendingDown className="h-5 w-5 text-orange-600" />
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="bg-rose-50">
                        <CardContent className="p-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-medium text-rose-600">Berisiko Tidak Bayar</p>
                                    <h3 className="text-2xl font-bold text-rose-800">
                                        {safePrediksiStats.akan_tidak_bayar}
                                    </h3>
                                </div>
                                <div className="rounded-full bg-rose-100 p-3">
                                    <AlertTriangle className="h-5 w-5 text-rose-600" />
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <div>
                    <Card className="shadow-md">
                        <CardHeader>
                            <div className="flex items-center justify-between">
                                <div>
                                    <CardTitle className="flex items-center gap-2 text-xl">
                                        <CreditCard className="h-5 w-5 text-blue-600" />
                                        Data Pembayaran SPP
                                    </CardTitle>
                                    <CardDescription>
                                        Kelola data pembayaran SPP dan prediksi menggunakan algoritma KNN
                                    </CardDescription>
                                </div>
                                <div className="flex gap-2">
                                    <Button
                                        onClick={handleRunPrediction}
                                        className="flex items-center gap-2 bg-purple-600 hover:bg-purple-700"
                                    >
                                        <Calculator className="h-4 w-4" />
                                        Jalankan Prediksi KNN
                                    </Button>
                                    <Button
                                        onClick={handleAddPembayaran}
                                        className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700"
                                    >
                                        <PlusCircle className="h-4 w-4" />
                                        Tambah Pembayaran
                                    </Button>
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent>
                            {/* Search and Filters */}
                            <div className="mb-4 flex items-center gap-4">
                                <div className="flex-1">
                                    <Input
                                        placeholder="Cari nama siswa, kelas, bulan, atau status..."
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        className="max-w-sm"
                                    />
                                </div>
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button variant="outline" className="ml-auto">
                                            Kolom
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                        {table
                                            .getAllColumns()
                                            .filter((column) => column.getCanHide())
                                            .map((column) => {
                                                return (
                                                    <DropdownMenuCheckboxItem
                                                        key={column.id}
                                                        className="capitalize"
                                                        checked={column.getIsVisible()}
                                                        onCheckedChange={(value) => column.toggleVisibility(!!value)}
                                                    >
                                                        {column.id}
                                                    </DropdownMenuCheckboxItem>
                                                );
                                            })}
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </div>

                            {/* Table */}
                            <div className="rounded-md border">
                                <Table>
                                    <TableHeader>
                                        {table.getHeaderGroups().map((headerGroup) => (
                                            <TableRow key={headerGroup.id}>
                                                {headerGroup.headers.map((header) => {
                                                    return (
                                                        <TableHead key={header.id}>
                                                            {header.isPlaceholder
                                                                ? null
                                                                : flexRender(
                                                                      header.column.columnDef.header,
                                                                      header.getContext()
                                                                  )}
                                                        </TableHead>
                                                    );
                                                })}
                                            </TableRow>
                                        ))}
                                    </TableHeader>
                                    <TableBody>
                                        {table.getRowModel().rows?.length ? (
                                            table.getRowModel().rows.map((row) => (
                                                <TableRow key={row.id} data-state={row.getIsSelected() && 'selected'}>
                                                    {row.getVisibleCells().map((cell) => (
                                                        <TableCell key={cell.id}>
                                                            {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                                        </TableCell>
                                                    ))}
                                                </TableRow>
                                            ))
                                        ) : (
                                            <TableRow>
                                                <TableCell colSpan={columns.length} className="h-24 text-center">
                                                    Tidak ada data pembayaran SPP.
                                                </TableCell>
                                            </TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                            </div>

                            {/* Pagination */}
                            <div className="flex items-center justify-end space-x-2 py-4">
                                <div className="flex-1 text-sm text-muted-foreground">
                                    {table.getFilteredSelectedRowModel().rows.length} dari{' '}
                                    {table.getFilteredRowModel().rows.length} baris dipilih.
                                </div>
                                <div className="space-x-2">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => table.previousPage()}
                                        disabled={!table.getCanPreviousPage()}
                                    >
                                        Sebelumnya
                                    </Button>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => table.nextPage()}
                                        disabled={!table.getCanNextPage()}
                                    >
                                        Selanjutnya
                                    </Button>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Dialog untuk Form Tambah/Edit dan Detail Prediksi */}
                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                    <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto">
                        <DialogHeader>
                            <DialogTitle>
                                {dialogMode === 'create' && 'Tambah Data Pembayaran SPP'}
                                {dialogMode === 'edit' && 'Edit Data Pembayaran SPP'}
                                {dialogMode === 'predict' && 'Detail Prediksi KNN'}
                            </DialogTitle>
                            <DialogDescription>
                                {dialogMode === 'create' && 'Tambahkan data pembayaran SPP baru untuk prediksi.'}
                                {dialogMode === 'edit' && 'Edit data pembayaran SPP yang sudah ada.'}
                                {dialogMode === 'predict' && 'Lihat detail prediksi KNN untuk pembayaran ini.'}
                            </DialogDescription>
                        </DialogHeader>

                         <PrediksiSPPForm
        mode={dialogMode}
        pembayaran={activePembayaran}
        users={users}
        onClose={() => setIsDialogOpen(false)}
        onSuccess={() => {
            setIsDialogOpen(false);
            toast.success(
                dialogMode === 'create'
                    ? 'Data pembayaran berhasil ditambahkan!'
                    : dialogMode === 'edit'
                    ? 'Data pembayaran berhasil diperbarui!'
                    : 'Operasi berhasil!'
            );
        }}
    />
                    </DialogContent>
                </Dialog>

                {/* Alert Dialog untuk Konfirmasi Hapus */}
                <AlertDialog open={isAlertDialogOpen} onOpenChange={setIsAlertDialogOpen}>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Apakah Anda yakin?</AlertDialogTitle>
                            <AlertDialogDescription>
                                Tindakan ini akan menghapus data pembayaran SPP untuk {activePembayaran?.siswa_nama}
                                periode {activePembayaran?.bulan} {activePembayaran?.tahun}. Data yang sudah dihapus
                                tidak dapat dikembalikan.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Batal</AlertDialogCancel>
                            <AlertDialogAction onClick={handleDelete} className="bg-red-600 hover:bg-red-700">
                                Hapus
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>
        </AppLayout>
    );
}