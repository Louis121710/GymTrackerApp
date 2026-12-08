import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, Dimensions, TouchableOpacity, FlatList } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { LineChart } from 'react-native-chart-kit';
import appStyle from '../../appStyle';
import { loadEntries, getCurrentUser, loadWorkoutLogs, loadPersonalRecords } from '../utils/storage';
import StatCard from '../components/ui/StatCard';
import ExerciseCard from '../components/features/ExerciseCard';
import EdgePanel from '../components/features/EdgePanel';
import EdgePanelTrigger from '../components/features/EdgePanelTrigger';
import { formatDateLabel } from '../utils/formatters';
import { useNavigation } from '@react-navigation/native';
import styles from './StatsPage.styles';

// Screen displaying various statistics and charts for workout data
const StatsPage = () => {
  const navigation = useNavigation();
  const [entries, setEntries] = useState([]);
  const [workoutLogs, setWorkoutLogs] = useState([]);
  const [personalRecords, setPersonalRecords] = useState({});
  const [activeTab, setActiveTab] = useState('workouts');
  const [workoutChartTab, setWorkoutChartTab] = useState('weight');
  const [exerciseMetric, setExerciseMetric] = useState('weight');
  const [timeRange, setTimeRange] = useState('week');
  const [selectedExercise, setSelectedExercise] = useState(null);
  const [exerciseStats, setExerciseStats] = useState({});
  const [edgePanelVisible, setEdgePanelVisible] = useState(false);
  const [edgePanelSide, setEdgePanelSide] = useState('right'); // 'left' or 'right'
  const isFocused = useIsFocused();

  useEffect(() => {
    loadAllData();
  }, [isFocused]);

  const loadAllData = async () => {
    const username = await getCurrentUser();
    if (!username) {
      setEntries([]);
      setWorkoutLogs([]);
      setPersonalRecords({});
      return;
    }
    
    const loadedEntries = await loadEntries(username);
    const safeEntries = Array.isArray(loadedEntries) ? loadedEntries : [];
    const sortedEntries = safeEntries.sort((a, b) => a.timestamp - b.timestamp);
    setEntries(sortedEntries);

    const logs = await loadWorkoutLogs(username);
    const safeLogs = Array.isArray(logs) ? logs : [];
    setWorkoutLogs(safeLogs);

    const prs = await loadPersonalRecords(username);
    setPersonalRecords(prs);

    // Process exercise stats
    processExerciseStats(safeLogs);
  };

  const processExerciseStats = (logs) => {
    if (!logs || !Array.isArray(logs)) return;
    const stats = {};
    
    logs.forEach(log => {
      if (log.exercises && Array.isArray(log.exercises)) {
        log.exercises.forEach(exercise => {
          if (!exercise.name) return;
          
          const exerciseName = exercise.name.toLowerCase();
          if (!stats[exerciseName]) {
            stats[exerciseName] = {
              name: exercise.name,
              sessions: [],
              totalSets: 0,
              totalVolume: 0,
              maxWeight: 0,
              maxReps: 0,
              maxVolume: 0,
              avgWeight: 0,
              avgReps: 0,
              lastPerformed: null
            };
          }

          const exerciseData = stats[exerciseName];
          exerciseData.sessions.push({
            date: log.date,
            timestamp: log.timestamp,
            sets: exercise.sets || []
          });

          if (exercise.sets && Array.isArray(exercise.sets)) {
            exercise.sets.forEach(set => {
              const weight = parseFloat(set.weight) || 0;
              const reps = parseFloat(set.reps) || 0;
              const volume = weight * reps;

              exerciseData.totalSets++;
              exerciseData.totalVolume += volume;
              
              if (weight > exerciseData.maxWeight) exerciseData.maxWeight = weight;
              if (reps > exerciseData.maxReps) exerciseData.maxReps = reps;
              if (volume > exerciseData.maxVolume) exerciseData.maxVolume = volume;
            });
          }

          if (log.timestamp && (!exerciseData.lastPerformed || log.timestamp > exerciseData.lastPerformed)) {
            exerciseData.lastPerformed = log.timestamp;
          }
        });
      }
    });

    // Calculate averages
    Object.keys(stats).forEach(key => {
      const data = stats[key];
      if (data.totalSets > 0) {
        const allWeights = [];
        const allReps = [];
        
        data.sessions.forEach(session => {
          session.sets.forEach(set => {
            const weight = parseFloat(set.weight) || 0;
            const reps = parseFloat(set.reps) || 0;
            if (weight > 0) allWeights.push(weight);
            if (reps > 0) allReps.push(reps);
          });
        });

        data.avgWeight = allWeights.length > 0 
          ? allWeights.reduce((a, b) => a + b, 0) / allWeights.length 
          : 0;
        data.avgReps = allReps.length > 0 
          ? allReps.reduce((a, b) => a + b, 0) / allReps.length 
          : 0;
      }
    });

    setExerciseStats(stats);
  };

  const getFilteredData = () => {
    if (!entries || !Array.isArray(entries) || entries.length === 0) return [];
    
    const now = new Date();
    now.setHours(0, 0, 0, 0); // Set to start of today
    
    const filtered = entries.filter(entry => {
      if (!entry.timestamp) return false;

      const entryDate = new Date(entry.timestamp);
      entryDate.setHours(0, 0, 0, 0);
      
      const diffTime = now - entryDate;
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      switch (timeRange) {
        case 'week': 
          // Last 7 days including today
          return diffDays >= 0 && diffDays < 7;
        case 'month': 
          // Last 30 days including today
          return diffDays >= 0 && diffDays < 30;
        case 'all': 
          return true;
        default: 
          return diffDays >= 0 && diffDays < 7;
      }
    });

    // Sort by timestamp (oldest to newest)
    return filtered.sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
  };


  const getWeightChartData = () => {
    const filteredData = getFilteredData();

    if (!filteredData || !Array.isArray(filteredData) || filteredData.length === 0) {
      return {
        labels: ['No Data'],
        datasets: [{ data: [0] }],
      };
    }

    // Get weight values and labels - ensure they match exactly
    const chartData = (Array.isArray(filteredData) ? filteredData : [])
      .filter(entry => entry.body_weight && parseFloat(entry.body_weight) > 0)
      .map(entry => ({
        weight: parseFloat(entry.body_weight),
        timestamp: entry.timestamp
      }));

    if (chartData.length === 0) {
      return {
        labels: ['No Data'],
        datasets: [{ data: [0] }],
      };
    }

    // Get min and max weights from all entered values
    const weights = chartData.map(item => item.weight);
    const minWeight = Math.min(...weights);
    const maxWeight = Math.max(...weights);

    // Calculate Y-axis range: 1.5kg below min and 1.5kg above max
    const yAxisMin = Math.max(0, minWeight - 1.5);
    const yAxisMax = maxWeight + 1.5;

    // Format dates as "1/16" (month/day)
    const labels = chartData.map(item => {
      const date = new Date(item.timestamp);
      const month = date.getMonth() + 1; // getMonth() returns 0-11
      const day = date.getDate();
      return `${month}/${day}`;
    });

    // Two single-point, fully transparent series only force the Y-axis range. (Padding the real
    // series with fake start/end values draws a spurious spike at both ends of the line, and a
    // two-point helper series would get an area fill; a single point has no area.)
    const hiddenRangePoint = (value) => ({
      data: [value],
      color: () => 'rgba(0, 0, 0, 0)',
      strokeWidth: 0,
      withDots: false,
    });

    return {
      labels,
      datasets: [
        {
          data: weights,
          color: (opacity = 1) => '#FF6B35', // Orange accent from gradient
          strokeWidth: 3, // Premium line width
        },
        hiddenRangePoint(yAxisMin),
        hiddenRangePoint(yAxisMax),
      ],
    };
  };

  const getWorkoutChartData = () => {
    // Filter workout logs by time range
    if (!workoutLogs || !Array.isArray(workoutLogs)) {
      return {
        labels: ['No Data'],
        datasets: [{ data: [0] }],
      };
    }
    const now = new Date();
    const filteredLogs = workoutLogs.filter(log => {
      if (!log.timestamp) return false;
      const logDate = new Date(log.timestamp);
      const diffTime = Math.abs(now - logDate);
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      switch (timeRange) {
        case 'week': return diffDays <= 7;
        case 'month': return diffDays <= 30;
        case 'all': return true;
        default: return diffDays <= 7;
      }
    });

    if (filteredLogs.length === 0) {
      return {
        labels: ['No Data'],
        datasets: [{ data: [0] }],
      };
    }

    // Group by date and calculate total volume per day
    const dailyVolume = {};
    filteredLogs.forEach(log => {
      if (!log.timestamp || !log.exercises) return;
      
      const dateKey = new Date(log.timestamp).toDateString();
      let workoutVolume = 0;

      if (Array.isArray(log.exercises)) {
        log.exercises.forEach(exercise => {
          if (exercise.sets && Array.isArray(exercise.sets)) {
            exercise.sets.forEach(set => {
              const weight = parseFloat(set.weight) || 0;
              const reps = parseFloat(set.reps) || 0;
              workoutVolume += weight * reps;
            });
          }
        });
      }

      dailyVolume[dateKey] = (dailyVolume[dateKey] || 0) + workoutVolume;
    });

    const dates = Object.keys(dailyVolume).sort((a, b) => 
      new Date(a).getTime() - new Date(b).getTime()
    );

    // Show data in chronological order (oldest to newest, left to right)
    return {
      labels: (Array.isArray(dates) ? dates : []).map(date => formatDateLabel(new Date(date).getTime(), timeRange)),
      datasets: [{
        data: (Array.isArray(dates) ? dates : []).map(date => Math.round(dailyVolume[date])),
        color: () => '#FF6B35', // Orange accent from gradient
        strokeWidth: 3, // Premium line width
      }],
    };
  };

  const getExerciseChartData = (exerciseName, metric = 'weight') => {
    if (!selectedExercise || !exerciseStats[selectedExercise.toLowerCase()]) {
      return {
        labels: ['No Data'],
        datasets: [{ data: [0] }],
      };
    }

    const exerciseData = exerciseStats[selectedExercise.toLowerCase()];
    if (!exerciseData || !exerciseData.sessions || !Array.isArray(exerciseData.sessions)) {
      return {
        labels: ['No Data'],
        datasets: [{ data: [0] }],
      };
    }
    
    const sessions = exerciseData.sessions
      .sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0))
      .slice(-10); // Last 10 sessions

    if (!sessions || sessions.length === 0) {
      return {
        labels: ['No Data'],
        datasets: [{ data: [0] }],
      };
    }

    let data = [];
    sessions.forEach(session => {
      const sets = Array.isArray(session.sets) ? session.sets : [];
      if (metric === 'weight') {
        const maxWeight = sets.length > 0 ? Math.max(...(Array.isArray(sets) ? sets : []).map(s => parseFloat(s.weight) || 0)) : 0;
        data.push(maxWeight);
      } else if (metric === 'reps') {
        const maxReps = sets.length > 0 ? Math.max(...(Array.isArray(sets) ? sets : []).map(s => parseFloat(s.reps) || 0)) : 0;
        data.push(maxReps);
      } else if (metric === 'volume') {
        const totalVolume = sets.reduce((sum, s) => {
          return sum + ((parseFloat(s.weight) || 0) * (parseFloat(s.reps) || 0));
        }, 0);
        data.push(totalVolume);
      }
    });

    return {
      labels: (Array.isArray(sessions) ? sessions : []).map(s => formatDateLabel(s.timestamp, timeRange)),
      datasets: [{
        data: data,
        color: () => '#FF6B35', // Orange accent from gradient
        strokeWidth: 3, // Premium line width
      }],
    };
  };

  const getCardioStats = () => {
    const filteredData = getFilteredData();
    const totalCardio = filteredData.filter(entry => entry.did_cardio).length;
    const cardioPercentage = filteredData.length > 0 ? (totalCardio / filteredData.length) * 100 : 0;

    return { totalCardio, cardioPercentage: cardioPercentage.toFixed(1) };
  };

  const chartConfig = {
    backgroundColor: appStyle.colors.surface, // #1E293B (Slate-800)
    backgroundGradientFrom: appStyle.colors.surface,
    backgroundGradientTo: appStyle.colors.surface,
    decimalPlaces: 2, // Show 2 decimal places (e.g., 120.50)
    formatYLabel: (value) => {
      // Format with 2 decimal places, always showing .00 if needed
      const numValue = parseFloat(value);
      if (isNaN(numValue)) return '0.00';
      return numValue.toFixed(2);
    },
    // Orange gradient color for data lines (#FF3333 → #FF8C42)
    color: (opacity = 1) => {
      // Use the primary orange color with opacity
      return `rgba(255, 51, 51, ${opacity})`; // #FF3333 with opacity
    },
    labelColor: (opacity = 1) => `rgba(148, 163, 184, ${opacity})`, // Slate-400 (#94A3B8)
    style: {
      borderRadius: 16, // Exact 16px as specified
    },
    propsForDots: {
      r: '6', // Slightly larger for premium look
      strokeWidth: '3',
      stroke: '#FF6B35', // Orange accent from gradient
      fill: '#FF3333', // Primary orange
    },
    propsForBackgroundLines: {
      strokeDasharray: '', // Solid lines
      stroke: appStyle.colors.cardBorder, // #334155 (Slate-700)
      strokeWidth: 1,
    },
  };

  // Calculate chart dimensions based on time range and data points
  const getChartDimensions = () => {
    const baseWidth = Dimensions.get('window').width - 40;
    const filteredData = getFilteredData();
    const dataPointCount = filteredData.filter(entry => entry.body_weight && parseFloat(entry.body_weight) > 0).length;
    
    let width = baseWidth;
    let height = 220;
    
    // Adjust dimensions based on time range and data points
    if (timeRange === 'week') {
      // Week: smaller width, standard height (7 data points max)
      width = baseWidth;
      height = 220;
    } else if (timeRange === 'month') {
      // Month: standard width, might need more height if many points
      width = baseWidth;
      height = dataPointCount > 15 ? 260 : 220;
    } else if (timeRange === 'all') {
      // All time: wider chart, more height for many data points
      if (dataPointCount > 50) {
        width = baseWidth + 40; // Wider for more data points
        height = 300; // Taller to prevent overlap
      } else if (dataPointCount > 20) {
        width = baseWidth;
        height = 280;
      } else {
        width = baseWidth;
        height = 220;
      }
    }
    
    return { width, height };
  };
  
  const screenWidth = Dimensions.get('window').width - 40;

  const { totalCardio, cardioPercentage } = getCardioStats();
  const filteredData = getFilteredData();
  const exerciseList = Object.values(exerciseStats).sort((a, b) => 
    (b.lastPerformed || 0) - (a.lastPerformed || 0)
  );


  return (
    <ScrollView style={styles.container}>
      <View style={styles.headerContainer}>
        <LinearGradient
          colors={['#000000', '#0F172A']}
          style={styles.header}
        >
          <Text style={styles.title}>Stats & Analytics</Text>
          <Text style={[styles.subtitle, { color: '#FFFFFF' }]}>Track your fitness journey</Text>
        </LinearGradient>
      </View>

      {/* Time Range Selector */}
      <View style={styles.timeRangeContainer}>
        {(Array.isArray(['week', 'month', 'all']) ? ['week', 'month', 'all'] : []).map((range) => (
          <TouchableOpacity
            key={range}
            style={[
              styles.timeRangeButton,
              timeRange === range && styles.timeRangeButtonActive
            ]}
            onPress={() => setTimeRange(range)}
          >
            <Text style={[
              styles.timeRangeText,
              timeRange === range && styles.timeRangeTextActive
            ]}>
              {range.charAt(0).toUpperCase() + range.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Quick Stats */}
      <View style={styles.statsGrid}>
        <StatCard
          icon="chart-line"
          value={filteredData.length}
          label="Records"
          color={appStyle.colors.primary}
        />
        <StatCard
          icon="dumbbell"
          value={exerciseList.length}
          label="Exercises"
          color={appStyle.colors.accentLight}
        />
        <StatCard
          icon="run"
          value={totalCardio}
          label="Cardio"
          color={appStyle.colors.primaryLight}
        />
        <StatCard
          icon="trending-up"
          value={filteredData.length > 1 ?
            (filteredData[filteredData.length - 1].body_weight - filteredData[0].body_weight).toFixed(1) + 'kg' : '0kg'
          }
          label="Change"
          color={appStyle.colors.accent}
        />
      </View>

      {/* Main Tabs */}
      <View style={styles.tabContainer}>
        {(Array.isArray(['workouts', 'exercises']) ? ['workouts', 'exercises'] : []).map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[
              styles.tabButton,
              activeTab === tab && styles.tabButtonActive
            ]}
            onPress={() => {
              setActiveTab(tab);
              if (tab === 'workouts') setSelectedExercise(null);
            }}
            activeOpacity={0.8}
          >
            {activeTab === tab ? (
              <LinearGradient
                colors={['#FF3333', '#FF6B35', '#FF8C42']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.tabButtonGradient}
              >
                <Text style={[styles.tabText, styles.tabTextActive]}>
                  {tab === 'workouts' ? 'Workouts' : 'Exercises'}
                </Text>
              </LinearGradient>
            ) : (
              <View style={styles.tabButtonInactive}>
                <Text style={styles.tabText}>
                  {tab === 'workouts' ? 'Workouts' : 'Exercises'}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        ))}
      </View>

      {/* Workout Charts Section */}
      {activeTab === 'workouts' && (
        <>
          {/* Chart Tabs */}
          <View style={styles.subTabContainer}>
            {(Array.isArray(['weight', 'workouts']) ? ['weight', 'workouts'] : []).map((tab) => (
              <TouchableOpacity
                key={tab}
                style={[
                  styles.subTabButton,
                  workoutChartTab === tab && styles.subTabButtonActive
                ]}
                onPress={() => setWorkoutChartTab(tab)}
                activeOpacity={0.8}
              >
                {workoutChartTab === tab ? (
                  <LinearGradient
                    colors={['#FF3333', '#FF6B35', '#FF8C42']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.subTabButtonGradient}
                  >
                    <Text style={[styles.subTabText, styles.subTabTextActive]}>
                      {tab === 'weight' ? 'Weight Trend' : 'Volume Progression'}
                    </Text>
                  </LinearGradient>
                ) : (
                  <View style={styles.subTabButtonInactive}>
                    <Text style={styles.subTabText}>
                      {tab === 'weight' ? 'Weight Trend' : 'Volume Progression'}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            ))}
          </View>

          {/* Charts */}
          {workoutChartTab === 'weight' && (() => {
            const { width: chartWidth, height: chartHeight } = getChartDimensions();
            const chartData = getWeightChartData();
            const dataPointCount = filteredData.filter(entry => entry.body_weight && parseFloat(entry.body_weight) > 0).length;
            
            // Adjust segments based on data points to prevent label overlap
            let segments = 4;
            if (timeRange === 'week') {
              segments = Math.min(7, dataPointCount); // Max 7 for week
            } else if (timeRange === 'month') {
              segments = Math.min(6, Math.max(4, Math.floor(dataPointCount / 5))); // Adjust for month
            } else {
              // All time: fewer segments to prevent overlap
              segments = dataPointCount > 30 ? 4 : Math.min(6, Math.max(4, Math.floor(dataPointCount / 5)));
            }
            
            return (
              <View style={styles.chartContainer}>
                <Text style={styles.chartTitle}>Body Weight Progress</Text>
                {filteredData.length > 0 ? (
                  <LineChart
                    data={chartData}
                    width={chartWidth}
                    height={chartHeight}
                    chartConfig={{
                      ...chartConfig,
                      labelColor: (opacity = 1) => `rgba(148, 163, 184, ${opacity})`,
                      propsForLabels: {
                        fontSize: timeRange === 'all' && dataPointCount > 30 ? 9 : 12,
                        rotation: timeRange === 'all' && dataPointCount > 20 ? -45 : 0,
                      }
                    }}
                    bezier
                    style={styles.chart}
                    segments={segments}
                    formatYLabel={(value) => {
                      const numValue = parseFloat(value);
                      if (isNaN(numValue)) return '0.00';
                      return numValue.toFixed(2);
                    }}
                    withInnerLines={true}
                    withVerticalLabels={dataPointCount <= 15 || timeRange !== 'all'}
                    withHorizontalLabels={true}
                    withDots={dataPointCount <= 20}
                    fromZero={false}
                  />
                ) : (
                  <View style={styles.emptyChart}>
                    <MaterialCommunityIcons name="chart-line" size={40} color="#888" />
                    <Text style={styles.emptyChartText}>No weight data available</Text>
                  </View>
                )}
              </View>
            );
          })()}

          {workoutChartTab === 'workouts' && (() => {
            const { width: chartWidth, height: chartHeight } = getChartDimensions();
            const workoutData = getWorkoutChartData();
            const dataPointCount = workoutData.labels ? workoutData.labels.filter(l => l !== 'No Data' && l !== '').length : 0;
            
            // Adjust segments based on data points
            let segments = 4;
            if (timeRange === 'week') {
              segments = Math.min(7, dataPointCount);
            } else if (timeRange === 'month') {
              segments = Math.min(6, Math.max(4, Math.floor(dataPointCount / 5)));
            } else {
              segments = dataPointCount > 30 ? 4 : Math.min(6, Math.max(4, Math.floor(dataPointCount / 5)));
            }
            
            return (
              <View style={styles.chartContainer}>
                <Text style={styles.chartTitle}>Total Volume Progression</Text>
                <Text style={styles.chartSubtitle}>Total weight lifted per workout (kg)</Text>
                {workoutLogs && Array.isArray(workoutLogs) && workoutLogs.length > 0 ? (
                  <LineChart
                    data={workoutData}
                    width={chartWidth}
                    height={chartHeight}
                    chartConfig={{
                      ...chartConfig,
                      propsForLabels: {
                        fontSize: timeRange === 'all' && dataPointCount > 30 ? 9 : 12,
                        rotation: timeRange === 'all' && dataPointCount > 20 ? -45 : 0,
                      }
                    }}
                    bezier
                    style={styles.chart}
                    segments={segments}
                    withInnerLines={false}
                    withOuterLines={true}
                    withVerticalLines={false}
                    withHorizontalLines={true}
                    withVerticalLabels={dataPointCount <= 15 || timeRange !== 'all'}
                    withDots={dataPointCount <= 20}
                  />
                ) : (
                  <View style={styles.emptyChart}>
                    <MaterialCommunityIcons name="weight-kilogram" size={40} color="#888" />
                    <Text style={styles.emptyChartText}>No volume data available</Text>
                    <Text style={styles.emptyChartSubtext}>Start logging workouts to see your volume progression</Text>
                  </View>
                )}
              </View>
            );
          })()}
        </>
      )}

      {/* Exercise Stats Section */}
      {activeTab === 'exercises' && (
        <>
          {exerciseList.length === 0 ? (
            <View style={styles.emptyState}>
              <MaterialCommunityIcons name="dumbbell" size={60} color="#666" />
              <Text style={styles.emptyStateText}>No exercise data yet</Text>
              <Text style={styles.emptyStateSubtext}>Start logging workouts to see your exercise stats</Text>
            </View>
          ) : (
            <>
              {/* Exercise List */}
              <View style={styles.exerciseListContainer}>
                <Text style={styles.sectionTitle}>All Exercises ({exerciseList.length})</Text>
                <FlatList
                  data={exerciseList}
                  keyExtractor={(item, index) => `${item.name}-${index}`}
                  renderItem={({ item }) => <ExerciseCard exercise={item} />}
                  scrollEnabled={false}
                />
              </View>

              {/* Selected Exercise Charts */}
              {selectedExercise && exerciseStats[selectedExercise.toLowerCase()] && (
                <View style={styles.exerciseChartsContainer}>
                  <View style={styles.selectedExerciseHeader}>
                    <Text style={styles.selectedExerciseTitle}>{selectedExercise}</Text>
                    <TouchableOpacity onPress={() => setSelectedExercise(null)}>
                      <MaterialCommunityIcons name="close" size={24} color={appStyle.colors.text} />
                    </TouchableOpacity>
                  </View>

                  {/* Exercise Chart Tabs */}
                  <View style={styles.exerciseChartTabs}>
                    {(Array.isArray(['weight', 'reps', 'volume']) ? ['weight', 'reps', 'volume'] : []).map((metric) => (
                      <TouchableOpacity
                        key={metric}
                        style={[
                          styles.exerciseChartTab,
                          exerciseMetric === metric && styles.exerciseChartTabActive
                        ]}
                        onPress={() => setExerciseMetric(metric)}
                      >
                        <Text style={[
                          styles.exerciseChartTabText,
                          exerciseMetric === metric && styles.exerciseChartTabTextActive
                        ]}>
                          {metric.charAt(0).toUpperCase() + metric.slice(1)}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  {/* Exercise Chart */}
                  <View style={styles.chartContainer}>
                    <Text style={styles.chartTitle}>
                      {exerciseMetric === 'weight' ? 'Max Weight Over Time' :
                       exerciseMetric === 'reps' ? 'Max Reps Over Time' :
                       'Total Volume Over Time'}
                    </Text>
                    <LineChart
                      data={getExerciseChartData(selectedExercise, exerciseMetric)}
                      width={screenWidth}
                      height={200}
                      chartConfig={chartConfig}
                      bezier
                      style={styles.chart}
                    />
                  </View>

                  {/* Exercise PR Stats */}
                  {personalRecords[selectedExercise.toLowerCase()] && (
                    <View style={styles.prContainer}>
                      <Text style={styles.prTitle}>Personal Records</Text>
                      <View style={styles.prGrid}>
                        <View style={styles.prItem}>
                          <Text style={styles.prLabel}>Max Weight</Text>
                          <Text style={styles.prValue}>
                            {personalRecords[selectedExercise.toLowerCase()].maxWeight.toFixed(1)}kg
                          </Text>
                        </View>
                        <View style={styles.prItem}>
                          <Text style={styles.prLabel}>Max Reps</Text>
                          <Text style={styles.prValue}>
                            {personalRecords[selectedExercise.toLowerCase()].maxReps}
                          </Text>
                        </View>
                        <View style={styles.prItem}>
                          <Text style={styles.prLabel}>Max Volume</Text>
                          <Text style={styles.prValue}>
                            {personalRecords[selectedExercise.toLowerCase()].maxVolume.toFixed(0)}kg
                          </Text>
                        </View>
                        <View style={styles.prItem}>
                          <Text style={styles.prLabel}>Est. 1RM</Text>
                          <Text style={styles.prValue}>
                            {personalRecords[selectedExercise.toLowerCase()].maxOneRepMax.toFixed(1)}kg
                          </Text>
                        </View>
                      </View>
                    </View>
                  )}
                </View>
              )}
            </>
          )}
        </>
      )}

      {/* Workout Summary - Show Average Weight or Volume based on tab */}
      {activeTab === 'workouts' && (
        <View style={styles.insightsContainer}>
          <Text style={styles.insightsTitle}>
            {workoutChartTab === 'workouts' 
              ? `Total Volume (${timeRange === 'week' ? 'Week' : timeRange === 'month' ? 'Month' : 'All Time'})`
              : `Average Weight (${timeRange === 'week' ? 'Week' : timeRange === 'month' ? 'Month' : 'All Time'})`
            }
          </Text>
          {workoutChartTab === 'workouts' ? (
            // Show volume when Volume Progression tab is selected
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Total Volume Lifted</Text>
              <Text style={styles.summaryValue}>
                {(() => {
                  const filteredLogs = (workoutLogs && Array.isArray(workoutLogs) ? workoutLogs : []).filter(log => {
                    if (!log.timestamp) return false;
                    const logDate = new Date(log.timestamp);
                    const now = new Date();
                    const diffTime = Math.abs(now - logDate);
                    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                    switch (timeRange) {
                      case 'week': return diffDays <= 7;
                      case 'month': return diffDays <= 30;
                      case 'all': return true;
                      default: return diffDays <= 7;
                    }
                  });
                  const totalVolume = filteredLogs.reduce((total, log) => {
                    if (log.exercises && Array.isArray(log.exercises)) {
                      log.exercises.forEach(exercise => {
                        if (exercise.sets && Array.isArray(exercise.sets)) {
                          exercise.sets.forEach(set => {
                            const weight = parseFloat(set.weight) || 0;
                            const reps = parseFloat(set.reps) || 0;
                            total += weight * reps;
                          });
                        }
                      });
                    }
                    return total;
                  }, 0);
                  return totalVolume.toLocaleString() + ' kg';
                })()}
              </Text>
            </View>
          ) : (
            // Show average weight when Weight Trend tab is selected
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Average Weight</Text>
              <Text style={styles.summaryValue}>
                {(() => {
                  const filteredData = getFilteredData();
                  const weightsWithData = filteredData.filter(entry => entry.body_weight && parseFloat(entry.body_weight) > 0);
                  if (weightsWithData.length === 0) return '0.0 kg';
                  const sum = weightsWithData.reduce((total, entry) => total + parseFloat(entry.body_weight), 0);
                  const avg = sum / weightsWithData.length;
                  return avg.toFixed(1) + ' kg';
                })()}
              </Text>
            </View>
          )}
        </View>
      )}

      {/* Insights */}
      {filteredData.length > 1 && activeTab === 'workouts' && (
        <View style={styles.insightsContainer}>
          <Text style={styles.insightsTitle}>Insights</Text>
          <View style={styles.insightItem}>
            <MaterialCommunityIcons name="lightbulb" size={16} color="#FFD700" />
            <Text style={styles.insightText}>
              {filteredData.length} workouts recorded {timeRange === 'all' ? 'so far' : `in the last ${timeRange}`}
            </Text>
          </View>
          <View style={styles.insightItem}>
            <MaterialCommunityIcons name="lightbulb" size={16} color="#FFD700" />
            <Text style={styles.insightText}>
              {cardioPercentage}% of your workouts included cardio
            </Text>
          </View>
        </View>
      )}

      {/* Edge Panel Trigger */}
      <EdgePanelTrigger 
        onPress={() => {}}
        onSwipeOpen={(isLeft) => {
          setEdgePanelSide(isLeft ? 'left' : 'right');
          setEdgePanelVisible(true);
        }}
        onEdgeChange={(isLeft) => {
          setEdgePanelSide(isLeft ? 'left' : 'right');
        }}
      />

      {/* Edge Panel */}
      <EdgePanel
        visible={edgePanelVisible}
        onClose={() => setEdgePanelVisible(false)}
        navigation={navigation}
        isOnLeftEdge={edgePanelSide === 'left'}
      />
    </ScrollView>
  );
};

export default StatsPage;

