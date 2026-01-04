<template>
  <div class="free-time">
    <div class="page-header">
      <h2>时间管理</h2>
    </div>
    
    <div class="search-bar">
      <label>选择医生：</label>
      <select v-model="selectedDoctorId">
        <option value="">请选择</option>
        <option v-for="doctor in doctorList" :key="doctor.id" :value="doctor.id">{{ doctor.name }}</option>
      </select>
      <label>选择日期：</label>
      <input type="date" v-model="selectedDate" class="date-input" />
      <button class="btn btn-primary" @click="fetchFreeTime">查询</button>
    </div>
    
    <div class="chart-container">
      <div v-if="loading" class="loading">加载中...</div>
      <div ref="chartRef" class="chart"></div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue';
import * as echarts from 'echarts';
import http from '../../api/http';
import { showMessage } from '../../utils/message';

interface Doctor {
  id: string;
  name: string;
}

const chartRef = ref<HTMLElement | null>(null);
const loading = ref(false);
const doctorList = ref<Doctor[]>([]);
const selectedDoctorId = ref('');
const selectedDate = ref('');
let chartInstance: echarts.ECharts | null = null;

// Get today's date in YYYY-MM-DD format
function getTodayDate() {
  const today = new Date();
  return today.toISOString().split('T')[0];
}

async function fetchDoctors() {
  try {
    // Fetch doctors list - roleId 3 is for doctors
    const resp = await http.get('/admin/getAllUserByRoleId', {
      params: { 
        roleId: 3,
        page: 1,
        limit: 100
      }
    });
    const data = resp.data;
    if (Array.isArray(data)) {
      doctorList.value = data;
    } else if (data && typeof data === 'object' && data.rows) {
      doctorList.value = data.rows;
    } else {
      doctorList.value = [];
    }
    
    // 确保id字段正确
    doctorList.value = doctorList.value.map((d: any) => ({
      id: String(d.id || d.userId || ''),
      name: d.name || d.username || d.phone || '未知'
    }));
    
    if (doctorList.value.length > 0 && !selectedDoctorId.value) {
      selectedDoctorId.value = doctorList.value[0].id;
    }
  } catch (e) {
    console.error('获取医生列表失败:', e);
    doctorList.value = [];
  }
}

async function fetchFreeTime() {
  if (!selectedDoctorId.value) {
    showMessage('请选择医生', 'error');
    return;
  }
  if (!selectedDate.value) {
    showMessage('请选择日期', 'error');
    return;
  }
  
  loading.value = true;
  try {
    const resp = await http.post('/health/getFreeTime', {
      id: selectedDoctorId.value,
      date: selectedDate.value
    });
    const data = resp.data;
    renderChart(data.n || '医生', data.v || [], data.t || []);
  } catch (e) {
    console.error('获取空闲时间失败:', e);
    renderChart('医生', [], []);
  } finally {
    loading.value = false;
  }
}

function renderChart(doctorName: string, values: number[], times: string[]) {
  if (!chartRef.value) return;
  
  if (!chartInstance) {
    chartInstance = echarts.init(chartRef.value);
  }
  
  const option: echarts.EChartsOption = {
    title: {
      text: `${doctorName}医生的预约时间`
    },
    tooltip: {},
    legend: {
      data: ['已被预约(次数)']
    },
    xAxis: {
      data: times
    },
    yAxis: {},
    series: [{
      name: '已被预约',
      type: 'bar',
      data: values,
      itemStyle: {
        color: '#72C1BB'
      }
    }]
  };
  
  chartInstance.setOption(option);
}

function handleResize() {
  chartInstance?.resize();
}

onMounted(() => {
  selectedDate.value = getTodayDate();
  fetchDoctors();
  window.addEventListener('resize', handleResize);
});

onUnmounted(() => {
  window.removeEventListener('resize', handleResize);
  chartInstance?.dispose();
});
</script>

<style scoped>
.free-time {
  padding: 0;
}

.date-input {
  padding: 8px 12px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 14px;
}

.chart-container {
  position: relative;
  background: white;
  border-radius: 8px;
  padding: 20px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.chart {
  width: 100%;
  height: 500px;
}

.loading {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  color: #666;
}
</style>

