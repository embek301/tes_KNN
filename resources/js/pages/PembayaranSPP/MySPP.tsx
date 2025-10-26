import { Head } from '@inertiajs/react';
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
import { useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import AppLayout from '@/layouts/app-layout';
import { BreadcrumbItem, PageProps } from '@/types';
import { 
    CheckCircle, 
    AlertCircle,
    DollarSign,
    TrendingUp,
    Calendar,
    Eye,
    Wallet,
    Clock,
    Info
} from 'lucide-react';

interface PembayaranSPP {
    id: number;
    bulan: string;
    tahun: number;
    jumlah_spp: number;
    tanggal_jatuh_tempo: string;
    tanggal_bayar: string | null;
    status_bayar: 'belum_bayar' | 'terlambat' | 'tepat_waktu';
    jumlah_dibayar?: number | null;
    sisa_pembayaran?: number | null;
    metode_bayar?: string | null;
}

interface Stats {
    total_tagihan: number;
    total_terbayar: number;
    total_belum_bayar: number;
}

interface PembayaranSPPSiswaProps extends PageProps {
    pembayaranSPP: PembayaranSPP[];
    stats: Stats;
}

export default function PembayaranSPPSaya({ 
    pembayaranSPP = [],
    stats
}: PembayaranSPPSiswaProps) {
    const pembayaranData = Array.isArray(pembayaranSPP) ? pembayaranSPP : [];

    const [sorting, setSorting] = useState<SortingState>([]);
    const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
    const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
    const [rowSelection, setRowSelection] = useState({});

    const [isDetailDialogOpen, setIsDetailDialogOpen] = useState(false);
    const [activePembayaran, setActivePembayaran] = useState<PembayaranSPP | null>(null);

    const handleViewDetail = (pembayaran: PembayaranSPP) => {
        setActivePembayaran(pembayaran);
        setIsDetailDialogOpen(true);
    };

    const formatRupiah = (amount: number) => {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0,
        }).format(amount);
    };

    const getStatusBadge = (status: string) => {
        const statusMap = {
            'belum_bayar': { className: 'bg-red-100 text-red-800 border-red-300', label: 'Belum Bayar', icon: AlertCircle },
            'terlambat': { className: 'bg-yellow-100 text-yellow-800 border-yellow-300', label: 'Terlambat', icon: Clock },
            'tepat_waktu': { className: 'bg-green-100 text-green-800 border-green-300', label: 'Lunas', icon: CheckCircle },
        };
        const config = statusMap[status as keyof typeof statusMap] || { className: 'bg-gray-100 text-gray-800', label: status, icon: Info };
        const Icon = config.icon;
        return (
            <Badge variant="outline" className={`${config.className} flex items-center gap-1 w-fit`}>
                <Icon className="h-3 w-3" />
                {config.label}
            </Badge>
        );
    };

    const columns: ColumnDef<PembayaranSPP>[] = [
        {
            accessorKey: 'bulan',
            header: 'Periode',
            cell: ({ row }) => (
                <div className="font-medium">
                    <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-gray-500" />
                        <span>{row.getValue('bulan')} {row.original.tahun}</span>
                    </div>
                </div>
            ),
        },
        {
            accessorKey: 'jumlah_spp',
            header: 'Jumlah Tagihan',
            cell: ({ row }) => (
                <div className="font-semibold text-gray-900">{formatRupiah(row.getValue('jumlah_spp'))}</div>
            ),
        },
        {
            accessorKey: 'tanggal_jatuh_tempo',
            header: 'Jatuh Tempo',
            cell: ({ row }) => (
                <div className="text-sm text-gray-600">
                    {new Date(row.getValue('tanggal_jatuh_tempo')).toLocaleDateString('id-ID', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric'
                    })}
                </div>
            ),
        },
        {
            accessorKey: 'status_bayar',
            header: 'Status',
            cell: ({ row }) => getStatusBadge(row.getValue('status_bayar')),
        },
        {
            accessorKey: 'tanggal_bayar',
            header: 'Tanggal Bayar',
            cell: ({ row }) => {
                const tanggalBayar = row.getValue('tanggal_bayar') as string | null;
                return (
                    <div className="text-sm text-gray-600">
                        {tanggalBayar 
                            ? new Date(tanggalBayar).toLocaleDateString('id-ID', {
                                day: 'numeric',
                                month: 'long',
                                year: 'numeric'
                            })
                            : '-'}
                    </div>
                );
            },
        },
        {
            id: 'actions',
            header: 'Aksi',
            cell: ({ row }) => {
                const pembayaran = row.original;
                return (
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleViewDetail(pembayaran)}
                        className="gap-2"
                    >
                        <Eye className="h-4 w-4" />
                        Detail
                    </Button>
                );
            },
        },
    ];

    const table = useReactTable({
        data: pembayaranData,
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
        { title: 'Pembayaran SPP Saya', href: '/pembayaran-spp-saya' },
    ];

    const sisaBelumBayar = stats.total_tagihan - stats.total_terbayar;
    const persentaseTerbayar = stats.total_tagihan > 0 
        ? ((stats.total_terbayar / stats.total_tagihan) * 100) 
        : 0;

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Pembayaran SPP Saya" />

            <div className="p-4 space-y-6">
                <div className="rounded-lg bg-gradient-to-r from-blue-50 to-indigo-50 p-6">
                    <div className="mx-auto max-w-5xl">
                        <div className="flex items-center gap-3">
                            <div className="h-12 w-12 bg-blue-500 rounded-full flex items-center justify-center">
                                <Wallet className="h-6 w-6 text-white" />
                            </div>
                            <div>
                                <h1 className="text-2xl font-bold text-blue-900">Pembayaran SPP Saya</h1>
                                <p className="mt-1 text-blue-700">Pantau status pembayaran SPP Anda</p>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <Card className="border-l-4 border-l-blue-500 shadow-sm hover:shadow-md transition-shadow">
                        <CardHeader className="pb-3">
                            <div className="flex items-center justify-between">
                                <CardTitle className="text-sm font-medium text-gray-600">Total Tagihan</CardTitle>
                                <DollarSign className="h-5 w-5 text-blue-500" />
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-gray-900">{formatRupiah(stats.total_tagihan)}</div>
                            <p className="text-xs text-gray-500 mt-1">Total keseluruhan</p>
                        </CardContent>
                    </Card>

                    <Card className="border-l-4 border-l-green-500 shadow-sm hover:shadow-md transition-shadow">
                        <CardHeader className="pb-3">
                            <div className="flex items-center justify-between">
                                <CardTitle className="text-sm font-medium text-gray-600">Sudah Dibayar</CardTitle>
                                <CheckCircle className="h-5 w-5 text-green-500" />
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-gray-900">{formatRupiah(stats.total_terbayar)}</div>
                            <div className="flex items-center gap-1 mt-1">
                                <TrendingUp className="h-3 w-3 text-green-600" />
                                <p className="text-xs text-green-600 font-medium">
                                    {persentaseTerbayar.toFixed(1)}% terbayar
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
                            <div className="text-2xl font-bold text-gray-900">{stats.total_belum_bayar}</div>
                            <p className="text-xs text-red-600 mt-1 font-medium">
                                Sisa: {formatRupiah(sisaBelumBayar)}
                            </p>
                        </CardContent>
                    </Card>
                </div>

                <Card className="shadow-sm">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <TrendingUp className="h-5 w-5 text-purple-600" />
                            Progress Pembayaran
                        </CardTitle>
                        <CardDescription>Visualisasi pembayaran SPP Anda</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex justify-between text-sm mb-2">
                            <span className="text-gray-600">Total Terbayar</span>
                            <span className="font-semibold text-gray-900">
                                {formatRupiah(stats.total_terbayar)} / {formatRupiah(stats.total_tagihan)}
                            </span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-4">
                            <div 
                                className="bg-gradient-to-r from-green-500 to-blue-500 h-4 rounded-full transition-all duration-500 flex items-center justify-end pr-2"
                                style={{ width: `${persentaseTerbayar}%` }}
                            >
                                {persentaseTerbayar > 10 && (
                                    <span className="text-xs font-semibold text-white">
                                        {persentaseTerbayar.toFixed(0)}%
                                    </span>
                                )}
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4 pt-2">
                            <div className="p-3 bg-green-50 rounded-lg">
                                <p className="text-sm text-gray-600">Lunas</p>
                                <p className="text-lg font-bold text-green-700">
                                    {pembayaranData.filter(p => p.status_bayar === 'tepat_waktu' || p.status_bayar === 'terlambat').length} bulan
                                </p>
                            </div>
                            <div className="p-3 bg-yellow-50 rounded-lg">
                                <p className="text-sm text-gray-600">Belum Bayar</p>
                                <p className="text-lg font-bold text-yellow-700">
                                    {stats.total_belum_bayar} bulan
                                </p>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card className="shadow-sm">
                    <CardHeader>
                        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                            <div>
                                <CardTitle className="text-xl">Riwayat Pembayaran</CardTitle>
                                <CardDescription>Detail pembayaran SPP per bulan</CardDescription>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="flex items-center gap-3 mb-4">
                            <Input
                                placeholder="Cari berdasarkan bulan..."
                                value={(table.getColumn('bulan')?.getFilterValue() as string) ?? ''}
                                onChange={(event) => table.getColumn('bulan')?.setFilterValue(event.target.value)}
                                className="max-w-sm"
                            />
                        </div>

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
                                                    <p>Tidak ada data pembayaran.</p>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </div>

                        <div className="flex items-center justify-between mt-4">
                            <div className="text-sm text-gray-600">
                                Menampilkan {table.getRowModel().rows.length} dari{' '}
                                {table.getFilteredRowModel().rows.length} data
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

            <Dialog open={isDetailDialogOpen} onOpenChange={setIsDetailDialogOpen}>
                <DialogContent className="max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>Detail Pembayaran SPP</DialogTitle>
                        <DialogDescription>
                            Informasi lengkap pembayaran SPP periode ini
                        </DialogDescription>
                    </DialogHeader>
                    {activePembayaran && (
                        <div className="space-y-4">
                            <div className="rounded-lg border bg-gradient-to-r from-blue-50 to-indigo-50 p-4">
                                <div className="flex items-center justify-between mb-3">
                                    <h3 className="font-semibold text-lg text-blue-900">
                                        {activePembayaran.bulan} {activePembayaran.tahun}
                                    </h3>
                                    {getStatusBadge(activePembayaran.status_bayar)}
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <p className="text-sm text-gray-600">Jumlah Tagihan</p>
                                        <p className="text-xl font-bold text-gray-900">
                                            {formatRupiah(activePembayaran.jumlah_spp)}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-gray-600">Jatuh Tempo</p>
                                        <p className="font-medium text-gray-900">
                                            {new Date(activePembayaran.tanggal_jatuh_tempo).toLocaleDateString('id-ID', {
                                                day: 'numeric',
                                                month: 'long',
                                                year: 'numeric'
                                            })}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {activePembayaran.status_bayar !== 'belum_bayar' && (
                                <div className="rounded-lg border bg-white p-4">
                                    <h3 className="font-semibold mb-3">Detail Pembayaran</h3>
                                    <div className="space-y-3">
                                        <div className="flex justify-between items-center p-3 bg-gray-50 rounded">
                                            <span className="text-gray-700">Tanggal Bayar:</span>
                                            <span className="font-medium">
                                                {activePembayaran.tanggal_bayar 
                                                    ? new Date(activePembayaran.tanggal_bayar).toLocaleDateString('id-ID', {
                                                        day: 'numeric',
                                                        month: 'long',
                                                        year: 'numeric'
                                                    })
                                                    : '-'}
                                            </span>
                                        </div>
                                        <div className="flex justify-between items-center p-3 bg-gray-50 rounded">
                                            <span className="text-gray-700">Jumlah Dibayar:</span>
                                            <span className="font-semibold text-green-700">
                                                {formatRupiah(activePembayaran.jumlah_dibayar || 0)}
                                            </span>
                                        </div>
                                        {activePembayaran.metode_bayar && (
                                            <div className="flex justify-between items-center p-3 bg-gray-50 rounded">
                                                <span className="text-gray-700">Metode Bayar:</span>
                                                <span className="font-medium capitalize">
                                                    {activePembayaran.metode_bayar.replace('_', ' ')}
                                                </span>
                                            </div>
                                        )}
                                        {activePembayaran.sisa_pembayaran !== null && activePembayaran.sisa_pembayaran > 0 && (
                                            <div className="flex justify-between items-center p-3 bg-yellow-50 rounded border border-yellow-200">
                                                <span className="text-yellow-800 font-medium">Sisa Pembayaran:</span>
                                                <span className="font-bold text-yellow-900">
                                                    {formatRupiah(activePembayaran.sisa_pembayaran)}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}

                            {activePembayaran.status_bayar === 'belum_bayar' && (
                                <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-4">
                                    <div className="flex items-start gap-3">
                                        <AlertCircle className="h-5 w-5 text-yellow-600 mt-0.5" />
                                        <div>
                                            <h4 className="font-semibold text-yellow-900">Pembayaran Belum Lunas</h4>
                                            <p className="text-sm text-yellow-800 mt-1">
                                                Segera lakukan pembayaran sebelum tanggal jatuh tempo untuk menghindari denda keterlambatan.
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            )}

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