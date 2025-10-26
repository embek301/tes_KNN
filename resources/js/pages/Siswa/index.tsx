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
import { useEffect, useState } from 'react';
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import AppLayout from '@/layouts/app-layout';
import { BreadcrumbItem, PageProps } from '@/types';
import { Eye, GraduationCap, MoreHorizontal, PencilIcon, TrashIcon, UserPlus } from 'lucide-react';
import SiswaForm from './SiswaForm';
import SiswaDetail from './SiswaDetail';

// Tipe untuk Kelas
interface Kelas {
    id: number;
    nama: string;
    tahun_akademik: string;
}

// Tipe untuk Guru
interface Guru {
    id: number;
    nip: string;
    nama: string;
}

// Tipe untuk User
interface User {
    id: number;
    name: string;
    email: string;
    is_active: boolean;
}

// Tipe untuk Wali Kelas (relasi dengan Guru)
interface WaliKelas {
    id: number;
    nip: string;
    nama: string;
}

// Tipe untuk data Siswa (sesuai model SiswaKelas)
interface Siswa {
    id: number;
    user_id: number;
    kelas_id: number;
    wali_kelas_id?: number; // Tambahkan field wali_kelas_id
    nama: string;
    nis: string;
    nisn: string;
    jenis_kelamin: 'L' | 'P';
    tanggal_lahir: string;
    tempat_lahir: string;
    alamat: string;
    no_telp: string;
    email: string;
    nama_ayah: string;
    nama_ibu: string;
    nama_wali?: string;
    pekerjaan_ayah: string;
    pekerjaan_ibu: string;
    pekerjaan_wali?: string;
    pendapatan_ayah: number;
    pendapatan_ibu: number;
    pendapatan_wali?: number;
    pendapatan_orang_tua_total: number;
    no_telp_orang_tua: string;
    jarak_rumah_sekolah: number;
    transportasi: string;
    jumlah_saudara: number;
    urutan_anak: number;
    kondisi_rumah: string;
    status: 'aktif' | 'non-aktif' | 'lulus' | 'pindah';
    tanggal_masuk: string;
    tanggal_keluar?: string;
    keterangan?: string;
    user?: User;
    kelas: Kelas;
    wali_kelas?: WaliKelas; // Tambahkan relasi wali_kelas
}

// Props untuk komponen Siswa
interface SiswaIndexProps extends PageProps {
    siswa: Siswa[];
    kelas: Kelas[];
    guru: Guru[]; // Tambahkan prop guru
    message?: string;
    error?: string;
}

