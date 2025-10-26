import { NavFooter } from '@/components/nav-footer';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar';
import { PageProps, type NavItem } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import {
    Award,
    BookmarkIcon,
    BookOpen,
    CreditCard,
    ClipboardList,
    FileText,
    GraduationCap,
    LayoutGrid,
    LineChart,
    UserCircle2,
    Users,
    DollarSign,
    TrendingUp,
    Wallet
} from 'lucide-react';
import AppLogo from './app-logo';

interface CustomProps extends PageProps {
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

export function AppSidebar() {
    const { auth } = usePage<CustomProps>().props;
    const roles = auth.user?.roles?.map(role => role.name) || [];
    
    // Menu dasar untuk semua pengguna
    const dashboardMenu: NavItem[] = [
        {
            title: 'Dashboard',
            href: '/dashboard',
            icon: LayoutGrid,
        },
    ];
    
    // Menu untuk Admin
    const adminMenu: NavItem[] = [
        {
            title: 'Pengguna',
            href: '/admin/users',
            icon: Users,
        },
        {
            title: 'Kelas',
            href: '/admin/kelas',
            icon: BookmarkIcon,
        },
        {
            title: 'Siswa',
            href: '/admin/siswa',
            icon: UserCircle2,
        },
        {
            title: 'Mata Pelajaran',
            href: '/admin/mata-pelajaran',
            icon: BookOpen,
        },
        {
            title: 'Guru',
            href: '/guru',
            icon: GraduationCap,
        },
        {
            title: 'Pembayaran SPP',
            href: '/pembayaran-spp',
            icon: Wallet,
        },
        {
            title: 'Prediksi SPP',
            href: '/prediksi-spp',
            icon: TrendingUp,
        },
        
    ];
    
    // Menu untuk Kepala Sekolah
    const kepalaSekolahMenu: NavItem[] = [
        {
            title: 'Data Guru',
            href: '/guru',
            icon: GraduationCap,
        },
        {
            title: 'Pembayaran SPP',
            href: '/pembayaran-spp',
            icon: Wallet,
        },
        {
            title: 'Prediksi SPP',
            href: '/prediksi-spp',
            icon: TrendingUp,
        },
       
        
    ];
    
    // Menu untuk Guru
    const guruMenu: NavItem[] = [
       
    ];
    
    // Menu untuk Siswa
    const siswaMenu: NavItem[] = [
        {
            title: 'Pembayaran SPP Saya',
            href: '/pembayaran-spp-saya',
            icon: DollarSign,
        },
    ];
    
    // Menentukan menu yang akan ditampilkan berdasarkan role
    let mainNavItems = [...dashboardMenu];
    
    if (roles.includes('admin')) {
        mainNavItems = [...mainNavItems, ...adminMenu];
    } else if (roles.includes('kepala_sekolah')) {
        mainNavItems = [...mainNavItems, ...kepalaSekolahMenu];
    } else if (roles.includes('guru')) {
        mainNavItems = [...mainNavItems, ...guruMenu];
    } else if (roles.includes('siswa')) {
        mainNavItems = [...mainNavItems, ...siswaMenu];
    }

    const footerNavItems: NavItem[] = [];

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href="/dashboard" prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavMain items={mainNavItems} />
            </SidebarContent>

            <SidebarFooter>
                <NavFooter items={footerNavItems} className="mt-auto" />
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}