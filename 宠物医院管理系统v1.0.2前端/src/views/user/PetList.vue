<template>
  <div class="pet-list">
    <div class="page-header">
      <h2>我的宠物</h2>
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
          <th>体重(Kg)</th>
          <th>身高(cm)</th>
          <th>年龄(岁)</th>
          <th>类型</th>
          <th width="200">操作</th>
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
          <td data-label="名称">{{ item.name }}</td>
          <td data-label="体重(Kg)">{{ item.weight }}</td>
          <td data-label="身高(cm)">{{ item.height }}</td>
          <td data-label="年龄(岁)">{{ formatAge(item.birthday) }}</td>
          <td data-label="类型">{{ formatType(item.type) }}</td>
          <td data-label="操作">
            <div class="btn-group">
              <button class="btn btn-danger btn-sm" @click="handleDelete(item)">删除</button>
              <button class="btn btn-primary btn-sm" @click="handleApply(item)">预约就诊</button>
              <button class="btn btn-warning btn-sm" @click="handleViewHistory(item)">查看病例</button>
            </div>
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

    <!-- Add Pet Modal -->
    <div v-if="showAddModal" class="modal-overlay" @click.self="showAddModal = false">
      <div class="modal">
        <div class="modal-header">
          <h3>添加宠物</h3>
          <button class="modal-close" @click="showAddModal = false">&times;</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label>名称：</label>
            <input type="text" v-model="petForm.name" class="form-control" />
          </div>
          <div class="form-group">
            <label>体重(Kg)：</label>
            <input type="number" v-model="petForm.weight" class="form-control" />
          </div>
          <div class="form-group">
            <label>身高(cm)：</label>
            <input type="number" v-model="petForm.height" class="form-control" />
          </div>
          <div class="form-group">
            <label>出生日期：</label>
            <input type="date" v-model="petForm.birthday" class="form-control" />
          </div>
          <div class="form-group">
            <label>类型：</label>
            <select v-model="petForm.type" class="form-control">
              <option value="1">猫科</option>
              <option value="2">犬科</option>
            </select>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-primary" @click="submitPet">保存</button>
          <button class="btn" @click="showAddModal = false">取消</button>
        </div>
      </div>
    </div>

    <!-- Apply Modal -->
    <div v-if="showApplyModal" class="modal-overlay" @click.self="showApplyModal = false">
      <div class="modal">
        <div class="modal-header">
          <h3>预约申请</h3>
          <button class="modal-close" @click="showApplyModal = false">&times;</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label>宠物：</label>
            <input type="text" :value="currentPet?.name" class="form-control" disabled />
          </div>
          <div class="form-group">
            <label>预约内容：</label>
            <textarea v-model="applyForm.info" class="form-control" rows="3"></textarea>
          </div>
          <div class="form-group">
            <label>联系电话：</label>
            <input type="text" v-model="applyForm.phone" class="form-control" />
          </div>
          <div class="form-group">
            <label>地址：</label>
            <input type="text" v-model="applyForm.address" class="form-control" />
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-primary" @click="submitApply">提交预约</button>
          <button class="btn" @click="showApplyModal = false">取消</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import http from '../../api/http';
import { showMessage, showConfirm } from '../../utils/message';

const router = useRouter();

interface Pet {
  id: string;
  name: string;
  weight: number;
  height: number;
  birthday: string;
  type: string;
}

const list = ref<Pet[]>([]);
const loading = ref(false);
const searchName = ref('');

const pagination = reactive({
  page: 1,
  limit: 10,
  total: 0
});

const totalPages = computed(() => Math.ceil(pagination.total / pagination.limit) || 1);

const showAddModal = ref(false);
const showApplyModal = ref(false);
const currentPet = ref<Pet | null>(null);

const petForm = reactive({
  name: '',
  weight: 0,
  height: 0,
  birthday: '',
  type: '1'
});

const applyForm = reactive({
  info: '',
  phone: '',
  address: ''
});

function formatType(type: string) {
  return type === '1' ? '猫科' : type === '2' ? '犬科' : type;
}

function formatAge(birthday: string) {
  if (!birthday) return '-';
  const birth = new Date(birthday);
  if (isNaN(birth.getTime())) return '-';

  const now = new Date();
  let years = now.getFullYear() - birth.getFullYear();
  let months = now.getMonth() - birth.getMonth();

  if (now.getDate() < birth.getDate()) {
    months -= 1;
  }

  if (months < 0) {
    years -= 1;
    months += 12;
  }

  // 刚出生不显示 0 岁，按月显示
  if (years <= 0) {
    const totalMonths =
      (now.getFullYear() - birth.getFullYear()) * 12 +
      (now.getMonth() - birth.getMonth());
    const safeMonths = totalMonths < 0 ? 0 : totalMonths || 1;
    return `${safeMonths}个月`;
  }

  if (months === 0) {
    return `${years}岁`;
  }

  return `${years}岁${months}个月`;
}

