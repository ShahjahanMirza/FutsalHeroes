import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

interface PerformanceData {
  label: string;
  value: number;
  maxValue: number;
  color: string;
}

interface PerformanceChartProps {
  data: PerformanceData[];
  title: string;
  type?: 'bar' | 'radial';
}

const { width: screenWidth } = Dimensions.get('window');
const chartWidth = screenWidth - 64;

export default function PerformanceChart({ data, title, type = 'bar' }: PerformanceChartProps) {
  const renderBarChart = () => {
    return (
      <View style={styles.barChartContainer}>
        {data.map((item, index) => {
          const percentage = (item.value / item.maxValue) * 100;
          const barWidth = (percentage / 100) * (chartWidth - 120);
          
          return (
            <View key={index} style={styles.barItem}>
              <View style={styles.barLabelContainer}>
                <Text style={styles.barLabel}>{item.label}</Text>
                <Text style={styles.barValue}>{item.value}</Text>
              </View>
              <View style={styles.barContainer}>
                <View style={[styles.barBackground, { width: chartWidth - 120 }]}>
                  <LinearGradient
                    colors={[item.color, `${item.color}80`]}
                    style={[styles.barFill, { width: barWidth }]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                  />
                </View>
                <Text style={styles.barPercentage}>{percentage.toFixed(0)}%</Text>
              </View>
            </View>
          );
        })}
      </View>
    );
  };

  const renderRadialChart = () => {
    const centerX = 80;
    const centerY = 80;
    const radius = 60;
    const strokeWidth = 12;
    
    return (
      <View style={styles.radialChartContainer}>
        <View style={styles.radialChart}>
          {data.map((item, index) => {
            const percentage = (item.value / item.maxValue) * 100;
            const circumference = 2 * Math.PI * radius;
            const strokeDasharray = circumference;
            const strokeDashoffset = circumference - (percentage / 100) * circumference;
            const rotation = index * (360 / data.length);
            
            return (
              <View key={index} style={[styles.radialItem, { transform: [{ rotate: `${rotation}deg` }] }]}>
                <View style={styles.radialCircle}>
                  <View 
                    style={[
                      styles.radialProgress,
                      {
                        borderColor: item.color,
                        borderWidth: strokeWidth,
                        width: radius * 2,
                        height: radius * 2,
                        borderRadius: radius,
                      }
                    ]}
                  />
                </View>
              </View>
            );
          })}
          
          {/* Center Content */}
          <View style={styles.radialCenter}>
            <Text style={styles.radialCenterTitle}>Overall</Text>
            <Text style={styles.radialCenterValue}>
              {Math.round(data.reduce((sum, item) => sum + (item.value / item.maxValue), 0) / data.length * 100)}%
            </Text>
          </View>
        </View>
        
        {/* Legend */}
        <View style={styles.radialLegend}>
          {data.map((item, index) => (
            <View key={index} style={styles.legendItem}>
              <View style={[styles.legendColor, { backgroundColor: item.color }]} />
              <Text style={styles.legendLabel}>{item.label}</Text>
              <Text style={styles.legendValue}>{item.value}</Text>
            </View>
          ))}
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      {type === 'bar' ? renderBarChart() : renderRadialChart()}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 20,
    textAlign: 'center',
  },
  
  // Bar Chart Styles
  barChartContainer: {
    gap: 16,
  },
  barItem: {
    gap: 8,
  },
  barLabelContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  barLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
  },
  barValue: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#111827',
  },
  barContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  barBackground: {
    height: 8,
    backgroundColor: '#f3f4f6',
    borderRadius: 4,
    position: 'relative',
  },
  barFill: {
    height: 8,
    borderRadius: 4,
    position: 'absolute',
    top: 0,
    left: 0,
  },
  barPercentage: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6b7280',
    minWidth: 35,
    textAlign: 'right',
  },
  
  // Radial Chart Styles
  radialChartContainer: {
    alignItems: 'center',
  },
  radialChart: {
    width: 160,
    height: 160,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  radialItem: {
    position: 'absolute',
    width: 160,
    height: 160,
  },
  radialCircle: {
    width: 160,
    height: 160,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radialProgress: {
    backgroundColor: 'transparent',
  },
  radialCenter: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    width: 80,
    height: 80,
    backgroundColor: 'white',
    borderRadius: 40,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  radialCenterTitle: {
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 2,
  },
  radialCenterValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
  },
  radialLegend: {
    width: '100%',
    gap: 8,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  legendColor: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 12,
  },
  legendLabel: {
    flex: 1,
    fontSize: 14,
    color: '#374151',
  },
  legendValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
});