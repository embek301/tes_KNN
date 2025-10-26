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
import { useEffect, useState, useMemo } from 'react';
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
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import AppLayout from '@/layouts/app-layout';
import { BreadcrumbItem, PageProps } from '@/types';
import { 
    MoreHorizontal, 
    PencilIcon, 
    TrashIcon, 
    CheckCircle, 
    AlertCircle,
    DollarSign,
    TrendingUp,
    Users,
    Plus,
    Eye,
    AlertTriangle,
    BarChart3,
    Calendar,
    MessageCircle
} from 'lucide-react';
import PembayaranSPPForm from './PembayaranSPPForm';
import ConfirmPaymentForm from './ConfirmPayment';

interface PembayaranSPP {
    id: number;
    user_id: number;
    siswa_id: number | null;
    siswa_nama: string;
    kelas: string;
    bulan: string;
    tahun: number;
    jumlah_spp: number;
    tanggal_jatuh_tempo: string;
    tanggal_bayar: string | null;
    status_bayar: 'belum_bayar' | 'terlambat' | 'tepat_waktu';
    jumlah_dibayar?: number | null;
    sisa_pembayaran?: number | null;
    metode_bayar?: string | null;
    keterangan_pembayaran?: string | null;
    prediksi_status?: string | null;
    confidence_score?: number | null;
    jumlah_terlambat_sebelumnya: number;
    rata_rata_keterlambatan: number;
    pendapatan_orang_tua: number;
    jarak_rumah_sekolah: number;
    transportasi?: string | null;
    jumlah_saudara?: number | null;
    kondisi_rumah?: string | null;
}

interface PembayaranSPPIndexProps extends PageProps {
    pembayaranSPP: PembayaranSPP[];
    users: {
        id: number;
        name: string;
        email: string;
        siswa?: {
            pendapatan_orang_tua: number;
            jarak_rumah_sekolah: number;
            transportasi?: string;
            jumlah_saudara?: number;
            kondisi_rumah?: string;
            no_telp_orang_tua?: string;
        } | null;
    }[];
    stats: any;
    next_month_alert?: any;
    message?: string;
    error?: string;
}