async function fetchData() {
  loading.value = true;
  try {
    const resp = await http.get('/user/pet/getAllByLimit', {
      params: {
        name: searchName.value,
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

async function handleDelete(item: Pet) {
  const confirmed = await showConfirm('确认删除该宠物吗？');
  if (!confirmed) return;
  
  try {
    const resp = await http.post('/user/pet/del', { id: item.id });
    if (resp.data === 'SUCCESS') {
      showMessage('删除成功', 'success');
      fetchData();
    } else {
      showMessage('删除失败', 'error');
    }
  } catch (e) {
    showMessage('操作失败', 'error');
  }
}

function handleApply(item: Pet) {
  currentPet.value = item;
  applyForm.info = '';
  applyForm.phone = '';
  applyForm.address = '';
  showApplyModal.value = true;
}

function handleViewHistory(item: Pet) {
  router.push(`/user/diagnosis?petId=${item.id}`);
}

async function submitPet() {
  // 简单的前端校验，防止空信息被提交
  if (!petForm.name || !petForm.name.trim()) {
    showMessage('请输入宠物名称', 'error');
    return;
  }
  if (!petForm.weight || petForm.weight <= 0) {
    showMessage('请输入正确的体重（大于0）', 'error');
    return;
  }
  if (!petForm.height || petForm.height <= 0) {
    showMessage('请输入正确的身高（大于0）', 'error');
    return;
  }
  if (!petForm.birthday) {
    showMessage('请选择宠物出生日期', 'error');
    return;
  }
  
  try {
    // 后端接口：/user/pet/doAdd
    // 参考原系统实现，直接发送对象，让axios拦截器自动转换为表单格式
    const param = {
      name: petForm.name.trim(),
      weight: petForm.weight,
      height: petForm.height,
      // 后端 Pet.birthday 使用 @DateTimeFormat(\"yyyy-MM-dd HH:mm:ss\")
      // 这里统一将日期补全为 \"yyyy-MM-dd 00:00:00\"，保证前后端日期格式一致
      birthday: petForm.birthday ? `${petForm.birthday} 00:00:00` : '',
      type: petForm.type || '1'
    };
    
    const resp = await http.post('/user/pet/doAdd', param);
    if (resp.data === 'SUCCESS' || resp.data?.status === 'SUCCESS') {
      showMessage('添加成功', 'success');
      showAddModal.value = false;
      petForm.name = '';
      petForm.weight = 0;
      petForm.height = 0;
      petForm.birthday = '';
      petForm.type = '1';
      fetchData();
    } else {
      showMessage('添加失败: ' + (resp.data?.message || resp.data || ''), 'error');
    }
  } catch (e: any) {
    console.error('添加宠物失败:', e);
    showMessage('操作失败: ' + (e.response?.data?.message || e.message || '未知错误'), 'error');
  }
}

async function submitApply() {
  if (!currentPet.value) return;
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
    const resp = await http.post('/user/apply/doAdd', {
      petId: currentPet.value.id,
      info: applyForm.info,
      phone: applyForm.phone,
      address: applyForm.address
    });
    if (resp.data === 'SUCCESS' || resp.data?.status === 'SUCCESS') {
      showMessage('预约成功', 'success');
      showApplyModal.value = false;
    } else {
      showMessage('预约失败', 'error');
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
.pet-list {
  padding: 0;
}

textarea.form-control {
  resize: vertical;
}

/* 移动端优化 */
@media (max-width: 767px) {
  .pet-list {
    padding: 0;
  }
  
  .page-header h2 {
    font-size: 18px;
    margin-bottom: 15px;
  }
  
  /* 表格在移动端改为卡片式显示 */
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
  }
  
  /* 操作按钮组在移动端垂直排列 */
  .data-table .btn-group {
    flex-direction: column;
    width: 100%;
    gap: 8px;
  }
  
  .data-table .btn-group .btn {
    width: 100%;
    margin: 0;
  }
  
  /* 分页在移动端优化 */
  .pagination {
    flex-wrap: wrap;
    font-size: 12px;
    padding: 10px 0;
  }
  
  .pagination select {
    width: 100%;
    margin-top: 10px;
    padding: 8px;
  }
}
</style>

