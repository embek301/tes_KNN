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
import { useEffect, useMemo, useState } from 'react';
import { Toaster, toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import AppLayout from '@/layouts/app-layout';
import {
    Activity,
    AlertTriangle,
    BarChart3,
    Calculator,
    Calendar,
    CheckCircle,
    DollarSign,
    Eye,
    FileDown,
    FileSpreadsheet,
    MessageCircle,
    Target,
    Users,
    Zap,
} from 'lucide-react';
import PrediksiStatsCards from './prediksi_frontend_cards';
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
    jumlah_terlambat_sebelumnya: number; // ✅ Pastikan tipe number
    rata_rata_keterlambatan: number; // ✅ Pastikan tipe number, bukan string!
    pendapatan_orang_tua: number;
    jarak_rumah_sekolah: number;
    prediksi_status?: 'tepat_waktu' | 'terlambat' | 'belum_bayar';
    confidence_score?: number;
    no_telp_ortu?: string;
    knn_details?: {
        class_votes?: Record<string, number>;
        nearest_neighbors_count?: number;
        history_analysis?: {
            previous_payments?: Array<{
                bulan: string;
                tahun: number;
                status: string;
            }>;
            terlambat_count: number;
            tepat_waktu_count: number;
            belum_bayar_count: number;
            prediction: string;
            confidence: number;
            reason: string;
        };
        reasoning?: string;
    };
    created_at?: string;
    updated_at?: string;
}

interface Stats {
    total_siswa: number;
    tepat_waktu: number;
    terlambat: number;
    belum_bayar: number;
    total_tagihan: number;
    total_terbayar: number;
}

interface PrediksiStats {
    akan_tepat_waktu: number;
    akan_terlambat: number;
    akan_tidak_bayar: number;
    akurasi_prediksi: number;
}

interface BreadcrumbItem {
    title: string;
    href: string;
}

interface PageProps {
    auth?: any;
}