const bulanList = [
    'Semua Bulan','Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

const currentYear = new Date().getFullYear();
const yearList = Array.from({ length: 3 }, (_, i) => currentYear - 1 + i);

export default function PembayaranSPPIndex({ 
    pembayaranSPP = [], 
    users = [],
    stats,
    next_month_alert,
    message, 
    error 
}: PembayaranSPPIndexProps) {
    const pembayaranData = Array.isArray(pembayaranSPP) ? pembayaranSPP : [];
    const usersData = Array.isArray(users) ? users : [];

    const [sorting, setSorting] = useState<SortingState>([]);
    const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
    const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
    const [rowSelection, setRowSelection] = useState({});

    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
    const [isConfirmPaymentDialogOpen, setIsConfirmPaymentDialogOpen] = useState(false);
    const [isDetailDialogOpen, setIsDetailDialogOpen] = useState(false);

    const [activePembayaran, setActivePembayaran] = useState<PembayaranSPP | null>(null);
    const [dialogMode, setDialogMode] = useState<'create' | 'edit'>('create');

    const [selectedBulan, setSelectedBulan] = useState<string>('Semua Bulan');
    const [selectedTahun, setSelectedTahun] = useState<string>(String(currentYear));
    const [searchQuery, setSearchQuery] = useState<string>('');

    useEffect(() => {
        if (message) {
            toast.success(message);
        }
        if (error) {
            toast.error(error);
        }
    }, [message, error]);

    const filteredByMonth = useMemo(() => {
        let filtered = [...pembayaranData];
        
        filtered = filtered.filter(p => p.tahun === Number(selectedTahun));
        
        if (selectedBulan !== 'Semua Bulan') {
            filtered = filtered.filter(p => p.bulan === selectedBulan);
        }
        
        if (searchQuery && searchQuery.trim() !== '') {
            const query = searchQuery.toLowerCase().trim();
            filtered = filtered.filter(p => 
                p.siswa_nama?.toLowerCase().includes(query) ||
                p.kelas?.toLowerCase().includes(query) ||
                p.user_id?.toString().includes(query) ||
                p.status_bayar?.toLowerCase().includes(query)
            );
        }
        
        return filtered;
    }, [pembayaranData, selectedBulan, selectedTahun, searchQuery]);

    const monthStats = useMemo(() => {
        const filtered = filteredByMonth.filter(p => p && p.jumlah_spp);
        
        const totalTerbayar = filtered.reduce((sum, p) => {
            let amount = 0;
            if (p.status_bayar === 'tepat_waktu' || p.status_bayar === 'terlambat') {
                amount = Number(p.jumlah_dibayar) || Number(p.jumlah_spp) || 0;
            } else if (p.jumlah_dibayar && Number(p.jumlah_dibayar) > 0) {
                amount = Number(p.jumlah_dibayar);
            }
            return sum + amount;
        }, 0);
        
        const totalTagihan = filtered.reduce((sum, p) => sum + (Number(p.jumlah_spp) || 0), 0);
        
        return {
            total_siswa: new Set(filtered.map(p => p.user_id)).size,
            tepat_waktu: filtered.filter(p => p.status_bayar === 'tepat_waktu').length,
            terlambat: filtered.filter(p => p.status_bayar === 'terlambat').length,
            belum_bayar: filtered.filter(p => p.status_bayar === 'belum_bayar').length,
            total_tagihan: totalTagihan,
            total_terbayar: totalTerbayar,
        };
    }, [filteredByMonth]);

    const formatRupiah = (amount: number | null | undefined) => {
        const validAmount = Number(amount) || 0;
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0,
        }).format(validAmount);
    };

    const getStatusBadge = (status: string) => {
        const statusMap = {
            'belum_bayar': { className: 'bg-red-100 text-red-800', label: 'Belum Bayar' },
            'terlambat': { className: 'bg-yellow-100 text-yellow-800', label: 'Terlambat' },
            'tepat_waktu': { className: 'bg-green-100 text-green-800', label: 'Tepat Waktu' },
        };
        const config = statusMap[status as keyof typeof statusMap] || { className: 'bg-gray-100 text-gray-800', label: status };
        return <Badge variant="outline" className={config.className}>{config.label}</Badge>;
    };

    const handleAddPembayaran = () => {
        setActivePembayaran(null);
        setDialogMode('create');
        setIsDialogOpen(true);
    };

    const handleRunPrediction = () => {
        router.post(route('prediksi-spp.run-prediction'), {}, {
            onSuccess: () => {
                toast.success('Prediksi KNN berhasil dijalankan untuk semua data!');
            },
            onError: (errors: any) => {
                toast.error(errors.error || 'Terjadi kesalahan saat menjalankan prediksi');
            },
        });
    };

    const handleEditPembayaran = (pembayaran: PembayaranSPP) => {
        setActivePembayaran(pembayaran);
        setDialogMode('edit');
        setIsDialogOpen(true);
    };

    const handleDeleteConfirm = (pembayaran: PembayaranSPP) => {
        setActivePembayaran(pembayaran);
        setIsDeleteDialogOpen(true);
    };

    const handleDelete = () => {
        if (activePembayaran) {
            router.delete(route('pembayaran-spp.destroy', activePembayaran.id), {
                onSuccess: () => {
                    toast.success('Data pembayaran berhasil dihapus');
                    setIsDeleteDialogOpen(false);
                },
                onError: () => {
                    toast.error('Gagal menghapus data pembayaran');
                    setIsDeleteDialogOpen(false);
                },
            });
        }
    };

    const handleConfirmPaymentDialog = (pembayaran: PembayaranSPP) => {
        setActivePembayaran(pembayaran);
        setIsConfirmPaymentDialogOpen(true);
    };

    const handleViewDetail = (pembayaran: PembayaranSPP) => {
        setActivePembayaran(pembayaran);
        setIsDetailDialogOpen(true);
    };

    const handleSendWhatsApp = (pembayaran: PembayaranSPP) => {
        const user = usersData.find(u => u.id === pembayaran.user_id);
        const nomorHP = user?.siswa?.no_telp_orang_tua || '';
        
        let formattedNumber = nomorHP.replace(/\D/g, '');
        if (formattedNumber.startsWith('0')) {
            formattedNumber = '62' + formattedNumber.substring(1);
        } else if (!formattedNumber.startsWith('62')) {
            formattedNumber = '62' + formattedNumber;
        }

        const message = encodeURIComponent(
            `Yth. Orang Tua/Wali dari ${pembayaran.siswa_nama}\n\n` +
            `Kami informasikan bahwa pembayaran SPP untuk:\n` +
            `Periode: ${pembayaran.bulan} ${pembayaran.tahun}\n` +
            `Kelas: ${pembayaran.kelas}\n` +
            `Jumlah: ${formatRupiah(pembayaran.jumlah_spp)}\n` +
            `Jatuh Tempo: ${new Date(pembayaran.tanggal_jatuh_tempo).toLocaleDateString('id-ID')}\n\n` +
            `Status: BELUM DIBAYAR\n\n` +
            `Mohon segera melakukan pembayaran. Terima kasih.`
        );

        if (nomorHP) {
            window.open(`https://wa.me/${formattedNumber}?text=${message}`, '_blank');
        } else {
            toast.error('Nomor telepon orang tua tidak tersedia');
        }
    };

    const columns: ColumnDef<PembayaranSPP>[] = [
        {
            id: 'select',
            header: ({ table }) => (
                <Checkbox
                    checked={table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && 'indeterminate')}
                    onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
                    aria-label="Pilih semua"
                />
            ),
            cell: ({ row }) => (
                <Checkbox
                    checked={row.getIsSelected()}
                    onCheckedChange={(value) => row.toggleSelected(!!value)}
                    aria-label="Pilih baris"
                />
            ),
            enableSorting: false,
            enableHiding: false,
        },
        {
            accessorKey: 'siswa_nama',
            header: 'Nama Siswa',
            cell: ({ row }) => <div className="font-medium">{row.getValue('siswa_nama')}</div>,
        },
        {
            accessorKey: 'kelas',
            header: 'Kelas',
            cell: ({ row }) => (
                <Badge variant="outline" className="bg-blue-100 text-blue-800">
                    {row.getValue('kelas')}
                </Badge>
            ),
        },
        {
            accessorKey: 'jumlah_spp',
            header: 'Jumlah SPP',
            cell: ({ row }) => (
                <div className="font-medium">{formatRupiah(row.getValue('jumlah_spp'))}</div>
            ),
        },
        {
            accessorKey: 'tanggal_jatuh_tempo',
            header: 'Jatuh Tempo',
            cell: ({ row }) => (
                <div className="text-sm">
                    {new Date(row.getValue('tanggal_jatuh_tempo')).toLocaleDateString('id-ID')}
                </div>
            ),
        },
        {
            accessorKey: 'status_bayar',
            header: 'Status',
            cell: ({ row }) => getStatusBadge(row.getValue('status_bayar')),
        },
        {
            id: 'actions',
            header: 'Tindakan',
            cell: ({ row }) => {
                const pembayaran = row.original;
                return (
                    <div className="flex items-center gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleViewDetail(pembayaran)}
                            className="gap-2"
                        >
                            <Eye className="h-4 w-4" />
                            Detail
                        </Button>
                        {pembayaran.status_bayar === 'belum_bayar' && (
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleSendWhatsApp(pembayaran)}
                                className="gap-2 text-green-600 border-green-600 hover:bg-green-50"
                            >
                                <MessageCircle className="h-4 w-4" />
                                WA
                            </Button>
                        )}
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="ghost" className="h-8 w-8 p-0">
                                    <MoreHorizontal className="h-4 w-4" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                                <DropdownMenuLabel>Tindakan</DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                {pembayaran.status_bayar === 'belum_bayar' && (
                                    <DropdownMenuItem 
                                        onClick={() => handleConfirmPaymentDialog(pembayaran)} 
                                        className="cursor-pointer"
                                    >
                                        <CheckCircle className="mr-2 h-4 w-4 text-green-600" />
                                        Konfirmasi Bayar
                                    </DropdownMenuItem>
                                )}
                                <DropdownMenuItem onClick={() => handleEditPembayaran(pembayaran)} className="cursor-pointer">
                                    <PencilIcon className="mr-2 h-4 w-4" />
                                    Edit
                                </DropdownMenuItem>
                                <DropdownMenuItem 
                                    onClick={() => handleDeleteConfirm(pembayaran)} 
                                    className="cursor-pointer text-red-600"
                                >
                                    <TrashIcon className="mr-2 h-4 w-4" />
                                    Hapus
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                );
            },
        },
    ];

    const table = useReactTable({
        data: filteredByMonth,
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

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: route('dashboard') },
        { title: 'Pembayaran SPP', href: route('pembayaran-spp.index') },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Pembayaran SPP" />
            <Toaster position="top-right" richColors />

            <div className="p-4 space-y-6">
                <div className="rounded-lg bg-gradient-to-r from-green-50 to-emerald-50 p-6">
                    <div className="mx-auto max-w-5xl">
                        <h1 className="text-2xl font-bold text-green-800">Pembayaran SPP</h1>
                        <p className="mt-2 text-green-600">Kelola pembayaran SPP siswa dan monitoring prediksi keterlambatan</p>
                    </div>
                </div>

                <Card className="shadow-sm">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Calendar className="h-5 w-5 text-blue-600" />
                            Filter & Pencarian
                        </CardTitle>
                        <CardDescription>
                            Menampilkan {filteredByMonth.length} dari {pembayaranData.length} data pembayaran
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                                <label className="text-sm font-medium text-gray-700 mb-2 block">Bulan</label>
                                <Select value={selectedBulan} onValueChange={setSelectedBulan}>
                                    <SelectTrigger className="w-full">
                                        <SelectValue placeholder="Pilih bulan" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {bulanList.map((bulan) => (
                                            <SelectItem key={bulan} value={bulan}>
                                                {bulan}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div>
                                <label className="text-sm font-medium text-gray-700 mb-2 block">Tahun</label>
                                <Select value={selectedTahun} onValueChange={setSelectedTahun}>
                                    <SelectTrigger className="w-full">
                                        <SelectValue placeholder="Pilih tahun" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {yearList.map((year) => (
                                            <SelectItem key={year} value={String(year)}>
                                                {year}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div>
                                <label className="text-sm font-medium text-gray-700 mb-2 block">Cari Siswa</label>
                                <Input
                                    placeholder="Cari nama, kelas, status..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="w-full"
                                />
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <Card className="border-l-4 border-l-blue-500 shadow-sm hover:shadow-md transition-shadow">
                        <CardHeader className="pb-3">
                            <div className="flex items-center justify-between">
                                <CardTitle className="text-sm font-medium text-gray-600">Total Siswa</CardTitle>
                                <Users className="h-5 w-5 text-blue-500" />
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="text-3xl font-bold text-gray-900">{monthStats.total_siswa}</div>
                            <p className="text-xs text-gray-500 mt-1">Siswa aktif periode ini</p>
                        </CardContent>
                    </Card>

                    <Card className="border-l-4 border-l-green-500 shadow-sm hover:shadow-md transition-shadow">
                        <CardHeader className="pb-3">
                            <div className="flex items-center justify-between">
                                <CardTitle className="text-sm font-medium text-gray-600">Tepat Waktu</CardTitle>
                                <CheckCircle className="h-5 w-5 text-green-500" />
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="text-3xl font-bold text-gray-900">{monthStats.tepat_waktu}</div>
                            <div className="flex items-center gap-1 mt-1">
                                <TrendingUp className="h-3 w-3 text-green-600" />
                                <p className="text-xs text-green-600 font-medium">
                                    {monthStats.total_siswa > 0 ? ((monthStats.tepat_waktu / monthStats.total_siswa) * 100).toFixed(1) : 0}%
                                </p>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="border-l-4 border-l-yellow-500 shadow-sm hover:shadow-md transition-shadow">
                        <CardHeader className="pb-3">
                            <div className="flex items-center justify-between">
                                <CardTitle className="text-sm font-medium text-gray-600">Terlambat</CardTitle>
                                <AlertCircle className="h-5 w-5 text-yellow-500" />
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="text-3xl font-bold text-gray-900">{monthStats.terlambat}</div>
                            <div className="flex items-center gap-1 mt-1">
                                <AlertCircle className="h-3 w-3 text-yellow-600" />
                                <p className="text-xs text-yellow-600 font-medium">
                                    {monthStats.total_siswa > 0 ? ((monthStats.terlambat / monthStats.total_siswa) * 100).toFixed(1) : 0}%
                                </p>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="border-l-4 border-l-red-500 shadow-sm hover:shadow-md transition-shadow">
                        <CardHeader className="pb-3">
                            <div className="flex items-center justify-between">
                                <CardTitle className="text-sm font-medium text-gray-600">Belum Bayar</CardTitle>
                                <AlertCircle className="h-5 w-5 text-red-500" />
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="text-3xl font-bold text-gray-900">{monthStats.belum_bayar}</div>
                            <div className="flex items-center gap-1 mt-1">
                                <AlertCircle className="h-3 w-3 text-red-600" />
                                <p className="text-xs text-red-600 font-medium">
                                    {monthStats.total_siswa > 0 ? ((monthStats.belum_bayar / monthStats.total_siswa) * 100).toFixed(1) : 0}%
                                </p>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <Card className="shadow-sm">
                    <CardHeader>
                        <div className="flex items-center gap-2">
                            <DollarSign className="h-5 w-5 text-green-600" />
                            <CardTitle>Ringkasan Keuangan</CardTitle>
                        </div>
                        <CardDescription>
                            Total tagihan dan pembayaran SPP - {selectedBulan !== 'Semua Bulan' ? `${selectedBulan} ${selectedTahun}` : `Tahun ${selectedTahun}`}
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex items-center justify-between p-4 bg-green-50 rounded-lg">
                            <div>
                                <p className="text-sm text-gray-600">Total Tagihan</p>
                                <p className="text-2xl font-bold text-gray-900">
                                    {formatRupiah(monthStats.total_tagihan)}
                                </p>
                            </div>
                            <div className="h-12 w-12 bg-green-100 rounded-full flex items-center justify-center">
                                <DollarSign className="h-6 w-6 text-green-600" />
                            </div>
                        </div>
                        <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg">
                            <div>
                                <p className="text-sm text-gray-600">Total Terbayar</p>
                                <p className="text-2xl font-bold text-gray-900">
                                    {formatRupiah(monthStats.total_terbayar)}
                                </p>
                            </div>
                            <div className="h-12 w-12 bg-blue-100 rounded-full flex items-center justify-center">
                                <CheckCircle className="h-6 w-6 text-blue-600" />
                            </div>
                        </div>
                        <div className="pt-2">
                            <div className="flex justify-between text-sm mb-2">
                                <span className="text-gray-600">Progress Pembayaran</span>
                                <span className="font-semibold text-gray-900">
                                    {monthStats.total_tagihan > 0 
                                        ? ((monthStats.total_terbayar / monthStats.total_tagihan) * 100).toFixed(1) 
                                        : 0}%
                                </span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-2.5">
                                <div 
                                    className="bg-gradient-to-r from-green-500 to-blue-500 h-2.5 rounded-full transition-all duration-500"
                                    style={{ 
                                        width: `${monthStats.total_tagihan > 0 
                                            ? ((monthStats.total_terbayar / monthStats.total_tagihan) * 100) 
                                            : 0}%` 
                                    }}
                                ></div>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card className="shadow-sm">
                    <CardHeader>
                        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                            <div>
                                <CardTitle className="text-xl">Data Pembayaran SPP</CardTitle>
                                <CardDescription>Kelola dan monitor pembayaran SPP siswa</CardDescription>
                            </div>
                            <div className="flex gap-2">
                                <Button
                                    onClick={handleRunPrediction}
                                    size="sm"
                                    className="gap-2 bg-purple-600 hover:bg-purple-700"
                                >
                                    <BarChart3 className="h-4 w-4" />
                                    Jalankan Prediksi KNN
                                </Button>
                                <Button
                                    onClick={handleAddPembayaran}
                                    size="sm"
                                    className="gap-2 bg-blue-600 hover:bg-blue-700"
                                >
                                    <Plus className="h-4 w-4" />
                                    Tambah Data
                                </Button>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="rounded-lg border bg-white">
                            <Table>
                                <TableHeader>
                                    {table.getHeaderGroups().map((headerGroup) => (
                                        <TableRow key={headerGroup.id} className="bg-gray-50">
                                            {headerGroup.headers.map((header) => (
                                                <TableHead key={header.id} className="font-semibold text-gray-700">
                                                    {header.isPlaceholder
                                                        ? null
                                                        : flexRender(header.column.columnDef.header, header.getContext())}
                                                </TableHead>
                                            ))}
                                        </TableRow>
                                    ))}
                                </TableHeader>
                                <TableBody>
                                    {table.getRowModel().rows?.length ? (
                                        table.getRowModel().rows.map((row) => (
                                            <TableRow
                                                key={row.id}
                                                data-state={row.getIsSelected() && 'selected'}
                                                className="hover:bg-gray-50 transition-colors"
                                            >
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
                                                <div className="flex flex-col items-center justify-center gap-2 text-gray-500">
                                                    <AlertCircle className="h-8 w-8 text-gray-400" />
                                                    <p>Tidak ada data pembayaran untuk periode ini.</p>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </div>

                        <div className="flex items-center justify-between mt-4">
                            <div className="text-sm text-gray-600">
                                {table.getFilteredSelectedRowModel().rows.length} dari{' '}
                                {table.getFilteredRowModel().rows.length} baris dipilih.
                            </div>
                            <div className="flex items-center gap-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => table.previousPage()}
                                    disabled={!table.getCanPreviousPage()}
                                >
                                    Sebelumnya
                                </Button>
                                <div className="text-sm text-gray-600">
                                    Halaman {table.getState().pagination.pageIndex + 1} dari {table.getPageCount()}
                                </div>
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

            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>{dialogMode === 'create' ? 'Tambah Pembayaran SPP' : 'Edit Pembayaran SPP'}</DialogTitle>
                        <DialogDescription>
                            {dialogMode === 'create' ? 'Tambahkan data pembayaran SPP siswa baru.' : 'Perbarui data pembayaran SPP.'}
                        </DialogDescription>
                    </DialogHeader>
                    <PembayaranSPPForm 
                        pembayaran={activePembayaran} 
                        mode={dialogMode} 
                        users={usersData}
                        onSuccess={() => setIsDialogOpen(false)} 
                    />
                </DialogContent>
            </Dialog>

            <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Hapus Data Pembayaran</AlertDialogTitle>
                        <AlertDialogDescription>
                            Apakah Anda yakin ingin menghapus data pembayaran untuk siswa <span className="font-medium">{activePembayaran?.siswa_nama}</span>? Tindakan ini tidak dapat dibatalkan.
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

            <Dialog open={isConfirmPaymentDialogOpen} onOpenChange={setIsConfirmPaymentDialogOpen}>
                <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Konfirmasi Pembayaran SPP</DialogTitle>
                        <DialogDescription>
                            Konfirmasi pembayaran SPP untuk siswa {activePembayaran?.siswa_nama}
                        </DialogDescription>
                    </DialogHeader>
                    {activePembayaran && (
                        <ConfirmPaymentForm 
                            pembayaran={activePembayaran}
                            onSuccess={() => setIsConfirmPaymentDialogOpen(false)} 
                        />
                    )}
                </DialogContent>
            </Dialog>

            <Dialog open={isDetailDialogOpen} onOpenChange={setIsDetailDialogOpen}>
                <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Detail Pembayaran SPP</DialogTitle>
                        <DialogDescription>
                            Informasi lengkap pembayaran SPP siswa
                        </DialogDescription>
                    </DialogHeader>
                    {activePembayaran && (
                        <div className="space-y-6">
                            <div className="rounded-lg border bg-gradient-to-r from-blue-50 to-purple-50 p-4">
                                <h3 className="font-semibold text-lg mb-3 text-blue-900">Informasi Siswa</h3>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <p className="text-sm text-gray-600">Nama Siswa</p>
                                        <p className="font-medium">{activePembayaran.siswa_nama}</p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-gray-600">Kelas</p>
                                        <p className="font-medium">{activePembayaran.kelas}</p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-gray-600">Periode</p>
                                        <p className="font-medium">{activePembayaran.bulan} {activePembayaran.tahun}</p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-gray-600">Jumlah SPP</p>
                                        <p className="font-medium">{formatRupiah(activePembayaran.jumlah_spp)}</p>
                                    </div>
                                </div>
                            </div>

                            <div className="rounded-lg border bg-white p-4">
                                <h3 className="font-semibold text-lg mb-3">Status Pembayaran</h3>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <p className="text-sm text-gray-600">Status Bayar</p>
                                        <div className="mt-1">{getStatusBadge(activePembayaran.status_bayar)}</div>
                                    </div>
                                    <div>
                                        <p className="text-sm text-gray-600">Tanggal Jatuh Tempo</p>
                                        <p className="font-medium">
                                            {new Date(activePembayaran.tanggal_jatuh_tempo).toLocaleDateString('id-ID')}
                                        </p>
                                    </div>
                                    {activePembayaran.tanggal_bayar && (
                                        <div>
                                            <p className="text-sm text-gray-600">Tanggal Bayar</p>
                                            <p className="font-medium">
                                                {new Date(activePembayaran.tanggal_bayar).toLocaleDateString('id-ID')}
                                            </p>
                                        </div>
                                    )}
                                    {activePembayaran.metode_bayar && (
                                        <div>
                                            <p className="text-sm text-gray-600">Metode Bayar</p>
                                            <p className="font-medium">{activePembayaran.metode_bayar}</p>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="rounded-lg border bg-white p-4">
                                <h3 className="font-semibold text-lg mb-3">Detail Pembayaran</h3>
                                <div className="space-y-3">
                                    <div className="flex justify-between p-3 bg-gray-50 rounded">
                                        <span className="text-gray-700">Jumlah Dibayar:</span>
                                        <span className="font-semibold text-gray-900">{formatRupiah(activePembayaran.jumlah_dibayar || 0)}</span>
                                    </div>
                                    <div className="flex justify-between p-3 bg-gray-50 rounded">
                                        <span className="text-gray-700">Sisa Pembayaran:</span>
                                        <span className={`font-semibold ${(activePembayaran.sisa_pembayaran || 0) > 0 ? 'text-red-600' : 'text-green-600'}`}>
                                            {formatRupiah(activePembayaran.sisa_pembayaran || 0)}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <div className="rounded-lg border bg-white p-4">
                                <h3 className="font-semibold text-lg mb-3 flex items-center gap-2">
                                    <AlertTriangle className="h-5 w-5 text-orange-600" />
                                    Faktor Risiko
                                </h3>
                                <div className="space-y-3">
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="p-3 bg-gray-50 rounded">
                                            <p className="text-sm text-gray-600">Jumlah Terlambat Sebelumnya</p>
                                            <p className={`text-xl font-bold ${activePembayaran.jumlah_terlambat_sebelumnya > 3 ? 'text-red-600' : 'text-green-600'}`}>
                                                {activePembayaran.jumlah_terlambat_sebelumnya}x
                                            </p>
                                        </div>
                                        <div className="p-3 bg-gray-50 rounded">
                                            <p className="text-sm text-gray-600">Rata-rata Keterlambatan</p>
                                            <p className={`text-xl font-bold ${activePembayaran.rata_rata_keterlambatan > 7 ? 'text-red-600' : 'text-green-600'}`}>
                                                {activePembayaran.rata_rata_keterlambatan.toFixed(1)} hari
                                            </p>
                                        </div>
                                        <div className="p-3 bg-gray-50 rounded">
                                            <p className="text-sm text-gray-600">Pendapatan Orang Tua</p>
                                            <p className="text-lg font-semibold text-gray-800">
                                                {formatRupiah(activePembayaran.pendapatan_orang_tua)}
                                            </p>
                                        </div>
                                        <div className="p-3 bg-gray-50 rounded">
                                            <p className="text-sm text-gray-600">Jarak Rumah-Sekolah</p>
                                            <p className="text-lg font-semibold text-gray-800">
                                                {activePembayaran.jarak_rumah_sekolah} km
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="flex justify-end gap-2 pt-4 border-t">
                                <Button variant="outline" onClick={() => setIsDetailDialogOpen(false)}>
                                    Tutup
                                </Button>
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>

        </AppLayout>
    );
}