<template>
  <div class="apply-list">
    <div class="page-header">
      <h2>预约管理</h2>
    </div>

    <!-- Search bar -->
    <div class="search-bar">
      <label>内容：</label>
      <input type="text" v-model="searchInfo" placeholder="请输入预约内容" @keyup.enter="search" />
      <button class="btn btn-primary" @click="search">查询</button>
      <button class="btn btn-primary" @click="openAddModal">增加</button>
    </div>

    <!-- Data table -->
    <table class="data-table">
      <thead>
        <tr>
          <th width="50">#</th>
          <th>内容</th>
          <th>电话</th>
          <th>地址</th>
          <th>申请时间</th>
          <th>状态</th>
        </tr>
      </thead>
      <tbody>
        <tr v-if="loading">
          <td colspan="6" class="loading">加载中...</td>
        </tr>
        <tr v-else-if="list.length === 0">
          <td colspan="6" class="empty-state">暂无数据</td>
        </tr>
        <tr v-for="(item, index) in list" :key="item.id">
          <td data-label="序号">{{ (pagination.page - 1) * pagination.limit + index + 1 }}</td>
          <td data-label="内容">{{ item.info }}</td>
          <td data-label="电话">{{ item.phone }}</td>
          <td data-label="地址">{{ item.address }}</td>
          <td data-label="申请时间">{{ item.appTime }}</td>
          <td data-label="状态">
            <span :class="getStatusClass(item.status)">{{ formatStatus(item.status) }}</span>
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

    <!-- Add Apply Modal -->
    <div v-if="showAddModal" class="modal-overlay" @click.self="closeAddModal">
      <div class="modal">
        <div class="modal-header">
          <h3>新建预约</h3>
          <button class="modal-close" @click="closeAddModal">&times;</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label>选择宠物：</label>
            <select v-model="applyForm.petId" class="form-control">
              <option value="">请选择宠物</option>
              <option v-for="pet in petList" :key="pet.id" :value="pet.id">{{ pet.name }}</option>
            </select>
          </div>
          <div class="form-group">
            <label>预约内容：</label>
            <textarea v-model="applyForm.info" class="form-control" rows="3" placeholder="请描述您的预约需求"></textarea>
          </div>
          <div class="form-group">
            <label>联系电话：</label>
            <input type="text" v-model="applyForm.phone" class="form-control" placeholder="请输入联系电话" />
          </div>
          <div class="form-group">
            <label>地址：</label>
            <input type="text" v-model="applyForm.address" class="form-control" placeholder="请输入地址" />
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-primary" @click="submitApply">提交</button>
          <button class="btn" @click="closeAddModal">取消</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue';
import http from '../../api/http';
import { showMessage } from '../../utils/message';

interface Apply {
  id: string;
  info: string;
  phone: string;
  address: string;
  appTime: string;
  status: number;
}

interface Pet {
  id: string;
  name: string;
}

const list = ref<Apply[]>([]);
const petList = ref<Pet[]>([]);
const loading = ref(false);
const searchInfo = ref('');

const pagination = reactive({
  page: 1,
  limit: 10,
  total: 0
});

const totalPages = computed(() => Math.ceil(pagination.total / pagination.limit) || 1);

const showAddModal = ref(false);

const applyForm = reactive({
  petId: '',
  info: '',
  phone: '',
  address: ''
});

function formatStatus(status: number) {
  switch (status) {
    case 1: return '申请中';
    case 2: return '申请通过';
    case 3: return '不通过';
    case 4: return '已完成';
    default: return '未知';
  }
}

function getStatusClass(status: number) {
  switch (status) {
    case 1: return 'status-badge status-pending';
    case 2: return 'status-badge status-approved';
    case 3: return 'status-badge status-rejected';
    case 4: return 'status-badge status-completed';
    default: return 'status-badge';
  }
}

async function fetchData() {
  loading.value = true;
  try {
    const resp = await http.get('/user/apply/getAllByLimit', {
      params: {
        info: searchInfo.value,
        page: pagination.page,
        limit: pagination.limit
      }
    });
    const data = resp.data;
    const rows = (data.rows || []) as Apply[];
    // 按申请时间从新到旧排序（最新的在前面）
    rows.sort((a, b) => {
      const ta = new Date(a.appTime || 0).getTime();
      const tb = new Date(b.appTime || 0).getTime();
      return tb - ta;
    });
    list.value = rows;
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
    const data = resp.data;
    if (data && data.rows) {
      petList.value = data.rows.map((pet: any) => ({
        id: String(pet.id),
        name: pet.name || '未知'
      }));
    } else if (Array.isArray(data)) {
      petList.value = data.map((pet: any) => ({
        id: String(pet.id),
        name: pet.name || '未知'
      }));
    } else {
      petList.value = [];
    }
  } catch (e) {
    console.error('获取宠物列表失败:', e);
    petList.value = [];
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
  applyForm.petId = '';
  applyForm.info = '';
  applyForm.phone = '';
  applyForm.address = '';
}

// 当打开添加预约弹窗时，确保宠物列表已加载
function openAddModal() {
  if (petList.value.length === 0) {
    fetchPets();
  }
  showAddModal.value = true;
}

async function submitApply() {
  if (!applyForm.petId) {
    showMessage('请选择宠物', 'error');
    return;
  }
  if (!applyForm.info) {
    showMessage('请输入预约内容', 'error');
    return;
  }
  if (!applyForm.phone) {
    showMessage('请输入联系电话', 'error');
    return;
  }
  if (!applyForm.address) {
    showMessage('请输入地址', 'error');
    return;
  }
  
  try {
    // 后端接口：/user/apply/doAdd
    const resp = await http.post('/user/apply/doAdd', applyForm);
    if (resp.data === 'SUCCESS' || resp.data?.status === 'SUCCESS') {
      showMessage('预约成功', 'success');
      closeAddModal();
      fetchData();
    } else {
      showMessage('预约失败', 'error');
    }
  } catch (e) {
    showMessage('操作失败', 'error');
  }
}

onMounted(() => {
  fetchData();
  fetchPets();
});
</script>

<style scoped>
.apply-list {
  padding: 0;
}

textarea.form-control {
  resize: vertical;
}

/* 移动端优化 */
@media (max-width: 767px) {
  .data-table {
    display: block;
  }
  
  .data-table thead {
    display: none;
  }
  
  .data-table tbody {
    display: block;
  }
  
  .data-table tr {
    display: block;
    margin-bottom: 15px;
    background: white;
    border: 1px solid #ddd;
    border-radius: 8px;
    padding: 15px;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  }
  
  .data-table td {
    display: flex;
    justify-content: space-between;
    padding: 8px 0;
    border: none;
    border-bottom: 1px solid #f0f0f0;
    text-align: left !important;
  }
  
  .data-table td:last-child {
    border-bottom: none;
  }
  
  .data-table td::before {
    content: attr(data-label);
    font-weight: bold;
    color: #666;
    margin-right: 10px;
    flex-shrink: 0;
    min-width: 80px;
  }
}
</style>