export default function SiswaIndex({ siswa = [], kelas = [], guru = [], message, error }: SiswaIndexProps) {
    const siswaData = Array.isArray(siswa) ? siswa : [];
    const kelasData = Array.isArray(kelas) ? kelas : [];
    const guruData = Array.isArray(guru) ? guru : []; // Pastikan guru adalah array
    
    // Debug log untuk melihat data yang diterima
    console.log('Data dari controller:', { siswa: siswaData.length, kelas: kelasData.length, guru: guruData.length });

    const [sorting, setSorting] = useState<SortingState>([]);
    const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
    const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
    const [rowSelection, setRowSelection] = useState({});

    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
    const [isDetailDialogOpen, setIsDetailDialogOpen] = useState(false);
    
    const [activeSiswa, setActiveSiswa] = useState<Siswa | null>(null);
    const [dialogMode, setDialogMode] = useState<'create' | 'edit'>('create');

    useEffect(() => {
        if (message) {
            toast.success(message);
        }
        if (error) {
            toast.error(error);
        }
    }, [message, error]);

    const handleAddSiswa = () => {
        setActiveSiswa(null);
        setDialogMode('create');
        setIsDialogOpen(true);
    };

    const handleEditSiswa = (siswa: Siswa) => {
        setActiveSiswa(siswa);
        setDialogMode('edit');
        setIsDialogOpen(true);
    };

    const handleViewDetail = (siswa: Siswa) => {
        setActiveSiswa(siswa);
        setIsDetailDialogOpen(true);
    };

    const handleDeleteConfirm = (siswa: Siswa) => {
        setActiveSiswa(siswa);
        setIsDeleteDialogOpen(true);
    };

    const handleDelete = () => {
        if (activeSiswa) {
            router.delete(route('siswa.destroy', activeSiswa.id), {
                onSuccess: () => {
                    toast.success('Data siswa berhasil dihapus');
                    setIsDeleteDialogOpen(false);
                },
                onError: () => {
                    toast.error('Gagal menghapus data siswa');
                    setIsDeleteDialogOpen(false);
                },
            });
        }
    };

    const getStatusBadge = (status: string) => {
        const statusMap = {
            'aktif': 'bg-green-100 text-green-800',
            'non-aktif': 'bg-red-100 text-red-800',
            'lulus': 'bg-blue-100 text-blue-800',
            'pindah': 'bg-yellow-100 text-yellow-800',
        };
        return statusMap[status as keyof typeof statusMap] || 'bg-gray-100 text-gray-800';
    };

    const columns: ColumnDef<Siswa>[] = [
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
            accessorKey: 'nis',
            header: 'NIS',
            cell: ({ row }) => <div className="font-mono text-sm">{row.getValue('nis')}</div>,
        },
        {
            accessorKey: 'nama',
            header: 'Nama Siswa',
            cell: ({ row }) => <div className="font-medium">{row.getValue('nama')}</div>,
        },
        {
            accessorKey: 'jenis_kelamin',
            header: 'L/P',
            cell: ({ row }) => (
                <Badge variant="outline" className={row.getValue('jenis_kelamin') === 'L' ? 'bg-blue-50' : 'bg-pink-50'}>
                    {row.getValue('jenis_kelamin')}
                </Badge>
            ),
        },
        {
            accessorKey: 'kelas',
            header: 'Kelas',
            cell: ({ row }) => {
                const kelas = row.original.kelas;
                return (
                    <Badge variant="outline" className="bg-indigo-100 text-indigo-800">
                        {kelas?.nama || 'Tidak Ada Kelas'}
                    </Badge>
                );
            },
        },
        {
            accessorKey: 'wali_kelas',
            header: 'Wali Kelas',
            cell: ({ row }) => {
                const waliKelas = row.original.wali_kelas;
                return (
                    <div className="text-sm">
                        {waliKelas ? (
                            <span className="text-gray-700">{waliKelas.nama}</span>
                        ) : (
                            <span className="text-gray-400 italic">Belum ditentukan</span>
                        )}
                    </div>
                );
            },
        },
        {
            accessorKey: 'no_telp',
            header: 'No. Telepon',
            cell: ({ row }) => <div className="text-sm">{row.getValue('no_telp')}</div>,
        },
        {
            accessorKey: 'status',
            header: 'Status',
            cell: ({ row }) => {
                const status = row.getValue('status') as string;
                return (
                    <Badge variant="outline" className={getStatusBadge(status)}>
                        {status.charAt(0).toUpperCase() + status.slice(1)}
                    </Badge>
                );
            },
        },
        {
            id: 'actions',
            cell: ({ row }) => {
                const siswa = row.original;
                return (
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                                <MoreHorizontal className="h-4 w-4" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Tindakan</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => handleViewDetail(siswa)} className="cursor-pointer">
                                <Eye className="mr-2 h-4 w-4" />
                                Lihat Detail
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleEditSiswa(siswa)} className="cursor-pointer">
                                <PencilIcon className="mr-2 h-4 w-4" />
                                Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleDeleteConfirm(siswa)} className="cursor-pointer text-red-600">
                                <TrashIcon className="mr-2 h-4 w-4" />
                                Hapus
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                );
            },
        },
    ];

    const table = useReactTable({
        data: siswaData,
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
        { title: 'Data Siswa', href: route('siswa.index') },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Data Siswa" />
            <Toaster position="top-right" richColors />

            <div className="p-4">
                <div className="mb-6 rounded-lg bg-gradient-to-r from-blue-50 to-cyan-50 p-6">
                    <div className="mx-auto max-w-5xl">
                        <h1 className="text-2xl font-bold text-blue-800">Data Siswa</h1>
                        <p className="mt-2 text-blue-600">Kelola data lengkap siswa dan informasi akademik</p>
                    </div>
                </div>

                <Card className="shadow-md">
                    <CardHeader>
                        <div className="flex items-center justify-between">
                            <div>
                                <CardTitle className="flex items-center gap-2 text-xl">
                                    <GraduationCap className="h-5 w-5 text-blue-600" />
                                    Daftar Siswa
                                </CardTitle>
                                <CardDescription>Informasi lengkap data siswa</CardDescription>
                            </div>
                            <Button onClick={handleAddSiswa} className="bg-blue-600 hover:bg-blue-700">
                                <UserPlus className="mr-2 h-4 w-4" /> Tambah Siswa
                            </Button>
                        </div>
                    </CardHeader>
                    <CardContent className="pt-6">
                        <div className="mb-4 flex items-center gap-4">
                            <Input
                                placeholder="Cari berdasarkan nama..."
                                value={(table.getColumn('nama')?.getFilterValue() as string) ?? ''}
                                onChange={(event) => table.getColumn('nama')?.setFilterValue(event.target.value)}
                                className="max-w-sm"
                            />
                            <Input
                                placeholder="Cari berdasarkan NIS..."
                                value={(table.getColumn('nis')?.getFilterValue() as string) ?? ''}
                                onChange={(event) => table.getColumn('nis')?.setFilterValue(event.target.value)}
                                className="max-w-sm"
                            />
                        </div>

                        <div className="rounded-md border">
                            <Table>
                                <TableHeader>
                                    {table.getHeaderGroups().map((headerGroup) => (
                                        <TableRow key={headerGroup.id}>
                                            {headerGroup.headers.map((header) => (
                                                <TableHead key={header.id}>
                                                    {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                                                </TableHead>
                                            ))}
                                        </TableRow>
                                    ))}
                                </TableHeader>
                                <TableBody>
                                    {table.getRowModel().rows?.length ? (
                                        table.getRowModel().rows.map((row) => (
                                            <TableRow key={row.id} data-state={row.getIsSelected() && 'selected'}>
                                                {row.getVisibleCells().map((cell) => (
                                                    <TableCell key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>
                                                ))}
                                            </TableRow>
                                        ))
                                    ) : (
                                        <TableRow>
                                            <TableCell colSpan={columns.length} className="h-24 text-center">
                                                Tidak ada data siswa.
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </div>

                        <div className="flex items-center justify-end space-x-2 py-4">
                            <div className="flex-1 text-sm text-muted-foreground">
                                {table.getFilteredSelectedRowModel().rows.length} dari {table.getFilteredRowModel().rows.length} baris dipilih.
                            </div>
                            <div className="space-x-2">
                                <Button variant="outline" size="sm" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>
                                    Sebelumnya
                                </Button>
                                <Button variant="outline" size="sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>
                                    Berikutnya
                                </Button>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Dialog Form - PENTING: Tambahkan prop guru */}
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>{dialogMode === 'create' ? 'Tambah Siswa Baru' : 'Edit Data Siswa'}</DialogTitle>
                        <DialogDescription>
                            {dialogMode === 'create' ? 'Isi formulir lengkap data siswa baru.' : 'Perbarui informasi data siswa.'}
                        </DialogDescription>
                    </DialogHeader>
                    <SiswaForm 
                        siswa={activeSiswa} 
                        mode={dialogMode} 
                        kelas={kelasData} 
                        guru={guruData}
                        onSuccess={() => setIsDialogOpen(false)} 
                    />
                </DialogContent>
            </Dialog>

            {/* Detail Dialog - Using SiswaDetail Component */}
            {isDetailDialogOpen && activeSiswa && (
                <SiswaDetail 
                    siswa={activeSiswa} 
                    onClose={() => setIsDetailDialogOpen(false)} 
                />
            )}

            {/* Delete Dialog */}
            <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Hapus Data Siswa</AlertDialogTitle>
                        <AlertDialogDescription>
                            Apakah Anda yakin ingin menghapus data siswa <span className="font-medium">{activeSiswa?.nama}</span>? Tindakan ini tidak dapat dibatalkan.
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
        </AppLayout>
    );
}