<?php

namespace App\Services;

class KNNService
{
    /**
     * Predict class using K-Nearest Neighbors algorithm.
     *
     * @param array $queryPoint Features of the point to classify
     * @param array $trainingData Array of training data with features and class
     * @param int $k Number of neighbors to consider
     * @return array Prediction result with class and confidence
     */
    public function predict(array $queryPoint, array $trainingData, int $k = 5): array
    {
        if (empty($trainingData)) {
            return [
                'class' => 'belum_bayar',
                'confidence' => 0.0
            ];
        }

        // Calculate distances
        $distances = [];
        foreach ($trainingData as $index => $data) {
            $distance = $this->calculateDistance($queryPoint, $data['features']);
            $distances[] = [
                'index' => $index,
                'distance' => $distance,
                'class' => $data['class']
            ];
        }

        // Sort by distance (ascending)
        usort($distances, function ($a, $b) {
            return $a['distance'] <=> $b['distance'];
        });

        // Get k nearest neighbors
        $nearestNeighbors = array_slice($distances, 0, min($k, count($distances)));

        // Count votes for each class
        $classVotes = [];
        $totalWeight = 0;

        foreach ($nearestNeighbors as $neighbor) {
            $class = $neighbor['class'];
            $distance = $neighbor['distance'];
            
            // Use inverse distance weighting (avoid division by zero)
            $weight = $distance == 0 ? 1 : 1 / (1 + $distance);
            
            if (!isset($classVotes[$class])) {
                $classVotes[$class] = 0;
            }
            
            $classVotes[$class] += $weight;
            $totalWeight += $weight;
        }

        // Find the class with the most votes
        $predictedClass = array_key_exists('tepat_waktu', $classVotes) ? 'tepat_waktu' : 'belum_bayar';
        $maxVotes = 0;

        foreach ($classVotes as $class => $votes) {
            if ($votes > $maxVotes) {
                $maxVotes = $votes;
                $predictedClass = $class;
            }
        }

        // Calculate confidence as the proportion of votes for the winning class
        $confidence = $totalWeight > 0 ? $maxVotes / $totalWeight : 0;

        return [
            'class' => $predictedClass,
            'confidence' => $confidence,
            'class_votes' => $classVotes,
            'nearest_neighbors' => $nearestNeighbors
        ];
    }

    /**
     * Find k nearest neighbors for a query point.
     *
     * @param array $queryPoint Features of the query point
     * @param array $trainingData Training data
     * @param int $k Number of neighbors
     * @return array
     */
    public function findNearestNeighbors(array $queryPoint, array $trainingData, int $k = 5): array
    {
        $distances = [];
        
        foreach ($trainingData as $index => $data) {
            $distance = $this->calculateDistance($queryPoint, $data['features']);
            $distances[] = [
                'index' => $index,
                'distance' => $distance,
                'class' => $data['class'],
                'siswa_nama' => $data['siswa_nama'] ?? 'Unknown',
                'features' => $data['features']
            ];
        }

        // Sort by distance
        usort($distances, function ($a, $b) {
            return $a['distance'] <=> $b['distance'];
        });

        return array_slice($distances, 0, min($k, count($distances)));
    }

    /**
     * Calculate Euclidean distance between two points.
     *
     * @param array $point1
     * @param array $point2
     * @return float
     */
    private function calculateDistance(array $point1, array $point2): float
    {
        $sum = 0;
        $normalizedPoint1 = $this->normalizeFeatures($point1);
        $normalizedPoint2 = $this->normalizeFeatures($point2);
        
        foreach ($normalizedPoint1 as $key => $value) {
            if (isset($normalizedPoint2[$key])) {
                $sum += pow($value - $normalizedPoint2[$key], 2);
            }
        }
        
        return sqrt($sum);
    }

    /**
     * Normalize features to [0,1] range for better distance calculation.
     *
     * @param array $features
     * @return array
     */
    private function normalizeFeatures(array $features): array
    {
        $normalized = [];
        
        // Define normalization ranges for each feature
        $normalizationRanges = [
            'jumlah_terlambat_sebelumnya' => ['min' => 0, 'max' => 12], // 0-12 times
            'rata_rata_keterlambatan' => ['min' => 0, 'max' => 90], // 0-90 days
            'pendapatan_orang_tua' => ['min' => 0, 'max' => 20000000], // 0-20M IDR
            'jarak_rumah_sekolah' => ['min' => 0, 'max' => 100], // 0-100 km
            'jumlah_spp' => ['min' => 0, 'max' => 2000000], // 0-2M IDR
            'hari_sejak_jatuh_tempo' => ['min' => -30, 'max' => 180], // -30 to 180 days
        ];
        
        foreach ($features as $key => $value) {
            if (isset($normalizationRanges[$key])) {
                $min = $normalizationRanges[$key]['min'];
                $max = $normalizationRanges[$key]['max'];
                
                // Min-max normalization
                if ($max - $min != 0) {
                    $normalized[$key] = ($value - $min) / ($max - $min);
                } else {
                    $normalized[$key] = 0;
                }
                
                // Clamp to [0,1] range
                $normalized[$key] = max(0, min(1, $normalized[$key]));
            } else {
                $normalized[$key] = $value;
            }
        }
        
        return $normalized;
    }

    /**
     * Calculate weighted distance using feature importance.
     *
     * @param array $point1
     * @param array $point2
     * @param array $weights Feature weights
     * @return float
     */
        public function calculateWeightedDistance(array $point1, array $point2, array $weights = []): float
    {
        $sum = 0;
        $normalizedPoint1 = $this->normalizeFeatures($point1);
        $normalizedPoint2 = $this->normalizeFeatures($point2);

        foreach ($normalizedPoint1 as $key => $value) {
            if (isset($normalizedPoint2[$key])) {
                $weight = $weights[$key] ?? 1; // bobot default = 1
                $sum += $weight * pow($value - $normalizedPoint2[$key], 2);
            }
        }

        return sqrt($sum);
    }
}
