<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>Laporan Prediksi Pembayaran SPP</title>
    <style>
        @page {
            margin: 1cm;
        }
        body {
            font-family: Arial, sans-serif;
            font-size: 9pt;
        }
        .header {
            text-align: center;
            margin-bottom: 20px;
            border-bottom: 3px solid #4F46E5;
            padding-bottom: 10px;
        }
        .header h1 {
            margin: 5px 0;
            color: #4F46E5;
            font-size: 18pt;
        }
        .header p {
            margin: 2px 0;
            color: #666;
        }
        .stats-container {
            display: table;
            width: 100%;
            margin-bottom: 15px;
        }
        .stats-box {
            display: table-cell;
            width: 25%;
            padding: 8px;
            text-align: center;
            border: 1px solid #ddd;
            background: #f9fafb;
        }
        .stats-box h3 {
            margin: 0 0 5px 0;
            font-size: 11pt;
            color: #374151;
        }
        .stats-box .number {
            font-size: 20pt;
            font-weight: bold;
            color: #4F46E5;
        }
        .prediction-stats {
            margin: 15px 0;
            padding: 10px;
            background: #EEF2FF;
            border-left: 4px solid #4F46E5;
        }
        .prediction-stats h2 {
            margin: 0 0 10px 0;
            color: #4F46E5;
            font-size: 12pt;
        }
        .prediction-row {
            display: table;
            width: 100%;
            margin: 5px 0;
        }
        .prediction-item {
            display: table-cell;
            width: 25%;
            padding: 5px;
        }
        table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 15px;
            font-size: 8pt;
        }
        th {
            background-color: #4F46E5;
            color: white;
            padding: 6px 4px;
            text-align: left;
            font-weight: bold;
        }
        td {
            padding: 5px 4px;
            border-bottom: 1px solid #E5E7EB;
        }
        tr:nth-child(even) {
            background-color: #F9FAFB;
        }
        .badge {
            display: inline-block;
            padding: 2px 6px;
            border-radius: 3px;
            font-size: 7pt;
            font-weight: bold;
        }
        .badge-green {
            background-color: #D1FAE5;
            color: #065F46;
        }
        .badge-yellow {
            background-color: #FEF3C7;
            color: #92400E;
        }
        .badge-red {
            background-color: #FEE2E2;
            color: #991B1B;
        }
        .badge-blue {
            background-color: #DBEAFE;
            color: #1E40AF;
        }
        .badge-gray {
            background-color: #F3F4F6;
            color: #374151;
        }
        .footer {
            margin-top: 20px;
            padding-top: 10px;
            border-top: 1px solid #ddd;
            text-align: center;
            font-size: 8pt;
            color: #666;
        }
    </style>
</head>
<body>
    <div class="header">
        <h1>LAPORAN PREDIKSI PEMBAYARAN SPP</h1>
        <p><strong>SMP Penida</strong></p>
        <p>Analisis Prediksi menggunakan Algoritma K-Nearest Neighbors (KNN)</p>
        <p>Digenerate pada: {{ $generated_at }}</p>
    </div>

    <!-- Statistics Cards -->
    <div class="stats-container">
        <div class="stats-box">
            <h3>Total Siswa</h3>
            <div class="number">{{ $stats['total_siswa'] }}</div>
        </div>
        <div class="stats-box">
            <h3>Tepat Waktu</h3>
            <div class="number" style="color: #10B981;">{{ $stats['tepat_waktu'] }}</div>
        </div>
        <div class="stats-box">
            <h3>Terlambat</h3>
            <div class="number" style="color: #F59E0B;">{{ $stats['terlambat'] }}</div>
        </div>
        <div class="stats-box">
            <h3>Belum Bayar</h3>
            <div class="number" style="color: #EF4444;">{{ $stats['belum_bayar'] }}</div>
        </div>
    </div>

    <!-- Prediction Statistics -->
    <div class="prediction-stats">
        <h2>Statistik Prediksi KNN</h2>
        <div class="prediction-row">
            <div class="prediction-item">
                <strong>Akan Tepat Waktu:</strong> {{ $prediksi_stats['akan_tepat_waktu'] }} siswa
            </div>
            <div class="prediction-item">
                <strong>Akan Terlambat:</strong> {{ $prediksi_stats['akan_terlambat'] }} siswa
            </div>
            <div class="prediction-item">
                <strong>Risiko Tidak Bayar:</strong> {{ $prediksi_stats['akan_tidak_bayar'] }} siswa
            </div>
            <div class="prediction-item">
                <strong>Akurasi Prediksi:</strong> {{ number_format($prediksi_stats['akurasi_prediksi'], 2) }}%
            </div>
        </div>
    </div>

    <!-- Data Table -->
    <table>
        <thead>
            <tr>
                <th style="width: 3%;">No</th>
                <th style="width: 15%;">Nama Siswa</th>
                <th style="width: 8%;">Kelas</th>
                <th style="width: 10%;">Periode</th>
                <th style="width: 10%;">Jumlah SPP</th>
                <th style="width: 12%;">Status Bayar</th>
                <th style="width: 14%;">Prediksi KNN</th>
                <th style="width: 7%;">Conf.</th>
                <th style="width: 7%;">Terlambat</th>
                <th style="width: 8%;">Avg Delay</th>
            </tr>
        </thead>
        <tbody>
            @foreach($pembayaranSPP as $index => $pembayaran)
            <tr>
                <td>{{ $index + 1 }}</td>
                <td>{{ $pembayaran['siswa_nama'] }}</td>
                <td>{{ $pembayaran['kelas'] }}</td>
                <td>{{ $pembayaran['bulan'] }} {{ $pembayaran['tahun'] }}</td>
                <td>Rp {{ number_format($pembayaran['jumlah_spp'], 0, ',', '.') }}</td>
                <td>
                    @if($pembayaran['status_bayar'] === 'tepat_waktu')
                        <span class="badge badge-green">Tepat Waktu</span>
                    @elseif($pembayaran['status_bayar'] === 'terlambat')
                        <span class="badge badge-yellow">Terlambat</span>
                    @else
                        <span class="badge badge-red">Belum Bayar</span>
                    @endif
                </td>
                <td>
                    @if($pembayaran['prediksi_status'] === 'tepat_waktu')
                        <span class="badge badge-blue">Akan Tepat Waktu</span>
                    @elseif($pembayaran['prediksi_status'] === 'terlambat')
                        <span class="badge badge-yellow">Akan Terlambat</span>
                    @elseif($pembayaran['prediksi_status'] === 'belum_bayar')
                        <span class="badge badge-red">Risiko Tinggi</span>
                    @else
                        <span class="badge badge-gray">Belum Diprediksi</span>
                    @endif
                </td>
                <td>{{ $pembayaran['confidence_score'] ? number_format($pembayaran['confidence_score'] * 100, 1) . '%' : '-' }}</td>
                <td>{{ $pembayaran['jumlah_terlambat_sebelumnya'] }}x</td>
                <td>{{ number_format($pembayaran['rata_rata_keterlambatan'], 1) }} hari</td>
            </tr>
            @endforeach
        </tbody>
    </table>

    <div class="footer">
        <p><strong>Laporan Prediksi Pembayaran SPP - SMP Penida</strong></p>
        <p>Dokumen ini digenerate secara otomatis oleh sistem prediksi KNN</p>
    </div>
</body>
</html>