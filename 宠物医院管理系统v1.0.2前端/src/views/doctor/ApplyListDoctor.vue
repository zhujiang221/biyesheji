<template>
  <div class="apply-list-doctor">
    <div class="page-header">
      <h2>预约管理</h2>
    </div>

    <!-- Search bar -->
    <div class="search-bar">
      <label>内容：</label>
      <input type="text" v-model="searchInfo" placeholder="请输入预约内容" @keyup.enter="search" />
      <button class="btn btn-primary" @click="search">查询</button>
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
          <th width="180">操作</th>
        </tr>
      </thead>
      <tbody>
        <tr v-if="loading">
          <td colspan="7" class="loading">加载中...</td>
        </tr>
        <tr v-else-if="list.length === 0">
          <td colspan="7" class="empty-state">暂无数据</td>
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
          <td data-label="操作">
            <div class="btn-group" v-if="item.status === 1">
              <button class="btn btn-primary btn-sm" @click="changeStatus(item, 2)">通过</button>
              <button class="btn btn-danger btn-sm" @click="changeStatus(item, 3)">不通过</button>
            </div>
            <div class="btn-group" v-else-if="item.status === 2">
              <button class="btn btn-primary btn-sm" @click="handleDiagnosis(item)">就诊</button>
            </div>
            <span v-else class="status-badge">已处理</span>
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

    <!-- Diagnosis Modal -->
    <div v-if="showDiagnosisModal" class="modal-overlay" @click.self="showDiagnosisModal = false">
      <div class="modal">
        <div class="modal-header">
          <h3>添加诊断记录</h3>
          <button class="modal-close" @click="showDiagnosisModal = false">&times;</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label>就诊信息：</label>
            <textarea v-model="diagnosisForm.info" class="form-control" rows="4" placeholder="请输入就诊信息"></textarea>
          </div>
          <div class="form-group">
            <label>类型：</label>
            <select v-model="diagnosisForm.type" class="form-control">
              <option :value="1">正常就医</option>
              <option :value="2">注射疫苗</option>
              <option :value="3">驱虫</option>
            </select>
          </div>
          <div class="form-group">
            <label>状态：</label>
            <select v-model="diagnosisForm.status" class="form-control">
              <option :value="1">正常</option>
              <option :value="2">严重</option>
              <option :value="3">较重</option>
              <option :value="4">死亡</option>
            </select>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-primary" @click="submitDiagnosis">保存</button>
          <button class="btn" @click="showDiagnosisModal = false">取消</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue';
import http from '../../api/http';
import { showMessage, showConfirm } from '../../utils/message';

interface Apply {
  id: string;
  info: string;
  phone: string;
  address: string;
  appTime: string;
  status: number;
  userId?: string;
  petId?: string;
}

const list = ref<Apply[]>([]);
const loading = ref(false);
const searchInfo = ref('');

const pagination = reactive({
  page: 1,
  limit: 10,
  total: 0
});

const totalPages = computed(() => Math.ceil(pagination.total / pagination.limit) || 1);

const showDiagnosisModal = ref(false);
const currentApply = ref<Apply | null>(null);

const diagnosisForm = reactive({
  info: '',
  type: 1,
  status: 1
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
    const resp = await http.get('/user/apply/getAllByLimitDoctor', {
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

function search() {
  pagination.page = 1;
  fetchData();
}

function changePage(page: number) {
  pagination.page = page;
  fetchData();
}

async function changeStatus(item: Apply, status: number) {
  const msg = status === 4 ? '确认前去就诊？' : '确认保存吗？';
  const confirmed = await showConfirm(msg);
  if (!confirmed) return;
  
  try {
    const resp = await http.post('/user/apply/chStatus', {
      id: item.id,
      status: status
    });
    
    if (resp.data === 'SUCCESS') {
      showMessage('操作成功', 'success');
      fetchData();
    } else if (resp.data === 'jz') {
      // Open diagnosis modal
      handleDiagnosis(item);
    } else {
      showMessage('操作失败', 'error');
    }
  } catch (e) {
    showMessage('操作失败', 'error');
  }
}

function handleDiagnosis(item: Apply) {
  currentApply.value = item;
  diagnosisForm.info = '';
  diagnosisForm.type = 1;
  diagnosisForm.status = 1;
  
  // First change status to completed
  changeStatusToDiagnosis(item);
}

async function changeStatusToDiagnosis(item: Apply) {
  try {
    const resp = await http.post('/user/apply/chStatus', {
      id: item.id,
      status: 4
    });
    
    if (resp.data === 'jz' || resp.data === 'SUCCESS') {
      showDiagnosisModal.value = true;
    }
  } catch (e) {
    // Still show the modal
    showDiagnosisModal.value = true;
  }
}

async function submitDiagnosis() {
  if (!diagnosisForm.info) {
    showMessage('请输入就诊信息', 'error');
    return;
  }
  if (!currentApply.value) return;
  
  try {
    const resp = await http.post('/user/diagnosis/doAdd', {
      userId: currentApply.value.userId,
      petId: currentApply.value.petId,
      info: diagnosisForm.info,
      type: diagnosisForm.type,
      status: diagnosisForm.status
    });
    
    if (resp.data === 'SUCCESS') {
      showMessage('保存成功', 'success');
      showDiagnosisModal.value = false;
      fetchData();
    } else if (resp.data === 'LGINOUT') {
      window.location.href = '/';
    } else {
      showMessage('保存失败', 'error');
    }
  } catch (e) {
    showMessage('操作失败', 'error');
  }
}

onMounted(() => {
  fetchData();
});
</script>

<style scoped>
.apply-list-doctor {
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
    padding-top: 10px;
  }
  
  .data-table td::before {
    content: attr(data-label);
    font-weight: bold;
    color: #666;
    margin-right: 10px;
    flex-shrink: 0;
    min-width: 80px;
  }
  
  .data-table td[data-label="操作"] {
    flex-direction: column;
    gap: 8px;
  }
  
  .data-table td[data-label="操作"]::before {
    display: none;
  }
  
  .btn-group {
    flex-direction: column;
    width: 100%;
    gap: 8px;
  }
  
  .btn-group .btn {
    width: 100%;
    margin: 0;
  }
}
</style>

