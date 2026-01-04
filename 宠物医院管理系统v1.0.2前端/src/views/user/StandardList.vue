<template>
  <div class="standard-list">
    <div class="page-header">
      <h2>健康标准</h2>
    </div>

    <!-- Search bar -->
    <div class="search-bar">
      <label>类型：</label>
      <select v-model="searchType" @change="search">
        <option value="">全部</option>
        <option value="1">猫科</option>
        <option value="2">犬科</option>
      </select>
      <button class="btn btn-primary" @click="search">查询</button>
    </div>

    <!-- Data table -->
    <table class="data-table">
      <thead>
        <tr>
          <th width="50">#</th>
          <th>开始年龄</th>
          <th>结束年龄</th>
          <th>体温最小值</th>
          <th>体温最大值</th>
          <th>体重最小值</th>
          <th>体重最大值</th>
          <th>身高最小值</th>
          <th>身高最大值</th>
          <th>饭量最小值</th>
          <th>饭量最大值</th>
          <th>状态</th>
          <th>类型</th>
        </tr>
      </thead>
      <tbody>
        <tr v-if="loading">
          <td colspan="13" class="loading">加载中...</td>
        </tr>
        <tr v-else-if="list.length === 0">
          <td colspan="13" class="empty-state">暂无数据</td>
        </tr>
        <tr v-for="(item, index) in list" :key="item.id">
          <td>{{ (pagination.page - 1) * pagination.limit + index + 1 }}</td>
          <td>{{ item.ageMin }}</td>
          <td>{{ item.ageMax }}</td>
          <td>{{ item.tempMin }}</td>
          <td>{{ item.tempMax }}</td>
          <td>{{ item.weightMin }}</td>
          <td>{{ item.weightMax }}</td>
          <td>{{ item.heightMin }}</td>
          <td>{{ item.heightMax }}</td>
          <td>{{ item.appetiteMin }}</td>
          <td>{{ item.appetiteMax }}</td>
          <td>
            <span :class="getStatusClass(item.status)">{{ formatStatus(item.status) }}</span>
          </td>
          <td>{{ formatType(item.type) }}</td>
        </tr>
      </tbody>
    </table>

    <!-- Pagination -->
    <div class="pagination">
      <span>共 {{ pagination.total }} 条</span>
      <button :disabled="pagination.page <= 1" @click="changePage(pagination.page - 1)">上一页</button>
      <span>第 {{ pagination.page }} / {{ totalPages }} 页</span>
      <button :disabled="pagination.page >= totalPages" @click="changePage(pagination.page + 1)">下一页</button>
      <select v-model="pagination.limit" @change="search">
        <option :value="10">10条/页</option>
        <option :value="20">20条/页</option>
        <option :value="50">50条/页</option>
      </select>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue';
import http from '../../api/http';

interface Standard {
  id: string;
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
  status: number;
  type: string;
}

const list = ref<Standard[]>([]);
const loading = ref(false);
const searchType = ref('');

const pagination = reactive({
  page: 1,
  limit: 10,
  total: 0
});

const totalPages = computed(() => Math.ceil(pagination.total / pagination.limit) || 1);

function formatType(type: string) {
  return type === '1' ? '猫科' : type === '2' ? '犬科' : type;
}

function formatStatus(status: number) {
  switch (status) {
    case 1: return '正常';
    case 2: return '异常';
    case 3: return '生病';
    default: return '未知';
  }
}

function getStatusClass(status: number) {
  switch (status) {
    case 1: return 'status-badge status-approved';
    case 2: return 'status-badge status-pending';
    case 3: return 'status-badge status-rejected';
    default: return 'status-badge';
  }
}

async function fetchData() {
  loading.value = true;
  try {
    const resp = await http.get('/user/standard/getAllByLimit', {
      params: {
        type: searchType.value,
        page: pagination.page,
        limit: pagination.limit
      }
    });
    const data = resp.data;
    list.value = data.rows || [];
    pagination.total = data.total || 0;
  } catch (e) {
    console.error('获取数据失败:', e);
  } finally {
    loading.value = false;
  }
}

function search() {
  pagination.page = 1;
  fetchData();
}

function changePage(page: number) {
  pagination.page = page;
  fetchData();
}

onMounted(() => {
  fetchData();
});
</script>

<style scoped>
.standard-list {
  padding: 0;
}
</style>

