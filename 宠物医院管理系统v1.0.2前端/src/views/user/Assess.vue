<template>
  <div class="assess">
    <div class="page-header">
      <h2>健康评估</h2>
    </div>
    
    <div class="chart-container">
      <div v-if="loading" class="loading">加载中...</div>
      <!-- 外层增加横向滚动容器，防止宠物过多时图表被挤出屏幕 -->
      <div class="chart-scroll">
        <div ref="chartRef" class="chart"></div>
      </div>
    </div>
    
    <div class="assessment-details" v-if="assessmentData.length > 0">
      <h3>评估详情</h3>
      <div class="detail-grid">
        <div v-for="item in assessmentData" :key="item.name" class="detail-card">
          <h4>{{ item.name }}</h4>
          <div class="metrics">
            <p><strong>体温:</strong> {{ item.tempStatus }}</p>
            <p><strong>体重:</strong> {{ item.weightStatus }}</p>
            <p><strong>身高:</strong> {{ item.heightStatus }}</p>
            <p><strong>饭量:</strong> {{ item.appetiteStatus }}</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue';
import * as echarts from 'echarts';
import http from '../../api/http';

interface Pet {
  id: string;
  name: string;
  type: string;
  birthday: string;
}

interface PetDaily {
  petId: string;
  weight: number;
  height: number;
  temperature: number;
  appetite: number;
}

interface Standard {
  type: string;
  ageMin: number;
  ageMax: number;
  tempMin: number;
  tempMax: number;
  weightMin: number;
  weightMax: number;
  heightMin: number;
  heightMax: number;
  appetiteMin: number;
  appetiteMax: number;
}

interface AssessmentItem {
  name: string;
  tempStatus: string;
  weightStatus: string;
  heightStatus: string;
  appetiteStatus: string;
}

const chartRef = ref<HTMLElement | null>(null);
const loading = ref(true);
const assessmentData = ref<AssessmentItem[]>([]);
let chartInstance: echarts.ECharts | null = null;

async function fetchData() {
  loading.value = true;
  try {
    // Fetch pets
    const petsResp = await http.get('/user/pet/getAllByLimit', {
      params: { page: 1, limit: 100 }
    });
    const pets: Pet[] = petsResp.data.rows || [];
    
    if (pets.length === 0) {
      loading.value = false;
      return;
    }
    
    // Fetch pet daily logs for each pet
    const dailyResp = await http.get('/user/petDaily/getAllByLimit', {
      params: { page: 1, limit: 1000 }
    });
    const dailys: any[] = dailyResp.data.rows || [];
    
    // Fetch health standards
    const standardsResp = await http.get('/user/standard/getAllByLimit', {
      params: { page: 1, limit: 100 }
    });
    const standards: Standard[] = standardsResp.data.rows || [];
    
    // Process data for each pet
    const names: string[] = [];
    const radarData: any[] = [];
    const seriesData: any[] = [];
    const assessments: AssessmentItem[] = [];

    // 先收集所有宠物的最新一次日志数据，用于统一计算全局最大刻度
    const petValues: { name: string; value: number[]; standard: Standard | {
      tempMin: number;
      tempMax: number;
      weightMin: number;
      weightMax: number;
      heightMin: number;
      heightMax: number;
      appetiteMin: number;
      appetiteMax: number;
    } }[] = [];

    let dataTempMax = 0;
    let dataWeightMax = 0;
    let dataHeightMax = 0;
    let dataAppetiteMax = 0;

    let stdTempMax = 0;
    let stdWeightMax = 0;
    let stdHeightMax = 0;
    let stdAppetiteMax = 0;

    pets.forEach((pet) => {
      names.push(pet.name);

      // Get latest daily log for this pet（按时间倒序取最新一条）
      const petDailys = dailys
        .filter((d: any) => d.petId === pet.id || d.name === pet.name)
        .sort((a: any, b: any) => {
          const ta = new Date(a.createTime || a.dateTime || 0).getTime();
          const tb = new Date(b.createTime || b.dateTime || 0).getTime();
          return tb - ta;
        });
      const latestDaily = petDailys[0] || { temperature: 0, weight: 0, height: 0, appetite: 0 };

      // Get standard for this pet type
      const petAge = calculateAge(pet.birthday);
      const standard: Standard | {
        tempMin: number;
        tempMax: number;
        weightMin: number;
        weightMax: number;
        heightMin: number;
        heightMax: number;
        appetiteMin: number;
        appetiteMax: number;
      } = standards.find(s => 
        s.type === pet.type && 
        petAge >= s.ageMin && 
        petAge <= s.ageMax
      ) || standards.find(s => s.type === pet.type) || {
        tempMin: 37, tempMax: 40,
        weightMin: 0, weightMax: 50,
        heightMin: 0, heightMax: 100,
        appetiteMin: 0, appetiteMax: 500
      };

      const t = latestDaily.temperature || 0;
      const w = latestDaily.weight || 0;
      const h = latestDaily.height || 0;
      const a = latestDaily.appetite || 0;

      dataTempMax = Math.max(dataTempMax, t);
      dataWeightMax = Math.max(dataWeightMax, w);
      dataHeightMax = Math.max(dataHeightMax, h);
      dataAppetiteMax = Math.max(dataAppetiteMax, a);

      stdTempMax = Math.max(stdTempMax, standard.tempMax || 0);
      stdWeightMax = Math.max(stdWeightMax, standard.weightMax || 0);
      stdHeightMax = Math.max(stdHeightMax, standard.heightMax || 0);
      stdAppetiteMax = Math.max(stdAppetiteMax, standard.appetiteMax || 0);

      petValues.push({
        name: pet.name,
        value: [t, w, h, a],
        standard
      });
    });

    // 统一设置全局刻度上限，既考虑数据本身也考虑标准，避免数据超出雷达图
    const clamp = (value: number, min: number, max: number) => {
      if (!value || isNaN(value)) return min;
      return Math.min(Math.max(value, min), max);
    };

    const GLOBAL_MAX_TEMP = 45;
    const GLOBAL_MAX_WEIGHT = 200;
    const GLOBAL_MAX_HEIGHT = 250;
    const GLOBAL_MAX_APPETITE = 1000;

    const indicator = [
      { text: '体温', max: clamp(Math.max(dataTempMax, stdTempMax) * 1.1, 30, GLOBAL_MAX_TEMP) },
      { text: '体重', max: clamp(Math.max(dataWeightMax, stdWeightMax) * 1.1, 1, GLOBAL_MAX_WEIGHT) },
      { text: '身高', max: clamp(Math.max(dataHeightMax, stdHeightMax) * 1.1, 10, GLOBAL_MAX_HEIGHT) },
      { text: '饭量', max: clamp(Math.max(dataAppetiteMax, stdAppetiteMax) * 1.1, 10, GLOBAL_MAX_APPETITE) }
    ];

    const petCount = pets.length;
    const step = 100 / Math.max(petCount, 1);

    petValues.forEach((p, index) => {
      const [t, w, h, a] = p.value;
      const standard = p.standard;

      radarData.push({
        indicator,
        center: [`${step / 2 + index * step}%`, '50%'],
        radius: 80
      });

      seriesData.push({
        type: 'radar',
        radarIndex: index,
        tooltip: { trigger: 'item' },
        areaStyle: {},
        data: [{
          name: p.name,
          value: p.value
        }]
      });

      // Generate assessment text
      assessments.push({
        name: p.name,
        tempStatus: getStatus(t, standard.tempMin, standard.tempMax, '体温'),
        weightStatus: getStatus(w, standard.weightMin, standard.weightMax, '体重'),
        heightStatus: getStatus(h, standard.heightMin, standard.heightMax, '身高'),
        appetiteStatus: getStatus(a, standard.appetiteMin, standard.appetiteMax, '饭量')
      });
    });
    
    assessmentData.value = assessments;
    renderChart(names, radarData, seriesData, pets.length);
  } catch (e) {
    console.error('获取数据失败:', e);
  } finally {
    loading.value = false;
  }
}

