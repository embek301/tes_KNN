import { User, GraduationCap, MapPin, Phone, Mail, Users, Home, Calendar, FileText, DollarSign, Bus, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

interface Kelas {
    id: number;
    nama: string;
    tahun_akademik: string;
}

interface User {
    id: number;
    name: string;
    email: string;
    is_active: boolean;
}

interface Siswa {
    id: number;
    user_id: number;
    kelas_id: number;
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
    urutan_anak: string | number;
    kondisi_rumah: string;
    status: 'aktif' | 'non-aktif' | 'lulus' | 'pindah';
    tanggal_masuk: string;
    tanggal_keluar?: string;
    keterangan?: string;
    kelas?: Kelas;
    user?: User;
}

interface SiswaDetailProps {
    siswa: Siswa;
    onClose: () => void;
}

export default function SiswaDetail({ siswa, onClose }: SiswaDetailProps) {
    const formatRupiah = (amount: number) => {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0,
        }).format(amount);
    };

    const formatDate = (dateString: string) => {
        if (!dateString) return '-';
        return new Date(dateString).toLocaleDateString('id-ID', {
            day: '2-digit',
            month: 'long',
            year: 'numeric',
        });
    };

    const getStatusBadge = (status: string) => {
        const statusMap: Record<string, { label: string; className: string }> = {
            'aktif': { label: 'Aktif', className: 'bg-green-100 text-green-700 border-green-300' },
            'non-aktif': { label: 'Non-Aktif', className: 'bg-gray-100 text-gray-700 border-gray-300' },
            'lulus': { label: 'Lulus', className: 'bg-blue-100 text-blue-700 border-blue-300' },
            'pindah': { label: 'Pindah', className: 'bg-yellow-100 text-yellow-700 border-yellow-300' },
        };
        const statusInfo = statusMap[status] || statusMap['aktif'];
        return (
            <Badge variant="outline" className={`${statusInfo.className} px-3 py-1`}>
                {statusInfo.label}
            </Badge>
        );
    };

    const InfoSection = ({ title, icon: Icon, children }: { title: string; icon: any; children: React.ReactNode }) => (
        <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-4 pb-3 border-b border-gray-200">
                <Icon className="w-5 h-5 text-blue-600" />
                <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
            </div>
            {children}
        </div>
    );

    const InfoRow = ({ label, value }: { label: string; value: string | number | undefined | React.ReactNode }) => (
        <div className="flex py-2.5 border-b border-gray-100 last:border-0">
            <dt className="w-2/5 text-sm font-medium text-gray-600">{label}</dt>
            <dd className="w-3/5 text-sm text-gray-900">{value || '-'}</dd>
        </div>
    );

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" onClick={onClose}>
            <div className="bg-gray-50 rounded-lg w-full max-w-6xl max-h-[90vh] overflow-hidden flex flex-col" onClick={(e) => e.stopPropagation()}>
                {/* Header */}
                <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-6">
                    <div className="flex justify-between items-start">
                        <div className="flex-1">
                            <h2 className="text-2xl font-bold mb-2">{siswa.nama}</h2>
                            <div className="flex flex-wrap items-center gap-3 text-blue-100 text-sm">
                                <span className="flex items-center gap-1">
                                    <strong>NIS:</strong> {siswa.nis}
                                </span>
                                <span>•</span>
                                <span className="flex items-center gap-1">
                                    <strong>NISN:</strong> {siswa.nisn}
                                </span>
                                <span>•</span>
                                <span>{siswa.jenis_kelamin === 'L' ? 'Laki-laki' : 'Perempuan'}</span>
                            </div>
                        </div>
                        <div className="flex items-center gap-3 ml-4">
                            {getStatusBadge(siswa.status)}
                            <Button
                                onClick={onClose}
                                variant="ghost"
                                size="icon"
                                className="text-white hover:bg-white/20 rounded-lg"
                            >
                                <X className="w-5 h-5" />
                            </Button>
                        </div>
                    </div>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-6">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {/* Data Pribadi */}
                        <InfoSection title="Data Pribadi" icon={User}>
                            <dl className="space-y-0">
                                <InfoRow label="Nama Lengkap" value={siswa.nama} />
                                <InfoRow label="NIS" value={siswa.nis} />
                                <InfoRow label="NISN" value={siswa.nisn} />
                                <InfoRow label="Jenis Kelamin" value={siswa.jenis_kelamin === 'L' ? 'Laki-laki' : 'Perempuan'} />
                                <InfoRow label="Tempat Lahir" value={siswa.tempat_lahir} />
                                <InfoRow label="Tanggal Lahir" value={formatDate(siswa.tanggal_lahir)} />
                                <InfoRow label="Kelas" value={siswa.kelas ? `${siswa.kelas.nama} - ${siswa.kelas.tahun_akademik}` : '-'} />
                            </dl>
                        </InfoSection>

                        {/* Kontak */}
                        <InfoSection title="Informasi Kontak" icon={Phone}>
                            <dl className="space-y-0">
                                <InfoRow label="Email" value={siswa.email} />
                                <InfoRow label="No. Telepon" value={siswa.no_telp} />
                                <InfoRow label="Alamat" value={siswa.alamat} />
                                <InfoRow label="No. Telp Orang Tua" value={siswa.no_telp_orang_tua} />
                                <InfoRow 
                                    label="Status Akun" 
                                    value={
                                        <Badge variant="outline" className={siswa.user?.is_active ? 'bg-green-100 text-green-700 border-green-300' : 'bg-red-100 text-red-700 border-red-300'}>
                                            {siswa.user?.is_active ? 'Aktif' : 'Tidak Aktif'}
                                        </Badge>
                                    } 
                                />
                            </dl>
                        </InfoSection>

                        {/* Data Ayah */}
                        <InfoSection title="Data Ayah" icon={Users}>
                            <dl className="space-y-0">
                                <InfoRow label="Nama" value={siswa.nama_ayah} />
                                <InfoRow label="Pekerjaan" value={siswa.pekerjaan_ayah} />
                                <InfoRow label="Pendapatan" value={formatRupiah(siswa.pendapatan_ayah)} />
                            </dl>
                        </InfoSection>

                        {/* Data Ibu */}
                        <InfoSection title="Data Ibu" icon={Users}>
                            <dl className="space-y-0">
                                <InfoRow label="Nama" value={siswa.nama_ibu} />
                                <InfoRow label="Pekerjaan" value={siswa.pekerjaan_ibu} />
                                <InfoRow label="Pendapatan" value={formatRupiah(siswa.pendapatan_ibu)} />
                            </dl>
                        </InfoSection>

                        {/* Data Wali (jika ada) */}
                        {siswa.nama_wali && (
                            <InfoSection title="Data Wali" icon={Users}>
                                <dl className="space-y-0">
                                    <InfoRow label="Nama" value={siswa.nama_wali} />
                                    <InfoRow label="Pekerjaan" value={siswa.pekerjaan_wali} />
                                    <InfoRow label="Pendapatan" value={siswa.pendapatan_wali ? formatRupiah(siswa.pendapatan_wali) : '-'} />
                                </dl>
                            </InfoSection>
                        )}

                        {/* Total Pendapatan */}
                        <InfoSection title="Total Pendapatan Keluarga" icon={DollarSign}>
                            <dl className="space-y-0">
                                <InfoRow label="Pendapatan Ayah" value={formatRupiah(siswa.pendapatan_ayah)} />
                                <InfoRow label="Pendapatan Ibu" value={formatRupiah(siswa.pendapatan_ibu)} />
                                {siswa.pendapatan_wali && siswa.pendapatan_wali > 0 && (
                                    <InfoRow label="Pendapatan Wali" value={formatRupiah(siswa.pendapatan_wali)} />
                                )}
                                <div className="flex py-3 pt-4 border-t-2 border-blue-200 mt-2">
                                    <dt className="w-2/5 text-sm font-bold text-gray-900">Total Pendapatan</dt>
                                    <dd className="w-3/5 text-base font-bold text-blue-600">
                                        {formatRupiah(siswa.pendapatan_orang_tua_total)}
                                    </dd>
                                </div>
                            </dl>
                        </InfoSection>

                        {/* Transportasi & Rumah */}
                        <InfoSection title="Transportasi & Tempat Tinggal" icon={Home}>
                            <dl className="space-y-0">
                                <InfoRow label="Jarak Rumah-Sekolah" value={`${siswa.jarak_rumah_sekolah} km`} />
                                <InfoRow label="Transportasi" value={siswa.transportasi} />
                                <InfoRow label="Kondisi Rumah" value={siswa.kondisi_rumah} />
                            </dl>
                        </InfoSection>

                        {/* Data Keluarga */}
                        <InfoSection title="Data Keluarga" icon={Users}>
                            <dl className="space-y-0">
                                <InfoRow label="Jumlah Saudara" value={`${siswa.jumlah_saudara} orang`} />
                                <InfoRow label="Urutan Anak" value={`Anak ke-${siswa.urutan_anak}`} />
                            </dl>
                        </InfoSection>

                        {/* Status Akademik */}
                        <InfoSection title="Status Akademik" icon={GraduationCap}>
                            <dl className="space-y-0">
                                <InfoRow label="Status" value={getStatusBadge(siswa.status)} />
                                <InfoRow label="Tanggal Masuk" value={formatDate(siswa.tanggal_masuk)} />
                                {siswa.tanggal_keluar && (
                                    <InfoRow label="Tanggal Keluar" value={formatDate(siswa.tanggal_keluar)} />
                                )}
                            </dl>
                        </InfoSection>

                        {/* Keterangan */}
                        {siswa.keterangan && (
                            <div className="lg:col-span-2">
                                <InfoSection title="Keterangan" icon={FileText}>
                                    <p className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">{siswa.keterangan}</p>
                                </InfoSection>
                            </div>
                        )}
                    </div>
                </div>

                {/* Footer */}
                <div className="bg-white border-t border-gray-200 p-4 flex justify-end gap-3">
                    <Button
                        onClick={onClose}
                        variant="outline"
                        className="px-6"
                    >
                        Tutup
                    </Button>
                </div>
            </div>
        </div>
    );
}