interface PrediksiSPPIndexProps extends PageProps {
    pembayaranSPP: PembayaranSPP[];
    stats: Stats;
    prediksi_stats: PrediksiStats;
    users?: Array<{ id: number; name: string; email: string }>;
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
interface PrediksiStats {
    total_siswa_diprediksi: number;
    siswa_belum_diprediksi: number;
    akan_tepat_waktu: number;
    akan_terlambat: number;
    akan_tidak_bayar: number;
    akurasi_prediksi: number;
    avg_confidence: number;
}
export default function PrediksiSPPIndex({
    pembayaranSPP = [],
    stats,
    prediksi_stats,
    users = [],
    late_payment_alert = [],
    alert_stats,
    message,
    error,
}: PrediksiSPPIndexProps) {
    const pembayaranSPPData = Array.isArray(pembayaranSPP) ? pembayaranSPP : [];

    const [sorting, setSorting] = useState<SortingState>([]);
    const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
    const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
    const [rowSelection, setRowSelection] = useState({});

    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [activePembayaran, setActivePembayaran] = useState<PembayaranSPP | null>(null);
    const [dialogMode, setDialogMode] = useState<'predict'>('predict');

    const [searchQuery, setSearchQuery] = useState('');
    const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');
    useEffect(() => {
        console.log('=== RAW DATA FROM BACKEND ===');
        console.log('Total records:', pembayaranSPPData.length);
        console.log('Sample data (first 3):', pembayaranSPPData.slice(0, 3));

        // Cek apakah rata_rata_keterlambatan berupa string atau number
        pembayaranSPPData.slice(0, 5).forEach((item) => {
            console.log('User:', item.siswa_nama);
            console.log('  rata_rata_keterlambatan:', item.rata_rata_keterlambatan);
            console.log('  Type:', typeof item.rata_rata_keterlambatan);
            console.log('  jumlah_terlambat_sebelumnya:', item.jumlah_terlambat_sebelumnya);
        });
    }, [pembayaranSPPData]);
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearchQuery(searchQuery);
        }, 300);
        return () => clearTimeout(timer);
    }, [searchQuery]);

    useEffect(() => {
        if (message) toast.success(message);
        if (error) toast.error(error);
    }, [message, error]);

    const handleRunPrediction = () => {
        router.post(
            '/prediksi-spp/run-prediction',
            {},
            {
                onSuccess: () => toast.success('Prediksi KNN berhasil dijalankan untuk semua data!'),
                onError: (errors: any) => toast.error(errors.error || 'Terjadi kesalahan saat menjalankan prediksi'),
            },
        );
    };

    const handleViewPrediction = (pembayaran: PembayaranSPP) => {
        const enrichedPembayaran = {
            ...pembayaran,
            jumlah_terlambat_sebelumnya: pembayaran.jumlah_terlambat_sebelumnya || 0,
            rata_rata_keterlambatan: pembayaran.rata_rata_keterlambatan || 0,
            knn_details: pembayaran.knn_details || { class_votes: {}, nearest_neighbors_count: 0 },
        };
        setActivePembayaran(enrichedPembayaran);
        setDialogMode('predict');
        setIsDialogOpen(true);
    };

    // Fungsi untuk mengirim pesan WhatsApp
    const handleSendWhatsApp = (pembayaran: PembayaranSPP) => {
        // Format nomor telepon (hapus karakter non-digit, tambahkan 62 jika perlu)
        let phoneNumber = pembayaran.no_telp_ortu || '';

        if (!phoneNumber || phoneNumber.trim() === '') {
            toast.error('Nomor telepon orang tua tidak tersedia. Silakan lengkapi data siswa terlebih dahulu.');
            return;
        }

        // Hapus semua karakter non-digit
        phoneNumber = phoneNumber.replace(/\D/g, '');

        // Validasi panjang nomor
        if (phoneNumber.length < 10) {
            toast.error('Nomor telepon tidak valid. Minimal 10 digit.');
            return;
        }

        // Format nomor dengan kode negara Indonesia (62)
        if (phoneNumber.startsWith('0')) {
            phoneNumber = '62' + phoneNumber.substring(1);
        } else if (!phoneNumber.startsWith('62')) {
            phoneNumber = '62' + phoneNumber;
        }

        // Generate pesan berdasarkan status
        let message = '';
        const namaSekolah = 'SMP Penida'; // Sesuaikan dengan nama sekolah

        if (pembayaran.status_bayar === 'belum_bayar') {
            message = `Yth. Orang Tua/Wali dari *${pembayaran.siswa_nama}* (${pembayaran.kelas})

Kami dari ${namaSekolah} ingin mengingatkan bahwa pembayaran SPP untuk bulan *${pembayaran.bulan} ${pembayaran.tahun}* sebesar *${formatRupiah(pembayaran.jumlah_spp)}* belum diterima.

Jatuh tempo: ${new Date(pembayaran.tanggal_jatuh_tempo).toLocaleDateString('id-ID')}

Mohon untuk segera melakukan pembayaran. Jika ada kendala, silakan hubungi kami untuk solusi terbaik.

Terima kasih atas perhatiannya.`;
        } else if (pembayaran.prediksi_status === 'terlambat') {
            message = `Yth. Orang Tua/Wali dari *${pembayaran.siswa_nama}* (${pembayaran.kelas})

Berdasarkan analisis sistem kami, pembayaran SPP bulan *${pembayaran.bulan} ${pembayaran.tahun}* sebesar *${formatRupiah(pembayaran.jumlah_spp)}* diprediksi akan terlambat.

Jatuh tempo: ${new Date(pembayaran.tanggal_jatuh_tempo).toLocaleDateString('id-ID')}

Kami mengingatkan untuk mempersiapkan pembayaran agar tidak terkena denda keterlambatan. Jika memerlukan bantuan, silakan hubungi kami.

Terima kasih atas kerjasamanya.`;
        }

        // Encode pesan untuk URL
        const encodedMessage = encodeURIComponent(message);

        // Buka WhatsApp Web/App
        const waUrl = `https://wa.me/${phoneNumber}?text=${encodedMessage}`;

        console.log('WhatsApp URL:', waUrl); // Debug log
        console.log('Original number:', pembayaran.no_telp_ortu); // Debug log
        console.log('Formatted number:', phoneNumber); // Debug log

        window.open(waUrl, '_blank');

        toast.success(`Membuka WhatsApp untuk ${pembayaran.siswa_nama}...`);
    };

    const formatRupiah = (amount: number) => {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0,
        }).format(amount);
    };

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

    const getPredictionBadge = (prediksi?: string, confidence?: number) => {
        if (!prediksi)
            return (
                <Badge variant="outline" className="bg-gray-100">
                    Belum Diprediksi
                </Badge>
            );
        const confidenceText = confidence ? ` (${(confidence * 100).toFixed(1)}%)` : '';
        switch (prediksi) {
            case 'tepat_waktu':
                return (
                    <Badge className="bg-blue-100 text-blue-800">
                        <CheckCircle className="mr-1 inline h-3 w-3" />
                        Tepat Waktu{confidenceText}
                    </Badge>
                );
            case 'terlambat':
                return (
                    <Badge className="bg-orange-100 text-orange-800">
                        <AlertTriangle className="mr-1 inline h-3 w-3" />
                        Akan Terlambat{confidenceText}
                    </Badge>
                );
            case 'belum_bayar':
                return (
                    <Badge className="bg-red-100 text-red-800">
                        <AlertTriangle className="mr-1 inline h-3 w-3" />
                        Risiko Tinggi{confidenceText}
                    </Badge>
                );
            default:
                return null;
        }
    };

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
                <Checkbox checked={row.getIsSelected()} onCheckedChange={(value) => row.toggleSelected(!!value)} aria-label="Pilih baris" />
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
            cell: ({ row }) => (
                <div className="flex items-center">
                    <Calendar className="mr-1 h-4 w-4 text-gray-500" />
                    {row.original.bulan} {row.original.tahun}
                </div>
            ),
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
            accessorKey: 'status_bayar',
            header: 'Status Bayar',
            cell: ({ row }) => getStatusBadge(row.getValue('status_bayar')),
        },
        {
            accessorKey: 'prediksi_status',
            header: 'Prediksi KNN',
            cell: ({ row }) => getPredictionBadge(row.original.prediksi_status, row.original.confidence_score),
        },
        {
            accessorKey: 'faktor_risiko',
            header: 'Faktor Risiko',
            cell: ({ row }) => {
                const terlambat = row.original.jumlah_terlambat_sebelumnya || 0;
                const avgDelay = row.original.rata_rata_keterlambatan || 0;

                // ✅ DEBUG: Log data untuk debugging
                console.log('Debug Faktor Risiko:', {
                    siswa: row.original.siswa_nama,
                    terlambat,
                    avgDelay,
                    raw_data: row.original,
                });

                return (
                    <div className="space-y-1">
                        <div className="text-xs">
                            <span className="text-gray-500">Terlambat: </span>
                            <span className={terlambat > 3 ? 'font-medium text-red-600' : 'text-gray-700'}>{terlambat}x</span>
                        </div>
                        <div className="text-xs">
                            <span className="text-gray-500">Avg: </span>
                            <span className={avgDelay > 7 ? 'font-medium text-red-600' : 'text-gray-700'}>
                                {/* ✅ FIX: Tambahkan fallback dan format yang benar */}
                                {avgDelay > 0 ? avgDelay.toFixed(1) : '0.0'} hari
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
                const hasPrediction = pembayaran.prediksi_status !== undefined;
                // Hanya tampilkan tombol WA jika status_bayar = belum_bayar ATAU prediksi_status = terlambat
                // Tapi TIDAK tampilkan jika status_bayar sudah terlambat atau tepat_waktu
                const needsReminder =
                    pembayaran.status_bayar === 'belum_bayar' ||
                    (pembayaran.prediksi_status === 'terlambat' &&
                        pembayaran.status_bayar !== 'terlambat' &&
                        pembayaran.status_bayar !== 'tepat_waktu');

                return (
                    <div className="flex gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleViewPrediction(pembayaran)}
                            disabled={!hasPrediction}
                            className="gap-2"
                        >
                            <Eye className="h-4 w-4" />
                            Detail
                        </Button>
                        {needsReminder && (
                            <Button
                                variant="default"
                                size="sm"
                                onClick={() => handleSendWhatsApp(pembayaran)}
                                className="gap-2 bg-green-600 hover:bg-green-700"
                                title="Hubungi via WhatsApp"
                            >
                                <MessageCircle className="h-4 w-4" />
                                WA
                            </Button>
                        )}
                    </div>
                );
            },
        },
    ];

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

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Prediksi SPP', href: '/prediksi-spp' },
    ];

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

            <div className="space-y-6 p-4">
                {/* Header */}
                <div className="rounded-2xl bg-gradient-to-r from-purple-600 via-blue-600 to-green-600 p-8 shadow-2xl">
                    <div className="flex items-center justify-between">
                        <div>
                            <div className="mb-2 flex items-center gap-3">
                                <div className="rounded-xl bg-white/20 p-3 backdrop-blur-sm">
                                    <BarChart3 className="h-8 w-8 text-white" />
                                </div>
                                <h1 className="text-3xl font-bold text-white">Prediksi Pembayaran SPP</h1>
                            </div>
                            <p className="mt-2 text-lg text-white/90">
                                Analisis prediksi menggunakan algoritma K-Nearest Neighbors (KNN) dengan History-Based Analysis
                            </p>
                        </div>

                        {/* ✅ BUTTONS GROUP WITH EXPORT */}
                        <div className="flex flex-col gap-2">
                            <Button
                                onClick={handleRunPrediction}
                                size="lg"
                                className="gap-2 bg-white font-semibold text-purple-600 shadow-xl hover:bg-white/90"
                            >
                                <Zap className="h-5 w-5" />
                                Jalankan Prediksi KNN
                            </Button>

                            <div className="flex gap-2">
                                <Button
                                    onClick={() => router.visit('/prediksi-spp/preview-pdf')}
                                    variant="secondary"
                                    size="sm"
                                    className="gap-2 bg-white/20 text-white hover:bg-white/30"
                                >
                                    <FileDown className="h-4 w-4" />
                                    Export PDF
                                </Button>
                                <Button
                                    onClick={() => {
                                        // ✅ FIX: Force download dengan window.location atau link element
                                        window.location.href = '/prediksi-spp/export-excel';
                                    }}
                                    variant="secondary"
                                    size="sm"
                                    className="gap-2 bg-white/20 text-white hover:bg-white/30"
                                >
                                    <FileSpreadsheet className="h-4 w-4" />
                                    Export Excel
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>

                <PrediksiStatsCards stats={stats} prediksi_stats={prediksi_stats} />

                {/* Data Table */}
                <Card className="shadow-lg">
                    <CardHeader>
                        <CardTitle className="text-xl">Data Prediksi Pembayaran SPP</CardTitle>
                        <CardDescription>
                            Menampilkan {filteredData.length} dari {pembayaranSPPData.length} data dengan prediksi KNN
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="rounded-lg border bg-white">
                            <Table>
                                <TableHeader>
                                    {table.getHeaderGroups().map((headerGroup) => (
                                        <TableRow key={headerGroup.id} className="bg-gray-50">
                                            {headerGroup.headers.map((header) => (
                                                <TableHead key={header.id} className="font-semibold text-gray-700">
                                                    {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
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
                                                className="transition-colors hover:bg-gray-50"
                                            >
                                                {row.getVisibleCells().map((cell) => (
                                                    <TableCell key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>
                                                ))}
                                            </TableRow>
                                        ))
                                    ) : (
                                        <TableRow>
                                            <TableCell colSpan={columns.length} className="h-24 text-center">
                                                Tidak ada data prediksi.
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </div>

                        <div className="mt-4 flex items-center justify-between">
                            <div className="text-sm text-gray-600">
                                {table.getFilteredSelectedRowModel().rows.length} dari {table.getFilteredRowModel().rows.length} baris dipilih.
                            </div>
                            <div className="flex items-center gap-2">
                                <Button variant="outline" size="sm" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>
                                    Sebelumnya
                                </Button>
                                <div className="text-sm text-gray-600">
                                    Halaman {table.getState().pagination.pageIndex + 1} dari {table.getPageCount()}
                                </div>
                                <Button variant="outline" size="sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>
                                    Selanjutnya
                                </Button>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Dialog Detail Prediksi */}
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <Calculator className="h-5 w-5 text-purple-600" />
                            Detail Prediksi Pembayaran SPP
                        </DialogTitle>
                        <DialogDescription>Analisis lengkap prediksi KNN dengan History-Based Analysis</DialogDescription>
                    </DialogHeader>

                    {activePembayaran && (
                        <div className="space-y-6">
                            {/* Student Info */}
                            <div className="rounded-lg border bg-gradient-to-r from-blue-50 to-purple-50 p-4">
                                <h3 className="mb-3 flex items-center gap-2 text-lg font-semibold text-blue-900">
                                    <Users className="h-5 w-5" />
                                    Informasi Siswa
                                </h3>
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
                                        <p className="font-medium">
                                            {activePembayaran.bulan} {activePembayaran.tahun}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-gray-600">Jumlah SPP</p>
                                        <p className="font-medium">{formatRupiah(activePembayaran.jumlah_spp)}</p>
                                    </div>
                                </div>
                            </div>

                            {/* Prediction Result */}
                            <div className="rounded-lg border bg-white p-4">
                                <h3 className="mb-3 flex items-center gap-2 text-lg font-semibold">
                                    <Target className="h-5 w-5 text-purple-600" />
                                    Hasil Prediksi KNN
                                </h3>
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between rounded-lg bg-gradient-to-r from-purple-50 to-blue-50 p-4">
                                        <span className="font-medium text-gray-700">Status Prediksi:</span>
                                        <div className="text-right">
                                            {getPredictionBadge(activePembayaran.prediksi_status, activePembayaran.confidence_score)}
                                        </div>
                                    </div>
                                    {activePembayaran.confidence_score && (
                                        <div className="rounded-lg bg-gray-50 p-4">
                                            <div className="mb-2 flex items-center justify-between">
                                                <span className="font-medium text-gray-700">Confidence Score:</span>
                                                <span className="text-xl font-bold text-purple-600">
                                                    {(activePembayaran.confidence_score * 100).toFixed(1)}%
                                                </span>
                                            </div>
                                            <div className="mt-2 h-3 w-full rounded-full bg-gray-200">
                                                <div
                                                    className="h-3 rounded-full bg-gradient-to-r from-purple-500 to-blue-500 transition-all duration-500"
                                                    style={{ width: `${activePembayaran.confidence_score * 100}%` }}
                                                ></div>
                                            </div>
                                        </div>
                                    )}

                                    {/* KNN Reasoning */}
                                    {activePembayaran.knn_details?.reasoning && (
                                        <div className="rounded-lg border border-blue-200 bg-blue-50 p-4">
                                            <p className="text-sm text-gray-700">
                                                <span className="font-semibold text-blue-700">Alasan Prediksi: </span>
                                                {activePembayaran.knn_details.reasoning}
                                            </p>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* History Analysis */}
                            {activePembayaran.knn_details?.history_analysis && (
                                <div className="rounded-lg border bg-white p-4">
                                    <h3 className="mb-3 flex items-center gap-2 text-lg font-semibold">
                                        <Activity className="h-5 w-5 text-green-600" />
                                        Analisis Riwayat Pembayaran (3 Bulan Terakhir)
                                    </h3>
                                    <div className="space-y-4">
                                        <div className="grid grid-cols-3 gap-4">
                                            <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-center">
                                                <p className="mb-1 text-sm text-gray-600">Tepat Waktu</p>
                                                <p className="text-2xl font-bold text-green-600">
                                                    {activePembayaran.knn_details.history_analysis.tepat_waktu_count}x
                                                </p>
                                            </div>
                                            <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-3 text-center">
                                                <p className="mb-1 text-sm text-gray-600">Terlambat</p>
                                                <p className="text-2xl font-bold text-yellow-600">
                                                    {activePembayaran.knn_details.history_analysis.terlambat_count}x
                                                </p>
                                            </div>
                                            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-center">
                                                <p className="mb-1 text-sm text-gray-600">Belum Bayar</p>
                                                <p className="text-2xl font-bold text-red-600">
                                                    {activePembayaran.knn_details.history_analysis.belum_bayar_count}x
                                                </p>
                                            </div>
                                        </div>

                                        {/* Previous Payments Timeline */}
                                        {activePembayaran.knn_details.history_analysis.previous_payments &&
                                            activePembayaran.knn_details.history_analysis.previous_payments.length > 0 && (
                                                <div className="mt-4">
                                                    <p className="mb-2 text-sm font-medium text-gray-700">Timeline Pembayaran:</p>
                                                    <div className="space-y-2">
                                                        {activePembayaran.knn_details.history_analysis.previous_payments.map((payment, idx) => (
                                                            <div key={idx} className="flex items-center gap-3 rounded bg-gray-50 p-2">
                                                                <div className="w-24 flex-shrink-0 text-sm text-gray-600">
                                                                    {payment.bulan} {payment.tahun}
                                                                </div>
                                                                <div className="flex-1">{getStatusBadge(payment.status)}</div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}

                                        <div className="rounded-lg border border-blue-200 bg-gradient-to-r from-blue-50 to-purple-50 p-4">
                                            <p className="text-sm text-gray-700">
                                                <span className="font-semibold text-blue-700">Kesimpulan History: </span>
                                                {activePembayaran.knn_details.history_analysis.reason}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Risk Factors */}
                            <div className="rounded-lg border bg-white p-4">
                                <h3 className="mb-3 flex items-center gap-2 text-lg font-semibold">
                                    <AlertTriangle className="h-5 w-5 text-orange-600" />
                                    Faktor Risiko & Data Pendukung
                                </h3>
                                <div className="space-y-3">
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="rounded-lg border border-red-200 bg-gradient-to-br from-red-50 to-orange-50 p-4">
                                            <p className="mb-1 text-sm text-gray-600">Jumlah Terlambat Sebelumnya</p>
                                            <p
                                                className={`text-3xl font-bold ${activePembayaran.jumlah_terlambat_sebelumnya > 3 ? 'text-red-600' : 'text-green-600'}`}
                                            >
                                                {activePembayaran.jumlah_terlambat_sebelumnya}x
                                            </p>
                                            <p className="mt-1 text-xs text-gray-500">
                                                {activePembayaran.jumlah_terlambat_sebelumnya > 3 ? 'Risiko Tinggi' : 'Risiko Rendah'}
                                            </p>
                                        </div>
                                        <div className="rounded-lg border border-yellow-200 bg-gradient-to-br from-yellow-50 to-orange-50 p-4">
                                            <p className="mb-1 text-sm text-gray-600">Rata-rata Keterlambatan</p>
                                            <p
                                                className={`text-3xl font-bold ${activePembayaran.rata_rata_keterlambatan > 7 ? 'text-red-600' : 'text-green-600'}`}
                                            >
                                                {activePembayaran.rata_rata_keterlambatan.toFixed(1)} hari
                                            </p>
                                            <p className="mt-1 text-xs text-gray-500">
                                                {activePembayaran.rata_rata_keterlambatan > 7 ? 'Perlu Perhatian' : 'Normal'}
                                            </p>
                                        </div>
                                        <div className="rounded-lg border border-blue-200 bg-gradient-to-br from-blue-50 to-green-50 p-4">
                                            <p className="mb-1 text-sm text-gray-600">Pendapatan Orang Tua</p>
                                            <p className="text-lg font-semibold text-gray-800">
                                                {formatRupiah(activePembayaran.pendapatan_orang_tua)}
                                            </p>
                                            <p className="mt-1 text-xs text-gray-500">Per bulan</p>
                                        </div>
                                        <div className="rounded-lg border border-purple-200 bg-gradient-to-br from-purple-50 to-blue-50 p-4">
                                            <p className="mb-1 text-sm text-gray-600">Jarak Rumah-Sekolah</p>
                                            <p className="text-lg font-semibold text-gray-800">{activePembayaran.jarak_rumah_sekolah} km</p>
                                            <p className="mt-1 text-xs text-gray-500">
                                                {activePembayaran.jarak_rumah_sekolah > 10 ? 'Jarak Jauh' : 'Jarak Dekat'}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* KNN Algorithm Details */}
                            {activePembayaran.knn_details && (
                                <div className="rounded-lg border bg-white p-4">
                                    <h3 className="mb-3 flex items-center gap-2 text-lg font-semibold">
                                        <BarChart3 className="h-5 w-5 text-blue-600" />
                                        Detail Algoritma KNN
                                    </h3>
                                    <div className="space-y-3">
                                        {activePembayaran.knn_details.class_votes &&
                                            Object.keys(activePembayaran.knn_details.class_votes).length > 0 && (
                                                <div className="rounded-lg bg-gray-50 p-4">
                                                    <p className="mb-3 text-sm font-medium text-gray-600">Voting dari Nearest Neighbors:</p>
                                                    <div className="space-y-2">
                                                        {Object.entries(activePembayaran.knn_details.class_votes)
                                                            .sort(([, a], [, b]) => (b as number) - (a as number))
                                                            .map(([key, value]) => {
                                                                const maxVote = Math.max(
                                                                    ...Object.values(activePembayaran.knn_details?.class_votes || {}).map(
                                                                        (v) => v as number,
                                                                    ),
                                                                );
                                                                return (
                                                                    <div
                                                                        key={key}
                                                                        className="flex items-center justify-between rounded border bg-white p-3"
                                                                    >
                                                                        <span className="font-medium text-gray-700 capitalize">
                                                                            {key.replace('_', ' ')}
                                                                        </span>
                                                                        <div className="flex items-center gap-3">
                                                                            <div className="h-2 w-32 rounded-full bg-gray-200">
                                                                                <div
                                                                                    className="h-2 rounded-full bg-gradient-to-r from-purple-500 to-blue-500"
                                                                                    style={{
                                                                                        width: `${((value as number) / maxVote) * 100}%`,
                                                                                    }}
                                                                                ></div>
                                                                            </div>
                                                                            <Badge variant="outline" className="font-semibold">
                                                                                {value} votes
                                                                            </Badge>
                                                                        </div>
                                                                    </div>
                                                                );
                                                            })}
                                                    </div>
                                                </div>
                                            )}
                                        {activePembayaran.knn_details.nearest_neighbors_count && (
                                            <div className="rounded-lg border border-blue-200 bg-blue-50 p-4">
                                                <div className="flex items-center justify-between">
                                                    <div>
                                                        <p className="text-sm text-gray-600">Jumlah Nearest Neighbors:</p>
                                                        <p className="mt-1 text-2xl font-bold text-blue-600">
                                                            {activePembayaran.knn_details.nearest_neighbors_count} data pembanding
                                                        </p>
                                                    </div>
                                                    <div className="rounded-full bg-blue-100 p-3">
                                                        <Users className="h-8 w-8 text-blue-600" />
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* Recommendation */}
                            <div
                                className={`rounded-lg border-2 p-4 ${
                                    activePembayaran.prediksi_status === 'belum_bayar'
                                        ? 'border-red-300 bg-red-50'
                                        : activePembayaran.prediksi_status === 'terlambat'
                                          ? 'border-orange-300 bg-orange-50'
                                          : 'border-green-300 bg-green-50'
                                }`}
                            >
                                <h3 className="mb-3 flex items-center gap-2 text-lg font-semibold">
                                    <CheckCircle
                                        className={`h-5 w-5 ${
                                            activePembayaran.prediksi_status === 'belum_bayar'
                                                ? 'text-red-600'
                                                : activePembayaran.prediksi_status === 'terlambat'
                                                  ? 'text-orange-600'
                                                  : 'text-green-600'
                                        }`}
                                    />
                                    Rekomendasi Tindakan
                                </h3>
                                <div className="space-y-2">
                                    <p className="text-sm leading-relaxed text-gray-700">
                                        {activePembayaran.prediksi_status === 'belum_bayar' && (
                                            <>
                                                <span className="font-semibold text-red-700">⚠️ Perhatian Khusus Diperlukan!</span>
                                                <br />
                                                Siswa ini memiliki risiko sangat tinggi tidak membayar. Segera lakukan:
                                                <ul className="mt-2 ml-5 list-disc space-y-1">
                                                    <li>Komunikasi intensif dengan orang tua/wali</li>
                                                    <li>Tawarkan solusi pembayaran alternatif (cicilan, keringanan)</li>
                                                    <li>Cek kemungkinan bantuan dari program sosial sekolah</li>
                                                    <li>Monitor secara berkala dan berikan reminder proaktif</li>
                                                </ul>
                                            </>
                                        )}
                                        {activePembayaran.prediksi_status === 'terlambat' && (
                                            <>
                                                <span className="font-semibold text-orange-700">⚡ Monitoring Diperlukan</span>
                                                <br />
                                                Siswa ini diprediksi akan terlambat membayar. Tindakan preventif:
                                                <ul className="mt-2 ml-5 list-disc space-y-1">
                                                    <li>Berikan reminder H-7 dan H-3 sebelum jatuh tempo</li>
                                                    <li>Hubungi orang tua untuk konfirmasi rencana pembayaran</li>
                                                    <li>Tawarkan bantuan jika ada kendala finansial</li>
                                                    <li>Dokumentasikan komunikasi untuk follow-up</li>
                                                </ul>
                                            </>
                                        )}
                                        {activePembayaran.prediksi_status === 'tepat_waktu' && (
                                            <>
                                                <span className="font-semibold text-green-700">✅ Status Baik</span>
                                                <br />
                                                Siswa ini diprediksi akan membayar tepat waktu. Tindakan maintenance:
                                                <ul className="mt-2 ml-5 list-disc space-y-1">
                                                    <li>Kirim reminder rutin sebagai pengingat baik</li>
                                                    <li>Berikan apresiasi untuk kebiasaan pembayaran yang baik</li>
                                                    <li>Tetap monitoring untuk memastikan konsistensi</li>
                                                    <li>Jadikan contoh positif untuk siswa lain</li>
                                                </ul>
                                            </>
                                        )}
                                    </p>
                                </div>
                            </div>

                            {/* Action Buttons */}
                            <div className="flex justify-end gap-2 border-t pt-4">
                                <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                                    Tutup
                                </Button>
                                {(activePembayaran.status_bayar === 'belum_bayar' ||
                                    (activePembayaran.prediksi_status === 'terlambat' &&
                                        activePembayaran.status_bayar !== 'terlambat' &&
                                        activePembayaran.status_bayar !== 'tepat_waktu')) && (
                                    <Button
                                        className="gap-2 bg-green-600 hover:bg-green-700"
                                        onClick={() => {
                                            handleSendWhatsApp(activePembayaran);
                                            setIsDialogOpen(false);
                                        }}
                                    >
                                        <MessageCircle className="h-4 w-4" />
                                        Hubungi via WhatsApp
                                    </Button>
                                )}
                                <Button
                                    className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
                                    onClick={() => {
                                        toast.success('Rekomendasi telah dicatat');
                                        setIsDialogOpen(false);
                                    }}
                                >
                                    <CheckCircle className="mr-2 h-4 w-4" />
                                    Catat & Tindak Lanjuti
                                </Button>
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