function calculateAge(birthday: string): number {
  if (!birthday) return 0;
  const birth = new Date(birthday);
  const now = new Date();
  const years = (now.getTime() - birth.getTime()) / (365.25 * 24 * 60 * 60 * 1000);
  return Math.floor(years);
}

function getStatus(value: number, min: number, max: number, label: string): string {
  if (!value) return `${label}数据不足`;
  if (value < min) return `${label}偏低 (${value})`;
  if (value > max) return `${label}偏高 (${value})`;
  return `${label}正常 (${value})`;
}

function renderChart(names: string[], radarData: any[], seriesData: any[], petCount: number) {
  if (!chartRef.value) return;
  
  if (!chartInstance) {
    chartInstance = echarts.init(chartRef.value);
  }

  // 根据宠物数量动态调整画布宽度，配合外层横向滚动，避免图表被挤出
  const baseWidth = 900; // 基础宽度
  const widthPerPet = 350; // 每只宠物额外宽度更大一些，避免挤压
  const totalWidth = Math.max(baseWidth, petCount * widthPerPet);
  (chartRef.value as HTMLElement).style.width = `${totalWidth}px`;
  
  const option: echarts.EChartsOption = {
    title: {
      text: '宠物健康分析'
    },
    tooltip: {
      trigger: 'axis'
    },
    legend: {
      left: 'center',
      data: names
    },
    radar: radarData,
    series: seriesData
  };
  
  chartInstance.setOption(option);
}

function handleResize() {
  chartInstance?.resize();
}

onMounted(() => {
  fetchData();
  window.addEventListener('resize', handleResize);
});

onUnmounted(() => {
  window.removeEventListener('resize', handleResize);
  chartInstance?.dispose();
});
</script>

<style scoped>
.assess {
  padding: 0;
}

.chart-container {
  position: relative;
  background: white;
  border-radius: 8px;
  padding: 20px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  margin-bottom: 20px;
}

.chart-scroll {
  width: 100%;
  overflow-x: auto;
}

.chart {
  /* 宽度由脚本根据宠物数量动态设置 */
  height: 400px;
}

.loading {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  color: #666;
}

.assessment-details {
  background: white;
  border-radius: 8px;
  padding: 20px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.assessment-details h3 {
  margin: 0 0 15px;
  color: #333;
}

.detail-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 15px;
}

.detail-card {
  background: #f8f9fa;
  border-radius: 8px;
  padding: 15px;
  border-left: 4px solid #72C1BB;
}

.detail-card h4 {
  margin: 0 0 10px;
  color: #333;
}

.metrics p {
  margin: 5px 0;
  font-size: 14px;
  color: #666;
}
</style>
