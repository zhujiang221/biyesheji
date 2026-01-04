<template>
  <div class="notice-doctor-list">
    <div class="page-header">
      <h2>健康指南管理</h2>
    </div>

    <!-- Search bar -->
    <div class="search-bar">
      <label>标题：</label>
      <input type="text" v-model="searchTitle" placeholder="请输入标题" @keyup.enter="search" />
      <button class="btn btn-primary" @click="search">查询</button>
      <button class="btn btn-primary" @click="showAddModal = true">发布</button>
    </div>

    <!-- Data table -->
    <table class="data-table">
      <thead>
        <tr>
          <th width="50">#</th>
          <th>标题</th>
          <th width="120">浏览次数</th>
          <th width="180">创建时间</th>
          <th width="150">操作</th>
        </tr>
      </thead>
      <tbody>
        <tr v-if="loading">
          <td colspan="5" class="loading">加载中...</td>
        </tr>
        <tr v-else-if="list.length === 0">
          <td colspan="5" class="empty-state">暂无数据</td>
        </tr>
        <tr v-for="(item, index) in list" :key="item.id">
          <td>{{ (pagination.page - 1) * pagination.limit + index + 1 }}</td>
          <td>{{ item.title }}</td>
          <td>{{ item.viewCount }}</td>
          <td>{{ item.createTime }}</td>
          <td>
            <div class="btn-group">
              <button class="btn btn-primary btn-sm" @click="showDetail(item)">详情</button>
              <button class="btn btn-danger btn-sm" @click="handleDelete(item)">删除</button>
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

    <!-- Add Modal -->
    <div v-if="showAddModal" class="modal-overlay" @click.self="showAddModal = false">
      <div class="modal large-modal">
        <div class="modal-header">
          <h3>发布健康指南</h3>
          <button class="modal-close" @click="showAddModal = false">&times;</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label>标题：</label>
            <input type="text" v-model="noticeForm.title" class="form-control" placeholder="请输入标题" />
          </div>
          <div class="form-group">
            <label>内容：</label>
            <textarea v-model="noticeForm.content" class="form-control" rows="10" placeholder="请输入内容"></textarea>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-primary" @click="submitNotice">发布</button>
          <button class="btn" @click="showAddModal = false">取消</button>
        </div>
      </div>
    </div>

    <!-- Detail Modal -->
    <div v-if="showDetailModal" class="modal-overlay" @click.self="showDetailModal = false">
      <div class="modal detail-modal">
        <div class="modal-header">
          <h3>{{ detailData.title }}</h3>
          <button class="modal-close" @click="showDetailModal = false">&times;</button>
        </div>
        <div class="modal-body">
          <div class="detail-meta">
            <span>发布时间：{{ detailData.createTime }}</span>
            <span>浏览次数：{{ detailData.viewCount }}</span>
          </div>
          <div class="detail-content" v-html="detailData.content"></div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue';
import http from '../../api/http';
import { showMessage, showConfirm } from '../../utils/message';

interface Notice {
  id: string;
  title: string;
  viewCount: number;
  createTime: string;
  content?: string;
}

const list = ref<Notice[]>([]);
const loading = ref(false);
const searchTitle = ref('');

const pagination = reactive({
  page: 1,
  limit: 10,
  total: 0
});

const totalPages = computed(() => Math.ceil(pagination.total / pagination.limit) || 1);

const showAddModal = ref(false);
const showDetailModal = ref(false);

const noticeForm = reactive({
  title: '',
  content: ''
});

const detailData = reactive<Notice>({
  id: '',
  title: '',
  viewCount: 0,
  createTime: '',
  content: ''
});

async function fetchData() {
  loading.value = true;
  try {
    const resp = await http.get('/user/notice/getAllWordByLimit', {
      params: {
        title: searchTitle.value,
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

async function showDetail(item: Notice) {
  try {
    // Vue 前端使用 JSON 详情接口（/xq 是返回 HTML 页面）
    const resp = await http.get('/user/notice/getById', {
      params: { id: item.id }
    });
    const data = resp.data;
    detailData.id = item.id;
    detailData.title = data.title || item.title;
    detailData.viewCount = data.viewCount || item.viewCount;
    detailData.createTime = data.createTime || item.createTime;
    detailData.content = data.content || data;
    showDetailModal.value = true;
  } catch (e) {
    console.error('获取详情失败:', e);
    showMessage('获取详情失败', 'error');
  }
}

async function handleDelete(item: Notice) {
  const confirmed = await showConfirm('确认删除该指南吗？');
  if (!confirmed) return;
  
  try {
    const resp = await http.post('/user/notice/delWord', { ids: item.id });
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

async function submitNotice() {
  if (!noticeForm.title) {
    showMessage('请输入标题', 'error');
    return;
  }
  if (!noticeForm.content) {
    showMessage('请输入内容', 'error');
    return;
  }
  
  try {
    const resp = await http.post('/user/notice/addWord', noticeForm);
    if (resp.data === 'SUCCESS' || resp.data?.status === 'SUCCESS') {
      showMessage('发布成功', 'success');
      showAddModal.value = false;
      noticeForm.title = '';
      noticeForm.content = '';
      fetchData();
    } else {
      showMessage('发布失败', 'error');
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
.notice-doctor-list {
  padding: 0;
}

.large-modal {
  min-width: 600px;
}

textarea.form-control {
  resize: vertical;
}

.detail-modal {
  min-width: 700px;
  max-width: 800px;
}

.detail-meta {
  display: flex;
  gap: 20px;
}

/* 移动端优化 */
@media (max-width: 767px) {
  .large-modal,
  .detail-modal {
    min-width: 100% !important;
    max-width: 100% !important;
  }
  
  .detail-meta {
    flex-direction: column;
    gap: 10px;
  }
  
  .modal-body .form-group label {
    display: block;
    margin-bottom: 8px;
    width: 100%;
  }
  
  .modal-body .form-group input,
  .modal-body .form-group textarea {
    width: 100%;
    font-size: 16px;
    padding: 12px;
  }
  
  .modal-body .form-group textarea {
    min-height: 120px;
  }
}

.detail-meta {
  padding-bottom: 15px;
  border-bottom: 1px solid #eee;
  margin-bottom: 15px;
  color: #666;
  font-size: 13px;
}

.detail-content {
  line-height: 1.8;
  color: #333;
  white-space: pre-wrap;
}
</style>

