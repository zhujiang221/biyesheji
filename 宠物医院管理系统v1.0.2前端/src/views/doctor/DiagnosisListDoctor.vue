<template>
  <div class="diagnosis-list-doctor">
    <div class="page-header">
      <h2>宠物健康史</h2>
    </div>

    <!-- Search bar -->
    <div class="search-bar">
      <label>诊疗建议：</label>
      <input type="text" v-model="searchInfo" placeholder="请输入诊疗建议" @keyup.enter="search" />
      <button class="btn btn-primary" @click="search">查询</button>
    </div>

    <!-- Data table -->
    <table class="data-table">
      <thead>
        <tr>
          <th width="50">#</th>
          <th>宠物名</th>
          <th>用户名</th>
          <th>医生名</th>
          <th>诊疗建议</th>
          <th>类型</th>
          <th>状态</th>
          <th>创建时间</th>
          <th width="180">操作</th>
        </tr>
      </thead>
      <tbody>
        <tr v-if="loading">
          <td colspan="9" class="loading">加载中...</td>
        </tr>
        <tr v-else-if="list.length === 0">
          <td colspan="9" class="empty-state">暂无数据</td>
        </tr>
        <tr v-for="(item, index) in list" :key="item.id">
          <td>{{ (pagination.page - 1) * pagination.limit + index + 1 }}</td>
          <td>{{ item.name }}</td>
          <td>{{ item.userName }}</td>
          <td>{{ item.doctorName }}</td>
          <td>{{ item.info }}</td>
          <td>{{ formatType(item.type) }}</td>
          <td>
            <span :class="getStatusClass(item.status)">{{ formatStatus(item.status) }}</span>
          </td>
          <td>{{ item.createTime }}</td>
          <td>
            <button v-if="isDoctor" class="btn btn-primary btn-sm" @click="handlePrescribe(item)">开具药品</button>
            <button class="btn btn-danger btn-sm" @click="handleDelete(item)">删除</button>
          </td>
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
import { useRoute, useRouter } from 'vue-router';
import http from '../../api/http';
import { getUserInfo, ROLE_DOCTOR } from '../../utils/user';
import { showMessage, showConfirm } from '../../utils/message';

const route = useRoute();
const router = useRouter();

// 获取用户信息，判断是否为医生
const userInfo = getUserInfo();
const isDoctor = computed(() => userInfo?.role === ROLE_DOCTOR);

interface Diagnosis {
  id: string;
  name: string;
  userName: string;
  doctorName: string;
  info: string;
  type: number;
  status: number;
  createTime: string;
}

const list = ref<Diagnosis[]>([]);
const loading = ref(false);
const searchInfo = ref('');
const petIdParam = ref('');

const pagination = reactive({
  page: 1,
  limit: 10,
  total: 0
});

const totalPages = computed(() => Math.ceil(pagination.total / pagination.limit) || 1);

function formatType(type: number) {
  switch (type) {
    case 1: return '正常就医';
    case 2: return '注射疫苗';
    case 3: return '驱虫';
    default: return '未知';
  }
}

function formatStatus(status: number) {
  switch (status) {
    case 1: return '正常';
    case 2: return '严重';
    case 3: return '较重';
    case 4: return '死亡';
    default: return '未知';
  }
}

function getStatusClass(status: number) {
  switch (status) {
    case 1: return 'status-badge status-approved';
    case 2: return 'status-badge status-rejected';
    case 3: return 'status-badge status-pending';
    case 4: return 'status-badge status-rejected';
    default: return 'status-badge';
  }
}

async function fetchData() {
  loading.value = true;
  try {
    const params: Record<string, any> = {
      info: searchInfo.value,
      page: pagination.page,
      limit: pagination.limit
    };
    if (petIdParam.value) {
      params.petId = petIdParam.value;
    }
    const resp = await http.get('/user/diagnosis/getAllByLimitDoctor', { params });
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

function handlePrescribe(item: Diagnosis) {
  router.push({
    path: '/doctor/prescribe-medicine',
    query: { diagnosisId: item.id }
  });
}

async function handleDelete(item: Diagnosis) {
  const confirmed = await showConfirm('确认删除该记录吗？');
  if (!confirmed) return;
  
  try {
    const resp = await http.post('/user/diagnosis/del', { id: item.id });
    if (resp.data === 'SUCCESS') {
      showMessage('删除成功', 'success');
      fetchData();
    } else if (resp.data === 'LGINOUT') {
      window.location.href = '/';
    } else {
      showMessage('删除失败', 'error');
    }
  } catch (e) {
    showMessage('操作失败', 'error');
  }
}

onMounted(() => {
  petIdParam.value = (route.query.petId as string) || '';
  fetchData();
});
</script>

<style scoped>
.diagnosis-list-doctor {
  padding: 0;
}
</style>

