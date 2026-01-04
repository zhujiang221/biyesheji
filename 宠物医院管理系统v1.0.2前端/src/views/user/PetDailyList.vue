<template>
  <div class="pet-daily-list">
    <div class="page-header">
      <h2>宠物日志</h2>
    </div>

    <!-- Search bar -->
    <div class="search-bar">
      <label>名称：</label>
      <input type="text" v-model="searchName" placeholder="请输入宠物名称" @keyup.enter="search" />
      <button class="btn btn-primary" @click="search">查询</button>
      <button class="btn btn-primary" @click="showAddModal = true">增加</button>
    </div>

    <!-- Data table -->
    <table class="data-table">
      <thead>
        <tr>
          <th width="50">#</th>
          <th>名称</th>
          <th>体重</th>
          <th>身高</th>
          <th>体温</th>
          <th>饭量</th>
          <th>状态</th>
          <th width="100">操作</th>
        </tr>
      </thead>
      <tbody>
        <tr v-if="loading">
          <td colspan="8" class="loading">加载中...</td>
        </tr>
        <tr v-else-if="list.length === 0">
          <td colspan="8" class="empty-state">暂无数据</td>
        </tr>
        <tr v-for="(item, index) in list" :key="item.id">
          <td>{{ (pagination.page - 1) * pagination.limit + index + 1 }}</td>
          <td>{{ item.name }}</td>
          <td>{{ item.weight }}</td>
          <td>{{ item.height }}</td>
          <td>{{ item.temperature }}</td>
          <td>{{ item.appetite }}</td>
          <td>
            <span :class="getStatusClass(item.status)">{{ formatStatus(item.status) }}</span>
          </td>
          <td>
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

    <!-- Add Modal -->
    <div v-if="showAddModal" class="modal-overlay" @click.self="closeAddModal">
      <div class="modal">
        <div class="modal-header">
          <h3>添加宠物日志</h3>
          <button class="modal-close" @click="closeAddModal">&times;</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label>选择宠物：</label>
            <select v-model="dailyForm.petId" class="form-control">
              <option value="">请选择宠物</option>
              <option v-for="pet in petList" :key="pet.id" :value="pet.id">{{ pet.name }}</option>
            </select>
          </div>
          <div class="form-group">
            <label>体重(Kg)：</label>
            <input type="number" step="0.1" v-model="dailyForm.weight" class="form-control" />
          </div>
          <div class="form-group">
            <label>身高(cm)：</label>
            <input type="number" step="0.1" v-model="dailyForm.height" class="form-control" />
          </div>
          <div class="form-group">
            <label>体温(℃)：</label>
            <input type="number" step="0.1" v-model="dailyForm.temperature" class="form-control" />
          </div>
          <div class="form-group">
            <label>饭量(g)：</label>
            <input type="number" v-model="dailyForm.appetite" class="form-control" />
          </div>
          <div class="form-group">
            <label>状态：</label>
            <select v-model="dailyForm.status" class="form-control">
              <option :value="1">正常</option>
              <option :value="2">异常</option>
              <option :value="3">生病</option>
            </select>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-primary" @click="submitDaily">保存</button>
          <button class="btn" @click="closeAddModal">取消</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import http from '../../api/http';
import { showMessage, showConfirm } from '../../utils/message';

const route = useRoute();

interface PetDaily {
  id: string;
  name: string;
  weight: number;
  height: number;
  temperature: number;
  appetite: number;
  status: number;
}

interface Pet {
  id: string;
  name: string;
}

const list = ref<PetDaily[]>([]);
const petList = ref<Pet[]>([]);
const loading = ref(false);
const searchName = ref('');
const petIdParam = ref('');

const pagination = reactive({
  page: 1,
  limit: 10,
  total: 0
});

const totalPages = computed(() => Math.ceil(pagination.total / pagination.limit) || 1);

const showAddModal = ref(false);

const dailyForm = reactive({
  petId: '',
  weight: 0,
  height: 0,
  temperature: 0,
  appetite: 0,
  status: 1
});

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
    const params: Record<string, any> = {
      name: searchName.value,
      page: pagination.page,
      limit: pagination.limit
    };
    if (petIdParam.value) {
      params.petId = petIdParam.value;
    }
    const resp = await http.get('/user/petDaily/getAllByLimit', { params });
    const data = resp.data;
    list.value = data.rows || [];
    pagination.total = data.total || 0;
  } catch (e) {
    console.error('获取数据失败:', e);
  } finally {
    loading.value = false;
  }
}

async function fetchPets() {
  try {
    const resp = await http.get('/user/pet/getAllByLimit', {
      params: { page: 1, limit: 100 }
    });
    petList.value = resp.data.rows || [];
  } catch (e) {
    console.error('获取宠物列表失败:', e);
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

function closeAddModal() {
  showAddModal.value = false;
  dailyForm.petId = '';
  dailyForm.weight = 0;
  dailyForm.height = 0;
  dailyForm.temperature = 0;
  dailyForm.appetite = 0;
  dailyForm.status = 1;
}

async function handleDelete(item: PetDaily) {
  const confirmed = await showConfirm('确认删除该日志吗？');
  if (!confirmed) return;
  
  try {
    const resp = await http.post('/user/petDaily/del', { id: item.id });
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

async function submitDaily() {
  // 基本非空与合理性校验
  if (!dailyForm.petId) {
    showMessage('请选择宠物', 'error');
    return;
  }
  if (!dailyForm.weight || dailyForm.weight <= 0) {
    showMessage('请输入正确的体重（大于0）', 'error');
    return;
  }
  if (!dailyForm.height || dailyForm.height <= 0) {
    showMessage('请输入正确的身高（大于0）', 'error');
    return;
  }
  if (!dailyForm.temperature || dailyForm.temperature <= 0) {
    showMessage('请输入正确的体温（大于0）', 'error');
    return;
  }
  if (!dailyForm.appetite || dailyForm.appetite <= 0) {
    showMessage('请输入正确的饭量（大于0）', 'error');
    return;
  }
  
  try {
    const resp = await http.post('/user/petDaily/doAdd', dailyForm);
    if (resp.data === 'SUCCESS' || resp.data?.status === 'SUCCESS') {
      showMessage('添加成功', 'success');
      closeAddModal();
      fetchData();
    } else {
      showMessage('添加失败', 'error');
    }
  } catch (e) {
    showMessage('操作失败', 'error');
  }
}

onMounted(() => {
  // Check for petId query parameter
  petIdParam.value = (route.query.petId as string) || '';
  fetchData();
  fetchPets();
});
</script>

<style scoped>
.pet-daily-list {
  padding: 0;
}

/* 移动端优化 */
@media (max-width: 767px) {
  .modal-body .form-group label {
    display: block;
    margin-bottom: 8px;
    width: 100%;
  }
  
  .modal-body .form-group select,
  .modal-body .form-group input,
  .modal-body .form-group textarea {
    width: 100%;
    font-size: 16px;
    padding: 12px;
    box-sizing: border-box;
  }
  
  .modal-body .form-group textarea {
    min-height: 120px;
  }
}
</style>
